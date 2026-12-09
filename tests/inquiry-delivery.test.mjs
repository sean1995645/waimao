import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { computeFeishuSignature, getConfiguredChannels, handleInquiryRequest } from '../worker/inquiry.mjs';

let mockServer;
let mockOrigin;
const recordedRequests = [];
let mockModes = {
  emailStatus: 200,
  feishuStatus: 200,
  feishuBody: { code: 0, msg: 'ok' },
  wecomStatus: 200,
  wecomBody: { errcode: 0, errmsg: 'ok' },
  wechatStatus: 200,
  wechatBody: { code: 0, message: 'success' },
};

function resetMocks() {
  recordedRequests.length = 0;
  mockModes = {
    emailStatus: 200,
    feishuStatus: 200,
    feishuBody: { code: 0, msg: 'ok' },
    wecomStatus: 200,
    wecomBody: { errcode: 0, errmsg: 'ok' },
    wechatStatus: 200,
    wechatBody: { code: 0, message: 'success' },
  };
}

before(async () => {
  mockServer = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const rawBody = Buffer.concat(chunks).toString('utf8');
      recordedRequests.push({
        url: req.url,
        method: req.method,
        headers: req.headers,
        rawBody,
      });

      if (req.url === '/resend/emails') {
        res.writeHead(mockModes.emailStatus, { 'content-type': 'application/json' });
        res.end(JSON.stringify(mockModes.emailStatus === 200 ? { id: 're_mock_01' } : { message: 'failed' }));
        return;
      }
      if (req.url === '/feishu/hook') {
        res.writeHead(mockModes.feishuStatus, { 'content-type': 'application/json' });
        res.end(JSON.stringify(mockModes.feishuBody));
        return;
      }
      if (req.url === '/wecom/hook') {
        res.writeHead(mockModes.wecomStatus, { 'content-type': 'application/json' });
        res.end(JSON.stringify(mockModes.wecomBody));
        return;
      }
      if (req.url?.startsWith('/serverchan/')) {
        res.writeHead(mockModes.wechatStatus, { 'content-type': 'application/json' });
        res.end(JSON.stringify(mockModes.wechatBody));
        return;
      }
      res.writeHead(404);
      res.end();
    });
  });

  await new Promise((resolve) => mockServer.listen(0, '127.0.0.1', resolve));
  const addr = mockServer.address();
  mockOrigin = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  await new Promise((resolve) => mockServer.close(resolve));
});

