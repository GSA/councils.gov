# CMS migration acceptance

## Automated isolated saves

`tools/migration/cms-save.js` runs the installed preset/Decap admin UI with the
existing site schema. A browser-only config override selects `test-repo` and
simple publishing. HTTPS requests are blocked; all saves write to an in-memory
repository, never GitHub or CMS-managed files on disk.

```sh
npm run build:eleventy
PLAYWRIGHT_CHANNEL=chrome npm run test:cms-save
BASEURL=/migration-preview npm run build:eleventy
BASEURL=/migration-preview PLAYWRIGHT_CHANNEL=chrome npm run test:cms-save
```

Coverage includes Homepage hidden fields; resource/news title edits; expected
title-derived slugs for news and synthetic events; missing/blank ID generation;
ID stability after reopening and saving again; complete parsed dataset equality
for order, relations, optional and unknown fields; insertion of a custom card
with full content; and reopening/editing an existing card while retaining other
card fields and group order. Existing card blocks are compared semantically,
not byte-for-byte, because the rich-text editor serializes Markdown/HTML.

Private results are `.migration/cms-save-root.json` and
`.migration/cms-save-prefix.json`. A successful run is not production OAuth,
filesystem-proxy, media-upload or editorial-workflow acceptance.

## Remaining owner-assisted checks

### Non-production filesystem proxy

1. Use a disposable checkout/copy in approved temporary storage. Do not copy
   `.env`, Git credentials, or production tokens. Keep the working repository
   and authored production content untouched.
2. Review and approve an exact proxy-server package/version before installing
   it in that isolated environment. Bind the proxy to loopback only.
3. Override admin configuration in the isolated copy to use the documented
   Decap local backend/proxy. Do not change `public/admin/config.yml` here.
4. Build and serve Eleventy, then save Homepage, existing card, resource and
   news/event edits through the UI. Verify the resulting files and rebuild.
5. Verify image `/assets/img` and document `/docs` uploads using harmless
   fixtures; inspect hidden fields, IDs, slugs, list order and unaffected files.
6. Repeat with `/migration-preview`. Record versions and pass/fail evidence,
   not tokens, full authentication URLs or service error bodies.

### Production OAuth (no publishing)

An authorized owner must verify the configured Cloud.gov Pages/GitHub login
against a reviewed preview of the migrated admin. Confirm successful login and
read-only access to existing collections, then log out. Do not publish or save
production edits as part of this check. Do not share tokens or OAuth callback
URLs in logs or reports.

The automated suite uses simple publishing to isolate serialization. The
configured editorial workflow also needs a separate non-production acceptance
check before release.
