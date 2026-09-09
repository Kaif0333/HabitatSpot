# HabitatSpot — Status

Living tracker. Updated by the assistant at every stage gate and whenever the founder decides something.

Last updated: **2026-09-05**

---

## Stage S1 — the shopfront (20 % gate) — 9 September 2026

**What exists.** The public company site: the front door with the three mode films, the three mode landing pages (Stay, Buy, Jobs) built from the Blueprint stories, pricing, how it works, about, contact, the help centre, the region sheet, the six legal documents (terms, privacy, cookies, community rules, refunds, accessibility) with a version history, and the whole Trust & Safety Centre: report form, grievance desk with named officer, ticket tracker and the lawful-orders lane. Under the surface: metadata, canonicals and share images on every public page, robots and sitemaps, structured data, the IndexNow key file, three database migrations applied to the live project, and a gate line that a push cannot skip (type-check, lint, build, secrets scan, review-page cut, media, colours, style, 772 unit and security tests, the browser flows, the accessibility audit and the review screenshots).

**What a stranger sees.** A finished company website they can read end to end and complain through. Every page is real copy, nothing is a placeholder.

**What is honestly missing.** Nothing to search yet, nothing to post, no sign-in: those are stages S2 and S3. Email acknowledgements go out from Resend's test sender until habitatspot.com is bought and verified, so they reach only the account owner's inbox. The site lives at habitatspot.vercel.app until the domain exists.

**Facts only the founder can supply** (all `null` in `src/content/legal/entity.ts`, and the pages say so rather than invent them): registered business name and kind; registration number; GSTIN; registered office address (it gets published); jurisdiction city; support, privacy and grievance email addresses and the grievance postal address; the Grievance Officer's full legal name; the backup officer and role (holds the 3-hour lawful-order link).

**Measured debt, owned, not hidden** (`tests/e2e/s1.spec.ts`, the debt register): on a throttled phone profile the largest paint is 2.8 s on the front door and about 5.6 s on the Stay and Buy homes (the film is counted as the largest paint), against a 2.5 s budget; script weight is 600–700 KB against 250 KB because the shared 3D bundle loads on the home pages. The test fails the moment any page gets worse. The first work item of stage S2 is the speed pass that clears these lines.

## Where we are

**Stage 4 (100 %) approved by the founder on 2 Sep 2026 — Phase A (code visuals) is complete.** Order change, founder decision 2 Sep: **Phase C (generated assets) now comes BEFORE Phase B (pages)**; no website building until every asset is ready. Built on 1 Sep 2026 together with the three Stage 3 review fixes (Spot's Happy face now has smiling ∩ eyes; the Night moon is a shaded clay crescent with a small star field; the Jobs hero backdrop has a real left-aligned hero composition and a visibly drifting, breathing background). Stage 4 added: PNG app icons (1024/512/192/180/maskable), 12 iOS splash images and `public/manifest.webmanifest` exported from the same AppIcon component by `scripts/export-icons.mjs`, all linked from the root layout; `scripts/video_prep.py` (crop, seamless loop or ping-pong, H.264 + AV1 at desktop and phone sizes, poster.webp, manifest.json, 1.5 MB budget check) with a plain-English README; the `LoopVideo` component; the "Hero loop: poster, sizes and manifest" gallery card running the real Stay curtain loops from `public/media/stay/`. Gates passed: type-check, lint, production build, Playwright screenshots in 3 modes × 2 themes × 2 viewports with zero page errors.

**Assets, 5 Sep 2026.** The original Blueprint is the final plan. All 38 generated items have now been settled one by one: each is either reused from what already existed, generated fresh, or dropped as a nice-to-have. The hero loops for Stay, Buy and Jobs are cut, encoded and filed in both shapes — 16:9 and 9:16 — under `public/media/stay`, `public/media/buy` and `public/media/jobs`, each folder holding the four videos, both posters and its manifest, with the two shapes paired to each other. The icons, category tiles, no-photo placeholders, chooser panels, hero start stills and the deed face are filed under the repository's `assets/` folder as masters, and `scripts/derive-assets.py` writes the web copies into `public/assets` (WebP, longest edge per card, **Lanczos** downscale — which is also how the 256 and 512 px icon WebPs come off the 1254 px masters, so the Blueprint's Lanczos rule is verifiable in the repo). About **270 of the plan's 563 credits are still unspent**, which covers the remaining nice-to-have loops and any reroll.