describe('Heatnexis multi-channel /api/inquiry delivery', () => {
  const validBody = {
    company: 'Alpine Thermal GmbH',
    name: 'Stefan Weber',
    email: 'stefan@alpinethermal.eu',
    phone: '+49 170 5550199',
    market: 'Germany & Austria',
    inquiryType: 'OEM Private Label',
    orderScope: 'Pilot / Trial Batch',
    regionalStandard: 'EU 86mm Wall-Box (230V)',
    product: 'WiFi Gas Boiler Thermostat (HN-GB-CONCEPT-01)',
    shortlistedModels: ['WiFi Gas Boiler Thermostat [HN-GB-CONCEPT-01] (Boiler heating)'],
    message: 'Requesting OEM quote for 300 pcs 230V boiler thermostats <script>alert(1)</script>.',
    pageUrl: 'https://heatnexis.example/contact',
    website: '',
  };

  function buildConfiguredEnv() {
    return {
      RESEND_API_KEY: 're_test_secret_key',
      RESEND_API_URL: `${mockOrigin}/resend/emails`,
      INQUIRY_TO_EMAIL: 'sales@heatnexis.example, ops@heatnexis.example',
      INQUIRY_FROM_EMAIL: 'Heatnexis Desk <rfq@heatnexis.example>',
      FEISHU_WEBHOOK_URL: `${mockOrigin}/feishu/hook`,
      FEISHU_WEBHOOK_SECRET: 'feishu_sec_xyz',
      WECOM_WEBHOOK_URL: `${mockOrigin}/wecom/hook`,
      SERVERCHAN_SENDKEY: 'SCT_test_key_01',
      SERVERCHAN_API_BASE: `${mockOrigin}/serverchan`,
    };
  }

  test('returns 503 on POST and configured:false on GET when unconfigured', async () => {
    resetMocks();
    assert.deepEqual(getConfiguredChannels({}), []);

    const getRes = await handleInquiryRequest(new Request('http://localhost/api/inquiry'), {});
    assert.equal(getRes.status, 200);
    assert.deepEqual(await getRes.json(), { ok: true, configured: false, channels: [] });

    const postRes = await handleInquiryRequest(
      new Request('http://localhost/api/inquiry', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(validBody),
      }),
      {},
    );
    assert.equal(postRes.status, 503);
    const json = await postRes.json();
    assert.equal(json.ok, false);
    assert.equal(json.configured, false);
    assert.equal(recordedRequests.length, 0);

    const putRes = await handleInquiryRequest(
      new Request('http://localhost/api/inquiry', { method: 'PUT' }),
      {},
    );
    assert.equal(putRes.status, 405);
    assert.equal(putRes.headers.get('allow'), 'GET, POST');
  });

  test('delivers to email, signed Feishu card, WeCom markdown and ServerChan on valid POST', async () => {
    resetMocks();
    const env = buildConfiguredEnv();

    const getRes = await handleInquiryRequest(new Request('http://localhost/api/inquiry'), env);
    assert.equal(getRes.status, 200);
    assert.deepEqual(await getRes.json(), {
      ok: true,
      configured: true,
      channels: ['email', 'feishu', 'wecom', 'wechat'],
    });

    const postRes = await handleInquiryRequest(
      new Request('http://localhost/api/inquiry', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(validBody),
      }),
      env,
    );
    assert.equal(postRes.status, 200);
    const data = await postRes.json();
    assert.equal(data.ok, true);
    assert.equal(data.configured, true);
    assert.match(data.referenceId, /^HN-RFQ-\d{8}-[A-F0-9]{4}$/);
    assert.deepEqual(data.deliveredChannels, ['email', 'feishu', 'wecom', 'wechat']);
    assert.deepEqual(data.failedChannels, []);
    assert.equal(recordedRequests.length, 4);

    // 1. Verify Resend payload and XSS HTML escaping
    const resendReq = recordedRequests.find((r) => r.url === '/resend/emails');
    assert.equal(resendReq.headers.authorization, 'Bearer re_test_secret_key');
    const resendJson = JSON.parse(resendReq.rawBody);
    assert.deepEqual(resendJson.to, ['sales@heatnexis.example', 'ops@heatnexis.example']);
    assert.equal(resendJson.reply_to, 'stefan@alpinethermal.eu');
    assert.equal(resendJson.html.includes('<script>'), false);
    assert.equal(resendJson.html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'), true);

    // 2. Verify Feishu HMAC-SHA256 signature against Node crypto reference
    const feishuReq = recordedRequests.find((r) => r.url === '/feishu/hook');
    const feishuJson = JSON.parse(feishuReq.rawBody);
    assert.equal(feishuJson.msg_type, 'interactive');
    assert.ok(feishuJson.timestamp);
    assert.ok(feishuJson.sign);
    const expectedSign = crypto
      .createHmac('sha256', `${feishuJson.timestamp}\nfeishu_sec_xyz`)
      .update('')
      .digest('base64');
    assert.equal(feishuJson.sign, expectedSign);
    assert.equal(await computeFeishuSignature(feishuJson.timestamp, 'feishu_sec_xyz'), expectedSign);

    // 3. Verify WeCom markdown
    const wecomReq = recordedRequests.find((r) => r.url === '/wecom/hook');
    const wecomJson = JSON.parse(wecomReq.rawBody);
    assert.equal(wecomJson.msgtype, 'markdown');
    assert.ok(wecomJson.markdown.content.includes(data.referenceId));
    assert.ok(wecomJson.markdown.content.includes('Alpine Thermal GmbH'));

    // 4. Verify ServerChan personal WeChat payload
    const wechatReq = recordedRequests.find((r) => r.url === '/serverchan/SCT_test_key_01.send');
    assert.ok(wechatReq);
    const params = new URLSearchParams(wechatReq.rawBody);
    assert.ok(params.get('title')?.includes('Alpine Thermal GmbH'));
    assert.ok(params.get('desp')?.includes(data.referenceId));
  });

  test('rejects invalid fields and non-empty honeypot with 400 and zero upstream calls', async () => {
    resetMocks();
    const env = buildConfiguredEnv();

    for (const badBody of [
      { ...validBody, company: '   ' },
      { ...validBody, email: 'not-an-email' },
      { ...validBody, message: 'short' },
      { ...validBody, website: 'https://bot.spam.invalid' },
    ]) {
      const res = await handleInquiryRequest(
        new Request('http://localhost/api/inquiry', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(badBody),
        }),
        env,
      );
      assert.equal(res.status, 400);
      const json = await res.json();
      assert.equal(json.ok, false);
    }

    const oversized = await handleInquiryRequest(
      new Request('http://localhost/api/inquiry', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: 'x'.repeat(33 * 1024),
      }),
      env,
    );
    assert.equal(oversized.status, 400);
    assert.equal(recordedRequests.length, 0);
  });

  test('returns 200 with partial failure details when at least one channel succeeds', async () => {
    resetMocks();
    mockModes.feishuBody = { code: 19021, msg: 'sign match fail' };
    const env = {
      RESEND_API_KEY: 're_test',
      RESEND_API_URL: `${mockOrigin}/resend/emails`,
      FEISHU_WEBHOOK_URL: `${mockOrigin}/feishu/hook`,
      WECOM_WEBHOOK_URL: `${mockOrigin}/wecom/hook`,
    };

    const res = await handleInquiryRequest(
      new Request('http://localhost/api/inquiry', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(validBody),
      }),
      env,
    );
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.ok, true);
    assert.deepEqual(data.deliveredChannels, ['email', 'wecom']);
    assert.deepEqual(data.failedChannels, [{ channel: 'feishu', reason: 'Feishu code 19021' }]);
  });

  test('returns 502 and truthful error when every configured upstream fails', async () => {
    resetMocks();
    mockModes.emailStatus = 500;
    mockModes.feishuBody = { code: 1, msg: 'bad' };
    mockModes.wecomBody = { errcode: 40001, errmsg: 'invalid' };
    mockModes.wechatBody = { code: 10001, message: 'bad key' };

    const res = await handleInquiryRequest(
      new Request('http://localhost/api/inquiry', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(validBody),
      }),
      buildConfiguredEnv(),
    );
    assert.equal(res.status, 502);
    const data = await res.json();
    assert.equal(data.ok, false);
    assert.equal(data.configured, true);
    assert.deepEqual(data.deliveredChannels, []);
    assert.equal(data.failedChannels.length, 4);
    assert.match(data.error, /has not been sent/);
  });

  test('serve-out.mjs end-to-end routes /api/inquiry with env vars to upstream', async () => {
    resetMocks();
    const port = 3299;
    const child = spawn(process.execPath, [path.resolve(process.cwd(), 'scripts/serve-out.mjs')], {
      env: {
        ...process.env,
        SKIP_ENV_FILE: '1',
        PORT: String(port),
        RESEND_API_KEY: '',
        FEISHU_WEBHOOK_URL: '',
        FEISHU_WEBHOOK_SECRET: '',
        SERVERCHAN_SENDKEY: '',
        WECOM_WEBHOOK_URL: `${mockOrigin}/wecom/hook`,
      },
      stdio: 'pipe',
    });

    try {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('serve-out timeout')), 5000);
        child.stdout.on('data', (buf) => {
          if (buf.toString().includes('listening on')) {
            clearTimeout(timer);
            resolve();
          }
        });
        child.stderr.on('data', (buf) => {
          clearTimeout(timer);
          reject(new Error(buf.toString()));
        });
      });

      const getRes = await fetch(`http://127.0.0.1:${port}/api/inquiry`);
      assert.equal(getRes.status, 200);
      assert.deepEqual(await getRes.json(), { ok: true, configured: true, channels: ['wecom'] });

      const postRes = await fetch(`http://127.0.0.1:${port}/api/inquiry`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(validBody),
      });
      assert.equal(postRes.status, 200);
      const data = await postRes.json();
      assert.equal(data.ok, true);
      assert.deepEqual(data.deliveredChannels, ['wecom']);
      assert.equal(recordedRequests.length, 1);
    } finally {
      child.kill();
    }
  });
});
