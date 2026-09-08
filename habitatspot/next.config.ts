import type { NextConfig } from "next";

/**
 * HabitatSpot framework configuration.
 *
 * Plain English: this file decides four things — how internal links are
 * type-checked, how pictures are served, which pages are pre-built, and the
 * safety headers every response carries.
 *
 * Two standing rules for this file:
 *  1. There is NO webpack section. This framework version fails the build if
 *     one exists; the bundler (Turbopack) needs no help from us.
 *  2. The content-security-policy is NOT set here. It needs a fresh random
 *     value on every request, so `src/proxy.ts` sets it (ticket HS-005).
 *     Everything below is the same on every response, so it belongs here.
 */

/**
 * Is this the live site, or a preview?
 *
 * The hosting platform sets this to `production` only on habitatspot.com. A
 * preview deployment and a laptop both leave it as something else. One value,
 * read once, so preview and the live site can differ where they must — and
 * nowhere else.
 */
const isLiveBuild = process.env.VERCEL_ENV === "production";

/**
 * Which file endings count as a page.
 *
 * Plain English: seven addresses exist only so the founder can approve a stage
 * — /gallery, /icon-export, /og-export, /spot-export, /tokens, /motion and
 * /primitives. Asking a search engine not to list them is a request. Leaving
 * them out of the live build is a fact, and it is the fact we want.
 *
 * A page written as `page.preview.tsx` is a page on a preview build and does
 * not exist at all on the live one, because `preview.tsx` is only in this list
 * when the build is not the live site. `scripts/gates.mjs` fails a live build
 * that still contains one of the seven, so the rule cannot rot.
 */
const PAGE_ENDINGS = isLiveBuild
  ? ["tsx", "ts", "jsx", "js"]
  : ["preview.tsx", "preview.ts", "tsx", "ts", "jsx", "js"];

/** The picture store. One environment variable, so preview and live can differ. */
const storageHost = (() => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return undefined;
  try {
    return new URL(url).hostname;
  } catch {
    return undefined;
  }
})();

const nextConfig: NextConfig = {
  // Internal links are type-checked. A link to an address that does not exist
  // stops the build instead of turning into a 404 for a visitor.
  typedRoutes: true,

  // The newer caching model: pages are pre-built, and the few live parts of a
  // page stream in underneath. Turned on from day one — see the build plan,
  // Part 3.3, for the only five caching recipes we allow.
  cacheComponents: true,

  // Do not advertise the framework in a response header.
  poweredByHeader: false,

  // The review-only pages are part of a preview build and not of the live one.
  // See PAGE_ENDINGS above for what that means and how it is enforced.
  pageExtensions: PAGE_ENDINGS,

  images: {
    // Only these three qualities may be requested. Anything else is refused, so
    // nobody can run our picture service up by asking for 100 variants.
    // 72 is the everyday card and hero setting; 90 is for the gallery viewer;
    // 75 is the framework's own default, which every picture that names no
    // quality asks for — without it those pictures answer 400 and vanish.
    qualities: [72, 75, 90],

    // Widths we are prepared to generate. The small list is for pictures that
    // are narrower than the screen (cards, avatars, thumbnails); the device
    // list is for full-width pictures.
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    deviceSizes: [360, 414, 640, 750, 828, 1080, 1200, 1920, 2048],

    // Modern formats only, best first.
    formats: ["image/avif", "image/webp"],

    // Keep an optimised copy for a day. Listing photos are replaced by a new
    // file name rather than overwritten, so a longer life buys nothing.
    minimumCacheTTL: 86_400,

    // Vector pictures are never served through the optimiser — an SVG can
    // carry a script. Uploads are refused as vectors too (build plan, 4.4).
    dangerouslyAllowSVG: false,
    contentDispositionType: "attachment",

    // Where remote pictures may come from: the public buckets of our own
    // storage, and nowhere else. Anything unmatched is answered with 400.
    remotePatterns: storageHost
      ? [
          {
            protocol: "https" as const,
            hostname: storageHost,
            port: "",
            pathname: "/storage/v1/object/public/listing-photos/**",
            search: "",
          },
          {
            protocol: "https" as const,
            hostname: storageHost,
            port: "",
            pathname: "/storage/v1/object/public/avatars/**",
            search: "",
          },
        ]
      : [],

    // Pictures that live in `public/` are optimised; nothing else local is.
    localPatterns: [{ pathname: "/**", search: "" }],
  },

  async headers() {
    return [
      {
        // Every address on the site.
        source: "/:path*",
        headers: [
          // Browsers must use HTTPS for this site for the next two years,
          // including every subdomain, and may pre-load that rule.
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          // Never guess a file's type from its content.
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Send the full address to ourselves, only the domain to others,
          // and nothing at all when leaving HTTPS.
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          // Nobody may put our pages inside a frame. (The modern spelling of
          // this lives in the content-security-policy the proxy sets; this is
          // the older header, kept for browsers that only understand it.)
          { key: "X-Frame-Options", value: "DENY" },
          // Hardware and browser features we never use are switched off, so a
          // script that somehow got in cannot ask for them.
          {
            key: "Permissions-Policy",
            value: [
              "accelerometer=()",
              "autoplay=(self)",
              "browsing-topics=()",
              "camera=()",
              "display-capture=()",
              "encrypted-media=()",
              "fullscreen=(self)",
              "geolocation=(self)",
              "gyroscope=()",
              "magnetometer=()",
              "microphone=()",
              "midi=()",
              "payment=()",
              "picture-in-picture=(self)",
              "publickey-credentials-get=(self)",
              "screen-wake-lock=()",
              "serial=()",
              "usb=()",
              "xr-spatial-tracking=()",
            ].join(", "),
          },
          // Frame-ancestors is a content-security-policy rule, and the proxy
          // sends the full policy per request. This static copy makes sure the
          // "no framing" rule is on the response even for anything the proxy
          // does not run over (static files served straight from the edge).
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'",
          },
          // Do not let another site read our pages through a window handle,
          // and keep our tab in its own process.
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "X-DNS-Prefetch-Control", value: "off" },
        ],
      },
    ];
  },
};

export default nextConfig;
