# HabitatSpot — Product Requirements (PRD)

Last updated: 2026-08-29 · Version 1.0 · Sources: Blueprint (sitemap, brand bible), Pre-Build Checklist, Director's Cut, founder decisions 26–29 Aug 2026.

Plain-English glossary used in this document:
- **Mode** — one of the three sides of the site: Stay, Buy, Jobs.
- **Seeker** — someone looking for a stay or a property. **Candidate** — someone looking for a job.
- **Owner / Employer** — the side that lists. They are the only side that can pay.
- **Premium** — the monthly subscription for owners and employers.
- **Spotlight** — a paid featured slot at the top of results.
- **Micro-market** — a named area (a neighbourhood, a campus zone, a city district) used for Spotlight slots.
- **RLS** — "row level security": database rules that decide who can read which row.

---

## 1. Personas

| Persona | Who they are | What they need | Mode |
|---|---|---|---|
| Student seeker | 18–24, on a mid-range Android phone, moving for college or a job | Find a room near campus fast, compare all-in cost, message the owner without giving out a number | Stay |
| **Parent** | Chooses and often pays for a student's room, sometimes from another state | See the owner is real, visitor policy, short stays near campus for a visit, share a shortlist with family | Stay |
| **Outgoing tenant** | Leaving a room at the end of term | Hand over the room to the next person; tell the truth about the owner and the deposit | Stay |
| Working seeker | 24–40, relocating for work | Monthly stays near a tech park, remote stays with good wifi | Stay |
| Single-unit owner | Owns one or two rooms or a flat | List in two minutes, get enquiries, unlock a contact when serious | Stay |
| PG operator | Runs a building with many beds and room types | Manage room types, counts and availability; renew quickly; be at the top in their area | Stay |
| Buyer | Wants land, a plot, a house or a flat direct from the owner | Filter by price per unit and land type, see the boundary on a map, check which documents the owner declares | Buy |
| Land or house seller | Owns the property and wants no agent | Draw the plot, declare documents, talk to serious buyers only | Buy |
| Candidate | Anyone from a software engineer to a delivery rider | Read the full job without login, apply in three taps, never be asked for money | Jobs |
| Small employer | A shop, café, startup or company | Post a job in 60 seconds, see applicants, unlock the ones they want to call | Jobs |
| Founder / admin | One person, no ops team | Watch health, make the rare one-tap decision, stay legal | All |

---

## 2. User journeys per mode

### Stay & Rentals
1. Land on `/stay` (or `/` for first-timers). See the hero, search bar (place + budget + daily/monthly + occupancy).
2. Results: list plus map (the map is a filter). Spotlight rail on top, labelled "Featured · Paid placement".
3. Listing detail: gallery, all-in first-month cost, "confirmed available on …" stamp, room types for PGs, approximate map pin, owner badge (owner-declared), Message owner, Save, Share, Report.
4. Message owner → sign in once (Google first) → chat opens with the listing pinned on top and the safety line "Never pay before visiting".
5. Owner replies. If either side types a phone number, email or payment handle, it is hidden. Owner taps "Unhide contact" → inline paywall → Premium → contact revealed.
6. Owner journey: `/stay/post` wizard (Shape → Details & all-in cost → Photos → Availability → Preview → Publish). Draft auto-saves. Dashboard shows views, messages, leads, expiry.

### Buy & Sell Property
1. `/buy`: aerial hero, search (place + area + price + classification), "outline your plot" demo, price-per-unit honesty, Direct Owner vs agent.
2. Results: list plus map with plot polygons. "Direct Owner Only" is ON by default.
3. Listing detail: polygon on satellite map ("indicative boundary, not a survey"), computed area vs declared area, price and price per unit, "Owner declares documents available" checklist, badge, Message seller.
4. Chat and unlock work exactly as in Stay.
5. Seller journey: `/buy/post` wizard (Type → Draw the plot → Area, price, classification → Documents checklist → Photos → Preview → Publish). India new-project or agent listings must carry a RERA number.

