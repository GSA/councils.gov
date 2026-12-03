# Dependency remediation decisions

## Latest status: legacy removal completed

The owner authorized removing unused legacy tooling after the local Eleventy
cutover. Removed direct Astro/integrations, React/types, marked, PapaParse/types
and TypeScript; 237 lock entries removed without upgrading retained versions.
React remains transitively required by Decap, not by site components.

Fresh npm10 clean installation with scripts and root/prefix production builds
pass on Node 22.19.0. All 17 unit tests and root/prefix CMS/browser/route/asset
checks pass. A fresh audit reports **zero vulnerabilities**, removing the seven
retained Astro findings without an Astro upgrade. This supersedes the historical
pending-removal/audit status below, not outstanding visual/external acceptance.

Evidence: `.migration/npm-audit-legacy-removal.json`,
`.migration/legacy-clean-install.log`, `.migration/legacy-{root,prefix}-build.log`
and `.migration/legacy-matched-production.json`. Matched production bundles/CSS
are identical with the pre-cleanup dependency tree; earlier expanded bundles
and source maps account for build-mode differences in the raw root inventory.

## Assessment — December 1, 2026

The refreshed audit reports **21 affected packages: 1 critical, 17 high,
3 moderate**. The earlier 23-package audit remains historical evidence. A
changed count is not proof of remediation: no dependencies were changed during
this assessment, and advisory data can change independently of the lockfile.

Capture and summarize without applying fixes:

```sh
npm audit --json > .migration/npm-audit-current.json
node tools/migration/dependency-risk.js
```

`npm audit` exits nonzero when vulnerabilities are found. Confirm the JSON has
valid metadata rather than a registry error. The summary joins affected paths
to the current lockfile; private evidence is `.migration/dependency-risk.json`.
Do not use `npm audit fix --force` or broad dependency overrides.

## Proposed separately approved batches

| Batch | Current → candidate | Required evidence before adoption |
| --- | --- | --- |
| YAML/CSS patches | `js-yaml` 3.15.1 → 3.15.2 and 4.3.1 → 4.3.2; `source-map-js` 1.2.1 → 1.2.2 | Keep each YAML major; review lockfile-only diff; root/prefix build and asset/content parity; all CMS save/round-trip and unit/browser tests. |
| CMS trim patch | `trim` 0.0.1 → 0.0.3 | Decap parents request exact 0.0.1, so this needs a reviewed site-owned scoped override or upstream fix, not ordinary resolution. Test rich-text parsing, existing cards, images, hidden fields and resource/news saves. Successful functional tests do not establish malicious-input safety. |
| Image decoder patch | `sharp` 0.35.3 → 0.35.6 | Update both direct dependency and existing override; clean install; compare generated image bytes/hashes, dimensions and root/prefix visual output; test approved media fixtures. |
| SVG glob chain | `glob` 13.0.7 and `minimatch` 10.2.6 | Registry latest is glob 15.0.0/minimatch 11.0.10: major changes, not a patch-only fix. Review parent compatibility with preset owner; verify sprite assets and rendered icons. |
| Retained Astro stack | Astro 7.2.4, Vite 8.2.1, devalue 5.9.0, undici 8.10.0, SVGO 4.0.2, smol-toml 1.8.0, Zod 4.4.3 | Preserve rollback tooling. Latest Astro 7.4.13 requires Node >=22.23.4, above the site's current minimum 22.19.0. Approve a runtime decision or verify another patched version; test the Astro rollback build as well as Eleventy. Do not upgrade blindly within the existing caret range. |

Candidates above were confirmed through registry metadata, not installed or
accepted. Decap's inherited `trim` finding accounts for multiple affected parent
packages; clearing that one chain may reduce several audit rows at once.

The installed `@11ty/eleventy-img` 7.1.1 requests Sharp `^0.35.5`; the site override
currently forces 0.35.3. This is a known compatibility pin, not a security fix.
It requires an explicit image-parity decision before changing it.

## Approved YAML/CSS patch batch — completed

The owner approved this batch. Only three existing lockfile entries changed:
`js-yaml` 3.15.1 → 3.15.2, `js-yaml` 4.3.1 → 4.3.2, and `source-map-js`
1.2.1 → 1.2.2. No manifest, override, shared preset, Sharp, Astro or other
dependency version was changed. Registry resolution was reviewed in temporary
storage; its unrelated platform metadata and source-map-js minor update were
excluded. Exact registry tarball integrity values were retained for the patches.

