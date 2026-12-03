import { loadSite } from './site-data.js';
import { sortResources, toArray, sanitizeHref, truncateDescription } from '../../js/filters.js';

export function displayDate(value) {
  if (typeof value !== 'string') return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

// Astro articles formatted on the build host (unlike client-side listings).
// Preserve that distinction rather than silently moving related dates to UTC.
function articleDate(value) {
  if (typeof value !== 'string') return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export function listingPages() {
  const site = loadSite();
  const resources = sortResources(site.resources).map((item) => ({
    ...item, href: sanitizeHref(item.link) || '#',
    dateText: typeof item.date === 'string' ? item.date.split('-')[0] : '',
    councils: toArray(item.councilAcronym), types: toArray(item.type), focusAreas: toArray(item.focusArea),
  }));
  const news = [...site.news].sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).map((item) => ({
    ...item, href: item.slug && item.kind ? `/news-events/${item.kind === 'event' ? 'events' : 'news'}/${item.slug}/` : sanitizeHref(item.link),
    dateText: item.dateDisplay || displayDate(item.date),
    topics: [...new Set([...toArray(item.councilAcronym), ...toArray(item.tags)])],
    excerpt: truncateDescription(item.description),
  }));
  return [
    { kind: 'resources', permalink: '/resources/', title: 'Resources - Councils.gov', heading: 'Resources', intro: 'Access valuable resources, tools, and documentation to support your initiatives and improve agency practices across all councils.', items: resources, pageSize: 12 },
    { kind: 'news', permalink: '/news-events/', title: 'News & Events - Councils.gov', heading: 'News & Events', intro: 'Browse updates and announcements from the Federal Executive Councils.', items: news, pageSize: 10 },
  ];
}

export function articlePages(items = loadSite().news) {
  return items.filter((item) => item && item.slug && ['news', 'event'].includes(item.kind)).map((item) => {
    const councils = toArray(item.councilAcronym);
    return {
      ...item,
      permalink: `/news-events/${item.kind === 'event' ? 'events' : 'news'}/${item.slug}/`,
      pageTitle: `${item.title} - News & Events - Councils.gov`,
      dateText: item.kind === 'event' ? item.dateDisplay || item.date : articleDate(item.date),
      thumbnailAlt: item.thumbnailAlt || item.caption || '',
      markdown: Array.isArray(item.body) ? item.body.join('\n\n') : String(item.body ?? ''),
      topics: [...new Set([...councils, ...toArray(item.tags)])],
      related: items.filter((other) => other?.slug && other.slug !== item.slug && ['news', 'event'].includes(other.kind) && toArray(other.councilAcronym).some((council) => councils.includes(council)))
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).slice(0, 5)
        .map((other) => ({ ...other, href: `/news-events/${other.kind === 'event' ? 'events' : 'news'}/${other.slug}/`, dateText: other.dateDisplay || articleDate(other.date) })),
    };
  });
}
