import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { serveStatic } from './static-server.js';

// An explicit module path supports initial capture without changing the Astro
// lockfile. The final regression suite must use a pinned local devDependency.
const playwright = process.env.PLAYWRIGHT_MODULE
  ? await import(pathToFileURL(path.resolve(process.env.PLAYWRIGHT_MODULE)).href)
  : await import('playwright');
const mode = process.argv[2] || 'root';
const framework = process.env.CAPTURE_FRAMEWORK || 'astro';
if (!['astro', 'eleventy'].includes(framework)) throw new Error('Unknown capture framework');
if (!['root', 'prefix'].includes(mode)) throw new Error('Use root or prefix');
const evidence = path.resolve('.migration');
const manifest = JSON.parse(await readFile(path.join(evidence, `astro-${mode}-manifest.json`), 'utf8'));
const label = `${framework}-${mode}${process.env.CAPTURE_LABEL ? `-${process.env.CAPTURE_LABEL}` : ''}`;
const output = path.join(evidence, `${label}-screenshots`);
await mkdir(output, { mode: 0o700 });
const server = await serveStatic(framework === 'astro' ? path.join(evidence, `astro-${mode}`) : '_site', manifest.baseUrl);
const browser = await playwright.chromium.launch({
  headless: true,
  ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}),
});
const records = [];
const requestedPages = process.env.CAPTURE_ROUTES?.split(',');
const pages = manifest.files.filter((file) => file.url && !file.contract.redirect && (!requestedPages || requestedPages.includes(file.url)));
const widths = [375, 479, 480, 639, 640, 768, 1023, 1024, 1199, 1200, 1440];

function mockResults(url) {
  const params = new URL(url).searchParams;
  const offset = Number(params.get('offset') || 0);
  return {
    query: params.get('query'),
    web: {
      total: 45,
      results: Array.from({ length: Math.min(20, 45 - offset) }, (_, index) => ({
        title: `Federal \uE000council\uE001 result ${offset + index + 1}`,
        url: 'https://www.councils.gov/cdoc/',
        snippet: 'Deterministic \uE000council\uE001 search result for migration verification.',
        publication_date: '2026-06-01',
      })),
    },
  };
}