- An isolated npm 10.8.2 `npm ci` with install scripts passed under Node 26.13.0;
  it left the approved lockfile unchanged. This is not a new Node 22.19.0 test.
- Root and `/migration-preview` builds pass, as do CMS startup, UI save,
  editor round-trip and browser smoke suites. All 13 Node tests pass; the
  prefix rendered-fixture suite also passes.
- Both modes retain all 73 routes with zero title/heading/metadata differences;
  534 legacy asset hashes, sitemap location sets and redirect checks pass.
- Before/after inventories contain 3,206 files in each mode. Only
  `assets/js/admin.js` changed, as expected from bundled YAML parsing. Public
  HTML, CSS, images and all other assets are byte-identical. This verifies
  patch-output stability, not completion of the earlier visual acceptance gate.
- The post-patch audit no longer flags `js-yaml` or `source-map-js`. It reports
  20 affected packages (1 critical, 16 high, 3 moderate). It also newly reports
  the unchanged `@11ty/eleventy-img` package as an inherited Sharp finding;
  that explains why removing two findings reduces the aggregate count by one.

Evidence: `.migration/yaml-css-patch-result.json`,
`.migration/yaml-css-output-{root,prefix}.json`,
`.migration/yaml-css-clean-install.log`, and `.migration/npm-audit-yaml-css.json`.
The Astro batch remains unresolved; Sharp and SVG/glob were subsequently
approved and completed below.

## Approved Decap trim batch — completed

The owner approved a site-owned override scoped to Decap:
`"decap-cms": { "trim": "0.0.3" }`. Only the `trim` lockfile entry changes
from 0.0.1 to 0.0.3; the exact-pinned Markdown parents resolve to the patched
version. No shared preset, Decap version or other package version changed.

- Isolated npm 10.8.2 `npm ci` with scripts passes under Node 26.13.0 and leaves
  the reviewed lockfile unchanged. The minimum Node runtime was not rerun.
- All 17 Node tests pass, including new native/fallback Unicode whitespace,
  directional API and bounded long-input regression checks.
- Decap publishes a prebuilt bundle: changing its installed transitive package
  does not necessarily change browser code. Inspection and an executable module
  regression test confirm that its actual embedded trim module **already uses
  the patched implementation**. An earlier generic regex match belonged to
  unrelated UI code, not this module. No prebuilt bundle was rewritten.
- Root/prefix builds, CMS startup, image/card DOM round trips, real in-memory
  Homepage/card/resource/news UI saves, browser smoke, route/metadata parity and
  asset/sitemap/redirect checks pass. All 3,206 output files in both modes are
  byte-identical to their pre-trim-patch builds.
- Audit reports 11 affected packages (1 critical, 7 high, 3 moderate), down from
  20. The trim finding and eight inherited CMS/preset rows are removed. This
  closes this advisory chain, not general malicious-content or CMS security
  acceptance; audit does not inspect arbitrary embedded browser code.

Tests: `test/migration/trim.test.js`. Private evidence:
`.migration/trim-patch-result.json`, `.migration/trim-output-{root,prefix}.json`,
`.migration/trim-clean-install.log`, and `.migration/npm-audit-trim.json`.

## Approved Sharp batch — completed

The owner approved Sharp 0.35.3 → 0.35.6. Updated its direct pin and existing
override together. Lockfile changes are restricted to Sharp's required subtree:
platform binaries 0.35.6, libvips packages 1.3.5, its private semver 7.8.6, and
the WASM runtime dependency required by the new package. Unrelated resvg metadata
changes from npm resolution were excluded. The shared preset remains untouched.

- Isolated npm 10.8.2 clean install with scripts passes under Node 26.13.0;
  reviewed lockfile unchanged. Native libvips is now 8.18.8 on this macOS arm64
  machine. Other deployment platforms/minimum Node were not rerun.
- `tools/migration/sharp-parity.js` compares old/new native libraries in separate
  processes to avoid macOS symbol collisions. Both hero transformations and
  harmless PNG/JPEG/WebP/AVIF/SVG thumbnail fixtures retain identical encoded
  bytes, decoded pixels, format and dimensions. Authored media is unchanged.
- Root/prefix builds and CMS startup/save/round-trip, browser smoke, asset and
  route/metadata checks pass; all 17 Node tests pass. All 3,206 output files in
  each mode are byte-identical. A new screenshot sweep was unnecessary for this
  patch-output check; the earlier full visual acceptance gate is not closed.
