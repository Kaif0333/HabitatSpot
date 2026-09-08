import type { Mode } from "@/lib/mode";

/**
 * The share-image sizes, kept in their own plain file on purpose.
 *
 * OgComposer.tsx runs in the browser ("use client"), and a page that runs on the
 * server cannot read a plain value out of a browser-only file — it gets a stand-in
 * instead of the numbers. The /og-export sheet is a server page and needs these
 * figures to lay its stages out, so they live here where both sides can read them.
 */

/** Which card is being drawn: the plain HabitatSpot one, or one of the three modes. */
export type OgVariant = "root" | Mode;

/** The two shapes we export: the social card and the email header band. */
export type OgFormat = "og" | "email";

/** Export sizes in real pixels. The email band is drawn at 600x200 and exported at 2x. */
export const OG_SIZES: Record<OgFormat, { w: number; h: number }> = {
  og: { w: 1200, h: 630 },
  email: { w: 600, h: 200 },
};