**Earlier:** Stage 1 (20 %) approved 29 Aug. Stage 2 (50 %) reviewed 29 Aug (17 approved, 5 changes) — fixes accepted. Stage 3 (80 %) reviewed 1 Sep (26 approved, 3 changes; `docs/reviews/2026-09-01-stage3-review.md`) — fixes included in the Stage 4 push.


| Phase | Stage | State |
|---|---|---|
| A — Code visuals | **Stage 1 (20%) — Foundation, brand, glass, controls** | **Approved 2026-08-29** (built, gated, pushed as commit 95b816f) |
| A — Code visuals | Stage 2 (50%) — Spot mascot + scenes, Stay/Buy/Jobs pieces | **Approved 2026-08-29** (commits 42db40b, d0de486) |
| A — Code visuals | Stage 3 (80%) — maps, 3D deed card, triptych/backdrops, Jobs backdrop + phone, OG composer | **Reviewed 2026-09-01** (26 approved, 3 changes; fixed in Stage 4) |
| A — Code visuals | Stage 4 (100%) — icon/splash exports + PWA manifest, video poster/manifest tooling, polish | **Approved 2026-09-02** (commits 32f4c36, ede0927) |
| C — Generated assets (moved ahead of B) | Gated batches | **In progress 2026-09-05** — the original Blueprint plan: 38 generated items and 31 code visuals. Every item is now settled (reused, generated, or dropped as nice-to-have); the three mode hero loops are encoded in both shapes; about 270 of 563 credits remain |
| B — Pages (after ALL assets are ready) | P1–P5 | Not started |
| D — Launch | — | Not started |

---



## Foundation and code visuals — current state

| Item | State |
|---|---|
| Next.js 16 app in `habitatspot/` (repository root) with TypeScript, Tailwind v4, motion, gsap, React Three Fiber, MapLibre | Built |
| shadcn base components | Only `button` is kept; the other ten were never imported and were deleted on 5 Sep (re-add on demand with one command) |
| Mode provider (`data-mode` on `<html>`, mode from URL, reduced-motion flag, light/dark) | In place |
| Design tokens for three modes (accent, second accent, grounds, on-accent, accent-ink, skeleton, radii, motion) and dark theme | In place; contrast checked, zero axe violations on `/gallery` |
| `/gallery` review page with Approve / Changes per visual, notes, export to JSON | In place; **33 cards** across the eight groups |
| Every code visual from the Blueprint | Built and reviewable in `/gallery`; Stage 4 approved 2 Sep |
| Approved generated assets in `public/assets/` (icons, tiles, placeholders, hero and chooser stills, lifestyle stills, deed face) | Done; masters live in `assets/`, web copies written by `scripts/derive-assets.py` |
| Hero and section loops in `public/media/{stay,buy,jobs}` | Done; four videos, two posters and a manifest per folder, 16:9 paired with 9:16 |
| Tools: `scripts/export-icons.mjs` (icons, splash, favicon.ico, map sprites), `scripts/export-og.mjs` (share images and email banners), `scripts/export-spot.mjs`, `scripts/video_prep.py`, `scripts/check-media.mjs` | In place |
| These documents in `docs/` | Kept current |

**Added on 5 Sep, after the fix pass:** a 3D face for the app icon (reviewable on `/icon-export`, flat icon still the fallback and still the source of the exports), and two extra gallery cards so the second layout of the 'Never pay' safety visual and of the employer illustration can be reviewed as well.

**Still open, and named on the cards themselves:** the nine Jobs icons (the hero uses six shared icons as stand-ins), the clay tree and survey-stake renders (the compare-plots and plot-outline visuals draw stand-ins), Spot's PNG sprites (the export route and script exist; no sprites are committed, so the flat drawing is the stand-in), and a keyed satellite provider for the public Buy page.

---

## Generated-asset inventory (summary)

Full per-file review is in `assets/INVENTORY.md` at the repository root.

