# HabitatSpot — Roadmap

Last updated: 2026-09-02 · Order change (founder, 2 Sep 2026): Phase C (generated assets) runs BEFORE Phase B (pages); no page building until every asset is approved. · Dates are placeholders until the founder sets them. Every stage ends with a founder approval gate; nothing moves to the next stage without it.

How to read percentages: 20 / 50 / 80 / 100 is how much of that phase is done when the gate is passed.

---

## Phase A — Code visuals (the `/gallery` page)

The gallery is a private page where every code-built visual sits on its own stage, in all three modes and light/dark, with Approve / Changes buttons for the founder.

| Stage | % | Deliverables | Approval gate | Target date |
|---|---|---|---|---|
| **1 — Foundation, brand, glass, controls** | 20 | App scaffold (Next.js 16, Tailwind v4, shadcn, motion, gsap, R3F, MapLibre) · design tokens for three modes and dark · mode provider and URL-based mode · `/gallery` review page · **these six documents** · visuals: logo mark system, favicon, app icon and splash, OG and email header composer, liquid-glass mode toggle, toggle icons, masked-contact chip, skeleton and shimmer, default avatars, no-photo placeholders, root triptych and mode-switch crossfade, poster and manifest rule (build script) | Founder approves each visual in the gallery; approves the docs | **Approved 2026-08-29** |
| **2 — Icons, badges, illustrations, Spot** | 50 | Owner vs Agent badges (and Operator / Hired-here variants) · documents folder · Hired-here badge · stopwatch fill · employer post illustration · how-it-works step tiles (9) · sun-to-calendar morph · owner chat bubbles · **Spot mascot** (R3F body, cursor-follow, breathing, blink, six expressions, sprite export) · eight Spot scenes (404, no results, empty inbox, no notifications, onboarding, chat-empty, success, offline) | Founder approves Spot's look first, then the scenes, then the rest | **Approved 2026-08-29** (5 changes, fixed and accepted) |
| **3 — 3D objects, backdrops, maps, Jobs pieces, hero loops** | 80 | Deed card 3D · pricing / Spotlight hero object · compare-plots slabs · Spotlight podium · Jobs glass-streaks shader · map pins, cluster, you-are-here · neighbourhood map · outline-your-plot map · Jobs icons drift · apply-phone frame · safety visual · **generated hero loops integrated** (three desktop heroes, three chooser loops, mode-switch crossfade) with posters and the video governor | Founder walks all three mode homes with real loops under the headlines | **Reviewed 2026-09-01** (26 approved, 3 changes fixed in Stage 4; generated hero loops wait for the Higgsfield batch) |
| **4 — Polish and gates** | 100 | Reduced-motion pass on every visual · performance budget check (JS under 250 KB, video under 1.5 MB, CWV green on a mid-range Android over throttled 4G) · accessibility pass (axe + screen reader) · screenshots of every visual in three modes · docs final | Founder signs off the gallery as "all approved" | **Approved 2026-09-02** |

---

## Phase B — Pages

Each page stage is also gated at 20 / 50 / 80 / 100: 20 = layout and copy, 50 = live data and interactions, 80 = motion, edge cases, empty and error states, 100 = performance, accessibility, screenshots.

| Page stage | Pages | Key work | Gate | Target date |
|---|---|---|---|---|
| **P1 — Home and mode homes** | `/`, `/stay`, `/buy`, `/jobs`, global header, settings | Chooser triptych with loops · mode toggle wired to URL · hero loops and search panels · story sections with b-roll · category tiles · how-it-works · trust bento · footer | Founder approves each mode home on phone and desktop | `____-__-__` |
| **P2 — Results and listing** | `/{mode}/search`, listing and job detail, area / landmark / category / city pages, post wizards | Supabase schema and RLS · search RPC · list + map sync · filters and Spotlight rail · detail pages with masked contact chip · wizards with draft auto-save, polygon tool, photo upload to R2 · word checks · programmatic pages · sitemaps and JobPosting schema | Founder posts a real listing in each mode and finds it in search | `____-__-__` |
| **P3 — Chat and dashboard** | `/signup`, `/login`, email flows, `/me/*`, `/notifications`, `/chat/*`, `/dashboard/*` | Auth (Google, email + code, passkey, devices) · redactor and Message Secrets · realtime channels · masking test suite in CI · unlock function · inbox and conversation UI · dashboard, leads, availability · push and email ladder · privacy centre | Founder and a helper chat across two accounts; masking tests pass; unlock works only with Premium | `____-__-__` |
| **P4 — Spotlight and pricing** | `/pricing`, `/{mode}/spotlight`, `/dashboard/spotlight`, `/dashboard/premium` | Razorpay Subscriptions and webhooks · entitlements · GST invoices · Premium plans · flat-price Spotlight slots per mode with cycles · featured rail and podium · bidding (behind a flag, off at launch) · refunds | Founder completes a test-mode purchase of Premium and a Spotlight slot | `____-__-__` |
| **P5 — Trust, legal, admin** | `/trust/*`, `/legal/*`, `/help`, `/about`, `/contact`, `/admin/*` | Reports and weighted scoring · tickets with auto-acknowledge · legal takedown lane with one-tap confirm · appeals · legal pages · consent notice and cookie policy · admin console · audit log · KPI email · alerts | Founder files a test report, receives the acknowledgement, sees the ticket tracker, and confirms a test takedown from their phone | `____-__-__` |

---