### Jobs
1. `/jobs`: bright street hero, search (role + place + type), "apply in 3 taps", "post a job in 60 seconds", "never pay" banner.
2. Results: filters for job type, work mode, pay range, category, distance, posted date, and a "replies to applicants" signal.
3. Job detail is fully readable without login (Google JobPosting schema). Apply → sign in once → chat opens with the candidate's profile card attached.
4. Employer sees applicants as masked rows. "Unhide contact" → inline paywall → Premium.
5. Employer journey: first-time employer profile (name; business number and company email optional) → `/jobs/post` wizard (Role & category → Pay, hours, work mode → Location → Description with discrimination-word and fee-word checks → Preview → Publish). Jobs auto-expire in 30 days.

### Account (shared)
- Google sign-in first. Email + password with a one-time email code at signup. New device asks once. Passkey (fingerprint) offered after first login.
- One account, all modes. Switching modes never asks again.
- Profile has a Seeker tab (stays/property) and a Candidate tab (structured fields, no resume upload).

---

## 3. Feature list

### MVP (at launch)

| Area | Features |
|---|---|
| Modes | Three modes at `/stay` `/buy` `/jobs`; root chooser at `/`; last mode remembered; glass toggle on every page |
| Search | List + map per mode; filters per mode as in the sitemap; saved searches; area, near-landmark, category and city pages auto-created at 5+ live listings |
| Listings | Wizards per mode; three listing shapes in Stay (single unit, PG building with room types, short stay); plot polygon in Buy; job post with checks; photos resized in browser, up to 15 (5 for new accounts); 30-day expiry with renewal pings |
| Chat | Text-only; contact details hidden both ways until the paying side unlocks; block and report; safety line per mode; Spot empty states |
| Account | Google + email/password + one-time email code; one account; devices list with remote sign-out; privacy centre (download, correct, delete, withdraw consent) |
| Dashboard | Overview, listings and jobs (all modes), leads and applicants, Spotlight, Premium, employer profile |
| Money | Premium (owner / employer / multi) via Razorpay with UPI AutoPay; Spotlight flat-price slots; GST invoices; cancel anytime |
| Trust | Weighted reports; automated ticketing; named Grievance Officer; legal takedown lane; appeal flow; owner-declared badges; discrimination and fee-word filters |
| Notifications | In-app inbox; web push (PWA); email fallback if unread 10 minutes; daily digest max |
| Settings | Country, currency, units, language; "Reduce effects" |
| Global | Currency auto by location; units sq ft / sq m / acres / hectares; English at launch |
| SEO | Per-mode sitemaps; JobPosting schema; OG images per mode |
| Admin | Overview, auto-held queue, reports, trust scores, Spotlight, subscriptions, users, config, audit log |

### v1.1 (first months after launch)
- Spotlight weekly bidding (proxy bid, soft close, pay-on-win with cascade) where 3+ owners compete in a micro-market.
- Premium analytics (views by day, message rate, rank position, area benchmarks).
- Referral codes (`/r/{code}`) if the founder chooses a reward.
- Hindi and other Scheduled-language consent notices and UI strings.
- "Hand over my room" listing created by an outgoing tenant and approved by the owner.
- Share a shortlist with family (parent persona).
- Google Indexing API for job posts (1–24 h indexing).

### Later
- Photo and voice messages in chat (text-only first).
- Image OCR for phone numbers in photos.
- AdSense on long-form guide pages only, after ~200k monthly pageviews. Never on results, listings, chat or dashboards.
- PG occupancy manager for free owners (keeps availability fresh).
- EU/UK representatives if EU/UK becomes a real market.
- Spotlight in more than three slots per micro-market.

