import { mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

// Public compatibility URLs from the captured Astro output. Generate from the
// unchanged source, never from private snapshots, and retain both old variants.
export const heroPath = () => process.env.BASEURL && process.env.BASEURL !== '/'
  ? '/_astro/white_house_hero.DkLKbbd6_YN4SM.webp'
  : '/_astro/white_house_hero.DkLKbbd6_Z2uSdGC.webp';

export async function buildHero({ directories }) {
  const output = `${directories.output}/_astro`;
  const source = await readFile('src/assets/img/white_house_hero.webp');
  await mkdir(output, { recursive: true });
  await Promise.all([
    writeFile(`${output}/white_house_hero.DkLKbbd6.webp`, source),
    sharp(source).resize({ width: 1920 }).webp().toFile(`${output}/white_house_hero.DkLKbbd6_Z2uSdGC.webp`),
    sharp(source).rotate().resize({ width: 1920, withoutEnlargement: true }).webp().toFile(`${output}/white_house_hero.DkLKbbd6_YN4SM.webp`),
  ]);
}
