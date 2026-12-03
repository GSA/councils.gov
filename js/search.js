import { sanitizeHref } from './filters.js';
import { renderPagination } from './pagination.js';

const root = document.querySelector('[data-search-results]');
const RESULTS_PER_PAGE = 20;
function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text != null) element.textContent = text;
  return element;
}
export function highlightedText(text, className) {
  const fragment = document.createDocumentFragment();
  let remaining = String(text ?? '');
  while (remaining) {
    const start = remaining.indexOf('\uE000');
    if (start < 0) { fragment.append(remaining); break; }
    fragment.append(remaining.slice(0, start));
    const end = remaining.indexOf('\uE001', start);
    if (end < 0) { fragment.append(remaining.slice(start + 1)); break; }
    fragment.append(node('span', `bg-yellow ${className}`, remaining.slice(start + 1, end)));
    remaining = remaining.slice(end + 1);
  }
  return fragment;
}
if (root) {
  const { affiliate, accessKey } = JSON.parse(document.querySelector('[data-search-config]').textContent);
  let pending;
  async function load() {
    pending?.abort();
    const controller = new AbortController();
    pending = controller;
    const params = new URLSearchParams(location.search);
    const query = (params.get('q') || params.get('query') || '').trim();
    const page = Math.max(1, parseInt(params.get('page') || '1', 10) || 1);
    document.querySelector('#search-field-in-page').value = query;
    if (!query) {
      const prose = node('div', 'usa-prose');
      prose.append(node('p', null, 'Enter a search term above to find content on Councils.gov.'));
      root.replaceChildren(prose);
      return;
    }
    root.replaceChildren(node('p', 'usa-prose', 'Searching...'));
    root.setAttribute('aria-busy', 'true');
    try {
      let data = { web: { total: 0, results: [] } };
      if (accessKey) {
        const request = new URLSearchParams({ affiliate, access_key: accessKey, query, limit: String(RESULTS_PER_PAGE), offset: String((page - 1) * RESULTS_PER_PAGE) });
        const response = await fetch(`https://api.gsa.gov/technology/searchgov/v2/results/i14y?${request}`, { signal: controller.signal });
        data = await response.json();
        // Avoid reflecting service errors which may echo API configuration.
        if (!response.ok || data.error) throw new Error('Search failed. Please try again.');
      }
      if (data.route_to) {
        const destination = sanitizeHref(data.route_to);
        if (destination) location.assign(destination);
        return;
      }
      const results = Array.isArray(data.web?.results) ? data.web.results : [];
      const total = Math.max(0, Number(data.web?.total) || 0);
      root.replaceChildren(node('h2', null, `Results for “${query}”`), node('p', null, total ? `${(page - 1) * RESULTS_PER_PAGE + 1}-${Math.min(page * RESULTS_PER_PAGE, total)} of ${total} result${total === 1 ? '' : 's'} found` : '0 results found.'));
      const list = node('ul', 'usa-collection');
      results.forEach((result, index) => {
        const item = node('li', 'usa-collection__item');
        const body = node('div', 'usa-collection__body');
        const heading = node('h4', 'usa-collection__heading');
        const link = node('a', 'usa-link font-serif');
        link.href = sanitizeHref(result.url) || '#';
        link.append(highlightedText(result.title, 'font-serif'));
        link.addEventListener('click', () => {
          if (!accessKey) return;
          const request = new URLSearchParams({ affiliate, access_key: accessKey, url: String(result.url), query, position: String((page - 1) * RESULTS_PER_PAGE + index + 1), module_code: 'I14Y' });
          fetch(`https://api.gsa.gov/technology/searchgov/v2/clicks/?${request}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: '', keepalive: true }).catch(() => {});
        });
        heading.append(link);
        const snippet = node('p', 'usa-collection__description');
        snippet.append(highlightedText(result.snippet, 'font-sans'));
        body.append(heading, snippet);
        if (result.publication_date) {
          const meta = node('ul', 'usa-collection__meta');
          meta.setAttribute('aria-label', 'More information');
          const entry = node('li', 'usa-collection__meta-item');
          const time = node('time', null, result.publication_date);
          time.dateTime = result.publication_date;
          entry.append(time); meta.append(entry); body.append(meta);
        }
        item.append(body); list.append(item);
      });
      if (results.length) root.append(list);
      else root.append(node('p', null, 'No results found. Try different keywords.'));
      const pagination = node('div', 'flex-justify-start');
      root.append(pagination);
      renderPagination(pagination, page, Math.ceil(total / RESULTS_PER_PAGE), (next) => {
        params.set('page', String(next));
        history.pushState({}, '', `${location.pathname}?${params}`);
        load();
      }, 'Search results');
      pagination.querySelector('.usa-pagination')?.classList.add('flex-justify-start');
    } catch (error) {
      if (error.name === 'AbortError') return;
      const alert = node('div', 'usa-alert usa-alert--error usa-alert--slim');
      alert.setAttribute('role', 'alert');
      const body = node('div', 'usa-alert__body');
      body.append(node('p', 'usa-alert__text', 'Search failed. Please try again.'));
      alert.append(body); root.replaceChildren(alert);
    } finally {
      if (pending === controller) root.removeAttribute('aria-busy');
    }
  }
  window.addEventListener('popstate', load);
  load();
}
