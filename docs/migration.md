# Eleventy migration status and evidence

**Status: Eleventy port implemented; parity verification in progress.** Astro remains the
active production toolchain. Do not deploy this branch as a completed migration.

## Baseline

- Branch: `migration/eleventy-parity`; baseline commit:
  `00d6a2da102af560d9221b82709c2f655ca8e153`.
- Repository was clean before the migration branch was created.
- Runtime used for capture: Node 26.13.0, npm 11.20.0. The site requirement remains
  Node >=22.19.0; the minimum supported runtime has not yet been exercised.
- Existing commands remain active: `npm run build`, `npm run dev`, `npm start`,
  `npm run preview`, and `npm run pages`.
- Root and `/migration-preview` Astro production builds pass. Each produces
  73 HTML documents: 33 content/admin documents and 40 redirect documents;
  640 total files, including public media/documents and generated bundles/images.
- Private snapshots: `.migration/astro-root/`, `.migration/astro-prefix/`.
  Manifests record file hashes, routes, metadata/headings, dependency versions and
  integrity hashes, commands, runtime requirements, and source/data file hashes.
  These are local evidence, not Eleventy input or public assets.
- Baseline scripts do not copy `.env` or emit credential values. Build output can
  contain public API configuration, so evidence must remain private and ignored.

## Capture commands

Run each snapshot once; capture refuses to replace an existing snapshot:

```sh
npm run baseline:capture -- root
npm run baseline:capture -- prefix
npm test
```

`tools/migration/browser-baseline.js` uses Playwright Chromium, versioned local
TTF fonts served through mocked Google Fonts CSS, mocked Search.gov results, UTC,
an English locale, light color scheme, and device scale 1. It waits for fonts,
hero decoding, and finite animations. Analytics/autocomplete network requests are
disabled during capture, not removed from site output. Browser logs and remote
request URLs are deliberately not recorded because they can contain credentials.

Initial browser capture may use `PLAYWRIGHT_MODULE` pointing to an available
Playwright ESM entry without modifying the baseline lockfile. The eventual
regression suite needs its own pinned development dependency, justified by real
browser/screenshot/interaction testing unavailable from Node unit tests.

Planned widths: 375, 479, 480, 639, 640, 768, 1023, 1024, 1199, 1200, 1440.
All rendered pages are included; selected widths additionally capture expanded
banners, cards, navigation, selected facets, and mocked search results.
Astro capture completed with installed Google Chrome 158.0.8127.37 because the
Playwright Chromium installer timed out twice. Root and prefix together cover
726 page/viewport combinations and 1,026 screenshots. Keep comparisons on the
same browser version; capture does not establish visual parity by itself.

## Confirmed decisions

The owner confirmed **`councils-gov`** for Search.gov forms, autocomplete,
results, and click tracking. Approved custom-card, plain-JavaScript/no-Pagefind,
and presentation/Markdown parity exceptions are recorded in
`docs/agents.site.md`.

The current site lockfile resolves USWDS **3.13.0**. The inspected preset checkout
and reference-project lockfile now resolve **3.14.0**, contrary to the earlier
review premise. Preserve 3.13.0 explicitly when installing the migration stack.
Do not modify the preset or reference repository.

Verified remote preset revisions:

- v0.4.1: `e0f9ef1b94bd204735d3b559b1471d406a34fee7`; package accepts
  USWDS `^3.13.0`.
- v0.5.0: `b76bb336dd76accb9be6a2f97e73a57bdef2d245`; current package accepts
  USWDS `^3.14.0`.
- Both admin entries register shared components asynchronously via a proxy.
  Neither exposes a direct `ready` export; calling and awaiting a registration
  method waits for the runtime and shared registrations. The site card must
  replace the shared registration before `CMS.init()`.

