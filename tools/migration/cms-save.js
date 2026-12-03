import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveStatic } from './static-server.js';
import matter from 'gray-matter';

const prefix = (process.env.BASEURL || '').replace(/\/+$/, '');
const server = await serveStatic('_site', prefix || '/');
const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
try {
  const config = (await readFile('public/admin/config.yml', 'utf8'))
    .replace(/backend:\n[\s\S]*?(?=\n##)/, 'backend:\n  name: test-repo\n  login: false\n')
    .replace('publish_mode: editorial_workflow', 'publish_mode: simple');
  const source = await readFile('src/content/pages/home.md', 'utf8');
  const files = {};
  for (const path of ['src/content/pages/home.md', 'src/content/councils/cioc/about.md', 'src/data/resources.json', 'src/data/news.json', 'src/data/councils.json', 'src/data/types.json', 'src/data/focus-areas.json', 'src/data/agencies.json']) {
    files[path] = await readFile(path, 'utf8');
  }
  // Mutate in-memory fixtures only; exercise missing IDs and unknown fields
  // without changing CMS-managed repository content or its schema.
  for (const [key, path] of [['resources', 'src/data/resources.json'], ['news', 'src/data/news.json']]) {
    const fixture = JSON.parse(files[path]);
    fixture.migrationUnknown = { preserved: true };
    fixture[key][0].migrationUnknown = ['preserve', 'order'];
    for (const [index, id] of [[1, undefined], [2, '   ']]) {
      const item = { ...structuredClone(fixture[key][0]), title: `Isolated ${key} new record ${index}`, id };
      if (key === 'news') { item.kind = index === 2 ? 'event' : 'news'; item.slug = 'stale-fixture-slug'; }
      fixture[key].push(item);
    }
    files[path] = JSON.stringify(fixture);
  }
  const context = await browser.newContext();
  await context.route('https://**', (route) => route.abort());
  await context.route('**/admin/config.yml', (route) => route.fulfill({ body: config, contentType: 'text/yaml' }));
  await context.addInitScript(({ files }) => {
    window.repoFiles = {};
    for (const [path, content] of Object.entries(files)) {
      const segments = path.split('/');
      const filename = segments.pop();
      let folder = window.repoFiles;
      for (const segment of segments) folder = folder[segment] ||= {};
      folder[filename] = { path, content };
    }
  }, { files });
  const page = await context.newPage();
  await page.goto(`${server.origin}${prefix}/admin/`);
  await page.getByRole('link', { name: 'Homepage', exact: true }).first().click();
  await page.getByText('Homepage', { exact: true }).last().click();
  const input = page.getByLabel('Hero Heading');
  await input.waitFor({ timeout: 60000 });
  await input.fill('Isolated CMS save verification');
  await page.getByRole('button', { name: 'Publish', exact: true }).click();
  await page.getByText('Publish now', { exact: true }).click();
  await page.waitForFunction(() => window.repoFiles.src.content.pages['home.md'].content.includes('Isolated CMS save verification'));
  const now = await page.evaluate(() => window.repoFiles.src.content.pages['home.md'].content);
  assert.match(now, /Isolated CMS save verification/);
  assert.notEqual(now, source);
  const expected = { ...matter(source).data, heroHeading: 'Isolated CMS save verification' };
  assert.deepEqual(matter(now).data, expected, 'Save must preserve hidden/unknown Homepage fields');
  async function openEntry(collection, entry) {
    await page.goto(`${server.origin}${prefix}/admin/`);
    await page.getByRole('link', { name: collection, exact: true }).first().click();
    await page.getByText(entry, { exact: true }).last().click();
  }
  async function reopenEntry(collection, entry) {
    // Navigate within Decap, not a page reload which reseeds test-repo fixtures.
    await page.getByText('←', { exact: true }).click();
    await page.getByRole('link', { name: collection, exact: true }).first().click();
    await page.getByText(entry, { exact: true }).last().click();
  }
  async function publish(path, marker) {
    await page.getByRole('button', { name: 'Publish', exact: true }).click();
    await page.getByText('Publish now', { exact: true }).click();
    await page.waitForFunction(({ path, marker }) => {
      let file = window.repoFiles;
      for (const segment of path.split('/')) file = file[segment];
      return file.content.includes(marker);
    }, { path, marker });
    return page.evaluate((path) => {
      let file = window.repoFiles;
      for (const segment of path.split('/')) file = file[segment];
      return file.content;
    }, path);
  }
  for (const [collection, key, path] of [['Resources', 'resources', 'src/data/resources.json'], ['News & Events', 'news', 'src/data/news.json']]) {
    await openEntry(collection, collection);
    const before = JSON.parse(files[path]);
    const input = page.getByLabel('Title', { exact: true }).first();
    await input.waitFor({ state: 'attached' });
    // Existing list controls are collapsed; open the first record.
    if (!await input.isVisible()) await page.getByRole('button', { name: 'Expand', exact: true }).first().click();
    const title = `Isolated ${key} title: A & B!`;
    await input.fill(title);
    const saved = JSON.parse(await publish(path, title));
    const expected = structuredClone(before);
    expected[key][0].title = title;
    const generated = [];
    expected[key].forEach((item, index) => {
      if (!String(item.id || '').trim()) {
        const id = saved[key][index].id;
        assert.match(id, new RegExp(`^${item.councilAcronym[0]}-\\d{13}\\d{3}$`));
        generated.push(id);
        item.id = id;
      }
    });
    assert.equal(new Set(generated).size, 2, 'Missing IDs receive distinct values within one save');
    if (key === 'news') expected.news.forEach((item) => {
      item.slug = item.title.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
    });
    assert.deepEqual(saved, expected, `${key} save preserves IDs, order, relations, optional/unknown fields and only applies the expected title/slug changes`);
    // A subsequent save must retain generated IDs, not assign fresh ones.
    await page.getByRole('button', { name: 'Published', exact: true }).waitFor();
    await reopenEntry(collection, collection);
    await input.waitFor({ state: 'attached' });
    if (!await input.isVisible()) await page.getByRole('button', { name: 'Expand', exact: true }).first().click();
    await input.fill(`${title} repeat`);
    const repeated = JSON.parse(await publish(path, `${title} repeat`));
    expected[key][0].title = `${title} repeat`;
    if (key === 'news') expected.news[0].slug = 'isolated-news-title-a-b-repeat';
    assert.deepEqual(repeated, expected, `${key} repeat save retains generated IDs and all other fields`);
  }
  {
    await openEntry('About', 'CIOC About');
    await page.getByLabel('Council Name').waitFor({ timeout: 60000 });
    await page.locator('[contenteditable="true"]').first().waitFor();
    await page.getByRole('button', { name: 'Add Component' }).click();
    await page.getByRole('menu').getByText('USWDS Card Group', { exact: true }).click();
    await page.getByRole('button', { name: 'Add cards', exact: true }).last().click();
    await page.getByLabel('Header', { exact: true }).last().fill('Isolated card UI save');
    await page.getByLabel('Description', { exact: true }).last().fill('Isolated card description');
    await page.getByLabel('Button URL', { exact: false }).last().fill('/resources/');
    await page.getByLabel('Button text', { exact: false }).last().fill('View resources');
    await page.locator('[contenteditable="true"]').last().fill('Isolated expanded card details');
    const saved = await publish('src/content/councils/cioc/about.md', 'Isolated card UI save');
    assert.deepEqual(matter(saved).data, matter(files['src/content/councils/cioc/about.md']).data);
    assert.match(saved, /<!-- uswds-card-group:start -->/);
    assert.match(saved, /<!-- uswds-card-group:end -->/);
    assert.match(saved, /Isolated card description/);
    assert.match(saved, /data-card-accordion-button/);
    assert.match(saved, /Isolated expanded card details/);
    const parser = await context.newPage();
    await parser.setContent('<!doctype html><html><body></body></html>');
    await parser.evaluate(() => {
      window.components = {};
      window.CMS = { registerEditorComponent(component) { window.components[component.id] = component; } };
    });
    for (const filename of ['editor-component-utils.js', 'uswds-card-group.js']) {
      await parser.addScriptTag({ content: await readFile(`public/admin/${filename}`, 'utf8') });
    }
    const parsed = await parser.evaluate(({ before, after }) => {
      const component = window.components['uswds-card-group'];
      const parse = (source) => (source.match(/<!--\s*uswds-card-group:start\s*-->[\s\S]*?<!--\s*uswds-card-group:end\s*-->/g) || []).map((block) => component.fromBlock(block.match(component.pattern)));
      return { before: parse(before), after: parse(after) };
    }, { before: files['src/content/councils/cioc/about.md'], after: saved });
    assert.deepEqual(parsed.after.slice(0, parsed.before.length), parsed.before, 'Adding a card leaves all existing card fields and order intact');
    assert.equal(parsed.after.length, parsed.before.length + 1);
    assert.deepEqual(parsed.after.at(-1).cards[0], { header: 'Isolated card UI save', image: '', imageAlt: '', description: 'Isolated card description', fullContent: 'Isolated expanded card details', buttonUrl: '', buttonText: 'View resources' });
    await page.getByRole('button', { name: 'Published', exact: true }).waitFor();
    await reopenEntry('About', 'CIOC About');
    const header = page.getByLabel('Header', { exact: true }).first();
    await header.waitFor({ state: 'attached' });
    for (let attempt = 0; attempt < 10 && !await header.isVisible(); attempt++) {
      await page.getByRole('button', { name: 'Expand', exact: true }).first().click();
    }
    await header.fill('Isolated existing card edit');
    const edited = await publish('src/content/councils/cioc/about.md', 'Isolated existing card edit');
    const editedGroups = await parser.evaluate((source) => {
      const component = window.components['uswds-card-group'];
      return (source.match(/<!--\s*uswds-card-group:start\s*-->[\s\S]*?<!--\s*uswds-card-group:end\s*-->/g) || []).map((block) => component.fromBlock(block.match(component.pattern)));
    }, edited);
    parsed.after[0].cards[0].header = 'Isolated existing card edit';
    assert.deepEqual(editedGroups, parsed.after, 'Editing an existing card preserves every other card field, expanded content and group order');
    assert.deepEqual(matter(edited).data, matter(files['src/content/councils/cioc/about.md']).data);
    await parser.close();
  }
  await context.close();
  await mkdir('.migration', { recursive: true, mode: 0o700 });
  await writeFile(`.migration/cms-save-${prefix ? 'prefix' : 'root'}.json`, JSON.stringify({
    browser: browser.version(), prefix: prefix || '/', backend: 'test-repo', writes: 'in-memory only',
    passed: ['homepage-hidden-fields', 'resource-save', 'news-save', 'news-event-slugs', 'unique-missing-ids', 'repeat-save-id-stability', 'dataset-order-relations-unknown-fields', 'card-widget-insertion-full-content', 'existing-card-edit-field-order-preservation'],
    notVerified: ['production-oauth', 'filesystem-proxy', 'media-upload', 'editorial-workflow'],
  }, null, 2) + '\n', { mode: 0o600 });
  console.log('Installed Decap isolated UI saves passed: Homepage hidden fields; resource/news edits, title-derived slugs, unique missing IDs, repeat-save stability, list order, relations and unknown fields; card-widget insertion and existing card preservation. All writes stayed in memory; production OAuth/publishing and filesystem-proxy acceptance remain separate.');
} finally { await browser.close(); await server.close(); }
