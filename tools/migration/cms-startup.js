import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serveStatic } from './static-server.js';

const prefix = (process.env.BASEURL || '').replace(/\/+$/, '');
const server = await serveStatic('_site', prefix || '/');
const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
try {
  const context = await browser.newContext();
  // Exercise installed Decap startup, but never authenticate or contact a
  // production backend. Config is read locally and remains unchanged.
  await context.route('https://**', (route) => route.fulfill({ body: '', contentType: 'text/plain' }));
  await context.addInitScript(() => {
    window.startupEvidence = { calls: [], components: {}, initialized: false };
    Object.defineProperty(window, 'CMS', {
      configurable: true,
      get() { return this.__testCMS; },
      set(cms) {
        this.__testCMS = new Proxy(cms, {
          get(target, property) {
            const method = target[property];
            if (property === 'registerEditorComponent') return (...args) => {
              window.startupEvidence.components[args[0].id] = args[0];
              window.startupEvidence.calls.push(args[0].id);
              return method(...args);
            };
            return method;
          },
        });
      },
    });
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.name));
  await page.goto(`${server.origin}${prefix}/admin/`);
  await page.getByRole('button', { name: /Login with GitHub/i }).waitFor({ timeout: 60000 });
  const evidence = await page.evaluate(() => {
    const card = window.startupEvidence.components['uswds-card-group'];
    return { calls: window.startupEvidence.calls, cardFields: card?.fields[0].fields.map((field) => field.name), serialization: card?.toBlock({ cards: [{ header: 'Example', description: 'Summary' }] }).startsWith('<!-- uswds-card-group:start -->') };
  });
  assert.deepEqual(evidence.calls, ['image', 'uswds-card-group']);
  assert.deepEqual(evidence.cardFields, ['header', 'image', 'imageAlt', 'description', 'fullContent', 'buttonUrl', 'buttonText']);
  assert.equal(evidence.serialization, true);
  assert.deepEqual(errors, []);
  console.log('Installed Decap startup passed: local config loads, GitHub login renders without authentication, site image/card registration completes with legacy fields and markers. No publishing performed.');
} finally { await browser.close(); await server.close(); }