The migration pins the exact v0.4.1 commit, Eleventy 3.1.6, Playwright 1.58.2,
and USWDS 3.13.0 (including a root override). Installed preset build, Markdown,
USWDS runtime, SVG sprite, and redirect APIs are in use. Admin readiness and
site component registration pass installed-runtime browser checks. Installation
reported Decap peer warnings and 21 audit findings; no automatic audit fix was
run. Root overrides now retain all pre-existing resolved dependency versions;
comparison against the baseline reports zero version upgrades. Sharp 0.35.3 is
explicitly retained for reproducible hero generation. The latest audit reports
23 findings (4 moderate, 18 high, 1 critical); the critical finding is in retained
Astro tooling. Decap/shared-preset dependencies and retained Sharp also carry
findings. These are unresolved release risks, not an endorsement of deployment;
do not apply broad fixes or change the shared preset incidentally.

## Parallel Eleventy commands (not production defaults)

```sh
npm run build:eleventy
npm run dev:eleventy
npm run preview:eleventy
PLAYWRIGHT_CHANNEL=chrome node tools/migration/browser-smoke.js
node tools/migration/check-parity.js root
```

The preset CLI uses `asset.config.js`; `eleventy.config.js` explicitly selects
`src/`, `src/_includes/`, `src/_data/`, and `_site/`. CMS source folders are
ignored as templates and read without modifying them. Authored Markdown runs
through the preset filter, never through Liquid. Exact legacy styles are
site-owned compatibility overrides. New browser interfaces use plain JavaScript,
not React or Pagefind. `npm run build`, `dev`, `preview`, and `pages` remain Astro.

The current port generates all 73 baseline HTML routes (33 pages and 40 redirects),
plus preset redirect JSON and sitemap files. Root build passes. Resources and
news listings include no-JavaScript full results and browser pagination; all
council pages and eight news articles are implemented. Search.gov forms,
autocomplete, results and clicks use the approved affiliate. Custom cards retain
HTML-comment serialization and their original expanded-grid interaction.

## Existing defects and coverage gaps (not migration regressions)

- Search results default to `restorethegulf`, while forms default to
  `councils-gov`; owner approved consistent `councils-gov` during migration.
- Autocomplete configuration appears to render literal `{affiliate}` instead
  of the configured affiliate. Correct alongside the approved affiliate fix.
- Root-relative icon URLs in `src/styles/global.scss` are not rewritten by
  Astro's `BASEURL` or Eleventy HTML Base. Prefix behavior needs browser checks
  and focused relative asset URL fixes in the migrated styling pipeline.
- Current JSON contains eight news records and no event records. Event rendering,
  multiple news pages, empty collections, malformed optional fields, and missing
  dates require isolated synthetic fixtures, not authored-content changes.
- Existing `src/styles/fonts.css` uses CSS-variable expressions inside `url()`;
  the active shell loads Google Fonts instead. Do not assume the unused local
  font stylesheet establishes current production behavior.
- Existing `.env` is tracked. Do not reproduce its values or change credential
  storage as incidental migration work; consider a separate owner-led audit.
- Existing card serialization places full content inside the description body
  only when description is nonempty. An empty description plus full content
  produces a button controlling a missing element. An explicit baseline test
  recorded this defect. The owner approved emitting the full-content container
  independently of the description. This focused fix is implemented and unit
   tested; browser DOM round-trip verification passes. Existing authored blocks
  have not been rewritten.

## Checks and remaining acceptance gates

- Passed: Astro root build, Astro prefix build; baseline-tooling tests for
  metadata inventory/redaction, redirect detection, prefix-aware static serving,
  and the existing card serializer. These tests are not evidence of Eleventy parity.
- Passed: Eleventy root build; 13 Node tests including filter union/intersection,
  legacy council bookmarks, missing/malformed dates, unsafe URL handling,
  bounded pagination, and synthetic event derivation. All baseline HTML routes
  are present. Heading comparisons normalize entity encoding and whitespace;
  listing headings require browser comparison because unpaginated source differs.
