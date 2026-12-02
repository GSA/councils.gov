import { councilRedirects } from './lib/site-data.js';
export default class {
  data() {
    return {
      pagination: { data: 'redirectPages', size: 1, alias: 'redirectPage', addAllPagesToCollections: true },
      redirectPages: councilRedirects(),
      eleventyComputed: {
        permalink: (data) => data.redirectPage.permalink,
        redirect_to: (data) => data.redirectPage.redirect_to,
      },
    };
  }
  render() { return ''; }
}
