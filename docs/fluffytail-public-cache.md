# Public cache budget (November 15, 2026)

Owner accepts slower editorial updates and says content changes weekly or after a deposit. This patch changes public route and shared Sanity fetch fallback revalidation from 60 seconds to 3600 seconds. The lowest dependent fetch matters, so homepage settings and shared inventory both change.

Published inventory carries `public-inventory`. Verified legacy deposits and live staff payments expire that tag with `{expire: 0}` only after successful reconciliation. Idempotent paid callbacks also expire it, allowing a retry to repair an interrupted invalidation without a second ledger. Legacy deposit transactions now wait for query-index visibility before expiration. Confirmed litter-to-puppy assignment expires it after success. Payment/checkout reads and live litter-place availability remain uncached; no settlement validation or financial data is changed.

The next server request after expiry regenerates inventory rather than intentionally serving stale data. An already-open browser page is not pushed/refreshed. Direct CMS edits and changes made outside these application routes use the hourly request-triggered fallback; the first request after timeout can receive stale content while regeneration runs, and upstream failures can prolong staleness. No hard one-hour freshness guarantee is claimed.

Sitemap static URLs no longer claim they changed at every regeneration. Actual puppy `_updatedAt` dates remain.

Capacity: at sustained traffic, an hourly interval permits at most about 24 scheduled regeneration opportunities per route per day rather than 1440 at one minute, excluding deposits, deployments and errors. This is not a prediction of billable writes: traffic, output byte size/change, cache layers and rolling-window expiry determine actual units. Check the Vercel rolling-30-day ISR total and same-length post-release write window; do not promise a fixed percentage or guaranteed quota cap. Existing usage does not reset on release.

Verification uses synthetic tests/build only. No real payments, customer sends, data writes, cache-wide purges, credentials, billing or security settings are changed.


## December 10 performance update

Owner now prioritizes speed and freshness over the free-plan usage budget and accepts evaluating paid hosting. Public route/shared fetch fallback revalidation returns to 60 seconds. This supersedes the hourly editorial delay above. Request-triggered background refresh still is not a hard 60-second delivery guarantee; already-open pages are not pushed.

Public family-story reads now use the published perspective and a `public-feedback` tag, allowing the homepage and Our Families to be served from Next/Vercel cache instead of executing an uncached story query on every visit. Successful publication, edits/reordering, unpublication and keep-private actions immediately expire the tag after the transaction is query-visible. Failed commits do not invalidate. Photos keep their uncached withdrawal check; private submissions, invitations and staff APIs remain uncached.

Saved-workspace loading now shares its identical paid-record query within each request instead of repeating it for every family. Family-specific matching is unchanged, and the next request fetches fresh balances. No public/private cross-request cache is introduced for financial data.

The restored interval can increase ISR usage compared with the prior budget configuration. This release does not change billing, enable a paid plan, send messages, charge customers or alter stored records.

Puppy detail routes opt into on-demand static generation with an empty `generateStaticParams` result. The first visit generates the page; subsequent visits can use ISR with the same inventory tag and 60-second fallback. New slugs remain routable without a deploy, and hidden/unpublished puppy queries retain their existing exclusion rules.