- Passed: root and prefix Eleventy builds and browser smoke tests for resource
  pagination/filter/reset, CAIOC alias, card exclusivity, and mocked Search.gov
  highlighting, history, and click affiliation. The grid-utility/native `hidden`
  conflict is fixed with scoped CSS. Both HTML route sets match the baseline;
  normalized title/heading checks pass outside listings.
- Initial root Eleventy capture completed (363 page/viewport combinations), with
  no recorded browser/local-request errors. Sampled computed styles differ only
  by a 0.016px resource-heading width at 1024px. This capture precedes the final
  listing-visibility fix and must be refreshed before visual acceptance. Prefix
  capture completed with 513 screenshots, but recorded 404 local responses for
  root-relative launch, close, and filter expand/collapse CSS icons. Computed-style
  agreement is not a pixel-parity claim. All four icon paths now use a Sass
  configuration variable: Astro retains its original default; the Eleventy entry
  selects relative paths. Rebuilt prefix smoke tests pass. The new capture labeled
  `eleventy-prefix-icons-fixed` completed: 363 page/viewport combinations, 513
  screenshots, and zero recorded browser or local-request failures. Original
  evidence is retained. Pixel comparison and accessibility acceptance remain open.
- CMS editor DOM fixture round trips pass for existing CIOC comment blocks,
  captioned images, and the approved empty-description fix. These tests call the
  unchanged site editors in a browser DOM; installed Decap startup also passes,
  but authenticated save remains unverified.
- Homepage hero URLs and bytes now match both baselines, generated from the
  unchanged source without Astro. The root baseline enlarged to 1920x1280;
  prefix remained 1900x1267. Both old generated variants and the original source
  URL remain available. Full title/social/canonical metadata checks pass at root
  and prefix; listing headings still require browser comparison.
- Root asset checks pass for 534 baseline asset hashes, sitemap location sets,
  and all 40 redirect destinations. Only framework JS/CSS bundles, XML syntax,
  and the approved editor fix are excluded from byte identity. The sitemap
  retains the existing Admin location. Prefix asset and sitemap checks also
  pass. Prefix redirect comparison records 35 legacy destinations lacking the
  mount: Eleventy correctly retains `/migration-preview` for those local targets,
  rather than reproducing the baseline escape to root. This is an explicit
  deployment-prefix compatibility correction, not byte-identical redirects.
- Installed Decap startup checks pass at root and prefix: local config loads,
  GitHub login renders with network access blocked, and site image/card editors
  retain their fields and HTML-comment format. Authenticated local save remains
  verified with Decap's isolated in-memory `test-repo` backend at root and prefix:
  automatic local login, an existing Homepage field edit, and persistence pass.
  Parsed frontmatter preserves all other hidden/unknown Homepage fields. This
  is not production OAuth or filesystem-proxy verification. Real card-widget and
   dataset preSave saves were still pending at this stage; expanded coverage is
   recorded in the CMS follow-up below. No production publishing occurred.
- Pixel comparison of the pre-hero prefix capture reviewed 502 screenshots and
  flagged 283 (>0.1% changed pixels or height mismatch). This is not a parity
  pass. Empty-string Liquid conditions were found to add empty intro wrappers
  and agency-link footers; they are fixed. The fresh root `layout-fixed` capture
  compared 502 screenshots and flagged 252 for review. Further fixes restore
  breadcrumb inter-item whitespace, the empty-search prose wrapper, hidden
  single-page pagination, and resource pagination placement inside the card
  grid. Root smoke and asset checks pass. The focused `spacing-fixed` capture
  completed for CSIOC, resources, news listing, and search at all 11 widths:
  44 combinations, 72 screenshots, 35 flagged for review. All compared page
  heights now match; one mobile search screenshot has a width mismatch. Further
  breadcrumb whitespace correction is applied after this capture. Text/icon
  pixel differences remain; full root/prefix recapture and review are pending.
