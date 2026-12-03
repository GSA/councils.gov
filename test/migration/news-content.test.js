import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

test('accepted CDOC executive committee article generates its page and news listing entry', async () => {
  const id = 'CDOC-1795540056652001';
  const slug = 'chief-data-officers-council-welcomes-two-new-members-to-its-executive-committee';
  const title = 'Chief Data Officers Council Welcomes Two New Members to Its Executive Committee';
  const href = `/news-events/news/${slug}/`;
  const { news } = JSON.parse(await readFile('src/data/news.json', 'utf8'));
  const matches = news.filter((item) => item.id === id);
  assert.equal(matches.length, 1, 'accepted article must occur exactly once');
  const [article] = matches;
  assert.equal(article.slug, slug);
  assert.equal(article.title, title);
  assert.equal(article.date, '2026-11-24');
  assert.equal(article.kind, 'news');

  // Build into a fresh directory so stale _site output cannot mask a regression.
  const output = await mkdtemp(path.join(tmpdir(), 'councils-news-test-'));
  try {
    const build = spawnSync(process.execPath, [
      'node_modules/@11ty/eleventy/cmd.cjs', '--config=eleventy.config.js', `--output=${output}`,
    ], { encoding: 'utf8', env: { ...process.env, BASEURL: '', TZ: 'UTC' }, timeout: 120_000 });
    assert.equal(build.status, 0, `Eleventy build failed: ${build.error || ''}\n${build.stdout}\n${build.stderr}`);

    const page = await readFile(path.join(output, href, 'index.html'), 'utf8');
    assert.ok(page.includes(`<h1>${title}</h1>`));
    assert.match(page, /<time datetime="2026-11-24">November 24, 2026<\/time>/);
    assert.match(page, /Welcoming Dr\. Stuart Levenbach/);
    assert.match(page, /Welcoming Thomas Flagg/);

    const listing = await readFile(path.join(output, 'news-events/index.html'), 'utf8');
    assert.ok(listing.includes(`href="${href}">${title}</a>`));
    assert.match(listing, /<time datetime="2026-11-24">November 24, 2026<\/time>/);
    const data = listing.match(/<script type="application\/json" data-listing-data>([\s\S]*?)<\/script>/);
    assert.ok(data, 'news listing must include client-side listing data');
    const entries = JSON.parse(data[1]).filter((item) => item.id === id);
    assert.equal(entries.length, 1);
    assert.equal(entries[0].href, href);
    // Every authored field must also survive into the listing data.
    for (const [key, value] of Object.entries(article)) assert.deepEqual(entries[0][key], value);
  } finally {
    await rm(output, { recursive: true, force: true });
  }
});
