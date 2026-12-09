import { test, expect } from '@playwright/test';
import { pages } from '../src/data/pages';
import { products } from '../src/data/catalog';

test('navigation, mega menu, mobile drawer and search work cleanly', async ({ page, isMobile, viewport }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');

  if (isMobile || (viewport?.width || 0) <= 991) {
    await page.getByRole('button', { name: 'Open menu', exact: true }).click();
  }
  await page.getByRole('button', { name: 'Expand Products', exact: true }).click();
  await expect(
    page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Gas Boiler Thermostats', exact: true }),
  ).toBeVisible();

  await page.goto('/');
  await page.getByRole('button', { name: 'Open search', exact: true }).click();
  await page.getByLabel('Search Heatnexis').fill('boiler');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page).toHaveURL(/search\?q=boiler/);
  await expect(page.locator('.search-results li').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('homepage category tabs, catalog filters and product detail gallery/tabs work', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Electric Floor', exact: true }).click();
  await expect(page.locator('.iproducts-showcase-card').first()).toContainText('Electric');

  await page.goto('/products');
  await page.getByRole('button', { name: 'Gas Boiler Thermostats', exact: true }).click();
  await expect(page.locator('.product-card')).toHaveCount(4);
  await page.getByLabel('Search products', { exact: true }).fill('no-such-product');
  await expect(page.getByText('No products match your search.', { exact: false })).toBeVisible();

  await page.goto(`/products/${products[0].category}/${products[0].slug}`);
  await page.getByRole('tab', { name: 'Specifications', exact: true }).click();
  await expect(page.getByRole('table')).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.locator('.gallery-main')).toContainText('REAR VIEW');
  await page.getByRole('button', { name: 'Enlarge product image' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
});

test('FAQ accordion, downloads filter and truthful inquiry validation', async ({ page }) => {
  await page.goto('/support/faqs');
  const faq = page.locator('details').first();
  await faq.locator('summary').click();
  await expect(faq).toHaveAttribute('open', '');

  await page.goto('/support/downloads');
  await page.locator('#dl-type').selectOption('Datasheet');
  await expect(page.locator('.download-row')).toHaveCount(2);

  await page.goto('/contact');
  await page.getByRole('button', { name: 'Prepare Inquiry' }).click();
  expect(await page.locator('input[name=company]').evaluate((e: HTMLInputElement) => e.validity.valueMissing)).toBe(true);

  await page.getByLabel('Company *', { exact: true }).fill('Test HVAC GmbH');
  await page.getByLabel('Name *', { exact: true }).fill('QA Contact');
  await page.getByLabel('Business email *').fill('qa@example.com');
  await page.getByLabel('Country / Market *').fill('Germany');
  await page.getByLabel('Project requirements *').fill('Testing a gas boiler OEM thermostat project inquiry.');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Prepare Inquiry' }).click();
  await expect(page.getByRole('status')).toContainText('It has not been sent');
  await expect(page.getByRole('link', { name: 'Send Draft via WhatsApp' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open in Email Client' })).toBeVisible();
});

test('configured live inquiry UI confirms delivery and falls back truthfully on upstream failure', async ({ page }) => {
  let postedBody: Record<string, unknown> | null = null;
  let postMode: 'success' | 'fail502' = 'success';

  await page.route('**/api/inquiry', async (route) => {
    const method = route.request().method();
    if (method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, configured: true, channels: ['email', 'feishu'] }),
      });
      return;
    }

    postedBody = route.request().postDataJSON() as Record<string, unknown>;
    if (postMode === 'success') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          configured: true,
          referenceId: 'HN-RFQ-20261209-ABCD',
          deliveredChannels: ['email', 'feishu'],
          failedChannels: [],
          message: 'Your B2B inquiry has been received by the Heatnexis desk.',
        }),
      });
    } else {
      await route.fulfill({
        status: 502,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: false,
          configured: true,
          deliveredChannels: [],
          failedChannels: [{ channel: 'feishu', reason: 'HTTP 500' }],
          error:
            'Live inquiry delivery failed temporarily. Your inquiry has not been sent; please use the local draft or WhatsApp/Email handoff below.',
        }),
      });
    }
  });

  await page.goto('/contact');
  await expect(page.getByRole('button', { name: 'Send B2B Inquiry' })).toBeVisible();

  await page.getByLabel('Company *', { exact: true }).fill('Nordic Klima GmbH');
  await page.getByLabel('Name *', { exact: true }).fill('Lukas Meyer');
  await page.getByLabel('Business email *').fill('lukas@nordicklima.de');
  await page.getByLabel('Country / Market *').fill('Germany');
  await page.getByLabel('Project requirements *').fill('Interested in 300 pcs WiFi underfloor thermostats with EU 86mm OEM box.');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Send B2B Inquiry' }).click();

  await expect(page.getByRole('status')).toContainText('HN-RFQ-20261209-ABCD');
  await expect(page.getByRole('status')).toContainText('Email Desk');
  await expect(page.getByRole('status')).toContainText('Feishu Bot');
  await expect(page.getByRole('button', { name: 'Download Receipt (.txt)' })).toBeVisible();
  expect(postedBody).toMatchObject({
    company: 'Nordic Klima GmbH',
    name: 'Lukas Meyer',
    email: 'lukas@nordicklima.de',
    market: 'Germany',
    website: '',
  });

  postMode = 'fail502';
  await page.getByLabel('Company *', { exact: true }).fill('Nordic Klima GmbH');
  await page.getByLabel('Name *', { exact: true }).fill('Lukas Meyer');
  await page.getByLabel('Business email *').fill('lukas@nordicklima.de');
  await page.getByLabel('Country / Market *').fill('Germany');
  await page.getByLabel('Project requirements *').fill('Retrying inquiry delivery to verify fallback draft behavior.');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Send B2B Inquiry' }).click();

  await expect(page.getByRole('status')).toContainText('has not been sent');
  await expect(page.getByRole('link', { name: 'Send Draft via WhatsApp' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open in Email Client' })).toBeVisible();
});

test('B2B multi-model RFQ shortlist, side-by-side comparison matrix and parametric filters work', async ({ page }) => {
  await page.goto('/products');
  await page.getByRole('button', { name: 'Rotary Dial', exact: true }).click();
  await expect(page.locator('.product-card').first()).toContainText('HN-GB-CONCEPT-02');
  await page.getByRole('button', { name: 'All Interfaces', exact: true }).click();

  const cards = page.locator('.product-card');
  await cards.nth(0).getByRole('button', { name: /Compare / }).click();
  await cards.nth(1).getByRole('button', { name: /Compare / }).click();
  await cards.nth(0).getByRole('button', { name: /RFQ shortlist/ }).click();

  const bar = page.getByRole('complementary', { name: 'B2B RFQ shortlist and model comparison' });
  await expect(bar).toBeVisible();
  await bar.getByRole('button', { name: /Compare \(2\)/ }).click();

  const dialog = page.getByRole('dialog', { name: 'Side-by-side thermostat model comparison' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Highlight Differences' }).click();
  await dialog.getByRole('button', { name: /Inquire All/ }).click();

  await expect(page).toHaveURL(/\/contact#inquiry/);
  await expect(page.locator('.inquiry-shortlist-chip')).toHaveCount(2);
});

test('protocol filter, product utility actions, adaptive logo and /about stats layout work', async ({ page, viewport }) => {
  await page.goto('/');
  const width = viewport?.width || 1440;
  if (width >= 992) {
    const desktopLogo = page.locator('header .brand-logo-dark-bg');
    await expect(desktopLogo).toBeVisible();
    await expect(desktopLogo).toHaveAttribute('src', /heatnexis-logo-light\.png$/);
    expect(await desktopLogo.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  } else {
    const mobileLogo = page.locator('header .brand-logo-light-bg');
    await expect(mobileLogo).toBeVisible();
    await expect(mobileLogo).toHaveAttribute('src', /heatnexis-logo\.png$/);
    expect(await mobileLogo.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  }

  await page.goto('/products');
  await page.getByRole('button', { name: 'RF Wireless', exact: true }).click();
  await expect(page.locator('.product-card')).toHaveCount(3);
  await page.getByRole('button', { name: 'Modbus / BMS', exact: true }).click();
  await expect(page.locator('.product-card')).toHaveCount(2);
  await page.getByRole('button', { name: 'Zigbee / Hub', exact: true }).click();
  await expect(page.locator('.product-card')).toHaveCount(4);
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.locator('.product-card')).toHaveCount(20);

  await page.goto(`/products/${products[0].category}/${products[0].slug}`);
  await expect(page.getByRole('button', { name: 'Copy Model Link', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Print / Save Spec PDF', exact: true })).toBeVisible();
  const thumbImgs = page.locator('.thumbnails button img');
  await expect(thumbImgs).toHaveCount(4);
  await expect
    .poll(async () =>
      thumbImgs.evaluateAll((imgs) => imgs.every((img) => img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0)),
    )
    .toBe(true);

  await page.goto('/about');
  const statsBar = page.locator('.about-inline-stats');
  await expect(statsBar).toBeVisible();
  const statsBounds = await statsBar.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, innerWidth: window.innerWidth };
  });
  expect(statsBounds.left).toBeGreaterThanOrEqual(0);
  expect(statsBounds.right).toBeLessThanOrEqual(statsBounds.innerWidth + 1);
});

test('typography floor (>=16px body, >=12px visible text) and full-page images load cleanly', async ({ page }) => {
  const typeRoutes = [
    '/',
    '/products',
    `/products/${products[0].category}/${products[0].slug}`,
    '/odm',
    '/about',
    '/contact',
  ];

  for (const route of typeRoutes) {
    await page.goto(route);
    const bodyFontSize = await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
    expect(bodyFontSize, `${route} body fontSize`).toBeGreaterThanOrEqual(16);

    const tinyTexts = await page.evaluate(() => {
      const violations: string[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      while ((node = walker.nextNode())) {
        if (!node.textContent || !node.textContent.trim()) continue;
        const el = node.parentElement;
        if (!el || el.closest('.sr-only') || el.closest('svg') || el.closest('script, style, noscript')) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;
        const style = getComputedStyle(el);
        if (style.visibility === 'hidden' || style.display === 'none') continue;
        const fs = parseFloat(style.fontSize);
        if (fs < 11.9) {
          violations.push(`${fs}px: ${el.tagName}.${el.className} (${node.textContent.trim().slice(0, 30)})`);
        }
      }
      return violations;
    });
    expect(tinyTexts, `Sub-12px visible text on ${route}`).toEqual([]);
  }

  const imageRoutes = [
    '/',
    '/products',
    '/odm',
    '/solutions',
    '/blog',
    '/about',
    '/about/join-us',
    '/support/videos',
    '/contact',
  ];

  for (const route of imageRoutes) {
    await page.goto(route);
    await expect
      .poll(
        async () =>
          page.locator('img').evaluateAll((imgs) => {
            const visible = imgs.filter((i): i is HTMLImageElement => {
              if (!(i instanceof HTMLImageElement)) return false;
              const rect = i.getBoundingClientRect();
              return rect.width > 0 && rect.height > 0;
            });
            return visible
              .filter((i) => !(i.complete && i.naturalWidth > 0))
              .map((i) => i.getAttribute('src') || 'unknown');
          }),
        { timeout: 10000, message: `Unloaded images on ${route}` },
      )
      .toEqual([]);
  }
});

test('background videos render across home hero, factory band and inner banners with pause toggle', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.home-banner .bg-video-el')).toHaveAttribute('src', /\/videos\/bg\/.*\.mp4/);
  await expect(page.locator('.iaboutus-bg .bg-video-el')).toHaveAttribute('src', '/videos/bg/factory-smt.mp4');

  const pauseBtn = page.getByRole('button', { name: 'Pause background video', exact: true });
  await pauseBtn.click();
  await expect(page.getByRole('button', { name: 'Play background video', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(
    await page.locator('.home-banner .bg-video-el').evaluate((v: HTMLVideoElement) => v.paused),
  ).toBe(true);

  await page.goto('/tailor-made-solution');
  await expect(page.locator('.detail-banner .bg-video-el')).toHaveAttribute('src', '/videos/bg/engineering-pcb.mp4');
});

test('keyboard menu closes while its trigger remains focused', async ({ page, viewport }) => {
  await page.goto('/');
  if ((viewport?.width || 0) <= 991) {
    await page.getByRole('button', { name: 'Open menu', exact: true }).click();
  }
  const trigger = page.getByRole('button', { name: 'Expand Products', exact: true });
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  const submenu = page.locator(`#${await trigger.getAttribute('aria-controls')}`);
  await expect(submenu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(submenu).toBeHidden();

  await page.getByRole('button', { name: 'Open search', exact: true }).click();
  await expect(page.getByLabel('Search Heatnexis')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Open search', exact: true })).toBeFocused();
});

test('product preview traps focus and restores trigger on close', async ({ page }) => {
  const product = products[0];
  await page.goto(`/products/${product.category}/${product.slug}`);
  const trigger = page.getByRole('button', { name: 'Enlarge product image' });
  await trigger.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((el) => el.matches(':modal'))).toBe(true);
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Tab');
    expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('all routes have zero horizontal overflow, zero broken images and zero runtime errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const p of pages) {
    await page.goto(p.path);
    await expect(page.locator('h1'), p.path).toHaveCount(1);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      `Horizontal overflow on ${p.path}`,
    ).toBeTruthy();
    expect(
      await page.locator('img').evaluateAll((imgs) =>
        imgs
          .filter((i): i is HTMLImageElement => {
            if (!(i instanceof HTMLImageElement)) return false;
            const rect = i.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && rect.top < window.innerHeight * 1.2;
          })
          .every((i) => i.complete && i.naturalWidth > 0),
      ),
      `Broken visible image on ${p.path}`,
    ).toBeTruthy();
  }
  expect(errors).toEqual([]);
});
