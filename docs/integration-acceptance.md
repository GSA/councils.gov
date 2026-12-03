# Live integration acceptance

## Verified December 1, 2026

Root and `/migration-preview` Eleventy builds passed the live browser check in
Chrome 158.0.8127.89:

- Search.gov returned HTTP 200 for `councils-gov`, with 20 results and 47 total
  matches for the fixed query `council`. The page rendered those live results.
- Search forms and autocomplete configuration use `councils-gov` consistently.
- DAP's GSA endpoint returned HTTP 200 and nonempty JavaScript. The page contains
  exactly one expected DAP script tag. The downloaded live script initializes
  its `gas` function and `dataLayer` in the browser.
- All non-local browser traffic except one exact Search.gov results GET was
  blocked. DAP was served from the live download; its downstream Google tracker
  and all other analytics destinations were blocked. No result links were
  clicked, and no Search.gov click or analytics event was sent.

The earlier direct Node Search.gov request still failed at the network layer,
but the actual Chrome request succeeded. Do not weaken TLS validation or change
credentials to work around that Node-specific failure.

## Repeat the checks

Live requests require explicit opt-in and are not part of `npm test`:

```sh
npm run build:eleventy
PLAYWRIGHT_CHANNEL=chrome npm run test:integrations -- --live
BASEURL=/migration-preview npm run build:eleventy
BASEURL=/migration-preview PLAYWRIGHT_CHANNEL=chrome npm run test:integrations -- --live
```

Each run makes at most one live Search.gov results request and downloads DAP's
script. Existing build configuration supplies the public search key; do not put
it in commands, reports, screenshots, or examples. The check records status,
result counts and fixed failure categories, not credentials, complete API URLs,
result bodies or service errors.

Private evidence: `.migration/live-integrations-root.json` and
`.migration/live-integrations-prefix.json`.

## Limits and remaining owner verification

- Local rendering and DAP initialization do not establish production-domain
  CORS/CSP compatibility or analytics delivery/dashboard reporting.
- Autocomplete's affiliate configuration is verified, but its remote loader
  and suggestions are blocked in this check. Live suggestion behavior remains
  a separate owner-reviewed integration check.
- Click tracking affiliation/history/highlighting remain covered by the mocked
  browser suite. No live click tracking was tested.
- After an approved preview/deployment is available, an authorized owner should
  verify search and autocomplete on that domain and review DAP configuration
  and reporting through the normal analytics process. Any deliberate analytics
  or click event testing requires separate approval.
