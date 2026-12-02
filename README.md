# Councils.gov

Static site for **Federal Executive Councils**, built with **Eleventy**, the
Studio preset, **USWDS**, and plain JavaScript. The owner approved the local
Eleventy cutover and removal of unused Astro source/tooling. Nothing has been
committed, pushed, or deployed as part of that work.

See [migration status](docs/migration.md), [site guidance](docs/agents.site.md),
and [cutover checks](docs/cutover-plan.md). Visual and owner-assisted CMS/
integration acceptance remain open. Accessibility acceptance is owner-deferred
until after cutover, not completed.

## Requirements and commands

- Node.js **22.19.0 or newer**
- npm **10.8.2**, the verified clean-install path

| Command | Description |
| --- | --- |
| `npm ci` | Install the reviewed lockfile |
| `npm run dev` / `npm start` | Eleventy development server |
| `npm run build` / `npm run pages` | Production build into `_site/` |
| `npm run preview` | Preview `_site/` locally |
| `npm test` | Unit/contract tests, not full migration acceptance |
| `npm run test:browser` | Browser interaction smoke tests |
| `npm run test:cms` | CMS DOM round-trip contracts |
| `npm run test:cms-startup` | Installed Decap startup |
| `npm run test:cms-save` | Isolated in-memory CMS saves; no production publishing |

Explicit `build:eleventy`, `dev:eleventy`, and `preview:eleventy` aliases remain.
For installed Chrome, set `PLAYWRIGHT_CHANNEL=chrome` when running browser tests;
otherwise provision the matching Playwright browser.

## Structure

- `eleventy.config.js`: preset configuration, content loading and routing.
- `asset.config.js`: JavaScript/Sass build through the preset CLI.
- `src/_includes/layouts/`: Liquid layouts.
- `src/_includes/partials/`: reusable banner, header, footer, metadata, cards,
  navigation and other template components.
- `src/*.liquid`, `src/*.11ty.js`: page templates, generated routes and sitemaps.
- `src/lib/`: content/data loading and compatibility hero generation.
- `js/`: browser interactions, filters, pagination, search and CMS registration.
- `styles/`, `src/styles/`: active USWDS/site styling.
- `src/content/`: CMS-managed Markdown; see [CONTENT.md](CONTENT.md).
- `src/data/`: CMS-managed JSON datasets and preserved CSV sources.
- `public/`: static media, documents and Decap configuration/assets.
- `tools/migration/`, `test/migration/`: retained regression/comparison tools.

Astro pages, components, layouts, TypeScript helpers/configuration and direct
Astro/React dependencies have been removed. Decap still requires React
transitively; it is not a site React implementation.

## Routes and content

| URL | Source |
| --- | --- |
| `/` | `src/home.liquid`, `src/content/pages/home.md` |
| `/{council}/`, `/{council}/members-leaders/` | `src/council.liquid`, council Markdown, `src/lib/council-pages.js` |
| `/resources/`, `/news-events/` | `src/listing.liquid`, JSON datasets |
| `/news-events/news/{slug}/`, `/news-events/events/{slug}/` | `src/article.liquid`, `src/lib/filter-pages.js` |
| `/search/` | `src/search.liquid`, `js/search.js` |
| `/admin/` | `src/admin.liquid`, `public/admin/config.yml` |

Legacy council URLs redirect via `src/redirects.11ty.js`. Hero URLs under
`/_astro/` are intentionally preserved by Eleventy; do not remove them because
their names reference the old framework.

## Deployment and rollback

Output remains `_site/`; canonical origin remains `https://www.councils.gov`.
Cloud.gov Pages' entry point is `npm run pages`; actual platform settings still
require owner verification. Set `BASEURL` for a pathname-prefix deployment.
Do not build root/prefix concurrently into `_site/` or publish private
`.migration/` evidence. A local command switch is not a production deployment.

Rollback uses the baseline commit and original lockfile in a **separate clean
checkout**, not retained Astro dependencies or destructive resets here. Reconcile
later content edits before deploying older source. See
[the cutover plan](docs/cutover-plan.md) for checks and owner-executed procedures.