- The 13 Node contract tests pass under Node 22.19.0. Minimum-runtime production
  build and clean lockfile installation still need verification. axe-core
  4.14.1 automated checks on six representative pages pass for both Astro and
  Eleventy: no violations, with the skip link first and visibly focused. An
  initial Eleventy check collided with a rebuild and was rerun successfully. This
  does not replace manual keyboard, zoom/reflow, or screen-reader acceptance.
- Isolated `npm ci --ignore-scripts` fails with retained Astro's `satteri@0.10.4`
  optional platform packages missing from the lockfile. Regenerating in the
  isolated directory does not fix it; the registry returns 404 for
  `@bruits/satteri-darwin-arm64@0.10.4` (the second missing package is
  `@bruits/satteri-linux-x64-musl`). No repository files were overwritten with
  the isolated lockfile. Clean-install reproducibility remains blocked; do not
  upgrade unrelated Astro tooling without agreement or claim `npm ci` passes.
- Toolchain resolution: the same isolated lockfile successfully installs with
  `npm@10.8.2 ci --ignore-scripts --no-audit --no-fund`. The tested npm 11.20.0
  path still fails; no optional-package metadata was fabricated. A full preset
  CLI prefix production build from that clean npm10 dependency tree passes
  under Node 22.19.0 without copying `.env`. Use npm 10.8.2 for this verified
  installation path; install-script execution itself has not been verified.
  Subsequent isolated `npm@10.8.2 ci` with install scripts enabled also passes.
- Rendered isolated fixtures pass: 25 news items across three pages, event
  summary and five related links, literal authored Liquid, absent thumbnails,
  missing/malformed optional resource values, unsafe URL rejection, and a truly
  empty collection. These fixtures copy source to approved temporary storage;
  CMS-managed repository content remains untouched. Empty-string thumbnail,
  caption, and author guards were corrected after this test exposed them.
- Full latest prefix capture (`eleventy-prefix-acceptance-review`) completed:
  363 combinations; comparison of 502 non-Admin screenshots flags 142 for
  review. Root `acceptance-review` compared 502 screenshots and flags 140 for
  review. These captures precede the approved mobile reflow fix and article-date
  timezone correction. Visual review identified related-item dates shifted by a
  day: Astro articles use the build-host timezone, while client listings use the
  browser timezone. Article derivation now retains host formatting rather than
  silently using UTC. No visual acceptance or
  default-tooling cutover is authorized by these counts alone.
- Keyboard/reflow regression checks pass for skip-link focus/activation, mobile
  menu Enter/Escape, and card Enter toggles in a reduced-motion browser context.
  At 320px, resources overflow horizontally by 166px in both Astro and Eleventy;
  pagination's minimum width stretches the result grid. This is a confirmed
  pre-existing accessibility defect, not acceptance. Agree on a narrow
  responsive-pagination remediation before cutover; do not silently redesign.
  Owner approved narrow responsive-pagination remediation on November 25.
  Eleventy now wraps pagination controls at <=30rem without changing desktop
  rules. Rebuilt checks at 320px pass on all five tested routes with no horizontal
  overflow, and browser smoke passes. The baseline defect remains recorded;
  this approved mobile deviation must be distinguished from parity regressions.
  Human screen-reader and true browser-zoom checks are still required.
- Read-only production integration checks: DAP's JavaScript endpoint returns
  HTTP 200 with JavaScript content type. Search.gov's live results request failed
  at the network layer (credential/URL/error details suppressed). No click or
  analytics event was sent. Search.gov live acceptance remains blocked; mocks
   verify behavior but cannot prove the live integration. The browser-based live
   follow-up below supersedes this earlier results-availability blocker.