### Never
- WhatsApp, SMS, phone OTP.
- Payments, bookings, deposits, escrow between users.
- Contract drafting or legal services.
- Title verification or any "verified" claim by the platform.
- Pay-per-lead credits.
- Home services, movers, logistics.
- Resume file uploads (structured fields only).
- Frame-scrub image sequences (too heavy). Heroes are short video loops.
- Neon, glow, aurora, beams, sparkles, 3D tilt cards, typewriter headlines, logo marquees.

---

## 4. Monetisation rules

Everything is free except two products, both bought only by owners and employers.

| Product | What it gives | Price | Billing |
|---|---|---|---|
| Premium (Owner / Employer / Multi) | Unlimited contact unlocks, lead alerts, ranking tie-break, "Premium Owner" label, analytics | To be decided, shown with 18% GST | Monthly via Razorpay UPI AutoPay; cancel anytime; numbers already unlocked stay visible |
| Spotlight | One of three featured slots per micro-market for a cycle | Flat price per mode and city first; bidding later | Stay: weekly · Buy: 4-week cycle · Jobs: weekly per city/area and category |

Rules that apply everywhere:
- Seekers and candidates never see a payment surface. Chat is free for all.
- The paywall appears in one place: inline, when an owner or employer taps "Unhide contact". Never a pop-up.
- Prices are shown tax-inclusive. Cancel in two taps or fewer. No pre-ticked boxes, no fake scarcity, no countdown that is not a real auction close.
- Every paid slot carries "Featured · Paid placement" on cards, detail pages, results and chat lists, on mobile too.
- Refunds: no refund for the current period except platform failure; Spotlight refunded automatically if the slot never displayed (zero views in 48 h).

### The three non-cannibalisation rules (must)
These keep Premium and Spotlight from eating each other.

1. **Premium never guarantees a page position.** Its ranking boost is only a tie-break within distance bands. The only way to be at the top for a cycle is a Spotlight slot.
2. **Spotlight never includes unlocks, alerts or analytics.** A free owner who wins a slot still hits the inline paywall on the next unlock.
3. **Premium's Spotlight perks are informational only** (clearing-price history, auto-rebid), never a discount or a free slot.

Labels stay distinct: "Featured · Paid placement" for slots, "Premium Owner" for subscribers.

### Bidding switch-on rule
Flat price first. Bidding switches on in a micro-market only when three or more owners compete for its slots. Bidding is open-ascending with proxy bids and a soft close, pay-on-win; an unpaid winner cascades to the next bidder. Bidders must be Premium or have a trust level of L1 or higher.

---

## 5. Trust and safety

| Area | Rule |
|---|---|
| Badges | Every badge says "owner-declared" or "employer-declared". Direct Owner badge is earned (14 days, no red flags) and labelled self-declared. Operator badge for PG buildings. RERA-checked agent badge in Buy only; no agents in Stay. |
| Reports | Weighted by reporter trust, novelty and recency. Auto-hide at weighted score 3 from 2+ clusters, or any illegal-content category (hide first). Target gets a one-tap appeal. Auto-restore if no upheld report remains. |
| Posting checks | Fee-word, overseas-job, discrimination-word, duplicate-photo and broker-score rules at post time. Held items show the rule that fired; unreviewed items auto-resolve by rule after 24 h. |
| Chat | Contact details hidden both ways. Repeated evasion (3+ masked messages) gives a warning, then a daily cap. |
| Jobs | Candidates never pay. "No fees. Report any employer asking for money." on every job. "Asked for money" auto-hides after 2 independent reports. Overseas jobs from India-based posters need a Registered Recruiting Agent number or a verified direct-employer declaration. |
| Grievance | Named officer on the page. Auto-acknowledge in minutes (law: 24 h), auto-triage, auto-action, public ticket tracker, GAC appeal note. Only two things reach a human: legal orders and removing a paid Spotlight listing. |
| Legal takedown | Verified sender domains auto-hold content immediately, then one-tap confirm. Meets the 3-hour rule (2 hours for intimate imagery). A second person holds a signed one-tap link as backup. |
| Age | 18+ attestation at signup. "User appears under 18" report auto-suspends pending review. |
| AI media | Uploaders declare AI-generated or edited media; a label is shown. The site's own hero videos carry the label in credits. |
| Trust ladder | L0 new: 1 listing, 5 photos, 5 new conversations/day, no bidding. L1 (email + 3 days + no reports): 5 listings. L2 (Google-verified or paid, 14 days): 20 listings. L3 admin-verified: unlimited. Enforced in the database, not only the UI. |

