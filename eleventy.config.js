import studioPreset from '@studio/eleventy-preset';
import { loadSite } from './src/lib/site-data.js';
import { councilPages } from './src/lib/council-pages.js';
import { articlePages, listingPages } from './src/lib/filter-pages.js';
import { buildHero, heroPath } from './src/lib/hero.js';

export default async function (config) {
  // Match Astro's build-time public search setting without logging .env values.
  try { process.loadEnvFile('.env'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  await studioPreset(config, {
    directories: { includes: 'src/_includes' },
    passthroughCopy: [{ public: '.' }],
    watchTargets: ['src/content', 'src/data', 'src/_includes', 'src/lib', 'src/styles', 'styles', 'js', 'public'],
    // Branding/functional images retain their original presentation and URLs.
    // Add narrower opt-ins only after image parity is demonstrated.
    features: { imageTransform: false },
    markdown: { html: true, linkify: false, namedHeadings: false },
    collections: { postsByYear: { enabled: false } },
  });
  for (const ignored of ['src/content/**', 'src/data/**', 'src/lib/**', 'src/styles/**', 'src/assets/**']) {
    config.ignores.add(ignored);
  }
  config.addGlobalData('site', () => loadSite());
  config.addGlobalData('councilPages', () => councilPages());
  config.addGlobalData('listingPages', () => listingPages());
  config.addGlobalData('articlePages', () => articlePages());
  config.addGlobalData('heroPath', heroPath);
  config.on('eleventy.before', buildHero);
  config.addGlobalData('searchConfig', () => ({ affiliate: 'councils-gov', accessKey: (process.env.PUBLIC_SEARCH_ACCESS_KEY || '').trim() }));
  const markdownify = config.getFilter('markdownify');
  // Intro fields are prose, with the existing single-newline hard-break rule.
  // Render through the preset without evaluating authored Liquid syntax.
  config.addFilter('introMarkdown', (value) => markdownify(String(value || '').replace(/([^\n])\n(?=[^\n])/g, '$1  \n')));
  config.addFilter('newsMarkdown', (value) => markdownify(String(value || '')).replace(
    /<a href="(https?:\/\/[^\"]*)"([^>]*)>([\s\S]*?)<\/a>/g,
    (_, href, rest, content) => `<a href="${href}"${rest} class="usa-link usa-link--external" target="_blank" rel="noreferrer noopener">${content}<span class="usa-sr-only"> (opens in a new tab)</span></a>`
  ));
  config.addFilter('aboutMarkdown', (value) => markdownify(String(value || '')).replace(/<ul>/g, '<ul class="usa-list">').replace(
    /<a href="(https?:\/\/[^\"]*)"([^>]*)>([\s\S]*?)<\/a>/g,
    (match, href, rest, text) => {
      if (rest.includes('usa-link--external')) return match;
      const classes = rest.match(/class="([^\"]*)"/);
      let attributes = classes ? rest.replace(/class="[^\"]*"/, `class="${classes[1]} usa-link usa-link--external"`) : `${rest} class="usa-link usa-link--external"`;
      if (!attributes.includes('target=')) attributes += ' target="_blank"';
      if (!attributes.includes('rel=')) attributes += ' rel="noreferrer noopener"';
      return `<a href="${href}"${attributes}>${text}<span class="usa-sr-only"> (opens in a new tab)</span></a>`;
    }
  ));
  config.addFilter('jsonScript', (value) => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029'));
  config.addFilter('deploymentUrl', (value) => {
    const prefix = (process.env.BASEURL || '').replace(/\/+$/, '');
    return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? `${prefix}${value}` : value;
  });
  return {
    dir: { input: 'src', includes: '_includes', data: '_data', output: '_site' },
    templateFormats: ['liquid', '11ty.js'],
    htmlTemplateEngine: 'liquid',
    markdownTemplateEngine: false,
    pathPrefix: process.env.BASEURL || '/',
  };
}