- Latest date/reflow root focused capture completes 33 combinations and 53
  screenshots, with 25 flagged. Mobile resource heights now intentionally differ
  because the approved fix removes overflow and wraps cards at the true viewport
  width; desktop geometry is retained. Article date correction reduces the
  sampled Summit initial-state difference below the 0.1% review threshold.
  Banner inline-icon/text and mobile search width differences remain open.
  Rebuilt prefix keyboard, CMS save, smoke, assets, and full metadata checks pass.
- Node 22.19.0 production asset compilation and prefix Eleventy template build
  pass using installed dependencies and isolated outputs. These are separate
  component checks, not a clean-install end-to-end production acceptance pass.
- Not yet passed: complete asset/metadata comparison,
  screenshot comparison, CMS fixture round trips, keyboard,
  contrast, zoom/reflow, reduced-motion, or representative screen-reader checks.
- No accessibility compliance or production integration availability is claimed.

### Visual parity follow-up

- Restored banner lock-icon whitespace, the identifier's space before Visit
  USA.gov, pagination arrow SVGs/text wrappers, search pagination left alignment,
  and the original filter-pill label/remove-icon markup. Browser smoke now checks
  pagination markup and successful prefix-aware filter-icon loading.
- Chrome updated from 158.0.8127.37 to 158.0.8127.89. Original baseline evidence
  remains unchanged. New Astro captures render the saved immutable root/prefix
  build snapshots with the current browser. `compare-screenshots.js` accepts an
  optional fourth argument naming that baseline capture; browser-version and
  pixel-threshold checks remain unchanged.
- Full `visual-parity-final-v2` comparisons against the refreshed baseline
  reviewed 502 non-Admin screenshots each: 14 root and 11 prefix flagged. Search
  has no flagged screenshots at any captured width/state. These counts are not
  final acceptance: lazy portraits and interaction transitions raced capture.
- Capture tooling now scrolls to trigger visible lazy images, waits for their
  decoding with a bounded timeout, and waits for finite interaction animations.
  Interrupted `visual-parity-stable` runs are incomplete evidence, not passes.
- Resource-card differences at 1024px trace to USWDS utility precision: Astro's
  precompiled thirds use 33.3333%, while preset Sass emits 33.3333333333%. A scoped
  desktop resource-grid override restores the baseline geometry. Final stable
  root/prefix recapture and review after this override are still pending.
- Root/prefix browser smoke and asset checks pass after the markup fixes. Root
  keyboard/reflow checks also pass. Narrow resource screenshots intentionally
  differ due to the previously approved pagination remediation. Populated mobile
  search still has the baseline pagination overflow; this is not a new migration
  defect or a claim of accessibility acceptance.

### CMS save follow-up

- Expanded installed Decap UI saves pass at root and `/migration-preview`:
  Homepage hidden fields; resource/news title edits; title-derived news/event
  slugs; distinct missing/blank IDs; repeat-save ID stability; dataset order,
  relations and unknown fields; custom-card insertion with expanded content;
  and reopening/editing an existing card with other card fields/order retained.
- All fixture mutations and publishing stayed in Decap's in-memory `test-repo`
  backend. CMS-managed repository files and the production schema are unchanged.
  The existing editor DOM round-trip suite and all 13 Node tests also pass.
- Production OAuth, filesystem-proxy editing, media uploads and non-production
  editorial-workflow acceptance remain open. See `docs/cms-acceptance.md` for
  the test commands, evidence files and owner-assisted verification procedure.

### Live integration follow-up

- December 1 root and `/migration-preview` browser checks pass against live
  Search.gov: HTTP 200, valid result shape, 20 rendered results and 47 total for
  the fixed `council` query. Approved affiliate configuration is consistent in
  forms, autocomplete setup and the live request. Direct Node requests still
  fail at the network layer; Chrome succeeds without weakening TLS.
- DAP returns HTTP 200/nonempty JavaScript, retains one GSA script tag, and its
  live downloaded script initializes `gas` and `dataLayer` locally. Downstream
  tracker requests are blocked. No analytics or Search.gov click events are sent.
