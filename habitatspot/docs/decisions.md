# HabitatSpot — Decisions

Two parts. Part 1 is every decision already made, with the date it was made. Part 2 is every decision still open, grouped, with a recommendation where we have one. When an open decision is made, move it to Part 1 with the date.

---

## Part 1 — Decisions made

### Scope and product

| Date | Decision |
|---|---|
| 2026-08-26 | HabitatSpot.com is the name and domain. A zero-brokerage marketplace: direct owners and employers, no hidden fees. |
| 2026-08-26 | Three modes: Stay & Rentals, Buy & Sell Property, Jobs. A floating liquid-glass toggle swaps the entire site. |
| 2026-08-26 | Everything is free except Premium (owners / employers) and Spotlight (featured slots). Seekers and candidates never pay. |
| 2026-08-26 | Rejected forever: pay-per-lead credits, legal services or contract drafting, home services, movers and logistics. |
| 2026-08-26 | Zero liability: never handle money between parties, never verify title. Every badge reads "owner-declared" or "employer-declared". |
| 2026-08-26 | No WhatsApp anywhere. All contact is on-site chat. |
| 2026-08-26 | No phone OTP, no SMS. A one-time email code at account creation only; never re-verified on later logins. |
| 2026-08-26 (round 3) | Global from day one. No town or country limit. Currency, units and maps work worldwide. India is the legal home. |
| 2026-08-26 (round 3) | All three modes live at launch. No launch order. |
| 2026-08-26 (round 3) | One account for the whole site. "Continue with Google" is the main button; email + password is the fallback. Switching modes never asks to log in. A new device asks once. |
| 2026-08-26 (round 3) | Chat is text-only first. |
| 2026-08-26 (round 3) | Fully automated operations after launch. The founder is named as Grievance Officer on the page; the system does the work. |
| 2026-08-26 (round 3) | Free tiers to start: Supabase Free, Vercel Hobby, Resend Free. Move Vercel to Pro the day money is charged. Photos on Cloudflare R2. |
| 2026-08-26 (round 3) | Premium feel for everyone. Assume a capable phone; fall back silently only for reduced motion or data-saver. |
| 2026-08-27 | Project documents live only on the founder's PC. Never republish the Blueprint as a hosted artifact (shared account). |
| 2026-08-29 | Buy & Sell sells anything: plots (city, town, remote, open field), houses, flats, rooms and studios, commercial, agricultural, farmhouses. |
| 2026-08-29 | Spotlight and bidding visuals must exist in all three modes (featured rail, leaderboard, countdown, dashboard panel, explainer). |
| 2026-08-29 | Spotlight: flat price first; weekly bidding switches on where three or more owners compete. Buy runs on a 4-week cycle. |
| 2026-08-29 | Premium = unlock contacts, alerts, ranking tie-break, label, analytics. The paywall appears only inline on "Unhide contact". |
| 2026-08-29 | The three non-cannibalisation rules: Premium never guarantees position; Spotlight never includes unlocks, alerts or analytics; Premium's Spotlight perks are informational only. |
| 2026-08-29 | Contact details typed in chat are hidden in both directions until the paying side unlocks. |

### Design and brand

