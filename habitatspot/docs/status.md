# HabitatSpot — Status

Living tracker. Updated by the assistant at every stage gate and whenever the founder decides something.

Last updated: **2026-09-02**

---

## Where we are

**Stage 4 (100 %) approved by the founder on 2 Sep 2026 — Phase A (code visuals) is complete.** Order change, founder decision 2 Sep: **Phase C (generated assets via Higgsfield) now comes BEFORE Phase B (pages)**; no website building until every asset is ready. Higgsfield Pro expected 3 Sep. Built on 1 Sep 2026 together with the three Stage 3 review fixes (Spot's Happy face now has smiling ∩ eyes; the Night moon is a shaded clay crescent with a small star field; the Jobs hero backdrop has a real left-aligned hero composition and a visibly drifting, breathing background). Stage 4 added: PNG app icons (1024/512/192/180/maskable), 12 iOS splash images and `public/manifest.webmanifest` exported from the same AppIcon component by `scripts/export-icons.mjs`, all linked from the root layout; `scripts/video_prep.py` (crop, seamless loop or ping-pong, H.264 + AV1 at desktop and phone sizes, poster.webp, manifest.json, 1.5 MB budget check) with a plain-English README; the `LoopVideo` component; the "Hero loop: poster, sizes and manifest" gallery card running the real Stay curtain loops from `public/media/stay/`. Gates passed: type-check, lint, production build, Playwright screenshots in 3 modes × 2 themes × 2 viewports with zero page errors.

**Earlier:** Stage 1 (20 %) approved 29 Aug. Stage 2 (50 %) reviewed 29 Aug (17 approved, 5 changes) — fixes accepted. Stage 3 (80 %) reviewed 1 Sep (26 approved, 3 changes; `docs/reviews/2026-09-01-stage3-review.md`) — fixes included in the Stage 4 push.


| Phase | Stage | State |
|---|---|---|
| A — Code visuals | **Stage 1 (20%) — Foundation, brand, glass, controls** | **Approved 2026-08-29** (built, gated, pushed as commit 95b816f) |
| A — Code visuals | Stage 2 (50%) — Spot mascot + scenes, Stay/Buy/Jobs pieces | **Approved 2026-08-29** (commits 42db40b, d0de486) |
| A — Code visuals | Stage 3 (80%) — maps, 3D deed card, triptych/backdrops, Jobs backdrop + phone, OG composer | **In progress** (2026-08-29) |
| A — Code visuals | Stage 4 (100%) — icon/splash exports + PWA manifest, video poster/manifest tooling, polish | **Approved 2026-09-02** (commits 32f4c36, ede0927) |
| C — Generated assets (moved ahead of B) | Batch 1–5 | **Pre-production complete 2026-09-03** — all 60 shots (11 cuts restored) prompted, budgeted 489.22 + 110.78 reserve, critic-gated; awaiting the Higgsfield purchase |
| B — Pages (after ALL assets are ready) | P1–P5 | Not started |
| D — Launch | — | Not started |

---

## Stage 1 — what is being built today

**Foundation (done or in progress)**

| Item | State |
|---|---|
| Next.js 16 app at `C:\Name Not Decided Yet\habitatspot` with TypeScript, Tailwind v4, shadcn, motion, gsap, React Three Fiber, MapLibre | Scaffolded |
| shadcn base components (button, card, badge, dialog, input, sheet, skeleton, sonner, tabs, tooltip, separator) | Installed |
| Mode provider (`data-mode` on `<html>`, mode from URL, reduced-motion flag, light/dark) | In place |
| Design tokens for three modes (accent, warm/second accent, ground) and dark theme | In place; to be reviewed against the brand bible hexes |
| `/gallery` review page with Approve / Changes per visual, notes, export to JSON | In place; registries are empty and waiting for visuals |
| Approved generated assets copied to `public/assets/` (9 shared icons, 7 Stay icons, 6 Stay tiles, Stay hero stills, handover-hands still, parents-visiting still, house illustration) | Done |
| These six documents in `docs/` | Done (this pass) |

**Visuals being built in Stage 1** (group "Brand, glass & controls" in the gallery)

| Blueprint id | Visual | State |
|---|---|---|
| shared-logo-system | Logo mark (SVG master, currentColor tint per mode), favicon with light/dark switch, PNG exports | To build |
| shared-app-icon-splash | 3D-rendered app icon from the logo path; PWA splash screens | To build |
| shared-og-email-set | OG image and email header composer (root + three modes) | To build (uses placeholder stills until hero stills exist) |
| shared-glass-toggle | Liquid-glass mode toggle (spring thumb, tint crossfade, backdrop crossfade, reduced-motion and no-blur fallbacks) | To build |
| shared-toggle-icons | House / pin / briefcase states inside the toggle and bottom bar | To build |
| shared-masked-contact-chip | Frosted chip with five blank bars; blur-to-sharp unhide | To build |
| shared-skeleton-shimmer | Skeleton blocks with shimmer; reduced-motion pulse | To build |
| shared-default-avatars | Eight faceless clay-head avatars, deterministic per user | To build |
| shared-no-photo-placeholders | Three tinted tiles with the mode icon | To build |
| shared-root-triptych | Three-panel chooser with hover growth and mode-switch crossfade (stills now, loops later) | To build |
| shared-poster-and-manifest-rule | ffmpeg build step and CI size check | To script |

Stage 1 gate: founder opens `/gallery`, switches modes and dark/light, marks each visual Approve or Changes, and approves the docs.

---

## Generated-asset inventory (summary)

Full per-file review is in `C:\Name Not Decided Yet\assets\INVENTORY.md`.

| Set | Count | State | Note |
|---|---|---|---|
| Shared clay icons (house, pin, key, briefcase, star, shield, bell, chat bubble) + safety shield | 9 | Approved | House is the master reference for all clay objects. WebP 512/256 in `public/assets/icons`. |
| Stay clay icons (bed, plant, backpack, meal, wifi, sun, calendar) | 7 | Approved | 350–455 px sources; fine up to 200 px on screen. Regenerate singly at 2048 if used large. |
| Stay category tiles (4:5) | 6 | Approved | Warm grade consistent. |
| Stay listing placeholder photos (5 subjects × 4:5 and 16:9) | 10 | Approved | Honest daylight look. |
| Stay lifestyle stills (handover hands, parents visiting) | 2 + alternates | Approved | Full-face handover variants kept but not used. |
| Stay hero stills (first / mid / last, 16:9 and 9:16) | 6 | Approved, **superseded** | The room-assembling concept was judged "AI look" on 2026-08-29. Stills kept for OG fallbacks only. |
| Stay hero clips A/B (16:9 and 9:16) | 4 | **Retired** | All four director passes said replace. Files kept, not used. |
| Stay curtain loops (16:9, 9:16) + posters | 4 | Approved | Kept as a small accent (how-it-works step 1). 9:16 plays ping-pong. |
| Stay bed + lamp turntable | 2 | Retired | Frame-scrub and turntables dropped. |
| Stay house illustration | 1 | Kept, off-style | Candidate hero object for the owner section. |
| Buy set | 0 | Not started | Entire set comes from the Pro-600 plan. |
| Jobs set | 0 | Not started | Entire set comes from the Pro-600 plan. |
| Shared chooser loops, Spotlight clips, mode-switch stills, OG composites | 0 | Not started | Pro-600 plan. |

**Pro-600 plan at a glance:** 60 shots planned, 47 kept, 13 cut to fit. First takes about 500 credits (Stay 127, Buy 174, Jobs 121, Shared 78); about 100 in reserve. Five approval batches (see roadmap Phase C). Prompt fixes from the critic pass (drop end-image loops, remove golden-hour words, state one flaw + one practical light + one occluder per prompt, split multi-photo prompts, move duplicate settings) are to be applied before Batch 1 runs.

---

## Pending founder decisions

Short list. The full grouped list with recommendations is in `decisions.md`.

**Needed before Stage 2**
- [ ] Approve Stage 1 visuals and these docs.
- [ ] Confirm Skiper UI Premium purchase (USD 129) or accept a footer credit.
- [ ] Confirm the banned-effects list as a written rule.

**Needed before Batch 1 (assets)**
- [ ] Buy Higgsfield Pro (one month) and confirm prices on day 0.
- [ ] Confirm S03 moves from Hyderabad to Kuala Lumpur, BUY-B1 to Dar es Salaam, J09 to Kigali, S07 to Accra (duplicate-setting fixes).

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
| 2026-08-26 | Project brief; v2 decisions (no WhatsApp, on-site chat, email code once); round-3 decisions (global, three modes at launch, free tiers, Google + email/password, automation, text-only chat, asset-first). |
| 2026-08-27 | Blueprint moved to local files only; hosted artifact blanked. |
| 2026-08-28 | Asset review: shared icons, Stay icons, tiles, placeholders, lifestyle stills approved; Stay clip A 9:16 redone. |
| 2026-09-02 | Founder approved Stage 4. Order change: assets (Phase C) before pages (Phase B). Prep started: Higgsfield mastery, SEO/AEO/GEO master plan, first-users launch playbook; OpenSEO MCP registered (needs one-time login via /mcp). |
| 2026-09-01 (late) | Text on the accent colour decided (founder delegated): per-mode `--hs-on-accent` token — charcoal on the Stay coral, white on Buy/Jobs — rolled out to every accent-filled button, chip, badge and numeral; hover lifts instead of darkening; `tonal` button variant added. axe: zero contrast violations on /gallery in light and dark. |
| 2026-09-01 | Stage 3 pushed and reviewed (26 approved, 3 changes). Stage 4 built the same day with the three fixes: icon/splash/manifest exports, video prep tooling + LoopVideo, stale notes and scaffold files cleaned. All 31 code visuals now in `/gallery`, awaiting approval. |
| 2026-08-29 | Direction v4: no frame-scrub; realism mandate; Stay hero clips retired; Higgsfield Pro 600 (one month) plan fitted; pre-build checklists and inspiration verdicts finalised; founder said "Start Building the code assets"; app scaffolded; gallery page and these docs created. |