- The explicit opt-in check is `npm run test:integrations -- --live`; private
  evidence records statuses/counts, never API keys, full API URLs or service
  error bodies. Root browser smoke and all 13 Node tests also pass.
- Production-domain checks, live autocomplete suggestions and DAP reporting are
  not established by local acceptance. See `docs/integration-acceptance.md`.

### Dependency risk follow-up and accessibility scheduling

- December 1 refreshed audit: 21 affected packages (1 critical, 17 high,
  3 moderate). No dependency versions changed. A repeatable audit/lockfile
  summary is available in `tools/migration/dependency-risk.js`.
- `docs/dependency-remediation.md` separates patch candidates, the exact-pinned
  Decap trim chain, Sharp image-parity review, major glob/minimatch changes and
  retained Astro/runtime decisions. Latest Astro requires Node >=22.23.4,
  exceeding the current verified 22.19.0 minimum. No broad audit fix was applied.
- Owner deferred #4 accessibility acceptance until after cutover. Existing
  findings and human checks remain outstanding; no compliance or deployment
  approval is claimed. Other acceptance gates are unchanged.

### Approved YAML/CSS dependency patches

- Applied only `js-yaml` 3.15.2/4.3.2 and `source-map-js` 1.2.2 lockfile entries.
  Isolated npm 10.8.2 clean install with scripts passes under Node 26.13.0 without
  lockfile changes. Minimum-runtime installation was not rerun for this batch.
- Root/prefix builds, CMS startup/save/round trips, browser smoke, route/metadata
  and asset/sitemap/redirect checks pass; all 13 Node tests and prefix rendered
  fixtures pass. Of 3,206 output files, only the admin bundle differs from the
  pre-patch build in each mode; public HTML/CSS/images remain byte-identical.
- Post-patch audit removes YAML/CSS findings and reports 20 affected packages
  (1 critical, 16 high, 3 moderate). Other remediation batches remain open.
  See `docs/dependency-remediation.md` and private patch evidence.

### Approved Decap trim dependency patch

- Applied Decap-scoped trim 0.0.3 override and one lockfile package update;
  no other dependency versions changed. Isolated npm10 clean install passes
  under Node 26.13.0. The prebuilt Decap bundle already embeds patched trim,
  confirmed by the new module regression test, not a generic regex search.
- All 17 Node tests and root/prefix build, CMS startup/save/round-trip, browser,
  asset and route/metadata checks pass. All 3,206 output files are unchanged
  in each mode. Private evidence is `.migration/trim-patch-result.json`.
- Latest audit reports 11 affected packages (1 critical, 7 high, 3 moderate).
  Sharp, SVG/glob and retained Astro/runtime decisions remain open; this is not
  general CMS security acceptance. See `docs/dependency-remediation.md`.

### Approved Sharp image-decoder patch

- Applied Sharp 0.35.6 direct pin/override and required native/helper subtree;
  no unrelated dependency versions changed. Isolated npm10 clean install with
  scripts passes under Node 26.13.0; minimum Node/platform checks were not rerun.
- Separate-process comparison confirms identical bytes, pixels and dimensions
  for both hero variants and harmless PNG/JPEG/WebP/AVIF/SVG thumbnail fixtures.
  All 3,206 root/prefix output files are byte-identical. CMS, browser, assets,
  route/metadata and all 17 Node tests pass. This does not close full visual
  review, actual CMS uploads or general malicious-image acceptance.
- Audit now reports 9 affected packages (1 critical, 5 high, 3 moderate).
  SVG/glob and retained Astro/runtime decisions remain open. Evidence:
  `.migration/sharp-patch-result.json`; plan: `docs/dependency-remediation.md`.

### Site-scoped SVG/glob update

- Applied only the SVG plugin's glob ^13 dependency override to 15.0.0 and its
  required subtree; nested svg-sprite glob 7 remains unchanged. Shared preset
  source/versions untouched; no upstream approval claimed.
