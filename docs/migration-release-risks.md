# Migration release risks

This is an assessment, not a security clearance or deployment approval.

## Latest status: unused legacy tooling removed

Owner-approved Astro/source cleanup removes the seven legacy dependency findings
without upgrading Astro. Latest `.migration/npm-audit-legacy-removal.json`
reports zero vulnerabilities. Fresh npm10 installation and root/prefix production
builds pass on Node 22.19.0; CMS/browser/route/asset checks and 17 unit tests pass.
Astro rollback scripts are removed; rollback uses the baseline checkout. Earlier
audit/install/retained-Astro statements below are historical and superseded.
Visual, external CMS/integration and deferred accessibility findings remain open.

## Verified installation path

- Node 22.19.0 meets the site's minimum runtime.
- npm 10.8.2 installs the isolated lockfile with `npm ci`, including install
  scripts. A clean-tree prefix Eleventy build also passes with that runtime.
- npm 11.20.0 rejects missing optional platform entries from Astro's retained
  `satteri@0.10.4`. Do not fabricate lockfile entries or claim npm11 is supported.
- No pre-existing resolved package versions were silently upgraded.

## Dependency audit

The December 1 refreshed audit reports 21 affected packages: 3 moderate, 17 high,
1 critical. Private evidence is `.migration/npm-audit-current.json` and
`.migration/dependency-risk.json`; the earlier 23-package audit remains at
`.migration/npm-audit.json`. No dependencies changed in this assessment. Package
counts include inherited findings, not independently demonstrated exploits.
The subsequently approved YAML/CSS batch removes the `js-yaml` and
`source-map-js` findings. Its audit reports 20 affected packages (3 moderate,
16 high, 1 critical), including a newly reported inherited Sharp finding on the
unchanged Eleventy image package. Post-patch evidence is
`.migration/npm-audit-yaml-css.json`. See `docs/dependency-remediation.md` for
the completed batch, validation and remaining approval gates.

The approved Decap trim override subsequently removes its advisory and eight
inherited rows. Latest evidence `.migration/npm-audit-trim.json` reports
11 affected packages: 3 moderate, 7 high, 1 critical. The published Decap bundle
already embeds the patched trim module, confirmed by an executable regression
test; no generic audit count is used as proof of browser safety.

The approved Sharp 0.35.6 batch removes Sharp and its inherited Eleventy image
row. Current audit `.migration/npm-audit-sharp.json` reports 9 affected packages:
3 moderate, 5 high, 1 critical. Image bytes/pixels/dimensions and complete
root/prefix build output remain identical; see the remediation document.

The site-scoped SVG/glob override removes glob/minimatch findings. Latest audit
`.migration/npm-audit-glob.json` reports 7 affected packages: 1 moderate, 5 high,
1 critical, all in retained Astro tooling. Actual plugin compilation passes on
Node 22.19.0; complete root/prefix output remains identical. This is site-specific
validation, not shared preset owner approval.

The owner chose to avoid upgrading Astro solely for audit remediation. No Astro
upgrade or associated Node-minimum increase is planned. These seven findings
remain open until approved legacy-tooling removal and a fresh install/audit;
the decision is not deployment approval or general residual-risk acceptance.

| Area | Exposure and disposition |
| --- | --- |
| Retained Astro/Vite tooling | Critical Astro and high tooling findings remain while rollback tooling is installed. Static Eleventy output does not run an Astro server, but build/dev environments still contain affected code. Do not expose development servers publicly. Remove legacy tooling only after migration acceptance, not as an audit workaround. |
| Sharp 0.35.6 | Approved patch removes current decoder findings. Hero and harmless multi-format fixture bytes/pixels/dimensions match; root/prefix build output is unchanged. Actual CMS uploads, malicious-image safety and other deployment platforms are not established by this check. |
| Decap Markdown dependencies | Approved Decap-scoped trim 0.0.3 override removes this advisory chain from installed dependencies. Published bundle's embedded trim is confirmed already patched. Root/prefix CMS tests pass; broader malicious-content and CMS security acceptance are not established. Keep the scoped override until upstream dependency metadata is fixed and removal is reviewed. |
| YAML, SVG and other build dependencies | YAML/CSS patches and SVG-plugin-scoped glob override remove those current findings, with root/prefix output stability and regression checks passing. Retained Astro SVGO and other findings remain. Repository input/media can be CMS-controlled. Static hosting does not eliminate build-time risk; SVG optimization is not sanitization. |

No `npm audit fix` or broad overrides were applied. Only the approved YAML/CSS
patches, Decap-scoped trim override, Sharp subtree update and scoped SVG/glob update were applied; further remediation requires
separately reviewed decisions. The shared preset repository is untouched.

## Acceptance that still requires external evidence

- Live Search.gov results and DAP local initialization now pass at root/prefix;
  see `docs/integration-acceptance.md`. Production-domain compatibility,
  live autocomplete suggestions and analytics reporting remain owner checks.
- Production OAuth and a non-production filesystem-proxy editing workflow:
  Decap's in-memory backend verifies a real UI save, not those systems.
- Human screen-reader and actual browser zoom/reflow checks. Automated axe,
  keyboard, and 320px checks cannot replace them. The owner deferred #4
  accessibility acceptance until after cutover on December 1; findings remain
  outstanding, not passed or remediated.
- Final visual review and recapture after the article timezone and approved
  pagination changes. Do not raise the pixel threshold to hide differences.

Default commands now use Eleventy after the owner's local cutover request;
Astro remains installed with explicit rollback scripts. Accessibility is an owner-deferred
post-cutover check; all other unresolved gates still require evidence or an
explicit owner disposition. No commit, push or deployment is authorized by this
assessment. Deployment and rollback steps are in `docs/migration.md`.
