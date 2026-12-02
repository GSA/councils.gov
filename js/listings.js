import { buildFilterOptions, createEmptyFilters, initialFilters, matchesFilters, slugify, toArray } from './filters.js';
import { renderPagination } from './pagination.js';

const groups = { councils: 'Councils', focusAreas: 'Focus Area', types: 'Type', years: 'Year' };
const ids = { councils: 'councils', focusAreas: 'focus-areas', types: 'types', years: 'years' };
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

for (const root of document.querySelectorAll('[data-listing]')) {
  const items = JSON.parse(root.querySelector('[data-listing-data]').textContent);
  const isNews = root.dataset.listing === 'news';
  const activeGroups = isNews ? ['councils', 'years'] : Object.keys(groups);
  const size = Number(root.dataset.pageSize);
  let selected = initialFilters(location.search, [...new Set(items.flatMap((item) => toArray(item.councilAcronym)))]);
  let page = 1;
  const sidebar = root.querySelector('[data-filter-sidebar]');
  const results = root.querySelector('[data-results]');
  const status = root.querySelector('[data-results-status]');
  const pills = root.querySelector('[data-filter-pills]');
  const entries = [...root.querySelectorAll('[data-result-index]')];
  const panel = element('div', 'filter-sidebar');
  const header = element('div', 'filter-sidebar__header');
  const heading = element('h2', 'font-sans-lg', 'Filters');
  heading.tabIndex = -1;
  header.append(heading);
  const reset = element('button', 'usa-button--unstyled usa-link margin-bottom-2', 'Reset filters');
  reset.type = 'button';
  reset.addEventListener('click', () => { selected = createEmptyFilters(); page = 1; update(true); });
  header.append(reset);
  panel.append(header);
  const accordion = element('div', 'usa-accordion');
  accordion.dataset.allowMultiple = 'true';
  panel.append(accordion);
  const controls = {};
  for (const group of activeGroups) {
    const h = element('h3', 'usa-accordion__heading');
    const button = element('button', 'usa-accordion__button', groups[group]);
    button.type = 'button';
    button.setAttribute('aria-expanded', String(group === 'councils'));
    button.setAttribute('aria-controls', `filter-${ids[group]}`);
    const content = element('div', 'usa-accordion__content usa-prose');
    content.id = `filter-${ids[group]}`;
    content.hidden = group !== 'councils';
    const options = element('div', 'filter-options');
    content.append(options);
    h.append(button);
    accordion.append(h, content);
    controls[group] = { button, options };
  }
  sidebar.append(panel);
  sidebar.hidden = false;
  function update(focus = false) {
    const options = buildFilterOptions(items, selected);
    const matching = items.map((item, index) => ({ item, index })).filter(({ item }) => matchesFilters(item, selected));
    const totalPages = Math.max(1, Math.ceil(matching.length / size));
    page = Math.min(page, totalPages);
    for (const group of activeGroups) {
      const control = controls[group];
      control.button.textContent = `${groups[group]}${selected[group].length ? ` (${selected[group].length})` : ''}`;
      const inputs = options[group].map((value, index) => {
        const wrapper = element('div', 'usa-checkbox');
        const input = element('input', 'usa-checkbox__input');
        input.type = 'checkbox';
        input.id = `filter-${ids[group]}-${slugify(value)}-${index}`;
        input.checked = selected[group].includes(value);
        const label = element('label', 'usa-checkbox__label', value);
        label.htmlFor = input.id;
        input.addEventListener('change', () => {
          selected[group] = input.checked ? [...selected[group], value] : selected[group].filter((item) => item !== value);
          page = 1;
          update(true);
        });
        wrapper.append(input, label);
        return wrapper;
      });
      control.options.replaceChildren(...inputs);
    }
    const active = activeGroups.flatMap((group) => selected[group].map((value) => ({ group, value })));
    reset.hidden = !active.length;
    pills.classList.toggle('filter-pills--empty', !active.length);
    pills.replaceChildren(...active.map(({ group, value }) => {
      const button = element('button', 'usa-tag filter-pill');
      button.type = 'button';
      button.setAttribute('aria-label', `Remove ${value}`);
      const label = element('span', 'filter-pill__label', value);
      const icon = element('img', 'filter-pill__icon');
      icon.src = root.dataset.filterCloseIcon;
      icon.alt = '';
      icon.setAttribute('aria-hidden', 'true');
      button.append(label, icon);
      button.addEventListener('click', () => { selected[group] = selected[group].filter((item) => item !== value); page = 1; update(true); });
      return button;
    }));
    const visible = new Set(matching.slice((page - 1) * size, page * size).map(({ index }) => index));
    entries.forEach((entry) => { entry.hidden = !visible.has(Number(entry.dataset.resultIndex)); });
    status.textContent = matching.length ? `Showing ${(page - 1) * size + 1} to ${Math.min(page * size, matching.length)} of ${matching.length} ${isNews ? 'results' : 'resources'}` : isNews ? 'No news or events match the selected filters' : 'No resources match the selected filters';
    root.querySelector('[data-empty-results]').hidden = matching.length > 0;
    const pagination = root.querySelector('[data-pagination]');
    pagination.hidden = totalPages <= 1;
    renderPagination(pagination, page, totalPages, (next) => { page = next; update(true); }, isNews ? 'News and events results' : 'Resources results');
    if (focus) requestAnimationFrame(() => {
      const target = isNews ? entries.find((entry) => !entry.hidden)?.querySelector('a') || results : results;
      target.focus({ preventScroll: true });
      const top = results.getBoundingClientRect().top + window.scrollY;
      if (window.scrollY > top) window.scrollTo({ top });
    });
  }
  update();
}
