// Councils.gov's HTML-comment cards are deliberately independent of the
// preset's Markdown-card runtime. Keep the original interaction contract.
const desktop = window.matchMedia('(min-width: 64em)');
function sync(button) {
  const card = button.closest('.usa-card');
  if (!card) return;
  const expanded = button.getAttribute('aria-expanded') === 'true';
  const content = document.getElementById(button.getAttribute('aria-controls'));
  if (content) content.hidden = !expanded;
  const item = card.closest('[data-card-grid-item]');
  item?.classList.toggle('desktop:grid-col-6', !expanded);
  item?.classList.toggle('usa-card-grid-item--expanded', expanded);
  card.classList.toggle('usa-card--expanded', expanded);
  button.dataset.cardAccordionLabel ||= button.textContent.trim();
  const heading = card.querySelector('.usa-card__heading')?.textContent.trim();
  const label = expanded ? button.dataset.cardAccordionCloseLabel || 'Close details' : button.dataset.cardAccordionLabel;
  button.setAttribute('aria-label', heading ? `${label}: ${heading}` : label);
}
function order(group) {
  if (!group) return;
  const items = [...group.children].filter((child) => child.matches('[data-card-grid-item]'));
  for (const item of items) {
    item.style.order = '';
    item.classList.remove('usa-card-grid-item--expanded-from-right', 'usa-card-grid-item--deferred');
  }
  if (!desktop.matches) return;
  const open = group.querySelector('[data-card-accordion-button][aria-expanded="true"]')?.closest('[data-card-grid-item]');
  const index = items.indexOf(open);
  if (index < 1 || index % 2 === 0) return;
  items.forEach((item, position) => { item.style.order = String(position); });
  open.style.order = String(index - 1);
  open.classList.add('usa-card-grid-item--expanded-from-right');
  items[index - 1].style.order = String(index);
  items[index - 1].classList.add('usa-card-grid-item--deferred');
}
function synchronize() {
  document.querySelectorAll('[data-card-accordion-button]').forEach(sync);
  document.querySelectorAll('.usa-card-group').forEach(order);
}
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-card-accordion-button]');
  if (button) {
    event.preventDefault();
    event.stopPropagation();
    const expand = button.getAttribute('aria-expanded') !== 'true';
    const group = button.closest('.usa-card-group');
    if (expand) group?.querySelectorAll('[data-card-accordion-button][aria-expanded="true"]').forEach((open) => {
      if (open !== button) { open.setAttribute('aria-expanded', 'false'); sync(open); }
    });
    button.setAttribute('aria-expanded', String(expand));
    sync(button);
    order(group);
    return;
  }
  const card = event.target.closest('.usa-card-group .usa-card--clickable');
  if (!card || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || card.classList.contains('usa-card--expanded') || event.target.closest('a, button, input, select, textarea, label') || String(window.getSelection()).trim()) return;
  card.querySelector('[data-card-accordion-button], .usa-card__footer a[href]')?.click();
}, true);
synchronize();
window.addEventListener('resize', synchronize);
