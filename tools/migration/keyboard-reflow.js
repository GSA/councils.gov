import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serveStatic } from './static-server.js';

const prefix = (process.env.BASEURL || '').replace(/\/+$/, '');
const server = await serveStatic('_site', prefix || '/');
const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
try {
  const context = await browser.newContext({ viewport: { width: 320, height: 900 }, reducedMotion: 'reduce' });
  await context.route('https://**', (route) => route.fulfill({ body: '', contentType: 'application/javascript' }));
  const page = await context.newPage();
  for (const url of ['/', '/cioc/', '/resources/', '/news-events/', '/search/']) {
    await page.goto(`${server.origin}${prefix}${url}`);
    if (url === '/resources/' || url === '/news-events/') await page.locator('.filter-sidebar').waitFor();
    await page.keyboard.press('Tab');
    assert.match(await page.locator(':focus').textContent(), /Skip to main content/);
    assert.notEqual(await page.locator(':focus').evaluate((node) => getComputedStyle(node).outlineStyle), 'none');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'main-content');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 1, `Horizontal overflow at 320px: ${url} (${overflow}px)`);
  }
  await page.goto(`${server.origin}${prefix}/`);
  const menu = page.getByRole('button', { name: 'Menu', exact: true });
  await menu.focus();
  await page.keyboard.press('Enter');
  await page.locator('.usa-nav.is-visible').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.usa-nav.is-visible').count(), 0);
  await page.goto(`${server.origin}${prefix}/cioc/`);
  const card = page.locator('[data-card-accordion-button]').first();
  await card.focus();
  await page.keyboard.press('Enter');
  assert.equal(await card.getAttribute('aria-expanded'), 'true');
  assert.equal(await page.locator(`[id="${await card.getAttribute('aria-controls')}"]`).isVisible(), true);
  await page.keyboard.press('Enter');
  assert.equal(await card.getAttribute('aria-expanded'), 'false');
  console.log('Keyboard/reflow checks pass: 320px no horizontal overflow on 5 routes, visible skip-link activation, mobile-menu Enter/Escape, card Enter toggle, reduced-motion context.');
  console.log('This is not full accessibility, human screen-reader, or browser-zoom acceptance.');
} finally { await browser.close(); await server.close(); }
