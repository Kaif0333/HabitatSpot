# HabitatSpot — off-site launch checklist

Everything on this page is done **by hand, by a person, outside the code**. None of it can be
written into the repository, none of it happens on its own, and none of it is finished by a
deployment. It is here because the work has a deadline attached to it and the deadline is not
"launch day".

**Owner of every task on this page: Kaif (founder).** Where a second person is needed the task
says so.

---

## The day everything on this page happens

> **Day 0 = the first day `habitatspot.com` answers with any page at all.**

Not the day the site is finished. Not the day the first listing is posted. The day the domain
resolves to something — even a single page.

The reason is simple and it is the whole argument for this document existing. A domain has a
history, and that history starts on the day a search engine first verifies it. Every week
between the domain answering and the domain being verified is a week of history nobody gets
back. The build plan puts this work at the **20 % checkpoint** rather than at launch for exactly
that reason.

Until Day 0 the site lives at `habitatspot.vercel.app` (`NEXT_PUBLIC_SITE_URL`). Do **not**
verify the hosting address in any of the tools below. Verifying a temporary address builds a
history for an address that is going to be thrown away, and it puts two copies of the same site
in front of the same search engine.

---

## Day 0 — the same day, in this order

### 1. Search Console, verified by a DNS record

A DNS record, not the HTML file and not the meta tag. The DNS record verifies the **whole
domain** — every subdomain, `http` and `https` alike — and it survives a redesign, a redeploy
and a change of host. A file or a tag is one page deep and quietly stops being true the first
time the site is rebuilt.

1. Open `search.google.com/search-console` and sign in with the account that will own this
   permanently. Not a throwaway.
2. Choose **Add property → Domain** (the left-hand box), and type `habitatspot.com` with no
   `https://` and no `www`.
3. Copy the `TXT` record it shows.
4. In the domain registrar's DNS settings, add that record: type `TXT`, host `@`, value pasted
   exactly. Save.
5. Wait — usually minutes, sometimes an hour — then press **Verify**.
6. Once it verifies: **Sitemaps → Add a new sitemap → `sitemap.xml`**. That one address is an
   index; it points at every other sitemap the site has, so it is the only one to submit.

Leave the `TXT` record in place forever. Deleting it un-verifies the property.

### 2. Bing, imported from Search Console

Bing is not a footnote here. Bing's index is what several answer engines read when somebody
asks them about a company, so a site missing from Bing is missing from more than Bing.

1. Open `bing.com/webmasters` and sign in.
2. Choose **Import from Google Search Console**, sign in with the same Google account, and pick
   `habitatspot.com`.
3. That carries the verification and the sitemap across. Nothing else to do.

If the import ever refuses, fall back to the same `TXT` record method as step 1 — Bing accepts
a DNS record too.

### 3. The instant-index key

The site can tell Bing and Yandex the moment a listing appears, instead of waiting to be
crawled. That nudge has to be signed with a shared word, and the site has to publish the same
word at an address on its own domain so the two can be compared.

1. Make a key: 8 to 128 characters, letters, digits and dashes only. The generator on
   `bing.com/indexnow` will make one, or use any long random string.
2. In the hosting dashboard → the project → **Settings → Environment Variables**, add
   `INDEXNOW_KEY` with that value, ticked for **Production**, **Preview** and **Development**.
3. Redeploy once, then open `https://habitatspot.com/indexnow-key.txt` in a browser. It must
   show the key and nothing else. If it shows "Not found", the setting has not reached the
   running site yet.

The key is meant to be public — it proves control of the domain and nothing more, which is why
it is safe to read it in a browser and why the "no secrets in the browser" check in
`scripts/gates.mjs` deliberately ignores it. Rotating it later is one dashboard change: the
address stays the same because every ping sends `keyLocation` alongside the key.

### 4. Yandex, once

Thirty minutes, once, and then left alone. Yandex is a small share of traffic and a large share
of the answer engines that quote a site without asking.

1. Open `webmaster.yandex.com`, sign in, **Add site**, type `https://habitatspot.com`.
2. Verify by the DNS `TXT` record it offers — the same registrar screen as step 1.
3. Submit `sitemap.xml`.
4. Close the tab. There is no ongoing work here and no weekly check. If it breaks, it breaks
   quietly and it does not matter.

### 5. The four social profiles

Four profiles, created the same day, with the **name, the logo and the one-line description
byte-identical on all four**. Identical is the entire point: it is how a search engine learns
that four profiles and one website are one company, rather than five strangers with similar
names. Anything else — a different logo on one, a reworded bio on another — teaches it the
opposite.

| Field | The exact value. Copy and paste it; do not retype it. |
|---|---|
| Name | `HabitatSpot` |
| Logo | `public/icons/icon-512.png` from this repository — the same square picture the site uses. The same file on all four. |
| One-line description | `A zero-brokerage marketplace for stays, property and jobs — deal direct with owners, sellers and employers.` |
| Website link | `https://habitatspot.com` |

The description is shorter than the brand sentence the site itself uses, because a profile bio
is capped at about 150 characters and the brand sentence does not fit. This shorter sentence is
agreed once, here, and then never varied.

The four, in the order they are listed in the code:

1. **LinkedIn company page** — `linkedin.com/company/setup/new`. A company page, not a personal
   profile.
2. **X** — a new account at `x.com`. Handle `@habitatspot` if it is free; whatever is free if it
   is not, and write the handle down here once it exists.
3. **Instagram** — a professional account, switched to **Business** in the settings.
4. **YouTube channel** — a brand channel, not the personal one attached to the sign-in account.

