# HabitatSpot — SEO / AEO / GEO Master Plan

Last updated: 2026-09-02 · Version 1.0 · Companion to `specifications.md` (section 10) and `roadmap.md` (P1–P5). Written to be executed during page building. Anything doable before launch is flagged **[pre-launch]**.

Terms used in this document, defined once:

| Term | Plain meaning |
|---|---|
| SEO | Search engine optimisation. Being found on Google and Bing. |
| AEO | Answer engine optimisation. Being quoted when tools like ChatGPT, Gemini or Perplexity answer a question. |
| GEO | Generative engine optimisation. Same idea as AEO; the name some people use for Google's AI answers. |
| Crawler / bot | A program a search or answer engine sends to read web pages. |
| Indexed | The page is in a search engine's library and can appear in results. |
| noindex | A page instruction: "do not put this page in results." |
| Canonical | A page's tag saying "this address is the official one" so duplicates don't compete. |
| Schema (JSON-LD) | A hidden, structured block on a page that tells machines what the page is (a job, a listing, a company). |
| Sitemap | A machine file listing every page we want indexed. |
| IndexNow | A free ping that tells Bing (and others) "this page just changed" within hours. |
| hreflang | Tags that map language versions of the same page. Only needed with 2+ languages. |
| Entity | How machines understand HabitatSpot as one consistent "thing": same name, logo, description everywhere. |
| Citation | An AI answer naming or linking HabitatSpot as a source. |
| 410 | A response code meaning "gone for good". Used for expired listings. |

---

## a) The philosophy, in one paragraph

Old SEO is still the foundation: crawlable pages, helpful content, keywords people actually type, links, and rankings. New SEO adds a second audience — AI answer engines — that reward the same foundation plus four extras: search intent over raw keywords, topical authority over scattered articles, experience-led content with original insight (our own rent and hiring data, which no competitor can copy), and a crystal-clear brand entity so machines know exactly what HabitatSpot is. There is no magic AI trick and no special AI schema; Google says so directly. The goal is to be the most useful and trusted source on renting, buying and hiring without middlemen — in classic search results **and** in AI answers — and the same well-built pages serve both.

One fact shapes everything: when someone asks an AI "how do I find a PG without a broker", the AI recommends **platforms**, not individual listings. NoBroker owns that shortlist today because its brand *is* the search phrase. Our job is to become a named platform for the intents the big sites don't own: "without broker", "direct owner", "no consultancy fee jobs", "zero brokerage". Those exact phrases are our product, so this is winnable.

---

## b) The seven pillars

| Pillar | What it means for us | Main lever |
|---|---|---|
| 1. Technical foundation | Every public page loads fast, renders its full text on the server (AI crawlers do not run page scripts), has a canonical, and is in a sitemap. Private pages (chat, dashboard, account) stay out of the index. | Server-rendered pages; sitemaps; robots rules; 410 for expired listings. |
| 2. Content & topical authority | Three tightly linked content hubs (one per mode) instead of scattered posts. Depth on our niche beats breadth on everything. | The guides pages already in the sitemap (`/stay/guides`, `/buy/guides`, `/jobs/guides`). |
| 3. Structured data per mode | Machine-readable labels per page type. Jobs get the single biggest win: the Google Jobs box. Property gets entity clarity, not rich results (none exist for property). | JobPosting on job pages; RealEstateListing on Stay/Buy pages; BreadcrumbList everywhere. |
| 4. Entity & brand | One identical description of HabitatSpot everywhere: site, social profiles, directories, press. Machines learn brands from repetition and consistency. | Organization schema with `sameAs` links; one-line brand definition reused verbatim. |
| 5. AI-answer visibility | Pages built so an AI can lift a clean answer: question-style headings, a direct 40–80 word answer under each, visible FAQs, evidence. Allow the reputable AI crawlers in. | Page templates + crawler allow policy (section f). |
| 6. Links & PR | Earn links a bootstrapped marketplace actually can: free tools (rent-agreement and rent-receipt generators), our own data reports, launch coverage, student and press mentions. Never buy links. | Free-tools pages; data journalism; founder press pitches. |
| 7. Measurement | Business outcomes over traffic. We measure enquiries, branded search, and AI citations — not just rankings. | Dashboard defined in section g. |

---

## c) What ships in which build phase

The build order from the roadmap: assets first, then pages P1–P5, then the launch checklist. SEO work is attached to the phase where its pages are built, so nothing needs a second pass later.

### P1 — Home and mode homes

