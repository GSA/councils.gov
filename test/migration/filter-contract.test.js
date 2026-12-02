import assert from 'node:assert/strict';
import test from 'node:test';
import { buildFilterOptions, createEmptyFilters, initialFilters, matchesFilters, paginationSlots, sanitizeHref, sortResources } from '../../js/filters.js';
import { articlePages } from '../../src/lib/filter-pages.js';

test('filter union within a group and intersection across groups preserves selection', () => {
  const items = [
    { councilAcronym: ['CDOC', 'CSIOC'], type: 'Guide', focusArea: 'Data', date: '2025-03-01' },
    { councilAcronym: 'CFOC', type: ['Guide', 'Report'], focusArea: 'Finance' },
    { councilAcronym: 'CDOC', type: 'Report', date: '1900-01-01' },
  ];
  const selected = { ...createEmptyFilters(), councils: ['CDOC', 'CFOC'], types: ['Guide'] };
  assert.equal(items.filter((item) => matchesFilters(item, selected)).length, 2);
  selected.focusAreas = ['Data'];
  assert.equal(items.filter((item) => matchesFilters(item, selected)).length, 1);
  assert.deepEqual(buildFilterOptions(items, selected).councils, ['CDOC', 'CFOC', 'CSIOC']);
  assert.deepEqual(buildFilterOptions(items, createEmptyFilters()).years, ['2025', 'No year']);
  assert.equal(matchesFilters(items[1], { ...createEmptyFilters(), years: ['No year'] }), true);
});

test('legacy and unknown council bookmarks behave as before', () => {
  assert.deepEqual(initialFilters('?council=CAIOC', ['CSIOC']).councils, ['CSIOC']);
  assert.deepEqual(initialFilters('?council=unknown', ['CSIOC']), createEmptyFilters());
});

test('missing and malformed resource dates sort last stably without mutating source', () => {
  const items = [{ id: 1 }, { id: 2, date: 'invalid' }, { id: 3, date: '2025-03-01' }, { id: 4, date: '2026-03-01' }, { id: 5, date: 4 }];
  assert.deepEqual(sortResources(items).map((item) => item.id), [4, 3, 1, 2, 5]);
  assert.deepEqual(items.map((item) => item.id), [1, 2, 3, 4, 5]);
});

test('unsafe URL protocols and control-character obfuscation cannot become links', () => {
  for (const value of ['javascript:alert(1)', ' data:text/html,bad', 'vbscript:bad', 'file:///etc/passwd', 'java\nscript:bad']) assert.equal(sanitizeHref(value), null);
  assert.equal(sanitizeHref('/resources/'), '/resources/');
});

test('bounded pagination stays at seven slots across a synthetic 20-page collection', () => {
  assert.deepEqual(paginationSlots(1, 3), [1, 2, 3]);
  assert.deepEqual(paginationSlots(1, 20), [1, 2, 3, 4, 5, 'overflow', 20]);
  assert.deepEqual(paginationSlots(10, 20), [1, 'overflow', 9, 10, 11, 'overflow', 20]);
  assert.deepEqual(paginationSlots(20, 20), [1, 'overflow', 16, 17, 18, 19, 20]);
});

test('synthetic event uses event route, summary, literal Liquid, and five same-council related records', () => {
  const items = [
    { kind: 'event', slug: 'event', title: 'Event', councilAcronym: 'CDOC', body: ['{% literal %}', '**Details**'], summaryBox: { items: [{ label: 'Location', value: 'Online' }] } },
    ...Array.from({ length: 8 }, (_, index) => ({ kind: 'news', slug: `news-${index}`, councilAcronym: ['CDOC'], date: `2026-01-${String(index + 1).padStart(2, '0')}` })),
    { kind: 'news', slug: 'other', councilAcronym: 'CFOC', date: '2027-01-01' },
  ];
  const event = articlePages(items)[0];
  assert.equal(event.permalink, '/news-events/events/event/');
  assert.equal(event.markdown, '{% literal %}\n\n**Details**');
  assert.equal(event.summaryBox.items[0].value, 'Online');
  assert.deepEqual(event.related.map((item) => item.slug), ['news-7', 'news-6', 'news-5', 'news-4', 'news-3']);
});