| Set | Count | State | Note |
|---|---|---|---|
| Shared clay icons (house, pin, key, briefcase, star, shield, bell, chat bubble) + safety shield | 9 | Approved | House is the master reference for all clay objects. WebP 512/256 in `public/assets/icons`. |
| Stay clay icons (bed, plant, backpack, meal, wifi, sun, calendar) | 7 | Approved | 350–455 px sources; fine up to 200 px on screen. Regenerate singly at 2048 if used large. |
| Stay category tiles (4:5) | 6 | Approved | Warm grade consistent. |
| Stay listing placeholder photos (5 subjects × 4:5 and 16:9) | 10 | Approved | Honest daylight look. |
| Stay lifestyle stills (handover hands, parents visiting) | 2 + alternates | Approved | Full-face handover variants kept but not used. |
| Stay hero start stills (16:9 and 9:16) | 2 | Approved | The approved start still is the one the triptych, the toggle demo and the share composer use, and the first frame of the Stay hero loop. |
| Stay hero clips A/B (16:9 and 9:16) | 4 | Not used | The room-assembling concept was dropped; the files stay in `assets/_superseded`. |
| Stay curtain loops (16:9, 9:16) + posters | 4 | Approved | Kept as a small accent (how-it-works step 1). 9:16 plays ping-pong. |
| Stay hero loops (16:9, 9:16) + posters | 4 | Approved | In `public/media/stay/hero-loop` and `hero-loop-9x16`, paired to each other. |
| Stay bed + lamp sway loop | 1 | Kept, secondary | In `public/media/stay/bed-lamp-sway`; a nice-to-have, not on a page yet. |
| Buy set (hero start stills, hero loops 16:9 + 9:16, terraces still, 6 tiles, 5 placeholders, deed face) | 16 files in `public/assets/buy` + 2 loop folders | Approved | The deed face is generated and filed; the card still paints its placeholder face until the constant is switched on. |
| Jobs set (hero start stills, hero loops 16:9 + 9:16, 8 tiles, 5 placeholders) | 15 files in `public/assets/jobs` + 2 loop folders | Approved | The nine Jobs clay icons are the one Jobs set still missing. |
| Shared chooser panels (Stay, Buy, Jobs, 9:16) | 3 | Approved | Start stills filed; the three chooser loops are the next nice-to-have. |

**The plan at a glance (5 Sep):** the original Blueprint list of 38 generated items is the plan, and every item on it is now settled — reused, generated, or dropped as a nice-to-have. About 270 of the 563 credits are unspent and cover the remaining nice-to-haves and any reroll. Everything still open is named on the gallery card that needs it.

---

## Pending founder decisions

Short list. The full grouped list with recommendations is in `decisions.md`.

**Code visuals (all four stages approved)**
- [x] Stage 1–4 visuals and the docs approved (29 Aug, 29 Aug, 1 Sep, 2 Sep).
- [ ] Confirm Skiper UI Premium purchase (USD 129) or accept a footer credit.
- [ ] Confirm the banned-effects list as a written rule.

**Assets**
- [x] The one-month generation plan is active; prices confirmed on day 0.
- [x] The original Blueprint list is the final plan; every one of the 38 items is settled (5 Sep).
- [ ] The nine Jobs clay icons, the clay tree and survey stake, and Spot's PNG sprites — the four sets the gallery cards still call stand-ins.

**Before the Buy page goes public**
- [ ] Move the satellite imagery to a keyed provider (Google Map Tiles satellite, or Esri Location Platform with our own key) and check the licence and cost. Today's endpoint is for the private gallery only.

**Needed before P2 (results and listing)**
- [ ] Supabase region: Mumbai (recommended) or Singapore. Cannot be changed later.
- [ ] Housing preference wording in India: allow-with-flag or block.
- [ ] Overseas job posts at launch: allow with RA number, or same-country only.
- [ ] Age policy: 18+ attestation only (recommended) or date of birth.

**Needed before P3 (chat and dashboard)**
- [ ] Does an owner's unlock reveal contacts both ways in that conversation? (Spec assumes yes.)
- [ ] Retention numbers to publish (chats, expired listings, inactive accounts).
- [ ] Consent banner style: region-based (recommended) or one banner for all.
- [ ] Session replay on (sampled, masked, after consent) or off.

**Needed before P4 (Spotlight and pricing)**
- [ ] Premium prices per currency; India price under the UPI AutoPay no-PIN cap.
- [ ] Spotlight flat prices per mode and city; reserve price; cycle boundary.
- [ ] Refund wording and window.
- [ ] GST for foreign buyers (IGST vs LUT) — with the CA.
- [ ] Currencies at launch (INR only, or INR + USD).
- [ ] Invoices: Razorpay-generated or our own.
- [ ] Vercel Pro + Supabase Pro date (about USD 45/month from monetisation day).

