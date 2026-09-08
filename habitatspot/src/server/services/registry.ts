/**
 * The service register — every outside company we use, named once.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * READ THIS BEFORE ADDING A SERVICE.
 *
 * Plain English: this file is the only place a company outside HabitatSpot is
 * named. Three things are built from it and nothing else, so they can never
 * quietly disagree with each other:
 *
 *   1. the processors table printed on the privacy page
 *      (`src/content/legal/processors.ts`)
 *   2. the start-up check that names a missing setting in plain words
 *      (`./boot.ts`)
 *   3. the small interface each service is reached through
 *      (`./email.ts`, `./mapTiles.ts`, and so on)
 *
 * The promise this keeps is on the privacy page and in the product
 * specification §4.5: **every service is listed by name and region**, and
 * fonts, map tiles and address lookup are served from our own domain so that
 * no outside company learns who is reading. A service that is not in this
 * table therefore cannot be used, because the page would not name it.
 *
 * The choices themselves are the founder's, recorded in `docs/decisions.md`
 * (8 September 2026) and in the build plan's founder answers, row 10.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/**
 * Every environment setting the site reads, by name.
 *
 * They are written out longhand here and in `./config.ts` on purpose. The build
 * tool only replaces `process.env.NEXT_PUBLIC_...` with the real text when it
 * is written exactly like that, so a name assembled from a variable would
 * silently come back empty in a browser.
 */
export type SettingName =
  | "NEXT_PUBLIC_SITE_URL"
  | "NEXT_PUBLIC_SUPABASE_URL"
  | "NEXT_PUBLIC_SUPABASE_ANON_KEY"
  | "SUPABASE_SERVICE_ROLE_KEY"
  | "RESEND_API_KEY"
  | "EMAIL_FROM"
  | "EMAIL_REPLY_TO"
  | "NEXT_PUBLIC_TURNSTILE_SITE_KEY"
  | "TURNSTILE_SECRET_KEY"
  | "MAP_TILES_UPSTREAM"
  | "SATELLITE_TILES_UPSTREAM"
  | "SATELLITE_TILES_PATH"
  | "SATELLITE_TILES_API_KEY"
  | "ADDRESS_LOOKUP_UPSTREAM"
  | "FX_RATES_UPSTREAM"
  | "PAYMENTS_PROVIDER"
  | "NEXT_PUBLIC_PAYMENTS_PUBLISHABLE_KEY"
  | "PAYMENTS_SECRET_KEY"
  | "PAYMENTS_WEBHOOK_SECRET"
  | "BACKUPS_R2_ACCOUNT_ID"
  | "BACKUPS_R2_BUCKET"
  | "BACKUPS_R2_ACCESS_KEY_ID"
  | "BACKUPS_R2_SECRET_ACCESS_KEY";

/** The nine outside services from founder answer 10, plus the two platforms. */
export type ServiceId =
  | "email"
  | "map-tiles"
  | "satellite-tiles"
  | "address-lookup"
  | "bot-check"
  | "exchange-rates"
  | "error-capture"
  | "payments"
  | "backups"
  | "database"
  | "hosting";

/** How a service is reached, which is what decides whether it ever sees a visitor. */
export type ServiceReach =
  /** Only our own server ever talks to it. A visitor's browser never does. */
  | "server-only"
  /** A visitor's browser asks *us*, and we ask them. They see our server only. */
  | "proxied-through-us"
  /** A visitor's browser talks to them directly. Named on the privacy page. */
  | "browser";

/** When the service has to be working. Used by the start-up report's wording. */
export type ServiceDueBy =
  /** Needed for the site to run at all. */
  | "now"
  /** Needed by the 20 % checkpoint — the grievance desk must be able to email. */
  | "gate-20"
  /** Needed by the 50 % checkpoint. */
  | "gate-50"
  /** Needed by the 100 % checkpoint, when money is first taken. */
  | "gate-100";

/** One environment setting a service needs. */
export type ServiceSetting = {
  name: SettingName;
  /** False for a setting that has a sensible built-in default. */
  required: boolean;
  /** Plain English, one line. This is also the comment above it in `.env.example`. */
  note: string;
};

