import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const mode = process.argv[2] || 'root';
const label = process.argv[3] || `eleventy-${mode}`;
// Recapture the immutable Astro snapshot when the installed browser updates;
// keep the original capture intact and require matching browser versions.
const baselineLabel = process.argv[4] || `astro-${mode}`;
const baseline = JSON.parse(await readFile(`.migration/${baselineLabel}-browser.json`, 'utf8'));
const replacement = JSON.parse(await readFile(`.migration/${label}-browser.json`, 'utf8'));
if (baseline.browser !== replacement.browser) throw new Error('Screenshot comparison requires the same browser version');
const comparisons = [];
for (const record of replacement.records.filter((record) => record.url !== '/admin/')) {
  const original = baseline.records.find((other) => other.url === record.url && other.width === record.width);
  const stem = `${record.url === '/' ? 'home' : record.url.replace(/^\//, '').replace(/\/$/, '').replaceAll('/', '--')}--${record.width}`;
  for (const state of record.states.filter((state) => original.states.includes(state))) {
    const left = await sharp(await readFile(`.migration/${baselineLabel}-screenshots/${stem}--${state}.png`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const right = await sharp(await readFile(`.migration/${label}-screenshots/${stem}--${state}.png`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const result = { url: record.url, width: record.width, state, beforeHeight: left.info.height, afterHeight: right.info.height, changedPixelFraction: null };
    if (left.info.width === right.info.width && left.info.height === right.info.height) {
      let changed = 0;
      for (let pixel = 0; pixel < left.data.length; pixel += 4) {
        if ([0, 1, 2].some((channel) => Math.abs(left.data[pixel + channel] - right.data[pixel + channel]) > 8)) changed++;
      }
      result.changedPixelFraction = changed / (left.info.width * left.info.height);
    }
    comparisons.push(result);
  }
}
await writeFile(`.migration/${label}-pixel-comparison.json`, JSON.stringify({ baselineLabel, replacementLabel: label, browser: baseline.browser, channelTolerance: 8, comparisons }, null, 2), { mode: 0o600 });
const changed = comparisons.filter((comparison) => comparison.changedPixelFraction === null || comparison.changedPixelFraction > 0.001);
console.log(`Compared ${comparisons.length} screenshots; ${changed.length} require review (>0.1% changed pixels or height mismatch).`);
console.log(changed.slice(0, 12));
