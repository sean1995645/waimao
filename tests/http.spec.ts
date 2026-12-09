import { test, expect } from '@playwright/test';
import { pages } from '../src/data/pages';

const baseOrigin = process.env.BASE_URL || 'http://localhost:3000';

test('all page routes and SEO metadata respond', async ({ request }) => {
  for (const page of pages) {
    const response = await request.get(page.path);
    expect(response.status(), page.path).toBe(200);
    const html = await response.text();
    expect(html, page.path).toContain('<title>');
    expect(html, page.path).toContain('rel="canonical"');
    expect(html, page.path).toContain('property="og:title"');
    expect(html, page.path).toContain('application/ld+json');
  }
  expect((await request.get('/sitemap.xml')).status()).toBe(200);
  expect((await request.get('/robots.txt')).status()).toBe(200);
});

test('all rendered internal links and fragments resolve', async ({ request }) => {
  const documents = new Map<string, string>();
  const links = new Map<string, Set<string>>();
  for (const page of pages) {
    const response = await request.get(page.path);
    expect(response.status(), page.path).toBe(200);
    const html = await response.text();
    documents.set(page.path, html);
    for (const match of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
      const url = new URL(match[1].replaceAll('&amp;', '&'), `${baseOrigin}${page.path}`);
      if (url.origin !== new URL(baseOrigin).origin) continue;
      const key = url.pathname + url.search;
      if (!links.has(key)) links.set(key, new Set());
      if (url.hash) links.get(key)!.add(decodeURIComponent(url.hash.slice(1)));
    }
  }
  for (const [path, fragments] of links) {
    let html = documents.get(path);
    if (html === undefined) {
      const response = await request.get(path);
      expect(response.status(), `Link to ${path}`).toBe(200);
      html = await response.text();
    }
    for (const fragment of fragments) {
      expect(html, `Anchor ${path}#${fragment}`).toContain(`id="${fragment}"`);
    }
  }
});

test('all rendered stylesheets, scripts, images and background videos load', async ({ request }) => {
  const assets = new Set<string>();
  const images = new Set<string>();
  const videos = new Set<string>();
  for (const page of pages) {
    const response = await request.get(page.path);
    const html = await response.text();
    const styles = [...html.matchAll(/<link\b[^>]*\bhref="([^"]+\.css(?:\?[^"]*)?)"/g)].map((m) => m[1]);
    expect(styles.length, `${page.path} must include a stylesheet`).toBeGreaterThan(0);
    styles.forEach((style) => assets.add(style));
    for (const match of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)) assets.add(match[1]);
    for (const match of html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)) images.add(match[1]);
    for (const match of html.matchAll(/<video\b[^>]*\bsrc="([^"]+)"/g)) videos.add(match[1]);
  }
  let allCss = '';
  for (const asset of assets) {
    const response = await request.get(asset.replaceAll('&amp;', '&'));
    expect(response.status(), asset).toBe(200);
    if (asset.includes('.css')) {
      expect(response.headers()['content-type'], asset).toContain('text/css');
      const css = await response.text();
      expect(css.length, asset).toBeGreaterThan(0);
      allCss += '\n' + css;
    } else {
      expect(response.headers()['content-type'], asset).toMatch(/javascript/);
    }
  }
  expect(allCss).toContain('.header');
  expect(allCss).toContain('--color-primary');
  expect(allCss).toContain('@font-face');
  expect(images.size).toBeGreaterThan(20);
  for (const img of images) {
    const response = await request.get(img.replaceAll('&amp;', '&'));
    expect(response.status(), img).toBe(200);
    expect(response.headers()['content-type'], img).toMatch(/^image\//);
  }
  expect(videos.size).toBeGreaterThan(0);
  for (const vid of videos) {
    const clean = vid.replaceAll('&amp;', '&');
    const fullRes = await request.get(clean);
    expect(fullRes.status(), clean).toBe(200);
    expect(fullRes.headers()['content-type'], clean).toContain('video/mp4');
    const rangeRes = await request.get(clean, { headers: { Range: 'bytes=0-1023' } });
    expect(rangeRes.status(), `${clean} range`).toBe(206);
    expect(rangeRes.headers()['content-type'], clean).toContain('video/mp4');
  }
});

test('404 and inquiry endpoint do not imply success', async ({ request }) => {
  expect((await request.get('/missing-unpublished-page')).status()).toBe(404);
  const statusRes = await request.get('/api/inquiry');
  expect(statusRes.status()).toBe(200);
  expect(await statusRes.json()).toMatchObject({ ok: true, configured: false, channels: [] });
  const response = await request.post('/api/inquiry', { data: { email: 'qa@example.com' } });
  expect(response.status()).toBe(503);
  expect(await response.json()).toMatchObject({ ok: false });
});
