import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveStatic } from './static-server.js';

// Explicit opt-in: this suite makes one live Search.gov results request and
// downloads/executes DAP JavaScript. Never include it in the default test suite.
if (!process.argv.includes('--live')) throw new Error('Live integration checks require --live. No requests were sent.');
const prefix = (process.env.BASEURL || '').replace(/\/+$/, '');
const html = await readFile('_site/search/index.html', 'utf8');
const config = JSON.parse(html.match(/<script[^>]*data-search-config[^>]*>([\s\S]*?)<\/script>/)[1]);
assert.equal(config.affiliate, 'councils-gov');
const report = {
  checkedAt: new Date().toISOString(), prefix: prefix || '/',
  search: { affiliate: config.affiliate, keyConfigured: Boolean(config.accessKey), requestCount: 0, outcome: 'not-run' },
  dap: { agency: 'GSA', outcome: 'not-run' },
  blockedExternalRequests: 0, blockedClickRequests: 0,
  limitations: ['No Search.gov click or analytics events sent.', 'Local preview is not production-domain or analytics dashboard acceptance.'],
};
const dapUrl = 'https://dap.digitalgov.gov/Universal-Federated-Analytics-Min.js?agency=GSA';
let dapScript;
try {
  const response = await fetch(dapUrl, { signal: AbortSignal.timeout(20000), redirect: 'error' });
  const contentType = response.headers.get('content-type') || '';
  dapScript = await response.text();
  report.dap = { agency: 'GSA', status: response.status, javascriptContentType: /javascript/.test(contentType), nonempty: Boolean(dapScript), outcome: response.ok && /javascript/.test(contentType) && dapScript ? 'endpoint-pass' : 'endpoint-failed' };
} catch {
  report.dap.outcome = 'network-failed';
}
const server = await serveStatic('_site', prefix || '/');
const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
try {
  report.browser = browser.version();
  const context = await browser.newContext({ serviceWorkers: 'block' });
  let resolveSearch;
  const searchFinished = new Promise((resolve) => { resolveSearch = resolve; });
  // Deny every non-local destination except one exact results GET. DAP itself
  // is fulfilled from the live download; its downstream analytics are blocked.
  await context.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === server.origin) return route.continue();
    if (url.href === dapUrl && dapScript && report.dap.outcome === 'endpoint-pass') {
      return route.fulfill({ body: dapScript, contentType: 'application/javascript' });
    }
    if (url.origin === 'https://api.gsa.gov' && url.pathname === '/technology/searchgov/v2/results/i14y' && request.method() === 'GET' && report.search.requestCount === 0 && config.accessKey) {
      assert.equal(url.searchParams.get('affiliate'), 'councils-gov');
      assert.ok(url.searchParams.get('access_key') === config.accessKey, 'Search request uses the configured key');
      report.search.requestCount++;
      return route.continue();
    }
    if (url.origin === 'https://api.gsa.gov' && url.pathname.includes('/clicks/')) report.blockedClickRequests++;
    report.blockedExternalRequests++;
    return route.abort();
  });
  const page = await context.newPage();
  page.on('response', async (response) => {
    const url = new URL(response.url());
    if (url.origin !== 'https://api.gsa.gov' || url.pathname !== '/technology/searchgov/v2/results/i14y') return;
    report.search.status = response.status();
    try {
      const data = await response.json();
      const valid = Array.isArray(data.web?.results) && Number.isFinite(data.web?.total);
      report.search.validResultsShape = valid;
      report.search.serviceError = Boolean(data.error || data.errors);
      if (valid) { report.search.resultCount = data.web.results.length; report.search.total = data.web.total; }
      report.search.outcome = response.ok() && valid && !report.search.serviceError ? 'live-response-pass' : 'service-or-shape-failed';
    } catch { report.search.outcome = 'invalid-json'; }
    resolveSearch();
  });
  page.on('requestfailed', (request) => {
    const url = new URL(request.url());
    if (url.origin === 'https://api.gsa.gov' && url.pathname === '/technology/searchgov/v2/results/i14y') {
      report.search.outcome = 'browser-network-failed';
      resolveSearch();
    }
  });
  await page.goto(`${server.origin}${prefix}/search/?q=council`, { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#_fed_an_ua_tag').count(), 1);
  assert.equal(await page.locator('#_fed_an_ua_tag').getAttribute('src'), dapUrl);
  assert.equal(await page.evaluate(() => window.usasearch_config?.siteHandle), 'councils-gov');
  const affiliates = await page.locator('form input[name="affiliate"]').evaluateAll((nodes) => nodes.map((node) => node.value));
  assert.ok(affiliates.length && affiliates.every((value) => value === 'councils-gov'));
  report.search.formsAndAutocompleteConfig = 'pass';
  report.dap.scriptTag = 'pass';
  if (report.dap.outcome === 'endpoint-pass') {
    await page.waitForFunction(() => typeof window.gas === 'function' && Array.isArray(window.dataLayer), null, { timeout: 10000 }).then(() => {
      report.dap.localRuntime = 'pass';
    }).catch(() => { report.dap.localRuntime = 'not-confirmed'; });
  }
  if (!config.accessKey) report.search.outcome = 'missing-key';
  else {
    let timer;
    try { await Promise.race([searchFinished, new Promise((resolve) => { timer = setTimeout(resolve, 25000); })]); }
    finally { clearTimeout(timer); }
    if (report.search.outcome === 'not-run') report.search.outcome = 'browser-timeout';
    if (report.search.outcome === 'live-response-pass') {
      await page.getByRole('heading', { name: 'Results for “council”' }).waitFor();
      assert.equal(await page.locator('.usa-collection__item').count(), report.search.resultCount);
      report.search.liveRendering = 'pass';
    } else {
      await page.getByRole('alert').waitFor({ timeout: 5000 }).catch(() => {});
      report.search.safeErrorRendered = await page.getByRole('alert').count() === 1 && await page.getByRole('alert').textContent() === 'Search failed. Please try again.';
    }
  }
  await context.close();
} catch {
  // Tool/browser exceptions can contain complete request URLs. Report only a
  // fixed category, never the exception text, response body or credential.
  report.checkFailure = 'browser-or-contract-check-failed';
  process.exitCode = 1;
} finally {
  await browser.close();
  await server.close();
  await mkdir('.migration', { recursive: true, mode: 0o700 });
  await writeFile(`.migration/live-integrations-${prefix ? 'prefix' : 'root'}.json`, JSON.stringify(report, null, 2) + '\n', { mode: 0o600 });
}
console.log(JSON.stringify(report, null, 2));
if (report.search.outcome !== 'live-response-pass' || report.dap.outcome !== 'endpoint-pass' || report.dap.localRuntime !== 'pass') process.exitCode = 1;
