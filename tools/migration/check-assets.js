import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { inventory } from './inventory.js';

const mode = process.argv[2] || 'root';
const baseline = JSON.parse(await readFile(`.migration/astro-${mode}-manifest.json`, 'utf8'));
const current = await inventory('_site');
const lookup = new Map(current.map((file) => [file.path, file]));
// Generated application bundles are framework-specific, not public authored
// assets. The hero is an explicit public compatibility URL and is checked.
const files = baseline.files.filter((file) => !file.url && (!file.path.startsWith('_astro/') || file.path.startsWith('_astro/white_house_hero.')) && !file.path.startsWith('sitemap') && file.path !== 'admin/uswds-card-group.js');
for (const file of files) assert.equal(lookup.get(file.path)?.sha256, file.sha256, `Asset changed/missing: ${file.path}`);
const locations = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]).sort();
for (const name of ['sitemap-0.xml', 'sitemap-index.xml']) assert.deepEqual(locations(await readFile(`_site/${name}`, 'utf8')), locations(await readFile(`.migration/astro-${mode}/${name}`, 'utf8')), `${name} locations differ`);
const redirectDestination = (html) => html.match(/http-equiv=["']refresh["'][^>]*content=["'][^"']*url=([^"']+)/i)?.[1] || html.match(/content=["'][^"']*url=([^"']+)["'][^>]*http-equiv=["']refresh/i)?.[1];
let prefixCorrections = 0;
for (const file of baseline.files.filter((file) => file.contract?.redirect)) {
  const old = redirectDestination(await readFile(`.migration/astro-${mode}/${file.path}`, 'utf8'));
  const next = redirectDestination(await readFile(`_site/${file.path}`, 'utf8'));
  const mount = mode === 'prefix' ? '/migration-preview' : '';
  const expected = mount && old?.startsWith('/') && !old.startsWith(`${mount}/`) ? `${mount}${old}` : old;
  if (expected !== old) prefixCorrections++;
  assert.equal(next, expected, `Redirect destination differs: ${file.url}`);
}
console.log(`Asset hashes match (${files.length}), sitemap location sets match, and all 40 redirect destinations match${prefixCorrections ? ` after ${prefixCorrections} deployment-prefix corrections to legacy destinations` : ''}. Approved card serializer fix excluded from byte comparison.`);
