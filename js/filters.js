export const NO_YEAR_LABEL = 'No year';
export const toArray = (value) => (Array.isArray(value) ? value : value == null ? [] : [value]).filter((item) => typeof item === 'string' && item);
export const createEmptyFilters = () => ({ councils: [], focusAreas: [], types: [], years: [] });
export const slugify = (value) => String(value ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-+|-+$)/g, '') || 'item';
export const getItemYear = (item) => typeof item.date === 'string' && item.date ? item.date.split('-')[0].trim() : '';
export function sanitizeHref(href) {
  if (typeof href !== 'string' || !href.trim() || /^(?:javascript|data|vbscript|file):/i.test(href.trim()) || /[\u0000-\u001f\u007f]/.test(href)) return null;
  return href;
}
export function initialFilters(search, allowedCouncils) {
  const requested = new URLSearchParams(search).get('council')?.trim();
  const council = requested === 'CAIOC' ? 'CSIOC' : requested;
  return council && allowedCouncils.includes(council) ? { ...createEmptyFilters(), councils: [council] } : createEmptyFilters();
}
const fields = { councils: 'councilAcronym', focusAreas: 'focusArea', types: 'type', years: 'date' };
export function matchesFilters(item, filters) {
  return Object.entries(fields).every(([group, field]) => {
    if (!filters[group]?.length) return true;
    const values = group === 'years' ? [getItemYear(item) || NO_YEAR_LABEL] : toArray(item[field]);
    return values.some((value) => filters[group].includes(value));
  });
}
export function buildFilterOptions(items, selected) {
  return Object.fromEntries(Object.entries(fields).map(([group, field]) => {
    const others = { ...selected, [group]: [] };
    const values = items.filter((item) => matchesFilters(item, others)).flatMap((item) => group === 'years' ? [getItemYear(item) || NO_YEAR_LABEL] : toArray(item[field]));
    const options = [...new Set([...values.filter((value) => value && (group !== 'years' || value !== '1900')), ...selected[group]])];
    options.sort(group === 'years' ? (a, b) => a === NO_YEAR_LABEL ? 1 : b === NO_YEAR_LABEL ? -1 : b.localeCompare(a, undefined, { numeric: true }) : undefined);
    return [group, options];
  }));
}
export function sortResources(items) {
  const time = (item) => typeof item.date === 'string' && item.date.trim() ? Date.parse(item.date) : NaN;
  return [...items].sort((a, b) => {
    const x = time(a), y = time(b);
    return Number.isNaN(x) ? Number.isNaN(y) ? 0 : 1 : Number.isNaN(y) ? -1 : y - x;
  });
}
export function truncateDescription(text, maxLength = 160) {
  text = typeof text === 'string' ? text : '';
  if (text.length <= maxLength) return text;
  const trimmed = text.slice(0, maxLength).trim();
  const space = trimmed.lastIndexOf(' ');
  return (space > maxLength * 0.7 ? trimmed.slice(0, space) : trimmed) + '…';
}
export function paginationSlots(page, total) {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  return [1, page > 4 ? 'overflow' : 2,
    page <= 4 ? 3 : page >= total - 2 ? total - 4 : page - 1,
    page <= 4 ? 4 : page >= total - 2 ? total - 3 : page,
    page <= 4 ? 5 : page >= total - 2 ? total - 2 : page + 1,
    page < total - 2 ? 'overflow' : total - 1, total];
}