## Phase C — Generated assets (Higgsfield Pro, 600 credits, one month only)

Generated by the assistant on the founder's Higgsfield account in approval batches. First takes are planned at about 500 credits; about 100 stay in reserve for rerolls. Anything still cut when the reserve is spent stays cut and uses a still with a slow code-driven zoom instead.

| Batch | What | Credits | Gate | Target date |
|---|---|---|---|---|
| Day 0 | Check account and live prices for Veo 3.1, Kling 3.0 Pro, Veo 3.1 Lite, Soul | 0 | Founder confirms the plan is bought and prices match | `____-__-__` |
| **1 — Stills** | 3 Soul candidates for every start still + all photo sets (Stay 14, Buy 14, Jobs 16, Shared 3, Buy aerial 2, Spotlight backdrops). Prompts split one per photo with the realism clause on each | ~31 (may be free under the plan's Soul allowance) | Founder approves every still. Reject on warm haze, glowing windows, posed people, text, symmetry | `____-__-__` |
| **2 — Three desktop heroes** | ST-H1 (Pune PG room), BUY-H1 (drone over plots), J01 (tech-park ground floor): 4K pass on the approved still, then Veo 3.1 high, 8 s, 1080p | ~186 | Founder views each loop on a test page under the headline overlay. A reroll costs 58, only if a hero is genuinely wrong | `____-__-__` |
| **3 — Chooser and mobile loops** | S01 Lisbon walk-up (Stay), S02 Rift Valley farmland (Buy), S03 Kuala Lumpur walkway (Jobs), 9:16, Kling 3.0 Pro | ~38 | Founder approves the three panels side by side | `____-__-__` |
| **4 — Must-have b-roll** | ST-B1, ST-B2, BUY-B1, BUY-B3, BUY-B5, BUY-M1, BUY-S1, S05, S06, S07 on Kling 3.0 Pro | ~125 | Founder approves each clip inside its section mock | `____-__-__` |
| **5 — Secondary b-roll** | Remaining Stay, Buy, Jobs and Spotlight clips on Veo 3.1 Lite (ST-B3–B6, BUY-B2/B4/B6/B7/B8, J04–J08, J15) | ~120 | Full walkthrough of all three modes; rerolls from the reserve | `____-__-__` |
| Reserve | Rerolls; then restore cut items in this order if credits remain: ST-SP2 → BUY-B9 → S08 / S09 | ~100 | Founder decides what to restore | `____-__-__` |

Post-processing for every clip (no credits): 12-frame loop blend in ffmpeg, AV1 + H.264 encode under 1.5 MB, poster from the first frame, manifest entry, CI size check.

---

## Phase D — Launch checklist

Everything below must be true before the site is public. Items marked £ cost money and must happen the same week Razorpay goes live.

**Legal and company**
- [ ] Grievance Officer named on `/trust/grievance` and in Terms; backup person holds a signed one-tap link
- [ ] Six legal pages published and versioned
- [ ] Standalone consent notice at signup; consent records stored
- [ ] GST registration done; Razorpay Subscriptions KYC done; tax-inclusive pricing £
- [ ] RERA number field and disclaimer in Buy; overseas-job rule in Jobs
- [ ] Breach-response runbook written; email templates pre-written in Resend
- [ ] Retention schedule published and scheduled jobs live

**Infrastructure**
- [ ] Supabase project in the chosen region (Mumbai recommended); region can never be changed later
- [ ] Vercel Pro and Supabase Pro the week Razorpay goes live (about USD 45/month) £
- [ ] Resend domain `mail.habitatspot.com` with SPF, DKIM, DMARC (p=quarantine)
- [ ] Cloudflare R2 bucket private with a custom domain for reads
- [ ] Nightly encrypted backups to R2 and a weekly restore test
- [ ] Daily keep-alive job so the database never pauses

**Security**
- [ ] Supabase Security Advisor: zero errors
- [ ] Masking test suite green in CI
- [ ] CSP, HSTS and headers rated A+ on securityheaders.com
- [ ] OWASP ZAP baseline scan clean on preview
- [ ] Manual test: log in as user B and try every user-A URL; webhook without signature rejected; renamed `.html` as `.jpg` rejected
- [ ] Admin account on MFA; secrets marked sensitive; CI grep for leaked keys

**Product**
- [ ] All three modes: search, listing, chat, dashboard work on a mid-range Android over throttled 4G
- [ ] Every paid slot labelled "Featured · Paid placement"
- [ ] "Never pay" lines on every job and in every chat
- [ ] Reduced-motion and no-WebGL fallbacks verified on every page
- [ ] Empty, error, offline and 404 states use the Spot scenes
- [ ] PWA installs; web push works on Android and on iPhone after Add to Home Screen

**Growth and measurement**
- [ ] Per-mode sitemaps submitted in Google Search Console; JobPosting passes Rich Results Test
- [ ] PostHog EU project with the event catalogue, three dashboards and five funnels
- [ ] Sentry EU org with alerts to the founder's phone
- [ ] Weekly KPI email tested end to end
- [ ] Webhook-failure, halted-subscription and conversion-drop alerts live
- [ ] OG images for root and each mode render correctly on WhatsApp, X and LinkedIn previews

**Assets**
- [ ] Three hero loops, three chooser loops, all b-roll encoded with posters and manifests
- [ ] No AI image shown as a real listing photo; demo photos clearly marked as demo
- [ ] "Some site videos are AI-generated" credit in the footer