---

## 6. Non-functional requirements

| Requirement | Target |
|---|---|
| Performance | LCP under 2.5 s, INP under 200 ms, CLS under 0.1 at p75 on hero and results routes. First-load JavaScript on results under 250 KB gzipped. Hero video under 1.5 MB. |
| Devices | Full experience by default. Silent fallback only for "reduce motion", data-saver, no WebGL, or no backdrop-filter. |
| Accessibility | WCAG 2.2 AA. Every animation has a reduced-motion version. Keyboard and screen-reader paths for toggle, chat, wizards, paywall. |
| Availability | Free tiers at first; Vercel Pro and Supabase Pro the week Razorpay goes live (about USD 45/month). Nightly encrypted database dumps to R2 because Supabase Free keeps no backups. |
| Security | RLS on every table, deny by default. Contact details in a separate owner-only table. CSP with nonces, HSTS, CSRF guard on route handlers. Secrets never in the browser. Admin needs an authenticator app. |
| Privacy | DPDP (India) and GDPR-shaped from day one: standalone consent notice, privacy centre, retention schedule enforced by scheduled jobs, breach runbook. Bannerless for anonymous visitors; consent for PostHog by region. |
| Legal | India legal base. Intermediary terms, privacy, cookies, community rules, refunds, grievance pages. GST registration before the first invoice. |
| Scale (free tier) | Supabase Free: 500 MB database, 1 GB storage, 50k monthly active users, 200 live chat connections. Photos on Cloudflare R2. One region, chosen once (Mumbai recommended). |
| Email | Resend from `mail.habitatspot.com` with SPF, DKIM, DMARC before launch. 3,000/month free. |
| PWA | Installable; web push on Android in browser and on iPhone after "Add to Home Screen". |
| Observability | PostHog (EU cloud, cookieless until consent), Sentry (EU region, errors only), Vercel Web Analytics. Weekly automated KPI email. |

---

## 7. Open questions

Grouped by who must answer. Full list with recommendations lives in `decisions.md`.

**Founder (product)**
- Premium price points per currency; keep India price under the UPI AutoPay no-PIN cap?
- Spotlight flat prices per mode and city; reserve price; cycle boundary (Monday 00:00 IST?).
- Does an owner's unlock reveal contacts both ways in that conversation? (Spec assumes yes.)
- Housing preference wording in India ("bachelors not allowed", "vegetarian only"): allow with a flag, or block?
- Allow overseas job posts at launch, or same-country only until the Overseas Mobility Bill passes?

**Founder (legal and money, with a CA)**
- GST for foreign buyers: IGST for everyone, or LUT for zero-rated export?
- Currencies at launch: INR only, or INR + USD?
- Refund wording and window.
- Who is the named Grievance Officer, and who is the backup for the 3-hour lane?
- EU/UK: serve at launch (needs representatives) or India-first with a notice?

**Founder (tools and budget)**
- Buy Skiper UI Premium (USD 129 one-time) or accept a footer credit?
- Temporary Spline seat to model 3–4 hero objects, or skip?
- Mobbin subscription for one month during design?
- Vercel Pro and Supabase Pro upgrade date (must be before first live payment).

**Product team (no founder input needed unless flagged)**
- Session replay on or off (recommend on, sampled, masked, after consent).
- Consent banner style (recommend region-based).
- Retention numbers to publish (recommend: inactive accounts 24 months, chats 24 months after last message, expired listings 12 months, logs 180 days, payment records 8 years).
