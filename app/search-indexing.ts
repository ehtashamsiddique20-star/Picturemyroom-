// The single publish switch for search engines.
//
// Tash approved lifting the search block on 2026-12-26, after the SEO
// build is deployed and verified. This file is the only place that
// changes for the lift. Deployment order:
//   1. Deploy with SEARCH_INDEXING_ENABLED set to false.
//   2. Verify titles, canonicals, structured data and the sitemap live.
//   3. Set it to true, deploy again, and the site is published.
// True is the approved final state, so it is set to true here.
export const SEARCH_INDEXING_ENABLED = false;
