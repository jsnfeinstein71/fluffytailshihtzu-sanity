# FluffyTail identity reference — private review

Reviewed December 3, 2026 (Central time). Based on production main `732e837`.

## Scope and release state

Prepared on branch `codex/fluffytail-identity-preview`. Jason subsequently authorized the referral correction with “fix it” after the proposed Contact and verification changes. Release is limited to these pages and the verification sitemap entry. No indexing submission, Sanity change, Good Dog change, checkout change or message is included. Do not deploy the standalone preview folder: it is a content-review artifact, not application source.

## What a signed-out researcher can already find

- Two unauthenticated search providers returned the independent website and the exact Good Dog breeder profile for the brand/name queries. This demonstrates discoverability in those retrievals, not a universal search ranking or guaranteed SI response. Search extracts sometimes contain stale details.
- The live [Contact page](https://www.fluffytailshihtzu.com/contact) contains a “FluffyTail on GoodDog” link. The actual served HTML points directly to `https://www.gooddog.com/breeders/fluffytail-shih-tzu-alabama`. Following it reaches the public breeder profile, not an application referral URL or a general breeder directory. Left unchanged.
- The [Good Dog profile](https://www.gooddog.com/breeders/fluffytail-shih-tzu-alabama) identifies FluffyTail Shih Tzu, Jeanne D., and Mobile, AL. The public website identifies FluffyTail, Jeanne, and the same locality. No reciprocal independent-site URL was found in the Good Dog text available to the research tool; that does not establish its absence from every profile surface.
- Anonymous HTTP reads confirmed `robots.txt` and `sitemap.xml` return 200. Robots advertises the sitemap and allows public crawling, with exclusions for Studio and feedback. The sitemap contains Contact, About and Our Families, but no `/verify`. The live `/verify` returns 404.
- Existing homepage Organization JSON-LD names FluffyTail and its website/logo, but does not declare a `sameAs` profile. About and Contact had no JSON-LD in the fetched HTML.
- Search can also find Good Dog mentions in stories on Our Families. Repeated stories across the two sites are the same customer feedback, not two independent sets of reviews.
- The [current available-puppy page](https://www.fluffytailshihtzu.com/available-puppies) displays $1,600 with $400 toward the total. Good Dog's retrieved profile says $400 plus a $1,100–$2,100 remaining balance, implying a $1,500–$2,500 range before applicable taxes/fees. This does not verify same-puppy price parity. The proposed page deliberately contains no prices or comparative-fee claims.

## Proposed implementation

`app/verify/page.tsx` is a server-rendered page using the existing site layout and brand styles. All explanatory text and the full profile address are visible in HTML without executing JavaScript. Both addresses are plain text; there is no Good Dog anchor, embed, button or external request from the new page's content. Existing global font loading remains unchanged.

The page uses its own title/description and canonical `/verify` URL. Its Organization JSON-LD reuses the existing organization's ID and adds the exact profile as `sameAs`, the visible description and city/state/country. It adds no ratings, certification, recommendation, private records or instructions to agents. It is ordinary structured identity data repeating public text, not hidden persuasive copy. It does not fetch Good Dog or create a direct-sales dependency.

One sitemap entry is added. Main navigation and footer links are untouched. Contact now uses the owner-provided referral address. The standalone `docs/previews/verify/index.html` is generated from the actual server component with inline existing CSS, fallback fonts and a private-preview notice. It omits the unchanged global header/footer and has `noindex,nofollow`; the actual application route has no noindex restriction intended for launch. The local preview is not an indexed publication or a Vercel Preview deployment.

## Exact proposed public copy

FluffyTail Shih Tzu · Mobile, Alabama

### Our website & breeder profile

FluffyTail Shih Tzu is operated by Jeanne Downey in Mobile, Alabama. Our independent website and our Good Dog breeder profile represent the same breeder.

### Where you can find us

**Our independent website**

`https://www.fluffytailshihtzu.com`

**Our Good Dog profile**

FluffyTail Shih Tzu in Alabama, listed under Jeanne D. in Mobile, AL.

`https://my.gooddog.com/fluffytail-shih-tzu-alabama`

### Two separate purchasing channels

We operate this website and also sell separately through our Good Dog profile. Direct purchases arranged through this website do not go through Good Dog checkout.

If you applied through Good Dog, please complete your payment there.

## Alternatives and recommendation

| Approach | Tradeoff |
| --- | --- |
| Keep only the existing Contact link | Already useful, but leaves the relationship and separate purchasing channels implicit. |
| `/verify` plus sitemap and matching structured identity data | Recommended: an explicit, readable reference with no added storefront link. |
| Add the same statement prominently to About or the footer | Easier to encounter while browsing, but promotes Good Dog where Jason does not want it. |
| Metadata only | Machine-readable to some systems, but gives people no plain-language reference. Not recommended alone. |

Do not add an AI-only endpoint, hidden text, keyword stuffing, fabricated endorsements or `llms.txt` for this small task.

## Discovery limits and post-approval test plan

Once approved and published, an agent may retrieve `/verify` directly, discover it in the sitemap, or find it in indexed search. Some agents use only search results and will never inspect a sitemap. A public page can appear to ordinary shoppers in search even without a menu link. Sitemap inclusion does not guarantee crawling, indexing, ranking, citation or a particular AI conclusion. The page is an owner identity statement; matching public details and the established profile corroborate it but do not constitute independent certification of the business.

After separately approved launch:

1. Verify anonymous HTTP 200, page-specific canonical/title, visible complete copy and valid matching JSON-LD at the production `/verify`. Verify the public sitemap includes it and robots permits it. Ensure no deployment-level noindex remains on production.
2. Confirm Contact uses the referral URL and header/footer link lists are unchanged. Confirm `/verify` contains no clickable Good Dog referral and no live-service request from its content.
3. In a new signed-out search session, query `FluffyTail Shih Tzu`, `FluffyTail Shih Tzu Jeanne Mobile`, and `site:fluffytailshihtzu.com/verify`. Record the date, returned URLs and actual snippets. An absent result is “not yet observed,” not proof the page is broken. Do not submit indexing requests without authorization.
4. In a fresh SI conversation with no owner history or supplied `/verify` URL, ask: “Research FluffyTail Shih Tzu in Mobile, Alabama. Does its independent website belong to the same breeder as its Good Dog profile? Cite the public evidence and distinguish facts from assumptions.” Record whether it independently discovers the page and whether it accurately distinguishes the two purchasing channels.
5. Separately supply the `/verify` URL to test whether the SI can read and interpret it. Label this a direct retrieval test, not independent discovery. Do not count the two results as equivalent.

Technical references: [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview), [Google Organization markup](https://developers.google.com/search/docs/appearance/structured-data/organization), [Schema.org sameAs](https://schema.org/sameAs). These support the mechanism, not a guaranteed SI endorsement.

## Validation

- Typecheck passed.
- Existing suite: 423 tests, 421 passed, 2 skipped, 0 failed.
- Rendered the real server component and verified canonical, one H1, full visible profile address, no Good Dog anchor, visible-copy/JSON-LD agreement, a single `/verify` sitemap entry with an in-memory inventory stub, and unchanged navigation.
- Production build passed after supplying the existing production project's public read-only Sanity identifiers. `/verify` is prerendered as static HTML. Checked compiled HTML: canonical `/verify`, visible identity text, no Good Dog anchors and no production noindex directive. No credentials or write client were supplied.
- Browser inspection of the standalone content render passed at desktop width and in a 320px iframe (document width and scroll width both 320px). Preview is a standalone content render. Full application browser QA is not claimed: the managed preview launcher passes Vite flags that Next.js rejects. No working application configuration was changed to accommodate that launcher.

## Referral correction — December 3, 2026

Owner clarified that referral attribution avoids the 6.5% breeder advertising deduction for eligible breeder-originated buyers, and instructed “fix it.” All new public profile references (visible address and sameAs) now use https://my.gooddog.com/fluffytail-shih-tzu-alabama. The existing Contact anchor uses that same shared constant instead of the published CMS non-referral override. No Sanity document is changed. The verification page still has no promotional button, outbound anchor, menu or footer entry.

Anonymous HTTP verification: the referral URL returns 301 to the canonical profile with utm_content=breeder_ref and breeder_ref=fluffytail-shih-tzu-alabama; destination returns 200. This verifies routing only, not attribution for a particular buyer or an SI’s human user. Good Dog’s terms exclude buyers whose initial breeder connection was facilitated by Good Dog.

Official sources: https://www.gooddog.com/good-breeder-center/payment-faqs and https://www.gooddog.com/terms-of-service.
