# Councils.gov site guidance

## Migration scope

- This is an appearance, content, URL, interaction, integration, and CMS-preserving
  Astro-to-Eleventy migration, not a redesign or schema conversion.
- Do not change `../eleventy-preset/` or `../oig-ssa-gov/`. Inspect the installed
  preset's public APIs; the reference project is not the design authority.
- Keep ESM and plain JavaScript, Node >=22.19.0, and `_site/` output.
- Do not commit, push, deploy, rewrite authored content, or remove legacy tooling
  before parity has been demonstrated. Preserve unrelated user work.

## Authoritative sources and current commands

- CMS-managed Markdown: `src/content/`; CMS-managed datasets: `src/data/`.
- Resources render from `src/data/resources.json`, not CSV. Preserve unused CSVs.
- Council discovery: `src/lib/site-data.js`, reading each directory's `about.md`.
  Directory slugs and authored council metadata are distinct (notably CHCO).
- Current routes: `src/*.liquid`, `src/lib/`, and `src/redirects.11ty.js`.
- Current styles: `src/styles/global.scss` and `src/styles/variables.css`.
- Current build: `npm run build`; development: `npm run dev` / `npm start`;
  preview: `npm run preview`; Pages: `npm run pages`.
- Owner authorized the Eleventy command cutover and unused legacy cleanup.
  Astro source/tooling and rollback scripts have been removed; rollback uses
  the baseline commit in a separate checkout. Shared styles and CMS content
  remain active. Removal does not establish visual/external acceptance.
- `BASEURL` controls the deployment prefix; test root and non-root deployments.
  HTML Base does not rewrite CSS URLs or runtime JavaScript strings.
- Preserve resolved USWDS 3.13.0. Current preset/reference checkouts resolve
  3.14.0; do not infer compatibility or silently upgrade.

## CMS and integration contracts

- Schema: `public/admin/config.yml`; preserve backend/auth, workflow, preview
  context, disabled global previews, field names, widgets, relations, list order,
  optionality, hidden/unknown fields, IDs, and title-derived news preSave slugs.
- Preserve `public/assets/img` → `/assets/img` and document `/docs` contracts.
- Preserve `public/admin/editor-component-utils.js`, `captioned-image.js`, and
  `uswds-card-group.js`, including legacy parsing and saved block markers.
- Owner approved fixing the existing empty-description/full-content card defect:
  emit the controlled full-content container without requiring a description.
  Keep existing populated serialization and do not rewrite authored blocks.
- Use the preset admin runtime; await readiness, replace its conflicting card
  registration with the Councils.gov component, register preSave hooks, then init.
- Use isolated fixtures/local backend for CMS tests, never production publishing.
- Keep Search.gov and DAP. The owner confirmed `councils-gov` for forms,
  autocomplete, results, and click tracking. Correct the stale `restorethegulf`
  results fallback and literal `{affiliate}` autocomplete configuration during
  migration, while recording them as pre-existing defects.
- Never put credential values in logs, examples, evidence manifests, or reports.
  Existing `.env` is tracked: do not copy its contents into migration guidance.

## Approved narrowly scoped exceptions

1. Keep the custom Councils.gov cards and HTML-comment serialization, fields,
   markup, responsive layout, and expandable behavior. Do not use the preset
   card editor/renderer/shortcode or convert saved blocks to YAML.
2. Use focused plain JavaScript for resource/news filters, pagination, and
   Search.gov. Do not introduce Pagefind. Share genuinely repeated logic only.
3. Start with preset styling/Markdown, then retain focused site-owned overrides
   where needed for exact visual and rendering parity. Hard breaks in intro
   fields, contextual links/lists, raw HTML cards, and captions must survive.
   Do not execute previously literal Liquid syntax in authored content.

These exceptions do not authorize copying unrelated preset functionality or
changing shared preset defaults. Report known accessibility defects and agree
on compatible remediation; do not silently preserve defects for visual parity.

## Evidence

- Baseline commit: `00d6a2da102af560d9221b82709c2f655ca8e153`.
- Local private evidence: `.migration/` (Git-ignored, outside Eleventy input).
- Baseline tooling: `tools/migration/`; regression tests: `test/migration/`.
- Record pre-existing failures separately from migration regressions. A build
  alone does not establish visual, behavioral, CMS, or accessibility parity.
