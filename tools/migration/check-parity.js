import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { inventory } from './inventory.js';

const mode = process.argv[2] || 'root';
const baseline = JSON.parse(await readFile(`.migration/astro-${mode}-manifest.json`, 'utf8'));
const current = await inventory('_site');
const routes = (files) => files.filter((file) => file.url).map((file) => file.url).sort();
assert.deepEqual(routes(current), routes(baseline.files), 'HTML route set must match');
const normalize = (headings) => headings.map((heading) => ({ ...heading, text: heading.text.trim().replace(/&quot;|&#34;/g, '"').replace(/&amp;/g, '&') }));
const differences = [];
for (const original of baseline.files.filter((file) => file.url && !file.contract.redirect)) {
  const replacement = current.find((file) => file.url === original.url);
  if (original.contract.title !== replacement.contract.title) differences.push({ url: original.url, kind: 'title' });
  if (!['/resources/', '/news-events/'].includes(original.url) && JSON.stringify(normalize(original.contract.headings)) !== JSON.stringify(normalize(replacement.contract.headings))) differences.push({ url: original.url, kind: 'headings' });
  for (const meta of original.contract.metadata) {
    const replacementMeta = replacement.contract.metadata.find((entry) => meta.name ? entry.name === meta.name : entry.rel === meta.rel);
    const normalizeEntity = (value) => String(value ?? '').replace(/&quot;|&#34;/g, '"').replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'");
    if (!replacementMeta || normalizeEntity(meta.content ?? meta.href) !== normalizeEntity(replacementMeta.content ?? replacementMeta.href)) differences.push({ url: original.url, kind: meta.name || meta.rel });
  }
}
await writeFile(`.migration/eleventy-${mode}-contract-check.json`, JSON.stringify({ routeCount: routes(current).length, differences }, null, 2), { mode: 0o600 });
console.log(`HTML routes match (${routes(current).length}); ${differences.length} title/heading/metadata differences. Listing headings require browser comparison.`);
if (differences.length) process.exitCode = 1;
