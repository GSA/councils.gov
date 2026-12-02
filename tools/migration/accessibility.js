import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveStatic } from './static-server.js';

const mode = process.argv[2] || 'root';
const framework = process.env.CAPTURE_FRAMEWORK || 'eleventy';
const mount = mode === 'prefix' ? '/migration-preview' : '';
const server = await serveStatic(framework === 'astro' ? `.migration/astro-${mode}` : '_site', mount || '/');
const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
const axe = await readFile('node_modules/axe-core/axe.min.js', 'utf8');
const records = [];
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await context.route('https://**', (route) => route.fulfill({ body: '', contentType: 'application/javascript' }));
  const page = await context.newPage();
  for (const url of ['/', '/cioc/', '/coffa/members-leaders/', '/resources/', '/news-events/', '/search/']) {
    await page.goto(`${server.origin}${mount}${url}`);
    if (['/resources/', '/news-events/'].includes(url)) await page.locator('.filter-sidebar').waitFor();
    await page.addScriptTag({ content: axe });
    const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } })).violations.map((violation) => ({ id: violation.id, impact: violation.impact, nodes: violation.nodes.map((node) => ({ target: node.target, failureSummary: node.failureSummary })) })));
    await page.keyboard.press('Tab');
    const firstFocus = await page.evaluate(() => ({ tag: document.activeElement.tagName, text: document.activeElement.textContent.trim(), outline: getComputedStyle(document.activeElement).outlineStyle }));
    records.push({ url, violations, firstFocus });
  }
  await writeFile(`.migration/${framework}-${mode}-accessibility.json`, JSON.stringify({ automatedOnly: true, records }, null, 2), { mode: 0o600 });
  console.log(records.map((record) => ({ url: record.url, violations: record.violations.map((violation) => `${violation.id}:${violation.nodes.length}`), firstFocus: record.firstFocus })));
} finally { await browser.close(); await server.close(); }