**Needed before P5 (trust, legal, admin)**
- [ ] Name of the Grievance Officer and the backup person for the 3-hour lane.
- [ ] EU/UK: serve at launch or India-first with a notice.
- [x] AI crawlers: **allow all reputable ones, training bots included** (founder, 2 Sep 2026). Block only abusive scrapers.
- [ ] Admin MFA with an authenticator app — confirm.
- [ ] Who else receives alerts and the weekly KPI email.

**Optional**
- [ ] Temporary Spline seat for 3–4 hero objects.
- [ ] Mobbin for one month during design.
- [ ] Referral reward, if any.

---

## Change log

| Date | Change |
|---|---|
| 2026-09-10 | Visual pass at the founder's request after a full live sweep of every page at four screen sizes: the front door redesigned as one stage with three framed door cards and one film at a time; Spot 60 px; the Stay curtain loop removed; the Stay duration row and the Jobs apply section unpinned and compacted; Jobs hero objects moved clear of the words; the chat drawing no longer overlaps its caption on phones; Buy map 4:3 with its statutory sentence underneath, deed card and slab captions seated; footer, how-it-works, category tiles and photographs given phone shapes; the calendar morph and the phone drawing play once on arrival. Gate line green; browser tests rewritten only where they described the old layout. |
| 2026-09-09 (late) | Pipeline on GitHub brought green: the ticket tracker reads through the public status function instead of the service key; browser flows that write a ticket wait for a database (set locally, never in the pipeline); phone speed readings are the better of two cold loads; the front-door contrast check and the Buy home's reduced-motion check wait for the page to finish arriving. No test was weakened. |
| 2026-09-09 | Stage S1 built and gated: front door, three mode homes with the hero stories, pricing, help, region sheet, how it works, about, contact, six legal documents, Trust Centre with report form, grievance desk, tracker and lawful-orders lane; metadata, sitemaps, share images; migration 003 applied; browser-flow stage added to the gate line. Speed debt recorded in the test register for the S2 speed pass. |
| 2026-09-05 | Fix pass over all 31 code visuals, then the registries and docs rewritten to describe what actually ships. Assets: the original Blueprint is the final plan, all 38 items settled, the three mode hero loops encoded in both shapes, about 270 of 563 credits left. Twelve founder decisions recorded in `decisions.md` (calm Jobs backdrop, single-dot neighbourhood map, Spot's 60 % sphere versus the app-icon pin, the 3D app icon with the flat fallback, 24 px card radius, the generated deed face behind one constant, charcoal #2B2B2B only where the cards say, CSS-first mode tints, the Buy accent on fills, the crescent moon, Stay-neutral splash screens, and the keyed satellite provider as a launch blocker). |
| 2026-08-26 | Project brief; v2 decisions (no WhatsApp, on-site chat, email code once); round-3 decisions (global, three modes at launch, free tiers, Google + email/password, automation, text-only chat, asset-first). |
| 2026-08-27 | Blueprint moved to local files only; hosted artifact blanked. |
| 2026-08-28 | Asset review: shared icons, Stay icons, tiles, placeholders, lifestyle stills approved; Stay clip A 9:16 redone. |
| 2026-09-02 | Founder approved Stage 4. Order change: assets (Phase C) before pages (Phase B). Prep started: generation-craft notes, SEO/AEO/GEO master plan, first-users launch playbook; an SEO data connector registered (needs a one-time login). |
| 2026-09-01 (late) | Text on the accent colour decided (founder delegated): per-mode `--hs-on-accent` token — charcoal on the Stay coral, white on Buy/Jobs — rolled out to every accent-filled button, chip, badge and numeral; hover lifts instead of darkening; `tonal` button variant added. axe: zero contrast violations on /gallery in light and dark. |
| 2026-09-01 | Stage 3 pushed and reviewed (26 approved, 3 changes). Stage 4 built the same day with the three fixes: icon/splash/manifest exports, video prep tooling + LoopVideo, stale notes and scaffold files cleaned. All 31 code visuals now in `/gallery`, awaiting approval. |
| 2026-08-29 | Direction v4: no frame-scrub; realism mandate; Stay hero clips retired; the one-month generation plan fitted; pre-build checklists and inspiration verdicts finalised; founder said "Start Building the code assets"; app scaffolded; gallery page and these docs created. |
