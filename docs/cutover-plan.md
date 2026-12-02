# Eleventy cutover plan

**Status: owner-authorized local command cutover applied; not deployed.**

Default build/pages, development/start and preview commands now use Eleventy.
The owner subsequently authorized unused legacy removal. Astro source/tooling
and rollback scripts are removed; rollback uses the baseline in a separate
checkout. No commit, push or platform change occurred. Outstanding acceptance
findings below are not passed or waived.

The owner chose not to upgrade Astro and deferred accessibility acceptance until
after cutover. Neither decision establishes that the other gates have passed.

## Go/no-go checklist

| Check | Current disposition | Needed before cutover |
| --- | --- | --- |
| Root/prefix builds and automated contracts | Passing after dependency batches | Rerun against the exact proposed release tree and installer |
| Visual parity | Final stabilized recapture/review still open | Review remaining differences, including approved pagination changes; do not raise thresholds |
| CMS save contracts | In-memory UI saves and DOM round trips pass | Non-production proxy/filesystem, media and editorial-workflow verification; owner OAuth check without production publishing |
| Search.gov/DAP | Local root/prefix live results and DAP initialization pass | Owner disposition of preview-domain/autocomplete/reporting checks; do not send deliberate analytics/click tests without approval |
| Dependencies | Legacy removal complete; fresh audit reports zero vulnerabilities | Recheck the exact release tree; no general security clearance implied |
| Accessibility | Owner-deferred post-cutover | Assign follow-up owner and verification window; keep known overflow and human-check findings open |
| Platform configuration | Not available in this checkout | Confirm actual Cloud.gov Pages build command, Node/npm versions, publish directory and BASEURL handling |
| Release authorization | Local command cutover requested and applied | Confirm production target/settings and outstanding dispositions before platform deployment |

Supporting evidence: `docs/migration.md`, `docs/cms-acceptance.md`,
`docs/integration-acceptance.md`, and `docs/dependency-remediation.md`.

## Applied local command switch

Keep the installed preset CLI and site-owned configuration. The applied script
mapping preserves `_site/` and the existing deployment entry point:

| Script | Current value |
| --- | --- |
| `build` | `npm run build:eleventy` |
| `pages` | `npm run build` (unchanged alias, now resolves to Eleventy) |
| `dev` / `start` | `npm run dev:eleventy` |
| `preview` | `npm run preview:eleventy` |

Retain the explicit Eleventy scripts. Astro commands are removed. No `federalist`
script exists. If the platform calls something other than `npm run pages`,
review that command explicitly.

`studio-eleventy build` cleans its configured output directory before building.
Do not run root and prefix builds concurrently against the same `_site/`.
Confirm the normal platform process uses fresh output and does not overlay
Eleventy output onto stale Astro assets.

## Release validation

In a reviewed release checkout, use the exact approved Node/npm toolchain and
`npm ci` with its lockfile. npm 10.8.2 is the verified installer; npm11 has not
been revalidated after legacy removal. A fresh installation and root/prefix
production builds pass under Node 22.19.0/npm 10.8.2 after removal.

Run the default build at root, then the same checks at the preview
prefix. Default pages builds and the listed root/prefix CMS/browser/asset/route
checks pass after cleanup. Commands for repeat validation:

```sh
npm ci
npm run pages
npm test
PLAYWRIGHT_CHANNEL=chrome npm run test:browser
PLAYWRIGHT_CHANNEL=chrome npm run test:cms-startup
PLAYWRIGHT_CHANNEL=chrome npm run test:cms
PLAYWRIGHT_CHANNEL=chrome npm run test:cms-save
npm run test:parity -- root
node tools/migration/check-assets.js root
BASEURL=/migration-preview npm run pages
BASEURL=/migration-preview PLAYWRIGHT_CHANNEL=chrome npm run test:browser
BASEURL=/migration-preview PLAYWRIGHT_CHANNEL=chrome npm run test:cms-save
npm run test:parity -- prefix
node tools/migration/check-assets.js prefix
```

The evidence-dependent parity tools need the private baseline locally; do not
publish `.migration/` or copy it into deployment input. Browser checks require
the specified Chrome or an explicitly provisioned Playwright browser.

Supply reviewed deployment environment values through the approved platform
process. `BASEURL` is a pathname prefix, not an origin. The canonical origin is
still `https://www.councils.gov`; Search.gov affiliate is `councils-gov` and DAP
agency is GSA. Never copy tracked `.env` contents, keys, callback URLs or tokens
into these instructions or test reports.

## Approved legacy removal — completed

Removed unused Astro pages/layouts/components, TypeScript helpers/configuration,
Astro integrations, direct React/types, marked, PapaParse/types and TypeScript.
The obsolete Astro baseline-capture command is removed; saved baselines and
comparison tools remain. React remains transitively required by Decap. Do not remove
shared packages by association: Sharp remains used by `src/lib/hero.js`,
gray-matter by Eleventy content loading, and Sass/USWDS by the preset/site build.
CMS-managed Markdown, datasets, media and unused CSVs are preserved.

The public `/_astro/white_house_hero.*.webp` compatibility URLs remain required
even after Astro tooling is removed. They are generated by site-owned Eleventy
code, not evidence that Astro must remain installed.

The reviewed lockfile removes 237 entries without changing retained versions.
Clean install, root/prefix regression checks and fresh audit pass; the audit
reports zero vulnerabilities. Matched production assets are byte-identical with
the pre-cleanup dependency tree. Preserve
the baseline commit and its original lockfile for rollback outside the active
Eleventy checkout; never reset or discard unrelated work here.

## Deployment and rollback (owner-executed)

1. Record the approved release commit, platform settings and rollback source.
   Coordinate a content-edit window so accepted CMS changes are not lost.
2. Deploy through the normal authorized preview/release process. Verify home,
   council and article routes, redirects, resources/news filters, search,
   images/documents and admin configuration on the actual domain.
3. Stop or roll back for unexpected missing content/assets, broken routes,
   search failure or CMS contract regressions. Do not use production CMS writes
   as a smoke test.
4. Roll back through the platform to the reviewed pre-cutover release, or rebuild
   the baseline in a separate checkout with its original lockfile/environment.
   Reconcile approved post-baseline content edits before deploying an older
   source snapshot; rollback must not silently discard content.
5. Keep accessibility follow-up and approved integration reporting checks open
   after cutover. Record outcomes without credentials or analytics payloads.

Always verify `_site/` was built for the intended root or preview prefix before
uploading it. A local build is not an approved production deployment artifact.
Private baselines and evidence are never deployable source.
