export default class {
  data() { return { permalink: '/sitemap-index.xml', eleventyExcludeFromCollections: true }; }
  render() {
    const prefix = (process.env.BASEURL || '').replace(/\/+$/, '');
    return `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>https://www.councils.gov${prefix}/sitemap-0.xml</loc></sitemap></sitemapindex>`;
  }
}