| Ship | Detail |
|---|---|
| Metadata base + title templates | Site-wide default title/description in the root layout; each mode layout gets its own template ("… · HabitatSpot Stay"). Homepage title = brand + plain category: "HabitatSpot — zero-brokerage rentals, property and jobs". |
| Canonical convention | Every indexable page carries a self-referencing canonical from day one. |
| robots.txt | Allow `/stay`, `/buy`, `/jobs` and info pages. Disallow `/api`, `/chat`, `/me`, `/dashboard`, `/admin`, and filter-parameter URL patterns. Include the AI-crawler allow policy (section f). List all sitemap addresses. |
| Sitemap index + static sitemap | `/sitemap.xml` index with `/sitemap-static.xml` live now; the per-mode children get added in P2 when their pages exist. |
| Organization + WebSite schema | On every page: legal name, logo, founding date, the one-line description, and `sameAs` links to every official profile. Profiles must already exist with identical name/logo/description (see pre-launch checklist). |
| OG images | Per-mode share images with real text headlines (already an approved asset); one per mode plus root. |
| Server-rendering rule | Locked in as a build rule: all public text (titles, prices, descriptions, FAQ answers) is in the server-rendered page, never loaded afterwards by scripts. This is what makes us readable to AI crawlers. |
| One extractable brand sentence | On the homepage and About: "HabitatSpot is a zero-brokerage marketplace where owners, sellers and employers deal directly with seekers — no brokers, no consultancy fees, with on-site chat and contact masking." Reused word-for-word everywhere. |

### P2 — Results, listings, programmatic pages (the biggest SEO phase)

| Ship | Detail |
|---|---|
| Per-mode sitemaps | `/sitemap-stay.xml`, `/sitemap-buy.xml`, `/sitemap-jobs.xml`, `/sitemap-locations.xml` built from the database. Only live, public pages. Real update times only — faked ones erode Google's trust. Expired listings drop out the same day and their pages return 410. |
| JobPosting schema + Indexing API | On each job detail page only (never lists). Full description, posting and expiry dates, employer, location or remote flag, salary when given, `directApply`. On publish and expiry the server pings Google's Indexing API for near-instant updates — a real edge over slow competitors. Junk job posts can get the whole site removed from the Google Jobs box, so the moderation gate runs before publish. |
| RealEstateListing schema | On Stay and Buy detail pages: type, price, address (coarse public location only — never the precise pin), photos, posting date. No rich result exists for property; this is machine clarity, which AI engines read. |
| BreadcrumbList schema | Every listing and hub page, mirroring the visible breadcrumb. |
| ItemList schema | On area/city/category pages, listing the pages they link to. |
| Programmatic pages with guardrails | Area, near-landmark, city and category pages exist only at 5+ live listings (per the spec). Below that: the route either doesn't exist or serves noindex until supply arrives — flipped automatically from the live count. Empty programmatic pages are the classic marketplace SEO killer. |
| Direct-answer openers | Every area/landmark/category page opens with a 40–80 word plain answer ("You can rent a PG in {area} directly from owners, with zero brokerage, on HabitatSpot. There are currently {n} live listings, typically ₹{x}–₹{y} per month…") followed by live counts, typical prices, and a short visible FAQ. This exact block is what AI answers quote. |
| Filter hygiene | Filters (budget, furnishing, gender, salary band) live in URL parameters; those patterns are blocked in robots and canonicalised to the clean page. Only filters with real standalone search demand (e.g. "pg for girls") become real crawlable pages. |
| No login wall | Listing and job details fully readable without an account (already specced). Contact details never in the page or its data — masking is a trust feature, not a crawl blocker. |
| Pagination | Plain crawlable page-2 links, each page its own canonical. |
| Cross-mode links | Jobs-in-city pages link to stay-in-city pages ("moving for this job?") and back. No competitor has all three modes; this internal mesh is ours alone. |

### P3 — Chat, account, dashboard

| Ship | Detail |
|---|---|
| Keep private things private | noindex + robots-disallow verified on `/chat`, `/me`, `/dashboard`, `/notifications`, auth pages. |
| Never-snippet check | Confirm no snippet-limiting tags exist on any public page — they would also block AI answers from quoting us. |
| Signup pages | Clean titles, noindex on the code/reset flows. |

### P4 — Spotlight and pricing

| Ship | Detail |
|---|---|
| Pricing page | Direct-answer format ("What does HabitatSpot cost?" answered in the first 60 words: free for seekers, always). FAQ block. This page anchors "is HabitatSpot free" branded queries. |
| Paid-placement hygiene | Featured rails already labelled "Featured · Paid placement"; keep paid slots out of the "sorted by relevance" claim (specced). This protects trust signals search engines increasingly weigh. |
| First content-hub pieces | Guides pages begin filling (section e). Start with the five Stay pieces — rentals are the pilot's busiest intent. |