/** One company, described once. */
export type ServiceRecord = {
  id: ServiceId;
  /** The name exactly as it should read on the privacy page. */
  vendor: string;
  /** What we use it for, in plain English. */
  purpose: string;
  /** Where the work physically happens. Never left vague. */
  region: string;
  /** What personal information reaches them. "None" is a real and preferred answer. */
  personalData: string;
  reach: ServiceReach;
  dueBy: ServiceDueBy;
  /** What it costs us each month, in words the founder can act on. */
  monthlyCost: string;
  /** True when we run it ourselves and no outside company is involved. */
  firstParty: boolean;
  settings: ServiceSetting[];
  /** Anything a reader would otherwise have to ask about. */
  note: string;
};

/**
 * The register itself.
 *
 * The order matters in one place only: it is the order the rows appear in on
 * the privacy page, so the services that touch the most personal information
 * come first and the ones that touch none come last.
 */
export const SERVICE_REGISTER: readonly ServiceRecord[] = [
  {
    id: "database",
    vendor: "Supabase",
    purpose:
      "The database, the sign-in system and the photo store. Everything a person types into HabitatSpot lives here.",
    region:
      "One region, chosen once and unchangeable afterwards. The region of the founder's project is still to be read from the project and written into docs/decisions.md.",
    personalData:
      "Account email, name and optional photo, listing text and photos, chat messages, saved searches, payment status.",
    reach: "browser",
    dueBy: "now",
    monthlyCost:
      "Free tier now; about USD 25 a month on the paid tier, from the week money is first taken.",
    firstParty: false,
    settings: [
      {
        name: "NEXT_PUBLIC_SUPABASE_URL",
        required: true,
        note: "The database project address. Safe in a browser: every table denies by default.",
      },
      {
        name: "NEXT_PUBLIC_SUPABASE_ANON_KEY",
        required: true,
        note: "The public key. Safe in a browser, for the same reason.",
      },
      {
        name: "SUPABASE_SERVICE_ROLE_KEY",
        required: true,
        note: "The full-rights key. Server only. If this ever reaches a browser, rotate it the same hour.",
      },
    ],
    note:
      "The one service a visitor's browser does talk to directly, because that is how signing in and live chat work. Every table denies by default, so the public key can only ever read what that person is allowed to read.",
  },
  {
    id: "email",
    vendor: "Resend",
    purpose:
      "Sending email we owe somebody: the one sign-up code, ticket acknowledgements, notification and digest email.",
    region:
      "European Union (Ireland) — the sending region set on the account. Recorded in docs/decisions.md, 8 September 2026.",
    personalData:
      "The recipient's email address, their name, and the wording of the message itself.",
    reach: "server-only",
    dueBy: "gate-20",
    monthlyCost:
      "Free up to 3,000 messages a month (100 a day); about USD 20 a month above that.",
    firstParty: false,
    settings: [
      {
        name: "RESEND_API_KEY",
        required: true,
        note: "The email service key. Server only — it can send mail as us.",
      },
      {
        name: "EMAIL_FROM",
        required: true,
        note: "Who the email says it is from, e.g. HabitatSpot <hello@habitatspot.com>.",
      },
      {
        name: "EMAIL_REPLY_TO",
        required: false,
        note: "Where a reply from a real person goes. Optional; without it replies go to the from address.",
      },
    ],
    note:
      "Chat text, phone numbers and free-text report reasons are never put into an email body. A grievance desk that cannot send an acknowledgement is not a grievance desk, which is why this one cannot wait past the 20 % checkpoint.",
  },
  {
    id: "payments",
    vendor: "Razorpay",
    purpose: "Taking payment for Premium and Spotlight, and issuing the tax invoice.",
    region: "India.",
    personalData:
      "Name, email and billing details, handed straight to them by the payment screen. Card and bank details never touch our servers.",
    reach: "browser",
    dueBy: "gate-100",
    monthlyCost:
      "No monthly fee. About 2 % of each payment, plus tax, taken per transaction.",
    firstParty: false,
    settings: [
      {
        name: "PAYMENTS_PROVIDER",
        required: true,
        note: "Which payment company is switched on. razorpay at launch.",
      },
      {
        name: "NEXT_PUBLIC_PAYMENTS_PUBLISHABLE_KEY",
        required: true,
        note: "The payment key the checkout screen shows. Public by design — it can start a payment, never take one.",
      },
      {
        name: "PAYMENTS_SECRET_KEY",
        required: true,
        note: "The payment secret. Server only.",
      },
      {
        name: "PAYMENTS_WEBHOOK_SECRET",
        required: true,
        note: "Proves a payment-succeeded message really came from them. Without it the message is ignored.",
      },
    ],
    note:
      "We never hold money between two users, and what somebody paid for is read only from our own subscription table, which only the signed payment callback writes.",
  },
  {
    id: "bot-check",
    vendor: "Cloudflare Turnstile",
    purpose:
      "The invisible check that a real person, not a script, is signing up, posting, sending a first message, reporting or resetting a password.",
    region: "Cloudflare's worldwide network; the company is in the United States.",
    personalData:
      "The visitor's network address and browser details, seen by Cloudflare on those five actions only. No name, no email, no message text.",
    reach: "browser",
    dueBy: "gate-50",
    monthlyCost: "Free, with no cap.",
    firstParty: false,
    settings: [
      {
        name: "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
        required: true,
        note: "The bot-check key the widget shows. Public by design.",
      },
      {
        name: "TURNSTILE_SECRET_KEY",
        required: true,
        note: "The bot-check secret our server uses to confirm a visitor's token. Server only.",
      },
    ],
    note:
      "This is the one outside service a visitor's browser reaches on an ordinary journey, and it is named on the privacy page for exactly that reason. It runs on five named actions and is skipped once an account reaches trust level 2.",
  },
  {
    id: "map-tiles",
    vendor: "OpenFreeMap",
    purpose: "The street map behind every listing and area page.",
    region: "Europe (Germany).",
    personalData:
      "None. The map is fetched by our own server through /api/tiles/map, so they see our server and never the visitor.",
    reach: "proxied-through-us",
    dueBy: "gate-50",
    monthlyCost: "Free. The service is donation-funded and asks for no key.",
    firstParty: false,
    settings: [
      {
        name: "MAP_TILES_UPSTREAM",
        required: false,
        note: "Where the street map comes from. Only our own server ever calls it.",
      },
    ],
    note:
      "Proxying is the point, not a nicety: a map tile request tells whoever answers it exactly which street somebody is looking at. Product specification §4.5 promises that no outside company learns who is reading.",
  },
  {
    id: "satellite-tiles",
    vendor: "Esri World Imagery",
    purpose: "The satellite picture behind the outline-your-plot tool in Buy & Sell.",
    region: "United States.",
    personalData: "None. Fetched by our own server through /api/tiles/satellite.",
    reach: "proxied-through-us",
    dueBy: "gate-50",
    monthlyCost:
      "Nothing while the keyless review endpoint is used, which is allowed on our private review page only. A keyed plan is a launch blocker and its price must be checked before the Buy landing page is public (docs/decisions.md, 5 September 2026).",
    firstParty: false,
    settings: [
      {
        name: "SATELLITE_TILES_UPSTREAM",
        required: false,
        note: "Where the satellite picture comes from. Only our own server ever calls it.",
      },
      {
        name: "SATELLITE_TILES_PATH",
        required: false,
        note: "The tile address pattern at that service, with {z}, {x} and {y} filled in per tile.",
      },
      {
        name: "SATELLITE_TILES_API_KEY",
        required: false,
        note: "The satellite key. Empty is allowed while reviewing on your own machine; on the live site the proxy refuses without it.",
      },
    ],
    note:
      "The only genuinely metered cost in the whole build. The proxy refuses to serve a satellite tile on the live site until a key is set, so the licence cannot be broken by accident.",
  },
  {
    id: "address-lookup",
    vendor: "Photon (Komoot, on OpenStreetMap data)",
    purpose: "Turning what somebody types in the where step into a place with coordinates.",
    region: "Germany.",
    personalData:
      "None that identifies anybody. The typed text is passed on through /api/geocode by our own server; they never see the visitor.",
    reach: "proxied-through-us",
    dueBy: "gate-50",
    monthlyCost:
      "Free. The public service asks for no key and asks only that it is used fairly.",
    firstParty: false,
    settings: [
      {
        name: "ADDRESS_LOOKUP_UPSTREAM",
        required: false,
        note: "Where address lookup happens. Only our own server ever calls it.",
      },
    ],
    note:
      "What somebody types while searching for a home is a sensitive thing to hand to a stranger, which is why this one is proxied like the map.",
  },
  {
    id: "exchange-rates",
    vendor: "frankfurter.app",
    purpose: "The daily exchange rate behind the approximate price line under a price.",
    region: "Europe. The numbers are the European Central Bank's own published rates.",
    personalData: "None. A scheduled job asks once a day for a table of numbers.",
    reach: "server-only",
    dueBy: "gate-50",
    monthlyCost: "Free.",
    firstParty: false,
    settings: [
      {
        name: "FX_RATES_UPSTREAM",
        required: false,
        note: "Where the daily exchange rates come from. A nightly job asks, never a page.",
      },
    ],
    note:
      "Nothing about a visitor is involved at all. If the rate is stale the approximate line is hidden rather than shown wrongly.",
  },
  {
    id: "backups",
    vendor: "Cloudflare R2",
    purpose: "The nightly encrypted copy of the database, kept so a bad day is not a fatal one.",
    region: "Asia-Pacific, set as the bucket's location hint.",
    personalData:
      "Everything the database holds, encrypted before it leaves our server. Cloudflare stores a sealed file and cannot read it.",
    reach: "server-only",
    dueBy: "gate-100",
    monthlyCost:
      "Free below 10 GB stored, which a nightly dump stays well under at pilot size.",
    firstParty: false,
    settings: [
      {
        name: "BACKUPS_R2_ACCOUNT_ID",
        required: true,
        note: "The backup store account. Server only.",
      },
      {
        name: "BACKUPS_R2_BUCKET",
        required: true,
        note: "Which bucket the nightly dump is written to.",
      },
      {
        name: "BACKUPS_R2_ACCESS_KEY_ID",
        required: true,
        note: "The backup store key. Server only.",
      },
      {
        name: "BACKUPS_R2_SECRET_ACCESS_KEY",
        required: true,
        note: "The backup store secret. Server only.",
      },
    ],
    note:
      "The free database tier keeps no backups of its own, which is the whole reason this exists.",
  },
  {
    id: "hosting",
    vendor: "Vercel",
    purpose:
      "Running the website itself and serving every page, picture and font from our own domain.",
    region: "Worldwide edge network; the company is in the United States.",
    personalData:
      "Network address and request logs, kept briefly for security and abuse handling. No listing content and no chat text is stored there.",
    reach: "browser",
    dueBy: "now",
    monthlyCost:
      "Free tier now; about USD 20 a month on the paid tier, from the week money is first taken.",
    firstParty: false,
    settings: [
      {
        name: "NEXT_PUBLIC_SITE_URL",
        required: true,
        note: "The one true address of the site, with no trailing slash. Used in email links, share pictures and the sitemap.",
      },
    ],
    note:
      "Fonts are part of the site's own files and are served from this domain. No page ever asks a font company for a typeface, so nobody outside learns who is reading.",
  },
  {
    id: "error-capture",
    vendor: "HabitatSpot (our own error_log table)",
    purpose: "Recording what broke, so it can be fixed.",
    region: "Our own database, so the same region as the database row above.",
    personalData:
      "None on purpose. Chat text, phone numbers, email addresses, exact addresses, payment ids, raw search text and free-text report reasons are stripped before anything is written.",
    reach: "server-only",
    dueBy: "now",
    monthlyCost: "Nothing. It is a table in the database we already pay for.",
    firstParty: true,
    settings: [],
    note:
      "Deliberately ours rather than an outside error service, so a stack trace with somebody's details in it cannot leave the building. An outside service in the European Union may be added later; if it is, it gets a row here first and appears on the privacy page the same day.",
  },
];

/** Look one service up. Throws rather than returning nothing, so a typo is loud. */
export function serviceById(id: ServiceId): ServiceRecord {
  const record = SERVICE_REGISTER.find((service) => service.id === id);
  if (!record) {
    throw new Error(
      `No service called "${id}" is in the register. Add it to src/server/services/registry.ts first — the privacy page is printed from that file, so a service that is not listed there cannot be used.`,
    );
  }
  return record;
}

/** Every setting name the register mentions, in register order, with no repeats. */
export function allSettingNames(): SettingName[] {
  const seen = new Set<SettingName>();
  for (const service of SERVICE_REGISTER) {
    for (const setting of service.settings) seen.add(setting.name);
  }
  return [...seen];
}