| Date | Decision |
|---|---|
| 2026-08-26 | Apple-like calm; liquid glass, 3D, motion and video; "best in every way". Mobile-first. |
| 2026-08-26 (round 3) | Three colour temperatures on one design system: warm Stay (#E76F51 / #F4A261 / #FAF6F0), earth Buy (#1F6F5F / #2A9D8F / #F2EFE9), electric Jobs (#3A5BFF / #7B61FF / #F5F7FB). Charcoal #2B2B2B, cream #F5F5F3. |
| 2026-08-27 (Blueprint) | Glass is built in code and used only on floating controls (the mode toggle and the masked-contact chip). Never glass on content. |
| 2026-08-27 (Blueprint) | One object, one source: house, pin, key, briefcase, star, shield, bell and chat bubble are generated once and re-tinted per mode in code. Never redraw them. |
| 2026-08-27 (Blueprint) | Clay look for every icon and object; no chrome, no gloss; rim light from the lower-left; accent on at most one element per icon. |
| 2026-08-27 (Blueprint) | No brand names in prompts; no real landmarks; no identifiable faces; no readable signage; no AI photos passed off as real listings. |
| 2026-08-29 | No frame-scrub image sequences (too heavy). Motion = short realistic video loops plus code-driven motion (GSAP, CSS, View Transitions, R3F for Spot, glass, deed card, podium). |
| 2026-08-29 | Realism mandate: documentary cinematography, real settings worldwide, people mid-action never looking at the lens, motivated mixed light, one visible flaw per scene, per-mode grade applied in CSS (20–30%), golden hour on at most 2–3 shots per set. The earlier ChatGPT / Nano Banana / Flow assets were judged "AI slop". |
| 2026-08-29 | Stay hero clips A/B (room assembling) retired. Curtain loops kept as a small accent. Bed + lamp turntable retired. Clay icons, Stay tiles, placeholder photos, handover-hands and parents-visiting stills stay in use. |
| 2026-08-29 | Loop pipeline: one `<video>` element, seam blended over 12 frames in ffmpeg, AV1 + H.264 under 1.5 MB, poster = first frame. No double-video trick. 1080p for the three desktop heroes; 720p for everything else. |
| 2026-08-29 | Inspiration verdicts: Skiper UI — use selectively (buy Premium pending founder OK); Aceternity — harvest about 12 free MIT components, do not buy Pro; Spline — authoring only, never embed the runtime; Recent.Design — taste reference only. Every borrowed piece is restyled to our tokens and passes a mobile budget gate. |
| 2026-08-29 | Banned effects (proposed as a written rule, pending founder confirmation): aurora, beams, lamp headers, meteors, sparkles, spotlight cards, glowing borders, 3D tilt cards, wobble cards, typewriter headlines, logo marquees, globes. Card hover = 2 px lift + shadow only. |
| 2026-08-29 | Motion (npm `motion`) for component micro-interactions; GSAP only for scroll-linked choreography. |
| 2026-09-02 | **AI crawlers: ALLOW (founder decision, was open item B8).** All reputable AI crawlers — search, user-fetch and training bots alike — are allowed in robots.txt and at the CDN; a new marketplace needs to be known by the answer engines more than it needs to withhold content. Block only abusive/unverified scrapers (existing rate-limit and honeypot rules stay). Revisit only if scraping becomes a real problem. Google Business Profile: honest path only — created only if a real, meetable office exists (founder to confirm at launch). |
| 2026-09-01 | **Text on the accent colour (was open decision E7).** Founder delegated the call. Decided after a rendered comparison of seven treatments judged on taste, accessibility law and system consistency: a per-mode `--hs-on-accent` token is the ONLY colour allowed for text on a solid accent fill — charcoal #1B1A17 on the Stay coral (5.6:1), white on the Buy green (6.0:1) and the Jobs blue (5.1:1), same values in dark. No size- or weight-based exceptions. Hover states lift or brighten the fill, never darken it (charcoal on a darker coral drops below 4.5:1). The tonal pair (`--hs-accent-soft` fill + `--hs-accent-ink` text) is the quiet secondary button, never the primary. Rejected: a deeper rust fill for buttons (two reds on one page), 19 px bold labels (razor-thin large-text exemption, fails on smaller buttons and non-Latin scripts), tonal-only (no hierarchy; muddy in dark). |
| 2026-09-01 | Accessibility polish (Stage 4): muted text darkened a step in the three light palettes so it reads at 4.5:1 on the second ground colour (Stay #66615A, Buy #565C58, Jobs #61667F); new `--hs-accent-ink` token = the accent as text on grounds and surfaces (Stay #B3431F, Buy #185C4F, Jobs #2946E6; dark Stay keeps #E76F51, dark Buy #4FB39A, dark Jobs #7D93FF). Buttons and fills keep `--hs-accent`; coloured text uses `text-hs-accent-ink`. |

### Stack and operations

| Date | Decision |
|---|---|
| 2026-08-26 | Next.js + Supabase + Vercel. Supabase and Vercel connected as tooling. |
| 2026-08-29 | Full stack: Next.js 16, Tailwind v4, shadcn, motion, gsap, React Three Fiber, MapLibre; Supabase (free, one region, Mumbai recommended); Vercel (Hobby now, Pro when charging); Resend; Cloudflare R2; Razorpay with UPI AutoPay; PostHog (EU cloud), Sentry (EU), Vercel Web Analytics; web push + email; PWA. |
| 2026-08-29 | Bannerless analytics for anonymous visitors: Vercel Analytics (cookieless) + Sentry errors only (no replay) + PostHog cookieless until consent. Self-hosted fonts. No third-party pixels at launch. |
| 2026-08-29 | Security posture: RLS on every table; contacts in an owner-only table; message secrets readable only by the unlock function; CI tests for the masking invariant; nonce CSP; own nightly backups; admin MFA. |
| 2026-08-29 | Legal posture: India intermediary (IT Rules 2021 as amended 2026, DPDP 2023 and Rules 2025, Consumer Protection E-Commerce Rules, GST 18%, RERA disclaimers, Emigration Act rules for overseas jobs); GDPR-shaped notices for foreign visitors; 18+ only. |
| 2026-08-29 | Higgsfield Pro (USD 28, 600 credits) for **one month only**, no renewal. Assets generated by the assistant on the founder's account in approval batches (no batch above about 90 credits without approval was the earlier rule; the fitted plan uses five gated batches). Best model (Veo 3.1 high) only on the three desktop heroes; Kling 3.0 Pro on chooser loops and must-have b-roll; Veo 3.1 Lite on secondary b-roll; Soul 2.0 for photos. |
| 2026-08-29 | Build order: code visuals first, in four gated stages (20 / 50 / 80 / 100), reviewed on a private `/gallery` page; then pages in five gated stages; generated assets integrated at code-visual Stage 3. |
| 2026-08-29 (evening) | "Start Building the code assets" — build mode is on, scoped to code visuals. No page code until the gallery stages are approved. |

---

## Part 2 — Open decisions

Each row: the question, the options, our recommendation, and when it is needed. Founder answers go into Part 1 with a date.

### A. Product and monetisation

| # | Question | Options | Recommendation | Needed by |
|---|---|---|---|---|
| A1 | Does an owner's unlock reveal contacts both ways in that conversation? | Both ways · owner sees seeker only | Both ways (the seeker needs a number to visit) | P3 |
| A2 | Premium price points per currency | Founder sets | Keep India monthly price under the UPI AutoPay no-PIN cap to avoid silent renewal failures | P4 |
| A3 | Spotlight flat price per mode and city; reserve price; cycle boundary | Founder sets | Monday 00:00 IST cycle boundary; reserve at about 60% of flat price | P4 |
| A4 | Bidding trigger detail | Founder's rule "3+ competitors" · critic's "waitlist above 3 for 4 consecutive weeks" | Founder's rule, measured over 2 consecutive cycles to avoid flapping | P4 |
| A5 | Housing preference wording in India ("bachelors not allowed", "vegetarian only") | Allow with a flag · hard block everywhere | Allow with a flag in India; hard block for US / UK / EU addresses | P2 |
| A6 | Overseas job posts at launch | Allow with RA number or verified direct employer · same-country only until the Overseas Mobility Bill passes | Same-country only at launch (removes the riskiest legal exposure) | P2 |
| A7 | Referral reward | None · free Premium week for referrer · for both | None at launch; revisit at 90 days | v1.1 |
| A8 | Retention numbers to publish | Inactive accounts 24 months; chats 24 months after last message; expired listings 12 months; logs 180 days; payment records 8 years | Adopt these defaults | P3 |
| A9 | Refund stance | No refund for current period except platform failure; Spotlight refund if never displayed | Adopt; optionally add "7-day no-questions on Premium if fewer than 2 unlocks used" | P4 |

### B. Legal and company

| # | Question | Options | Recommendation | Needed by |
|---|---|---|---|---|
| B1 | Named Grievance Officer at launch | Founder · part-time compliance person | Founder (name and address go public) | P5 |
| B2 | Backup person for the 3-hour legal lane | Family member or friend with a signed one-tap link · none | Appoint one | P5 |
| B3 | Age policy | 18+ attestation only · capture date of birth | Attestation only | P2 |
| B4 | EU/UK at launch | Serve (appoint Art. 27 representatives, PostHog EU) · India-first with a "not available" notice | India-first soft launch; revisit when EU/UK traffic is real | P5 |
| B5 | GST for foreign paying customers | IGST for everyone · LUT for zero-rated export | Ask the CA; IGST is simpler at launch | P4 |
| B6 | Currencies at launch | INR only · INR + USD | INR only until Razorpay international is activated | P4 |
| B7 | Invoices | Razorpay-generated GST invoices · our own numbered PDFs | Razorpay-generated if GSTIN is set; own PDFs as fallback | P4 |
| B9 | Admin MFA with an authenticator app | Yes · no | Yes (required by the security checklist) | P5 |

### C. Analytics and privacy

| # | Question | Options | Recommendation | Needed by |
|---|---|---|---|---|
| C1 | Consent banner style | One opt-in banner for everyone · region-based (opt-in EU/UK, opt-out US honouring GPC, notice elsewhere) | Region-based | P3 |
| C2 | Session replay | On (sampled 20%, masked, after consent) · off | On, sampled and masked, after consent only | P3 |
| C3 | Who else gets alerts and the weekly KPI email | Founder only · plus a collaborator (second Sentry seat is paid) | Founder only at launch | P5 |

### D. Infrastructure and budget

| # | Question | Options | Recommendation | Needed by |
|---|---|---|---|---|
| D1 | Supabase region | Mumbai (ap-south-1) · Singapore | Mumbai — DPDP simplicity and Indian latency. Cannot be changed later. | P2 |
| D2 | Vercel Pro (USD 20) + Supabase Pro (USD 25) upgrade date | Founder sets | The week Razorpay switches to live mode | P4 |
| D3 | Monthly budget of about USD 45 from monetisation day | Yes · no | Yes (Hobby forbids commercial use; Free keeps no backups) | P4 |

### E. Design tools and libraries

| # | Question | Options | Recommendation | Needed by |
|---|---|---|---|---|
| E1 | Skiper UI Premium (USD 129 one-time) | Buy (Apple-style nav, feature block, Dynamic Island, sign-in without attribution) · free tier with a footer credit | Buy | Stage 2 |
| E2 | Aceternity Pro (USD 199) | Buy · skip and use about 12 free MIT components restyled | Skip | Stage 2 |
| E3 | Spline seat (about USD 15–25/month, temporary) | Take one month to model 3–4 hero objects and export to R3F or video · skip | Skip unless the R3F objects need help; never embed the runtime | Stage 3 |
| E4 | Banned-effects list as a written rule | Approve · edit | Approve | Stage 2 |
| E5 | Mobbin (about USD 20–30/month) for one design month | Subscribe · rely on free galleries and live sites | Subscribe for one month during P2–P3 design | P2 |
| E6 | Performance rule | No WebGL or canvas backgrounds outside heroes; heroes stay video loops; 3D objects lazy behind them | Approve | Stage 3 |
| E7 | Non-text contrast (WCAG 1.4.11, 3:1): the Stay coral on cream is 2.9:1, so coral-only icons, outlines and focus rings on the cream ground are borderline. | Use `--hs-accent-ink` for outlines/rings in Stay · add a 1 px ink boundary to coral-only controls · accept for decorative pieces | Decide while building P1 forms and the header (rings + outlines use accent-ink in Stay) | P1 |

### F. Asset generation (Pro-600 plan)

| # | Question | Options | Recommendation | Needed by |
|---|---|---|---|---|
| F1 | Buy Higgsfield Pro (USD 28, 600 credits, one month) | Now · later | In the next 1–2 days, so Batch 1 can start while Stage 1 visuals are reviewed | Batch 1 |
| F2 | Duplicate-setting moves | S03 to Kuala Lumpur; BUY-B1 to Dar es Salaam; J09 to Kigali; S07 to Accra; several photo-set swaps | Approve | Batch 1 |
| F3 | Restore order for cut shots if reserve remains | ST-SP2 → BUY-B9 → S08 / S09 | Approve | Batch 5 |
| F4 | Mobile hero | 9:16 hero videos (cut) · chooser loops S01–S03 plus the 9:16 poster still on phones | Chooser loops + still (already in the plan) | Batch 3 |