- Audit removes Sharp and its inherited Eleventy image row, leaving 9 affected
  packages: 1 critical, 5 high, 3 moderate. This does not establish arbitrary
  malicious-image safety or actual CMS media-upload acceptance.

Evidence: `.migration/sharp-patch-result.json`, `.migration/sharp-image-parity.json`,
`.migration/sharp-output-{root,prefix}.json`, `.migration/sharp-clean-install.log`,
and `.migration/npm-audit-sharp.json`.

## SVG/glob batch — completed for this site

Following the owner's request to continue, applied the narrow site-owned
override `"eleventy-plugin-svg-sprite": { "glob@^13.0.0": "15.0.0" }`.
The version selector excludes the nested svg-sprite glob 7 dependency. The
shared preset/plugin repositories and versions remain untouched; this is not
an upstream approval or a compatibility claim for other preset consumers.

- Glob 13.0.7 → 15.0.0, minimatch 10.2.6 → 11.0.10, private brace-expansion
  5.1.0 → 5.1.2 and path-scurry 2.0.2 → 4.1.0. Its now-unused private lru-cache
  entry is removed. No unrelated resolved versions changed.
- Isolated npm10 clean install with scripts passes under Node 26.13.0 and
  leaves the reviewed lockfile unchanged. The actual plugin/icon compilation
  also passes under Node 22.19.0; a full minimum-runtime clean build was not rerun.
- `tools/migration/svg-glob-parity.js` exercises the plugin's CommonJS glob API,
  both complete icon sets, sprite compilation and fixed-name shortcodes. File
  discovery order changes, but file sets, sprite hashes (24/245 symbols) and
  shortcode markup match. The latest report is a post-install minimum-runtime
  consistency check; the original 13→15 comparison passed before adoption.
- Root/prefix production builds, browser smoke, route/metadata and asset/
  sitemap/redirect checks pass; all 17 Node tests pass. All 3,206 output files
  are byte-identical in each mode, including rendered icons and admin bundle.
- Audit removes glob/minimatch and leaves 7 affected packages (1 critical,
  5 high, 1 moderate), all in the retained Astro stack. Astro/runtime remains
  a separate decision; no cutover or residual risk acceptance is implied.

Evidence: `.migration/glob-patch-result.json`, `.migration/svg-glob-parity.json`,
`.migration/glob-output-{root,prefix}.json`, `.migration/glob-clean-install.log`,
and `.migration/npm-audit-glob.json`.

## Owner decision: avoid an Astro upgrade

The owner chose to avoid upgrading Astro solely to clear the audit. Do not raise
the Node minimum for that purpose or upgrade the retained Astro dependency stack.
The seven remaining affected packages (1 critical, 5 high, 1 moderate) stay open
and documented while legacy tooling is installed. This decision is not a security
clearance, acceptance of every residual risk, or authorization to deploy.

Continue migration acceptance and cutover planning instead. Remove legacy tooling
only after the applicable acceptance gates and owner-approved command/deployment
switch. Preserve rollback through the baseline commit in a separate checkout,
not indefinite retention of Astro in the Eleventy installation. Reinstall and
rerun the audit after removal; do not promise a clean audit in advance. Until
then, keep development servers private and acknowledge build-time exposure.

## Installation and deployment exposure (remaining risks)

- Verified path remains Node 22.19.0 with npm 10.8.2: isolated `npm ci` including
  install scripts, followed by the prefix Eleventy build. npm 11.20.0 previously
  failed on unavailable retained Satteri optional-platform packages. No new
  installation verification was performed in this assessment.
- Document the exact supported installer for cutover. Do not infer support for
  every newer npm or Node release from the package's minimum Node declaration.
- Build/dev dependencies process repository and potentially CMS-controlled
  content. Static hosting reduces server exposure but does not remove build-time
  or browser CMS risk. Keep development servers private and uploads restricted
  to trusted editors; SVG optimization is not sanitization.
- The shared preset repository remains unchanged. Changes are the YAML/CSS
  patches, Decap-scoped trim override and approved Sharp pin/override/subtree
  update and SVG-plugin-scoped glob override. Dependency owner review or explicit residual risk acceptance remains
  necessary before calling #5 closed.

## Deferred accessibility acceptance

The owner requested on December 1 that #4 accessibility acceptance occur after
cutover. This changes scheduling, not the finding status: screen-reader,
real-browser zoom/reflow and known mobile search overflow remain outstanding.
Do not describe the migration as accessibility-compliant. Track post-cutover
verification and compatible remediation with the owner; this does not authorize
deployment or change the other acceptance gates.
