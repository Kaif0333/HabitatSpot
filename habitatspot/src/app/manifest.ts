import type { MetadataRoute } from "next";

import { MODE_META, MODES } from "@/lib/mode";
import { href } from "@/lib/href";
import { SITE_DESCRIPTION, SITE_NAME } from "@/server/seo/site";

/**
 * The web app manifest — what a phone reads when someone adds us to their home
 * screen.
 *
 * Plain English: this small file is what turns a web address into something
 * that looks and behaves like an installed app: a name, an icon, a colour for
 * the status bar, and a first screen to open. It matters more than it looks,
 * because on an iPhone a site can only send alerts at all once it has been
 * added to the home screen — and alerts are how an owner hears that somebody
 * has messaged them about their room.
 *
 * Generated rather than typed. Every value comes from somewhere that already
 * exists: the name and the sentence from the search module, the colours from
 * the mode registry (never typed here — a colour typed into a file fails the
 * build), and the icons from the files `node scripts/export-icons.mjs` writes.
 *
 * The three shortcuts are the three modes. Holding the icon on a home screen
 * offers "Stay", "Buy" and "Jobs" directly, which is the same choice the front
 * door offers and saves a tap.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: SITE_NAME,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    start_url: href("/"),
    scope: "/",
    display: "standalone",
    orientation: "any",
    lang: "en",
    dir: "ltr",
    categories: ["business", "lifestyle", "shopping"],

    // The warm cream the site is painted on, and the Stay accent. The mode a
    // person is in recolours the page itself; the installed icon has to pick
    // one, and it picks the brand's own first colour.
    background_color: MODE_META.stay.ground,
    theme_color: MODE_META.stay.accent,

    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // A maskable icon is the one Android crops into whatever shape the
      // phone's launcher uses, so the mark keeps its breathing room.
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],

    shortcuts: MODES.map((mode) => ({
      name: MODE_META[mode].label,
      short_name: MODE_META[mode].short,
      description: MODE_META[mode].tagline,
      url: href(`/${mode}`),
      icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    })),
  };
}
