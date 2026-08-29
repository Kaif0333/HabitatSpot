# HabitatSpot — Goal

Last updated: 2026-08-29 · Owner: founder · Status: approved facts, living page

## Vision (one line)

A calm, premium marketplace where people find a place to stay, a property to buy, or work to do — **direct from the owner or employer, with no broker and no hidden fee, anywhere in the world.**

## What it is

One website, three modes, one account.

| Mode | URL | What people do |
|---|---|---|
| Stay & Rentals | `/stay` | Rent a room, PG bed, flat, house, villa or remote stay. One night to many years. |
| Buy & Sell Property | `/buy` | Buy or sell land, plots, houses, flats, farmhouses, commercial units. |
| Jobs | `/jobs` | Post a job or apply for one. Any kind of work, from tech to delivery. |

A liquid-glass toggle switches the whole site between modes. The mode lives in the web address, so Google indexes all three.

## Who it serves

| Side | Who | What they pay |
|---|---|---|
| Seekers | Students, parents choosing for a student, workers moving city, travellers, buyers | Nothing. Ever. |
| Candidates | Anyone looking for work | Nothing. Ever. |
| Owners | Room and PG owners, PG operators, landlords, land and house sellers | Free to list. Optional Premium and Spotlight. |
| Employers | Companies, startups, shops, anyone hiring | Free to post. Optional Premium and Spotlight. |

## The promise

1. **Talk to the real owner or employer.** No broker in between.
2. **No fees for seekers and candidates.** Chat is free for everyone.
3. **Your number stays private** until the paying side chooses to unlock a conversation.
4. **Honest listings.** Every claim is labelled "owner-declared" or "employer-declared". Paid placement is always labelled "Featured · Paid placement".
5. **A premium experience on a normal phone.** Apple-like calm, three colour temperatures, real video, no clutter.

## What we never do

- Never handle money between users. No bookings, no deposits, no escrow.
- Never draft or hold contracts.
- Never verify property title. Documents are owner-declared, with links to official records.
- Never charge a candidate for a job. Never allow anyone else to, either.
- Never use WhatsApp, SMS or phone OTP. Contact happens in on-site chat.
- Never show paid position without a label. Never use dark patterns in pricing or bidding.
- Never pass off AI-generated pictures as real listing photos.

## Success metrics

### At launch

| Metric | Target |
|---|---|
| All three modes live with search, listing, chat and dashboard | Yes |
| Legal pages published, Grievance Officer named | Yes |
| Core Web Vitals (p75) on hero and results pages | LCP under 2.5 s · INP under 200 ms · CLS under 0.1 |
| Supabase Security Advisor | Zero errors |
| Contact-masking test suite | 100% passing in CI |
| Per-mode sitemaps submitted to Google Search Console | Yes |

### 90 days after launch

| Metric | Target | Why it matters |
|---|---|---|
| Live listings per mode | 250+ in the best micro-market per mode | Empty results kill marketplaces |
| Listings with at least one enquiry | 35%+ | Proves demand meets supply |
| Availability freshness (updated in last 14 days) | 60%+ | Stale listings destroy trust |
| Owners with 3+ enquiries who buy Premium | 15%+ (below 8% means the paywall is wrong) | The core revenue test |
| Micro-markets with 2+ Spotlight competitors | 60%+ | Decides whether bidding should switch on |
| Broker share of Stay listings | Under 10% | Protects the "direct owner" promise |
| Grievance acknowledgement time | Under 1 hour (law says 24 h) | Automation is working |
| Contact-details-hidden events per 100 messages | Falling month on month | People trust the chat |