try {
  for (const width of widths) {
    const context = await browser.newContext({
      viewport: { width, height: 900 }, deviceScaleFactor: 1,
      locale: 'en-US', timezoneId: 'UTC', colorScheme: 'light',
    });
    // Keep the production HTML/CSS intact. Replace Google font responses with
    // the versioned local font files so captures do not depend on the network.
    await context.route('https://fonts.googleapis.com/**', async (route) => {
      const rules = [];
      for (const [family, folder, stem, weights] of [
        ['Inter', 'inter/', 'inter', [400, 500, 600, 700]],
        ['Playfair Display', '', 'playfair-display', [400, 500, 600, 700, 900]],
      ]) {
        for (const weight of weights) {
          const name = { 400: 'regular', 500: 'medium', 600: 'semibold', 700: 'bold', 900: 'black' }[weight];
          for (const style of ['normal', 'italic']) {
            const filename = `${stem}-${name}-${weight}${style === 'italic' ? '-italic' : ''}.ttf`;
            const fontUrl = `${server.origin}${manifest.baseUrl === '/' ? '' : manifest.baseUrl}/assets/fonts/${folder}${filename}`;
            rules.push(`@font-face{font-family:'${family}';font-style:${style};font-weight:${weight};font-display:swap;src:url('${fontUrl}') format('truetype')}`);
          }
        }
      }
      await route.fulfill({ contentType: 'text/css', body: rules.join('\n') });
    });
    await context.route('https://api.gsa.gov/**', async (route) => {
      const url = route.request().url();
      await route.fulfill({ contentType: 'application/json', body: JSON.stringify(url.includes('/clicks/') ? {} : mockResults(url)) });
    });
    // Do not send analytics or search/autocomplete traffic during captures.
    await context.route(/https:\/\/(dap\.digitalgov\.gov|search\.usa\.gov)\//, (route) => route.fulfill({ contentType: 'application/javascript', body: '' }));
    const page = await context.newPage();
    let currentRecord;
    page.on('pageerror', (error) => {
      // Do not retain error text, request URLs, or browser logs: they can echo credentials.
      currentRecord?.failures.push({ kind: 'pageerror', name: error.name });
    });
    page.on('response', (response) => {
      const url = new URL(response.url());
      if (url.origin === server.origin && response.status() >= 400) {
        currentRecord?.failures.push({ kind: 'local-response', path: url.pathname, status: response.status() });
      }
    });
    for (const file of pages) {
      currentRecord = { url: file.url, width, states: [], failures: [] };
      records.push(currentRecord);
      const mount = manifest.baseUrl === '/' ? '' : manifest.baseUrl;
      await page.goto(`${server.origin}${mount}${file.url}`, { waitUntil: 'load' });
      await page.evaluate(async () => {
        await document.fonts.ready;
        const image = document.querySelector('.usa-hero__bg-img');
        if (image) await image.decode().catch(() => {});
        // Wait for finite hero entrance animations instead of a timing guess.
        await Promise.all(document.getAnimations().filter((animation) =>
          animation.effect?.getComputedTiming().iterations !== Infinity
        ).map((animation) => animation.finished.catch(() => {})));
      });
      if (file.url === '/resources/' || file.url === '/news-events/') {
        await page.locator('.filter-sidebar').waitFor();
      }
      const stem = `${file.url === '/' ? 'home' : file.url.replace(/^\//, '').replace(/\/$/, '').replaceAll('/', '--')}--${width}`;
      const capture = async (state) => {
        // Full-page screenshots must not race lazy image loading or menu/card
        // transitions. Keep the markup intact; scroll to trigger native loading.
        await page.evaluate(async () => {
          const top = scrollY;
          for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) {
            scrollTo(0, y);
            await new Promise(requestAnimationFrame);
          }
          scrollTo(0, top);
          await Promise.all([...document.images].filter((image) => image.getClientRects().length).map(async (image) => {
            // A hidden lazy image may never load; a failed/offline asset must
            // not hang the entire evidence run either.
            let timer;
            try {
              await Promise.race([
                image.decode().catch(() => {}),
                new Promise((resolve) => { timer = setTimeout(resolve, 3000); }),
              ]);
            } finally { clearTimeout(timer); }
          }));
          await Promise.all(document.getAnimations().filter((animation) =>
            animation.effect?.getComputedTiming().iterations !== Infinity
          ).map((animation) => animation.finished.catch(() => {})));
        });
        await page.screenshot({ path: path.join(output, `${stem}--${state}.png`), fullPage: true });
        currentRecord.states.push(state);
      };
      await capture('initial');
      currentRecord.computed = await page.evaluate(() => {
        const selectors = ['body', 'h1', '.grid-container', '.usa-hero', '.usa-hero__bg-img', '.usa-card__heading', '.sidebar-layout__sidebar'];
        return Object.fromEntries(selectors.flatMap((selector) => {
          const element = document.querySelector(selector);
          if (!element) return [];
          const style = getComputedStyle(element);
          return [[selector, Object.fromEntries(['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'color', 'backgroundColor', 'width', 'maxWidth', 'padding', 'margin', 'objectFit'].map((key) => [key, style[key]]))]];
        }));
      });
      if ([375, 768, 1024, 1440].includes(width) && file.url !== '/admin/') {
        const banner = page.locator('.usa-banner__button');
        if (await banner.isVisible()) {
          await banner.click();
          await capture('banner-expanded');
          await banner.click();
        }
        if (file.contract.interfaces.cards) {
          const buttons = page.locator('[data-card-accordion-button]');
          for (let index = 0; index < Math.min(2, await buttons.count()); index++) {
            await buttons.nth(index).click();
            await capture(`card-${index + 1}-expanded`);
            await buttons.nth(index).click();
          }
        }
        if (file.url === '/resources/' || file.url === '/news-events/') {
          const council = page.locator('#filter-councils .usa-checkbox__label').first();
          if (await council.count()) {
            await council.click();
            await capture('council-selected');
          }
        }
        if (file.url === '/') {
          const menu = page.locator('.usa-menu-btn');
          if (await menu.isVisible()) {
            await menu.click();
            await capture('mobile-menu-expanded');
          }
        }
        if (file.url === '/search/') {
          await page.goto(`${server.origin}${mount}/search/?q=council`, { waitUntil: 'load' });
          await page.getByRole('heading', { name: 'Results for “council”' }).waitFor();
          await capture('mock-results');
        }
      }
    }
    await context.close();
  }
} finally {
  await writeFile(path.join(evidence, `${label}-browser.json`), JSON.stringify({ browser: browser.version(), widths, fontSource: 'versioned local TTF fixtures', records }, null, 2) + '\n', { mode: 0o600 });
  await browser.close();
  await server.close();
}
console.log(`Captured ${records.length} page/viewport combinations; see private browser manifest for failures.`);
