import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

// Compare an explicitly supplied clean-install candidate with the currently
// installed version, before replacing it. No authored media is rewritten.
const require = createRequire(import.meta.url);
const before = require('sharp');
const afterPath = path.resolve(process.argv[2], 'node_modules/sharp');
const hash = (buffer) => createHash('sha256').update(buffer).digest('hex');
const hero = await readFile('src/assets/img/white_house_hero.webp');
const pixels = Buffer.from(Array.from({ length: 32 * 24 * 3 }, (_, index) => (index * 17) % 256));
const fixtures = [['hero', hero]];
for (const format of ['png', 'jpeg', 'webp', 'avif']) {
  fixtures.push([format, await before(pixels, { raw: { width: 32, height: 24, channels: 3 } }).toFormat(format).toBuffer()]);
}
fixtures.push(['svg', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="24"><rect width="32" height="24" fill="#13579b"/></svg>')]);
const results = [];
let afterVersions;
for (const [name, input] of fixtures) {
  const transforms = name === 'hero'
    ? [['root', (image) => image.resize({ width: 1920 }).webp()], ['prefix', (image) => image.rotate().resize({ width: 1920, withoutEnlargement: true }).webp()]]
    : [['thumbnail', (image) => image.rotate().resize({ width: 16, withoutEnlargement: true }).webp()]];
  for (const [transform, apply] of transforms) {
    const old = await apply(before(input)).toBuffer();
    // Native decoder versions must run in separate processes: loading both
    // libvips libraries in one process can cause symbol collisions on macOS.
    const candidate = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `
      import { createRequire } from 'node:module';
      const sharp = createRequire(import.meta.url)(${JSON.stringify(afterPath)});
      const chunks = []; for await (const chunk of process.stdin) chunks.push(chunk);
      const image = sharp(Buffer.concat(chunks));
      const output = await (${apply.toString()})(image).toBuffer();
      const metadata = await sharp(output).metadata();
      const pixels = await sharp(output).raw().toBuffer();
      console.log(JSON.stringify({ output: output.toString('base64'), pixels: pixels.toString('base64'), metadata, versions: sharp.versions }));
    `], { input, maxBuffer: 20 * 1024 * 1024, timeout: 20000 }).toString());
    const next = Buffer.from(candidate.output, 'base64');
    afterVersions = candidate.versions;
    const oldMetadata = await before(old).metadata();
    const nextMetadata = candidate.metadata;
    const oldPixels = await before(old).raw().toBuffer();
    const nextPixels = Buffer.from(candidate.pixels, 'base64');
    const dimensions = (metadata) => ({ width: metadata.width, height: metadata.height, channels: metadata.channels, format: metadata.format });
    results.push({ fixture: name, transform, beforeHash: hash(old), afterHash: hash(next), bytesEqual: old.equals(next), pixelsEqual: oldPixels.equals(nextPixels), dimensionsEqual: JSON.stringify(dimensions(oldMetadata)) === JSON.stringify(dimensions(nextMetadata)), dimensions: dimensions(nextMetadata) });
  }
}
const report = { before: before.versions, after: afterVersions, results };
await writeFile('.migration/sharp-image-parity.json', JSON.stringify(report, null, 2) + '\n', { mode: 0o600 });
console.log(JSON.stringify(results, null, 2));
assert.ok(results.every((result) => result.bytesEqual && result.pixelsEqual && result.dimensionsEqual), 'Image parity differences require review before adoption');
