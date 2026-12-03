import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, symlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';
import { serveStatic } from './static-server.js';

// All fixture mutations are outside the repository. Do not copy .env or use a
// production backend. Symlink installed dependencies, not authored content.
const root = process.cwd();
const fixture = await mkdtemp('/private/var/folders/14/ggn3rkl138ldq3618l5gv_900000gn/T/opencode/councils-fixtures-');
for (const name of ['src', 'public', 'eleventy.config.js', 'package.json', 'js']) await cp(name, path.join(fixture, name), { recursive: true });
await symlink(path.join(root, 'node_modules'), path.join(fixture, 'node_modules'));
const news = Array.from({ length: 25 }, (_, index) => ({
  id: `FIXTURE-${index}`, kind: index === 0 ? 'event' : 'news', slug: `fixture-${index}`,
  title: `Fixture ${index}`, date: index === 24 ? '' : '2026-06-01',
  councilAcronym: ['CIOC'], description: 'Fixture description',
  body: 'Authored literal {{ untouched }} and {% include "not-executed" %}.',
  summaryBox: { heading: 'Event details', items: [{ label: 'Location', value: 'Fixture room' }] },
  thumbnail: '', author: '', tags: [], unknownField: 'preserve me',
}));
await writeFile(path.join(fixture, 'src/data/news.json'), JSON.stringify({ news }));
await writeFile(path.join(fixture, 'src/data/resources.json'), JSON.stringify({ resources: [
  { title: 'Missing date', councilAcronym: ['CIOC'], link: 'https://example.org', description: 'Fixture' },
  { title: 'Malformed optional values', date: 'not-a-date', councilAcronym: null, type: null, focusArea: null, link: 'javascript:alert(1)', description: null },
] }));
const environment = { ...process.env, BASEURL: '', PUBLIC_SEARCH_ACCESS_KEY: '' };
const build = spawnSync(process.execPath, [path.join(root, 'node_modules/@11ty/eleventy/cmd.cjs'), '--config=eleventy.config.js'], { cwd: fixture, env: environment, encoding: 'utf8' });
await writeFile(path.join(fixture, 'build.log'), `${build.stdout}\n${build.stderr}`);
assert.equal(build.status, 0, `Fixture build failed; private log: ${fixture}/build.log`);
await mkdir(path.join(fixture, '_site/assets'), { recursive: true });
await cp('_site/assets', path.join(fixture, '_site/assets'), { recursive: true });
const server = await serveStatic(path.join(fixture, '_site'));
const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
try {
  const context = await browser.newContext();
  await context.route('https://**', (route) => route.fulfill({ body: '', contentType: 'application/javascript' }));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.name));
  await page.goto(`${server.origin}/news-events/`);
  await page.locator('.filter-sidebar').waitFor();
  assert.equal(await page.locator('[data-result-index]:visible').count(), 10);
  await page.getByRole('button', { name: 'Page 2', exact: true }).click();
  assert.match(await page.locator('[data-results-status]').textContent(), /Showing 11 to 20 of 25/);
  await page.getByRole('button', { name: 'Last page, page 3', exact: true }).click();
  assert.equal(await page.locator('[data-result-index]:visible').count(), 5);
  await page.goto(`${server.origin}/news-events/events/fixture-0/`);
  await page.getByRole('heading', { name: 'Event details' }).waitFor();
  assert.match(await page.locator('.event-body-block').textContent(), /{{ untouched }}/);
  assert.match(await page.locator('.event-body-block').textContent(), /{% include/);
  assert.equal(await page.locator('.related-links-sidebar .usa-collection__item').count(), 5);
  assert.equal(await page.locator('.news-item-thumbnail').count(), 0);
  await page.goto(`${server.origin}/resources/`);
  await page.locator('.filter-sidebar').waitFor();
  assert.equal(await page.locator('[data-result-index]:visible').count(), 2);
  assert.equal(await page.locator('a[href^="javascript:"]').count(), 0);
  await writeFile(path.join(fixture, 'src/data/resources.json'), JSON.stringify({ resources: [] }));
  const emptyBuild = spawnSync(process.execPath, [path.join(root, 'node_modules/@11ty/eleventy/cmd.cjs'), '--config=eleventy.config.js'], { cwd: fixture, env: environment, encoding: 'utf8' });
  assert.equal(emptyBuild.status, 0);
  await page.goto(`${server.origin}/resources/`);
  await page.locator('[data-empty-results]').waitFor({ state: 'visible' });
  assert.equal(await page.locator('[data-result-index]:visible').count(), 0);
  assert.equal(await page.locator('[data-pagination]').isVisible(), false);
  assert.deepEqual(errors, []);
  console.log('Isolated rendered fixtures passed: 25 news items across 3 pages, event summary/related links/literal Liquid, empty thumbnail, malformed optional resources, unsafe URL rejection, and empty results.');
} finally { await browser.close(); await server.close(); }
