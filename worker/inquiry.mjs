const MAX_BODY_BYTES = 32 * 1024;
const UPSTREAM_TIMEOUT_MS = 8000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function nonEmpty(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function cleanLine(value, maxLen = 200) {
  return String(value ?? '')
    .replace(/[\r\n\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function cleanText(value, maxLen = 5000) {
  return String(value ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .trim()
    .slice(0, maxLen);
}

function cleanUrl(value) {
  const s = cleanLine(value, 500);
  if (!s) return '';
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : '';
  } catch {
    return '';
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function jsonNoStore(data, status = 200, extraHeaders = {}) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function generateReferenceId() {
  const d = new Date();
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const bytes = new Uint8Array(2);
  crypto.getRandomValues(bytes);
  const rand = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `HN-RFQ-${y}${m}${day}-${rand}`;
}

export function getConfiguredChannels(env = {}) {
  const channels = [];
  if (nonEmpty(env.RESEND_API_KEY)) channels.push('email');
  if (nonEmpty(env.FEISHU_WEBHOOK_URL)) channels.push('feishu');
  if (nonEmpty(env.WECOM_WEBHOOK_URL)) channels.push('wecom');
  if (nonEmpty(env.SERVERCHAN_SENDKEY)) channels.push('wechat');
  return channels;
}

export async function computeFeishuSignature(timestamp, secret) {
  const enc = new TextEncoder();
  const keyBytes = enc.encode(`${timestamp}\n${secret}`);
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuffer = await crypto.subtle.sign('HMAC', cryptoKey, new Uint8Array(0));
  const sigBytes = new Uint8Array(sigBuffer);
  let binary = '';
  for (const byte of sigBytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

function normalizePayload(raw) {
  const shortlistedRaw = Array.isArray(raw.shortlistedModels) ? raw.shortlistedModels : [];
  const shortlistedModels = shortlistedRaw
    .map((item) => cleanLine(item, 160))
    .filter(Boolean)
    .slice(0, 12);

  return {
    company: cleanLine(raw.company, 150),
    name: cleanLine(raw.name, 100),
    email: cleanLine(raw.email, 150),
    phone: cleanLine(raw.phone, 60),
    market: cleanLine(raw.market, 100),
    inquiryType: cleanLine(raw.inquiryType, 100) || 'Wholesale / Distribution',
    orderScope: cleanLine(raw.orderScope, 100) || 'Sample Evaluation',
    regionalStandard: cleanLine(raw.regionalStandard, 100) || 'EU 86mm Wall-Box (230V)',
    product: cleanLine(raw.product, 300) || 'General Thermostat Lineup',
    shortlistedModels,
    message: cleanText(raw.message, 5000),
    pageUrl: cleanUrl(raw.pageUrl),
  };
}

function validatePayload(payload) {
  if (!payload.company) return 'Company name is required.';
  if (!payload.name) return 'Contact name is required.';
  if (!EMAIL_RE.test(payload.email)) return 'A valid business email address is required.';
  if (!payload.market) return 'Target country or market is required.';
  if (payload.message.length < 10) return 'Project requirements must be at least 10 characters.';
  return null;
}

function buildSummaryLines(payload, referenceId) {
  return [
    `Reference ID: ${referenceId}`,
    `Company: ${payload.company}`,
    `Contact Name: ${payload.name}`,
    `Business Email: ${payload.email}`,
    `Phone / WhatsApp: ${payload.phone || 'Not provided'}`,
    `Country / Market: ${payload.market}`,
    `Inquiry Type: ${payload.inquiryType}`,
    `Order Scope: ${payload.orderScope}`,
    `Regional Standard: ${payload.regionalStandard}`,
    `Product / Project: ${payload.product}`,
    ...(payload.shortlistedModels.length > 0
      ? ['', 'Shortlisted Models:', ...payload.shortlistedModels.map((m) => `- ${m}`)]
      : []),
    ...(payload.pageUrl ? ['', `Source Page: ${payload.pageUrl}`] : []),
    '',
    'Project Requirements:',
    payload.message,
  ];
}

async function sendResendEmail(payload, referenceId, env) {
  const endpoint = cleanUrl(env.RESEND_API_URL) || 'https://api.resend.com/emails';
  const apiKey = cleanLine(env.RESEND_API_KEY, 250);
  const toList = cleanLine(env.INQUIRY_TO_EMAIL || 'sean.org.cn@gmail.com', 500)
    .split(',')
    .map((addr) => addr.trim())
    .filter(Boolean);
  const to = toList.length > 0 ? toList : ['sean.org.cn@gmail.com'];
  const from = cleanLine(env.INQUIRY_FROM_EMAIL, 200) || 'Heatnexis B2B Desk <onboarding@resend.dev>';
  const subject = cleanLine(
    `Heatnexis B2B RFQ [${referenceId}] — ${payload.company} (${payload.market})`,
    220,
  );
  const text = buildSummaryLines(payload, referenceId).join('\n');

  const rows = [
    ['Reference ID', referenceId],
    ['Company', payload.company],
    ['Contact Name', payload.name],
    ['Business Email', payload.email],
    ['Phone / WhatsApp', payload.phone || 'Not provided'],
    ['Country / Market', payload.market],
    ['Inquiry Type', payload.inquiryType],
    ['Order Scope', payload.orderScope],
    ['Regional Standard', payload.regionalStandard],
    ['Product / Project', payload.product],
    ['Shortlisted Models', payload.shortlistedModels.join(', ') || 'None attached'],
    ['Source Page', payload.pageUrl || 'Direct / Contact Form'],
  ];

  const html = [
    '<div style="font-family:Arial,sans-serif;max-width:680px;margin:0 auto;color:#0f172a;">',
    `<h2 style="margin:0 0 12px;color:#c81e2b;">Heatnexis B2B RFQ — ${escapeHtml(referenceId)}</h2>`,
    '<table style="width:100%;border-collapse:collapse;margin-bottom:16px;font-size:14px;">',
    ...rows.map(
      ([k, v]) =>
        `<tr><th style="text-align:left;padding:8px 10px;border:1px solid #e2e8f0;background:#f8fafc;width:32%;">${escapeHtml(
          k,
        )}</th><td style="padding:8px 10px;border:1px solid #e2e8f0;">${escapeHtml(v)}</td></tr>`,
    ),
    '</table>',
    '<div style="padding:12px 14px;border:1px solid #e2e8f0;background:#f8fafc;border-radius:6px;">',
    '<strong style="display:block;margin-bottom:6px;">Project Requirements</strong>',
    `<p style="margin:0;white-space:pre-wrap;line-height:1.55;">${escapeHtml(payload.message)}</p>`,
    '</div>',
    '</div>',
  ].join('');

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to,
      reply_to: payload.email,
      subject,
      text,
      html,
    }),
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
}

async function sendFeishuWebhook(payload, referenceId, env) {
  const endpoint = cleanUrl(env.FEISHU_WEBHOOK_URL);
  if (!endpoint) throw new Error('Invalid Feishu webhook URL');

  const fields = [
    `**参考编号**：${referenceId}\n**公司名称**：${payload.company}`,
    `**联系人**：${payload.name}\n**目标市场**：${payload.market}`,
    `**业务邮箱**：${payload.email}\n**电话 / WhatsApp**：${payload.phone || '未填写'}`,
    `**合作类型**：${payload.inquiryType}\n**采购阶段**：${payload.orderScope}`,
    `**区域制式**：${payload.regionalStandard}\n**意向产品**：${payload.product}`,
  ];

  const cardBodyLines = [
    ...fields.map((line) => ({
      tag: 'markdown',
      content: line,
    })),
    ...(payload.shortlistedModels.length > 0
      ? [
          {
            tag: 'markdown',
            content: `**勾选对比/RFQ型号**：\n${payload.shortlistedModels.map((m) => `• ${m}`).join('\n')}`,
          },
        ]
      : []),
    {
      tag: 'hr',
    },
    {
      tag: 'markdown',
      content: `**项目需求详情**：\n${payload.message}`,
    },
    ...(payload.pageUrl
      ? [
          {
            tag: 'markdown',
            content: `**来源页面**：${payload.pageUrl}`,
          },
        ]
      : []),
  ];

  const bodyObj = {
    msg_type: 'interactive',
    card: {
      header: {
        template: 'red',
        title: {
          tag: 'plain_text',
          content: `Heatnexis 新B2B询盘 · ${payload.company} (${payload.market})`,
        },
      },
      elements: cardBodyLines,
    },
  };

  if (nonEmpty(env.FEISHU_WEBHOOK_SECRET)) {
    const timestamp = String(Math.floor(Date.now() / 1000));
    bodyObj.timestamp = timestamp;
    bodyObj.sign = await computeFeishuSignature(timestamp, env.FEISHU_WEBHOOK_SECRET.trim());
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bodyObj),
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = await res.json().catch(() => null);
  if (!data || (data.code !== 0 && data.StatusCode !== 0)) {
    throw new Error(`Feishu code ${data?.code ?? data?.StatusCode ?? 'unknown'}`);
  }
}

async function sendWecomWebhook(payload, referenceId, env) {
  const endpoint = cleanUrl(env.WECOM_WEBHOOK_URL);
  if (!endpoint) throw new Error('Invalid WeCom webhook URL');

  const shortlistedLine =
    payload.shortlistedModels.length > 0 ? `\n> **清单型号**: ${payload.shortlistedModels.join(' | ')}` : '';
  const sourceLine = payload.pageUrl ? `\n> **来源页面**: ${payload.pageUrl}` : '';
  const requirementPreview =
    payload.message.length > 900 ? `${payload.message.slice(0, 900)}...` : payload.message;

  const content = [
    `### Heatnexis 新 B2B 询盘通知 (${referenceId})`,
    `> **公司名称**: ${payload.company}`,
    `> **联系人**: ${payload.name} | **市场**: ${payload.market}`,
    `> **邮箱**: ${payload.email}`,
    `> **电话/WhatsApp**: ${payload.phone || '未填写'}`,
    `> **合作类型**: ${payload.inquiryType} | **阶段**: ${payload.orderScope}`,
    `> **制式标准**: ${payload.regionalStandard}`,
    `> **意向产品**: ${payload.product}${shortlistedLine}${sourceLine}`,
    '',
    '**需求说明**:',
    requirementPreview,
  ]
    .join('\n')
    .slice(0, 3800);

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      msgtype: 'markdown',
      markdown: { content },
    }),
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = await res.json().catch(() => null);
  if (!data || data.errcode !== 0) {
    throw new Error(`WeCom errcode ${data?.errcode ?? 'unknown'}`);
  }
}

async function sendServerChanWechat(payload, referenceId, env) {
  const sendKey = cleanLine(env.SERVERCHAN_SENDKEY, 160);
  const apiBase = (cleanUrl(env.SERVERCHAN_API_BASE) || 'https://sctapi.ftqq.com').replace(/\/$/, '');
  const endpoint = `${apiBase}/${encodeURIComponent(sendKey)}.send`;

  const title = cleanLine(`Heatnexis 新询盘: ${payload.company} (${payload.market})`, 100);
  const desp = [
    ...buildSummaryLines(payload, referenceId).map((line) =>
      line.startsWith('- ') ? line : line ? `- ${line}` : '',
    ),
  ].join('\n');

  const form = new URLSearchParams({ title, desp });
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: form.toString(),
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = await res.json().catch(() => null);
  if (!data || (data.code !== 0 && data.errno !== 0)) {
    throw new Error(`ServerChan code ${data?.code ?? data?.errno ?? 'unknown'}`);
  }
}

const CHANNEL_SENDERS = {
  email: sendResendEmail,
  feishu: sendFeishuWebhook,
  wecom: sendWecomWebhook,
  wechat: sendServerChanWechat,
};

export async function handleInquiryRequest(request, env = {}) {
  const method = (request.method || 'GET').toUpperCase();
  const channels = getConfiguredChannels(env);

  if (method === 'GET') {
    return jsonNoStore({
      ok: true,
      configured: channels.length > 0,
      channels,
    });
  }

  if (method !== 'POST') {
    return jsonNoStore(
      { ok: false, error: 'Method not allowed.' },
      405,
      { Allow: 'GET, POST' },
    );
  }

  if (channels.length === 0) {
    return jsonNoStore(
      {
        ok: false,
        configured: false,
        deliveredChannels: [],
        error: 'Inquiry delivery is not configured. No inquiry has been sent.',
      },
      503,
    );
  }

  let rawText = '';
  try {
    rawText = await request.text();
  } catch {
    return jsonNoStore({ ok: false, configured: true, error: 'Unable to read request body.' }, 400);
  }

  if (new TextEncoder().encode(rawText).length > MAX_BODY_BYTES) {
    return jsonNoStore({ ok: false, configured: true, error: 'Inquiry payload exceeds 32KB limit.' }, 400);
  }

  let rawJson;
  try {
    rawJson = JSON.parse(rawText);
  } catch {
    return jsonNoStore({ ok: false, configured: true, error: 'Invalid JSON request body.' }, 400);
  }

  if (!rawJson || typeof rawJson !== 'object' || Array.isArray(rawJson)) {
    return jsonNoStore({ ok: false, configured: true, error: 'Request body must be a JSON object.' }, 400);
  }

  if (cleanLine(rawJson.website, 200)) {
    return jsonNoStore({ ok: false, configured: true, error: 'Submission rejected.' }, 400);
  }

  const payload = normalizePayload(rawJson);
  const validationError = validatePayload(payload);
  if (validationError) {
    return jsonNoStore({ ok: false, configured: true, error: validationError }, 400);
  }

  const referenceId = generateReferenceId();
  const outcomes = await Promise.allSettled(
    channels.map(async (channel) => {
      await CHANNEL_SENDERS[channel](payload, referenceId, env);
      return channel;
    }),
  );

  const deliveredChannels = [];
  const failedChannels = [];
  outcomes.forEach((outcome, index) => {
    const channel = channels[index];
    if (outcome.status === 'fulfilled') {
      deliveredChannels.push(channel);
    } else {
      failedChannels.push({
        channel,
        reason: outcome.reason instanceof Error ? cleanLine(outcome.reason.message, 120) : 'Delivery error',
      });
    }
  });

  if (deliveredChannels.length > 0) {
    return jsonNoStore({
      ok: true,
      configured: true,
      referenceId,
      deliveredChannels,
      failedChannels,
      message: 'Your B2B inquiry has been received by the Heatnexis desk.',
    });
  }

  return jsonNoStore(
    {
      ok: false,
      configured: true,
      referenceId,
      deliveredChannels: [],
      failedChannels,
      error:
        'Live inquiry delivery failed temporarily. Your inquiry has not been sent; please use the local draft or WhatsApp/Email handoff below.',
    },
    502,
  );
}