Then, in the code: paste the four public addresses into `SAME_AS` in
`src/lib/schema/organization.ts`, in that order, one per line. Nothing else changes; the block
on every page of the site picks them up on the next deployment. Use the public address of each
profile — `https://www.linkedin.com/company/…` — not the editing address seen while signed in.

### 6. Apple's business register

1. Open `businessconnect.apple.com` and sign in with an Apple Account that will not be lost.
2. Register **HabitatSpot** as a brand, using the same name, logo, description and website link
   as the table above.
3. Do **not** create a place card with an address. There is no office a member of the public can
   walk into, and a place card claims there is.

If the register only offers a listing tied to a physical address, stop, create nothing, and
write the date and what it offered into `docs/decisions.md`. An empty entry is worse than none.

### 7. Google Business Profile — deliberately **not** created

**Decision: no Google Business Profile.** Not "later", not "a simple one for now".

A Google Business Profile is a listing for a place a customer can travel to. HabitatSpot has no
office where anybody can meet us; every part of the service happens on the site. Creating a
profile against a home address or a co-working desk breaks Google's own rules for the listing,
and the ordinary result is a suspension that also drags on the account that created it.

Revisit this **only** if HabitatSpot one day has a real, staffed address that a member of the
public can visit during stated hours. On that day, and not before, create the profile, choose
the primary category with care — it is the single largest factor in whether the listing ever
appears — and add the address to the site as well, so the two agree.

This paragraph is the record of the decision. Do not quietly reverse it.

### 8. The hosting platform's "block AI bots" switch — confirmed **off**

This is the trap that silently undoes the site's own crawler policy.

The hosting platform has a firewall switch that blocks crawlers belonging to answer engines. It
sits above the site, so it overrides `robots.txt` completely and without a word: the site keeps
serving a file that says "please read us" while the platform refuses the connection before the
file is ever fetched. Nothing in the code can see this, and no gate script can check it.

1. In the hosting dashboard → the project → **Settings → Security** (firewall / bot management).
2. Find the switch that blocks AI or answer-engine crawlers.
3. Confirm it is **off**. Screenshot it.

The founder's decision of 2 September 2026 is that every reputable crawler may read us,
training crawlers included — a new marketplace with no brand is found by being quoted, and a
crawler that is blocked is an answer engine that cannot cite us. The named list lives in
`src/app/robots.ts`.

**Check this again after every change to the hosting plan or the firewall settings.** Platforms
turn this kind of switch on by default when a plan changes.

---

## Weekly, forever — the eligibility watch

**Every Monday. Owner: Kaif. About fifteen minutes.** This is not a launch task and it does not
end.

The reason it is weekly rather than occasional: a single junk job posting — a fake advert, one
that charges the applicant a fee, one with no real employer behind it — can remove **the whole
site** from the jobs results. Not the posting. The site. For a marketplace where a third of the
product is jobs, that is most of the traffic, gone, with no message sent to anybody.

| # | What to look at | Where | What "wrong" looks like |
|---|---|---|---|
| 1 | Jobs eligibility | Search Console → **Enhancements → Job postings** | Any error, or a drop in valid items that no removal explains |
| 2 | One live job page, by hand | `search.google.com/test/rich-results` with the address pasted in | `JobPosting` missing, or a warning that was not there last week |
| 3 | Indexed against submitted | Search Console → **Indexing → Pages** | Indexed falling while submitted rises, or a reason appearing that was not there before |
| 4 | Manual actions | Search Console → **Security & Manual actions** | Anything at all. This box should be empty forever |
| 5 | The jobs sitemap answers | `https://habitatspot.com/sitemap-jobs.xml` | An empty file, or an error |

Item 5 starts applying the day the jobs sitemap goes live; until then only `/sitemap-static.xml`
is listed in the index and there are no job pages to be eligible for anything.

Write the week's two numbers — **indexed** and **submitted** — into a running note with the
date. One line a week. The number on its own means nothing; the shape of the line over two
months is what tells anybody whether the site is being read.

If item 1 or item 4 shows anything: stop, find the posting that caused it, remove it, fix the
rule that let it through, and only then use the reconsideration route. Do not submit a
reconsideration before the cause is actually gone.

---

## What the founder still has to supply

Everything above waits on these, and nothing in the code can invent them.

| # | Needed | Blocks |
|---|---|---|
| 1 | `habitatspot.com` bought, and the registrar sign-in to hand | Every task on this page |
| 2 | `NEXT_PUBLIC_SITE_URL` set to `https://habitatspot.com` in the hosting dashboard | Every canonical link, sitemap entry and share picture |
| 3 | The Google account that will own Search Console permanently | Tasks 1 and 2 |
| 4 | An Apple Account that will not be lost | Task 6 |
| 5 | The four profile addresses, once created, for `SAME_AS` | Task 5 |
| 6 | Whether `@habitatspot` was free on X, and the handle if it was not | Task 5 |

---

## The short version, for the day itself

1. Search Console — Domain property, `TXT` record, submit `sitemap.xml`.
2. Bing — import from Search Console.
3. `INDEXNOW_KEY` set in the hosting dashboard; `/indexnow-key.txt` opens and shows the key.
4. Yandex — verify once, submit the sitemap, close the tab.
5. Four profiles — identical name, logo, one line; paste the four addresses into `SAME_AS`.
6. Apple's business register — brand only, no address.
7. Google Business Profile — **not created**, on purpose.
8. "Block AI bots" — confirmed off, and screenshotted.
9. Monday recurring reminder set: the eligibility watch above.
