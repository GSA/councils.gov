import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

export const DEFAULT_DESCRIPTION = 'The Federal Executive Councils bring together policy makers and practitioners to provide input on policy, address challenges collaboratively, and share best practices.';

export function readContent(filename) {
  return matter(readFileSync(path.resolve('src/content', filename), 'utf8'));
}

export function readDataset(filename, keys) {
  const value = JSON.parse(readFileSync(path.resolve('src/data', filename), 'utf8'));
  if (Array.isArray(value)) return value;
  for (const key of keys) if (Array.isArray(value?.[key])) return value[key];
  return [];
}

export function discoverCouncils() {
  const root = path.resolve('src/content/councils');
  return readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isDirectory()).flatMap((entry) => {
    const filename = path.join(root, entry.name, 'about.md');
    if (!existsSync(filename)) return [];
    const { data, content } = matter(readFileSync(filename, 'utf8'));
    const slug = entry.name;
    const councilName = data.councilName ?? slug;
    const acronym = String(data.logoAlt || '').replace(/\s*Logo\s*$/i, '').trim() || slug.toUpperCase();
    const externalSiteUrl = String(data.externalSiteUrl ?? '').trim();
    return [{
      slug, councilName, acronym, externalSiteUrl,
      logo: String(data.logoPath ?? '').trim() || `/assets/img/councils/${slug}_logo.png`,
      logoAlt: data.logoAlt ?? `${acronym} Logo`,
      logoClass: data.logoClass ?? 'council-logo',
      description: data.shortDescription ?? '',
      href: externalSiteUrl || `/${slug}/`, isExternal: Boolean(externalSiteUrl),
      about: data, body: content,
    }];
  }).sort((a, b) => a.councilName.localeCompare(b.councilName, 'en-US'));
}

export function loadSite() {
  return {
    title: 'Federal Executive Councils', origin: 'https://www.councils.gov',
    description: DEFAULT_DESCRIPTION,
    affiliate: 'councils-gov',
    councils: discoverCouncils(),
    home: readContent('pages/home.md').data,
    news: readDataset('news.json', ['news', 'items', 'data']),
    resources: readDataset('resources.json', ['resources', 'items']),
  };
}

export function councilRedirects() {
  const redirects = {
    '/caioc/': '/csioc/', '/caioc/members-leaders/': '/csioc/members-leaders/',
    '/councils/caioc/': '/csioc/', '/councils/caioc/about/': '/csioc/',
    '/councils/caioc/members-leaders/': '/csioc/members-leaders/',
  };
  for (const council of discoverCouncils()) {
    const slug = council.slug;
    const destination = council.externalSiteUrl;
    redirects[`/councils/${slug}/about/`] = destination || `/${slug}/`;
    redirects[`/councils/${slug}/`] = destination || `/${slug}/`;
    redirects[`/councils/${slug}/members-leaders/`] = destination || `/${slug}/members-leaders/`;
    if (destination) {
      redirects[`/${slug}/`] = destination;
      redirects[`/${slug}/members-leaders/`] = destination;
    }
  }
  return Object.entries(redirects).map(([permalink, redirect_to]) => ({ permalink, redirect_to }));
}