### P5 — Trust, legal, info pages

| Ship | Detail |
|---|---|
| About page as entity anchor | The one-line brand definition, founding story, founder name, press mentions. This is the page AI engines read to learn "what is HabitatSpot". |
| Help + FAQ pages | Visible question-and-answer text. (Google's FAQ rich result is dead — removed for almost everyone — so we write FAQs for readers and AI answers, and skip FAQ markup tooling.) |
| Trust Centre pages | "How HabitatSpot verifies owners", "why contact details are masked" — these answer exactly the trust questions people ask AI engines about unknown platforms. |
| Remaining hub pieces | Buy and Jobs hub articles (section e). |
| Legal pages indexed | Terms and privacy indexable (trust signal); no special work. |

### Later (post-launch, in order)

1. Original-data reports: "HabitatSpot Rent Index" per pilot city, "most-posted job roles". Quarterly. The citation magnet no incumbent can copy.
2. Free tools: rent-agreement generator, rent-receipt generator, brokerage-savings calculator, in-hand salary calculator. Each a standalone page that earns links for years (rent-receipt demand spikes January–March, tax season).
3. Comparison pages ("HabitatSpot vs …", "alternatives to …") once the brand has any recognition.
4. Reviews markup — only when genuine user reviews exist at volume. Marking up our own rating of ourselves is against the rules; never do it.
5. Wikidata entry (a free public database machines read) once there is independent press coverage. A Wikipedia page needs real notability — much later, never faked.
6. hreflang — only when a second language or country version actually ships. One English site needs none. Do not machine-translate to Hindi just for SEO.

---

## d) Pre-launch checklist **[all pre-launch]**

Do these as soon as the domain has even a coming-soon page. They cost nothing and start the clock on domain history.

| # | Task | Why |
|---|---|---|
| 1 | Google Search Console: verify the domain via a DNS record. Submit the sitemap once pages exist. | The control panel for Google. Day-one domain history. |
| 2 | Bing Webmaster Tools: one-click import from Search Console. | Bing's index feeds several AI answer engines directly. A page Bing hasn't indexed cannot be quoted there. |
| 3 | IndexNow: host the key file, ping on every publish/update. Built into the publish path in P2. | Free, instant indexing signals for a site whose listings change daily. |
| 4 | Yandex Webmaster: verify + sitemap, 30 minutes, once. | Small honest upside (some international queries); it also listens to IndexNow. Don't invest further. |
| 5 | Apple Business register (open to online-only businesses since 2024). | Verified brand identity across Apple services; branded logo on our emails is a trust signal. |
| 6 | Google Business Profile: **only if** we have a real office where people can meet. A website alone is not eligible, and faking it risks suspension — worse than not having one. | Entity signal, but only the honest way. |
| 7 | Create all social profiles with identical name, logo, one-line description: LinkedIn company page, X, Instagram, YouTube. Link them all in the Organization schema `sameAs`. | Entity consistency is the signal machines learn from. |
| 8 | Waitlist page dos: real brand title, the one-line definition visible, Search Console verification live, one question on signup ("what are you looking for, and in which city?"). | Builds domain history and tells us which city and mode to open first. |
| 9 | Verify hosting/CDN AI-bot blocking is OFF (see section f). | Roughly a quarter of sites block AI crawlers by accident at this layer. |

---

## e) The content system: three hubs

One hub per mode, living on the guides pages already in the sitemap. Hub-and-spoke: a pillar page linking to its pieces, every piece linking back and sideways. Depth on our niche, not volume.

**Experience-led rules for every piece (non-negotiable):**
1. It must contain something only we can say: our listing data, a real owner/seeker story, or a genuinely original checklist. No rewritten competitor articles.
2. Question-style headings with a direct 40–80 word answer immediately under each.
3. A short visible FAQ at the end.
4. The brand-definition sentence appears once, naturally.
5. Evidence: numbers, sources, dates. Updated when facts change, with a visible "last updated".

| Hub | Pillar page | Five example pieces |
|---|---|---|
| **Stay** — "Renting without a broker" | How to rent a flat or PG directly from the owner | 1. What brokers actually charge in each metro (and how to pay ₹0) · 2. The PG checklist: 21 things to check before paying a deposit · 3. Rent agreements explained: what must be in one, state by state · 4. Deposit rules and how to get yours back · 5. Rental scams: the 7 patterns and how contact masking blocks them |
| **Buy** — "Buying land and property owner-direct" | How to buy a plot or flat directly from the seller | 1. The plot-buying document checklist (khata, EC, RERA, title) · 2. How to read a plot boundary: declared vs computed area · 3. Stamp duty and registration, state by state · 4. Agricultural vs residential land: what you can and can't do · 5. "Is this plot genuine?" — verification steps before any token payment |
| **Jobs** — "Getting hired without paying anyone" | Why you should never pay to get a job (and how direct hiring works) | 1. The job-scam patterns: fees, "registration charges", fake consultancies · 2. What {role} actually pays in {city} (from our postings data) · 3. Walk-in interviews: how to prepare in one evening · 4. Work-from-home jobs that are real vs fake · 5. For employers: hiring directly without a consultancy fee |

Cadence: quality over speed. Two good pieces a month beats eight thin ones. Every piece pinged via IndexNow on publish.

---

## f) AI-crawler policy: allow, with eyes open

**Decided by the founder on 2 Sep 2026: allow every reputable AI crawler, training bots included. Block only abusive ones.**

| Allow | Who it is | Why |
|---|---|---|
| Googlebot, Bingbot | Classic search | Obviously. |
| OAI-SearchBot + OpenAI's user-fetch agent | Feeds OpenAI's answer engine | Blocking = invisible in those answers. |
| PerplexityBot + Perplexity's user-fetch agent | Perplexity's index | Same. |
| Anthropic's search and user-fetch crawlers | Anthropic's answer engine | Same. |
| Training bots (GPTBot, Anthropic's training bot, Google-Extended, CCBot) | Collect pages to train future AI models | A new brand benefits from being *inside* future models' knowledge. We have no content-licensing revenue to protect. |

| Watch/block | Who | Action |
|---|---|---|
| Bytespider | ByteDance's crawler; widely reported to ignore robots rules and hammer servers | No visibility upside. Block at the firewall level if it causes load. |

**The trade-off, stated honestly:** allowing training bots means our page text can end up inside AI models without payment or credit. Publishers with content businesses block them. We are a marketplace: our content is a shop window, not the product. Research on publishers found blocking AI crawlers cut traffic without reliably stopping citations, while sites that unblocked saw AI-referral gains. For us the choice is clear — maximum visibility. The policy is one file (robots.txt) and can be reversed any day.

**Two traps:**
1. Hosting and CDN dashboards have "block AI bots" toggles that silently override robots.txt. Verify ours is off before launch, and log AI-bot visits from day one.
2. Never put snippet-limiting tags (nosnippet, max-snippet) on pages we want quoted — they also limit AI answers.

**Not doing:** an llms.txt file (a proposed "menu for AI" file). Google states it isn't used; measurement across 137,000 sites found 97% of these files got zero AI requests. If we ever ship one it's a 10-minute static file with zero expected impact — never a substitute for sitemaps and real structure.

**Also not doing (myths, rejected):** special "AI schema" (none exists), rewriting text "for AI", chopping content into chunks, buying mentions. Google explicitly debunks all four.

---

## g) The measurement dashboard

Reviewed monthly; 30 minutes. Business outcomes first, rankings last.

| # | Metric | Source | What good looks like |
|---|---|---|---|
| 1 | Enquiries from search: chats opened and applications sent by visitors who arrived from a search engine or AI referral | Our analytics funnels (already specced) | Up and to the right; this is the only number that pays rent. |
| 2 | Branded search: impressions and clicks for "habitatspot" queries | Search Console | Steady growth = the brand is entering heads. The single best proxy for AI-answer eligibility. |
| 3 | AI referrals: visits whose referrer is an AI answer engine's domain | Our analytics (referrer report) | Present and growing after month 2–3. |
| 4 | Citation spot-check: 20 fixed prompts ("best no-brokerage rental sites in India", "find a PG in {pilot city} without a broker", "job sites with no consultancy fee"…) asked monthly across the major AI answer engines; record whether HabitatSpot is named | Manual, 20 minutes, a spreadsheet; paid trackers exist later | First mention is a milestone. Track mentions/20 monthly. |
| 5 | Indexation health: pages indexed vs pages in sitemaps; Google Jobs eligibility errors | Search Console + Bing | Gap under 10%; zero job-schema errors. |
| 6 | Non-brand rankings for the wedge intents ("without broker", "direct owner", "no consultancy fee" × pilot city) | Search Console queries report | Movement on modifier intents, not head terms. |
| 7 | Core Web Vitals | Search Console + speed reports | Green, per the existing performance budgets. |
| 8 | Links + mentions: new referring sites and notable brand mentions | Search Console links report + free tools in our SEO toolkit | Quality over count; one press mention beats fifty directories. |

Our SEO toolkit (audits, schema checks, sitemap validation, page-level reviews) runs at each page-stage gate during P1–P5 and after every deploy post-launch; the private operations runbook holds the exact sequence.