- Isolated npm10 installation passes. Plugin compilation also passes on Node
  22.19.0. Discovery order changes, but both icon file sets, sprite hashes and
  fixed-name markup match. Root/prefix build, browser, route/asset checks and
  all 17 Node tests pass; all 3,206 output files are byte-identical.
- Audit now reports 7 affected packages (1 critical, 5 high, 1 moderate), all
  retained Astro stack. Evidence: `.migration/glob-patch-result.json`;
  remaining runtime decision: `docs/dependency-remediation.md`.

### Owner decision: skip the Astro upgrade

- The owner prefers avoiding an Astro upgrade because the migration intends to
  remove it. Keep current Astro/Node versions unchanged and focus on remaining
  acceptance and cutover planning. The seven legacy findings remain documented
  and open, not remediated or security-approved.
- Legacy dependency removal requires the applicable acceptance gates and an
  approved switch to Eleventy commands/deployment. Retain rollback via the
  baseline commit in a separate checkout; rerun installation/audit after removal.
  No removal, commit, push or deployment is authorized by this decision alone.

## Rollback and deployment

### Owner-approved unused legacy cleanup

Removed unused Astro components/pages/layouts, TypeScript helpers/configuration,
direct Astro/React/marked/PapaParse/TypeScript packages and obsolete capture/
rollback commands. Active Eleventy partials/JS, shared styles, authored content,
datasets/CSVs, media and compatibility hero URLs remain. React stays only as a
transitive CMS dependency. Rollback uses the baseline in a separate checkout.

Fresh npm10 clean install and root/prefix production builds pass under Node
22.19.0; all 17 unit tests and root/prefix CMS/browser/route/asset checks pass.
The lockfile removes 237 entries without retained-version upgrades. Latest audit
reports zero vulnerabilities. Matched production bundles/CSS are byte-identical
with the pre-cleanup dependency tree; HTML/media are unchanged. Evidence:
`.migration/npm-audit-legacy-removal.json` and
`.migration/legacy-matched-production.json`.

This supersedes the earlier retained-tooling statements below. No commit, push
or deployment occurred; visual/external/deferred accessibility gates remain open.

### Owner-authorized local command cutover

Default build/pages, development/start and preview now use Eleventy. Explicit
Astro rollback scripts remain and no legacy dependencies were removed/upgraded.
Root/prefix default pages builds, CMS startup/save/round trips, browser smoke,
73-route metadata parity and 534-asset/sitemap/redirect checks pass; all 17 Node
tests pass. Prefix compilation also passes with Node 22.19.0/npm 10.8.2 against
the installed tree. Logs: `.migration/cutover-root-build.log` and
`.migration/cutover-node22-prefix-build.log`.

This supersedes the earlier preparation-only command status, not the remaining
visual/external acceptance findings. No commit, push or production deployment
occurred; platform settings are not available in this checkout. See
`docs/cutover-plan.md` for applied mappings and remaining release checks.

Prepared `docs/cutover-plan.md` with command mappings, go/no-go checks,
platform configuration questions, release validation, later legacy removal and
owner-executed rollback. Default commands now use Eleventy following the owner
request; dependency removal and platform deployment have not been performed.

Nothing has been committed, pushed, or deployed. Astro dependencies, source,
configuration, and lockfile remain available. For a rollback, use the baseline
commit in a separate clean checkout rather than resetting or discarding unrelated
work. Install from its lockfile with `npm ci`, run `npm run pages` with the
deployment's original environment and `BASEURL`, and publish `_site/` only through
the normal owner-approved deployment process. Baseline evidence is not deployable
source and must not be uploaded as a public artifact.

Final Eleventy deployment instructions require disposition of root/prefix,
visual, behavior, CMS, integration and dependency risks. Accessibility acceptance
is owner-deferred until after cutover; its outstanding findings must remain
tracked rather than presented as passed.
