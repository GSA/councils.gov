import { articlePages } from './lib/filter-pages.js';
import { councilPages } from './lib/council-pages.js';
export default class {
  data() { return { permalink: '/sitemap-0.xml', eleventyExcludeFromCollections: true }; }
  render() {
    const prefix = (process.env.BASEURL || '').replace(/\/+$/, '');
    const urls = ['/', '/admin/', '/resources/', '/news-events/', '/search/', ...councilPages().map((page) => page.permalink), ...articlePages().map((page) => page.permalink)].sort();
    return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((url) => `<url><loc>https://www.councils.gov${prefix}${url}</loc></url>`).join('')}</urlset>`;
  }
}
