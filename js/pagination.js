import { paginationSlots } from './filters.js';

export function renderPagination(container, page, total, onChange, label = 'Pagination') {
  container.replaceChildren();
  if (total <= 1) return;
  const nav = document.createElement('nav');
  nav.className = 'usa-pagination';
  nav.setAttribute('aria-label', label);
  const list = document.createElement('ul');
  list.className = 'usa-pagination__list';
  function button(number, text, arrow) {
    const item = document.createElement('li');
    item.className = `usa-pagination__item ${arrow ? 'usa-pagination__arrow' : 'usa-pagination__page-no'}`;
    const control = document.createElement('button');
    control.type = 'button';
    control.className = arrow ? `usa-pagination__link usa-pagination__${arrow}-page` : `usa-pagination__button${number === page ? ' usa-current' : ''}`;
    if (arrow) {
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      for (const [name, value] of Object.entries({ class: 'usa-icon', 'aria-hidden': 'true', role: 'img', width: '24', height: '24', viewBox: '0 0 24 24' })) {
        icon.setAttribute(name, value);
      }
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', arrow === 'previous'
        ? 'M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z'
        : 'M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z');
      icon.append(path);
      const span = document.createElement('span');
      span.className = 'usa-pagination__link-text';
      span.textContent = text;
      control.append(...(arrow === 'previous' ? [icon, span] : [span, icon]));
    } else control.textContent = text;
    control.setAttribute('aria-label', arrow ? `${arrow === 'previous' ? 'Previous' : 'Next'} page` : number === total ? `Last page, page ${number}` : `Page ${number}`);
    if (!arrow && number === page) control.setAttribute('aria-current', 'page');
    control.disabled = number < 1 || number > total;
    control.addEventListener('click', () => onChange(number));
    item.append(control);
    list.append(item);
  }
  button(page - 1, 'Previous', 'previous');
  for (const slot of paginationSlots(page, total)) {
    if (slot === 'overflow') {
      const item = document.createElement('li');
      item.className = 'usa-pagination__item usa-pagination__overflow';
      item.setAttribute('aria-label', 'ellipsis indicating non-visible pages');
      const span = document.createElement('span');
      span.textContent = '…';
      item.append(span);
      list.append(item);
    } else button(slot, String(slot));
  }
  button(page + 1, 'Next', 'next');
  nav.append(list);
  container.append(nav);
}
