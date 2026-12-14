# Phase 02: local performance and accessibility measurements

14 December 2026. The measurements compare the same production build before and after the changes, using the existing public-data snapshot from Phase 01 because local Supabase credentials were unavailable. They do not measure Vercel production latency or cache behavior. No production deployment was made.

Lighthouse 12.8.2 ran three times per version against `http://127.0.0.1:3272/`, using its default mobile configuration: 412×823, DPR 1.75, simulated 150 ms RTT, 1.6 Mbps throughput and 4× CPU slowdown. Browser storage was reset between runs. The Next.js image cache was warmed using the same three-visit browser procedure before each set. Chrome was Headless 158. The table gives medians; LCP values in seconds for each run were 4.62, 2.84, 2.80 before and 3.45, 2.79, 2.99 after.

| Lighthouse metric | Before | After |
| --- | ---: | ---: |
| Performance | 77 | 77 |
| Accessibility | 96 | 99 |
| Best Practices | 96 | 96 |
| SEO | 100 | 100 |
| LCP | 2.84 s | 2.99 s |
| CLS | 0 | 0 |
| Estimated responsive image savings | 226 KiB | 62 KiB |

The hero was the LCP element; all six Lighthouse traces show its request was discoverable in the initial document and had high priority. Median LCP increased 0.15 seconds, within a highly variable sample; the traces show variable render delay, with no change in hero discovery or priority. A separate three-visit Chrome test with 390×844, DPR 2, actual network throttling and 4× CPU slowdown measured median LCP of 2.084 s both before and after and median image transfer of 410,248 versus 340,570 bytes. Neither test establishes production results.

No layout shift appeared in the six Lighthouse traces, so the reported production CLS of 0.190 and its font attribution remain unconfirmed. The baseline trace did show the portrait laser image rendered at 150×186 inside a nominally square category artwork area. Its image is now contained in a stable 150×150 box; a browser check confirmed the box and the portrait image's aspect ratio. Alexandria and its existing loading strategy remain unchanged.

The laser WebP and static blog covers bypassed responsive transformation. Their public display variants now use Next.js image optimization; original assets and protected blog media remain unchanged. White topbar text had 3.05:1 contrast, and footer copyright text 4.10:1; the updated colors provide 4.82:1 and 5.92:1 respectively. Lighthouse reports no contrast failures after the change.

Lighthouse still reports approximately 13 KiB of framework legacy JavaScript, 26 KiB of unused JavaScript and 17 KiB of unused CSS in the sampled page. The local cache audit found no short-lived resources; production caching and the reported CSS blocking time need a production retest. No cache policies, generated bundles or slider contents were changed without supporting evidence.

Lint, typecheck and production build passed; 339 tests passed and three optional PostgreSQL tests were skipped. Browser checks covered 320, 390, 768 and 1440 px, banners, quick view, favorites, cart, search, category navigation, blog and product options. The local sitemap's 119 URLs and canonicals matched the Phase 01 inventory, including 99 product URLs and 53 query variants. Production CLS, image-cache behavior, field data, and the LCP/Performance targets remain to be verified on an approved deployment.

## External image verification

The fixture originally changed the product image field while ink specification image arrays took precedence. The homepage also passed sanitized product-card images to category artwork. The release candidate passes the original product data to the category links, optimizes supported local sources and serves external images directly. With a controlled browser-intercepted image response, both `/` and `/categories` rendered and loaded the expected external laser image; local category images continued using Next.js responsive optimization, and no browser rendering exceptions were observed. This is an isolated fixture, not production data. TBT and the historical CLS finding remain outside this release.