/* eslint-disable @next/next/no-img-element --
   This file is never rendered in a browser. It is drawn by the share-picture
   renderer, which has no picture service, no layout pass and no <Image />; a
   plain <img> at a fixed size is the only thing it understands. */
import type { CSSProperties, ReactElement } from "react";

import { MODE_META, isMode, type Mode } from "@/lib/mode";
import { SPOT_FIGURE_SHARE } from "@/components/visuals/spot/SpotFlat";
import { SITE_URL } from "@/server/seo/site";

/**
 * The flat twin of the share-image composer.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * WHY THIS FILE EXISTS, IN ONE PARAGRAPH.
 *
 * The four share pictures under `public/og` are screenshots of one component,
 * `src/components/visuals/brand/OgComposer.tsx`. That component is a real piece
 * of the interface: it animates, it draws the mascot on a live canvas, and it
 * uses colour settings a browser reads at run time. The picture renderer that
 * composes a card for one listing or one job can do none of those things — it
 * has no browser, no canvas and no stylesheet. So the same layout is drawn a
 * second time here, using nothing but boxes, text and flat colour.
 *
 * Two files, one set of numbers. The numbers live in `OG_GEOMETRY` below, and a
 * test reads `OgComposer.tsx` and fails if its own numbers have moved — which
 * is the only thing that could make the two drift apart without anyone noticing.
 * A second test renders this template and compares it against the approved
 * picture on disk.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * The colour values below are written out rather than taken from a class,
 * because the renderer has no stylesheet to read a class from. They are the
 * same values as the tokens in `globals.css`, and this file is on the colour
 * gate's allow-list for exactly that reason — the same reason `OgComposer.tsx`
 * is, one line above it.
 */

/** Which card is being drawn: the plain HabitatSpot one, or one of the three modes. */
export type OgVariant = "root" | Mode;

/** The two shapes we draw: the social card and the email header band. */
export type OgFormat = "og" | "email";

/**
 * Every number the layout is built from, in export pixels.
 *
 * These mirror `OgComposer.tsx` exactly. If you change one here, change it
 * there, re-run `node scripts/export-og.mjs`, and update the locked copy in
 * `tests/unit/seo.spec.ts` — in that order.
 */
export const OG_GEOMETRY = {
  og: {
    w: 1200,
    h: 630,
    /** How much of the width the picture band takes, including its dissolve. */
    photoW: 0.64,
    /** Where the mascot stands: the visual seam between picture and field. */
    seam: 0.55,
    /** The left edge and width of the text field. */
    fieldX: 704,
    fieldW: 376,
    logoTop: 64,
    markSize: 36,
    wordSize: 29,
    logoGap: 11,
    headlineTop: 132,
    headlineSize: 44,
    urlBottom: 64,
    urlSize: 17,
  },
  email: {
    w: 600,
    h: 200,
    photoW: 0.56,
    seam: 0.45,
    fieldX: 318,
    fieldW: 258,
    logoTop: 58,
    markSize: 30,
    wordSize: 24,
    logoGap: 9,
    /** The email band has a quiet line instead of a headline. */
    sublineTop: 104,
    sublineSize: 15,
  },
} as const;

/** Spot's visible body as a share of the frame height. Same figure as the composer. */
export const SPOT_BODY_OF_FRAME = 0.38;

/** The headline on each card. The three mode lines are the modes' own taglines. */
export const OG_HEADLINES: Record<OgVariant, string> = {
  root: "Stays, property and jobs — direct.",
  stay: MODE_META.stay.tagline,
  buy: MODE_META.buy.tagline,
  jobs: MODE_META.jobs.tagline,
};

/** The quiet line on the email band. */
export const OG_SUBLINES: Record<OgVariant, string> = {
  root: "Direct from owners and employers",
  stay: MODE_META.stay.label,
  buy: MODE_META.buy.label,
  jobs: MODE_META.jobs.label,
};

/**
 * The colour values, one set per card.
 *
 * `ground`, `ink` and `muted` are the same values as the `--hs-*` tokens for
 * that mode in `globals.css`; `accent` comes straight from the mode registry.
 * Root is the brand-neutral card: the cream field with the ink mark, which is
 * what the approved picture on disk shows.
 */
export const OG_PALETTE: Record<OgVariant, { ground: string; ink: string; muted: string; mark: string }> = {
  root: { ground: "#f5f5f3", ink: "#1b1a17", muted: "#66615a", mark: "#1b1a17" },
  stay: { ground: MODE_META.stay.ground, ink: "#1b1a17", muted: "#66615a", mark: MODE_META.stay.accent },
  buy: { ground: MODE_META.buy.ground, ink: "#1a1c1a", muted: "#565c58", mark: MODE_META.buy.accent },
  jobs: { ground: MODE_META.jobs.ground, ink: "#14172a", muted: "#61667f", mark: MODE_META.jobs.accent },
};

/** The name printed beside the mark. */
export const OG_WORDMARK = "HabitatSpot";

/**
 * The address printed in the corner of the social card.
 *
 * Read from the one site address rather than typed, so the card tells the truth
 * about where the site actually is. It says habitatspot.vercel.app until the
 * domain is bought, and changes with one environment variable when it is.
 */
export const OG_HOST_LABEL = new URL(SITE_URL).host;

/** Reads "#rrggbb" as its three numbers. */
function channels(hex: string): [number, number, number] {
  const value = hex.replace("#", "");
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ];
}

/** The same colour, as a value with an opacity the renderer understands. */
function withOpacity(hex: string, opacity: number): string {
  const [r, g, b] = channels(hex);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

/** One colour laid over another by a share of itself. Used for the empty band. */
function blend(over: string, under: string, share: number): string {
  const [r1, g1, b1] = channels(over);
  const [r2, g2, b2] = channels(under);
  const mix = (a: number, b: number) => Math.round(a * share + b * (1 - share));
  return `rgb(${mix(r1, r2)}, ${mix(g1, g2)}, ${mix(b1, b2)})`;
}

/** The logo mark, drawn as a picture the renderer can place. */
function markImage(colour: string): string {
  // The same path as public/logo.svg and src/components/visuals/svg/LogoMark.tsx:
  // the 24-unit pin with the arch cut out of it.
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">` +
    `<path fill="${colour}" fill-rule="evenodd" d="M12 23.5 C9.6 20.9 3 16 3 10 A9 9 0 1 1 21 10 C21 16 14.4 20.9 12 23.5 Z M8.22 15.79 V10.87 A3.78 3.78 0 0 1 15.78 10.87 V15.79 Z"/>` +
    `</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
}

export type OgTemplateInput = {
  variant: OgVariant;
  format: OgFormat;
  /** Overrides the headline — a listing's title, a job's title and employer. */
  headline?: string;
  /** A second, quieter line under the headline: the place, the pay, the price. */
  subline?: string;
  /**
   * The picture for the left band, as bytes the renderer can decode — a PNG or
   * a JPEG. The renderer cannot read WebP, so a listing photo is converted on
   * the way in. Left out, the band is a flat wash of the mode's own colour.
   */
  photo?: string;
  /** The mascot sprite, as a PNG. Left out, the card is drawn without him. */
  spot?: string;
};

/**
 * Draws the card.
 *
 * Returns a plain element tree: boxes, text and pictures, with every size in
 * export pixels. Nothing here animates, nothing reads a stylesheet, and nothing
 * is positioned by anything cleverer than a top and a start offset — which is
 * the whole point of the file.
 */
export function ogTemplate(input: OgTemplateInput): ReactElement {
  const isEmail = input.format === "email";
  const g = isEmail ? OG_GEOMETRY.email : OG_GEOMETRY.og;
  const palette = OG_PALETTE[isMode(input.variant) || input.variant === "root" ? input.variant : "root"];

  const headline = input.headline ?? OG_HEADLINES[input.variant];
  const subline = input.subline ?? (isEmail ? OG_SUBLINES[input.variant] : undefined);

  const bandWidth = Math.round(g.w * g.photoW);
  const spotSize = Math.round((g.h * SPOT_BODY_OF_FRAME) / SPOT_FIGURE_SHARE);
  const spotStart = Math.round(g.w * g.seam - spotSize / 2);

  const frame: CSSProperties = {
    display: "flex",
    position: "relative",
    width: g.w,
    height: g.h,
    background: palette.ground,
    color: palette.ink,
    // The renderer has one font, and it is the site's own body face.
    fontFamily: "Geist, sans-serif",
    overflow: "hidden",
  };

  return (
    <div style={frame}>
      {/* The picture band, dissolving into the field. */}
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: 0,
          left: 0,
          width: bandWidth,
          height: g.h,
          // With no picture, the band is the mode's own colour laid quietly over
          // the field — a deliberate block of colour, never a gradient wash.
          background: input.photo ? palette.ground : blend(palette.mark, palette.ground, 0.14),
        }}
      >
        {input.photo ? (
          <img
            src={input.photo}
            width={bandWidth}
            height={g.h}
            alt=""
            style={{ width: bandWidth, height: g.h, objectFit: "cover" }}
          />
        ) : null}
        {/* The dissolve: the field colour fading in over the last third of the band. */}
        <div
          style={{
            display: "flex",
            position: "absolute",
            top: 0,
            left: 0,
            width: bandWidth,
            height: g.h,
            background: `linear-gradient(to right, ${withOpacity(palette.ground, 0)} 62%, ${palette.ground} 100%)`,
          }}
        />
      </div>

      {/* The mark and the wordmark, at the top of the field. */}
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: g.fieldX,
          top: g.logoTop,
          alignItems: "center",
          gap: g.logoGap,
        }}
      >
        <img src={markImage(palette.mark)} width={g.markSize} height={g.markSize} alt="" />
        <span
          style={{
            fontSize: g.wordSize,
            fontWeight: 600,
            letterSpacing: "-0.02em",
            color: palette.ink,
          }}
        >
          {OG_WORDMARK}
        </span>
      </div>

      {/* The headline, or on the email band the one quiet line. */}
      {isEmail ? (
        <div
          style={{
            display: "flex",
            position: "absolute",
            left: g.fieldX,
            top: OG_GEOMETRY.email.sublineTop,
            width: g.fieldW,
            fontSize: OG_GEOMETRY.email.sublineSize,
            lineHeight: 1.3,
            color: palette.muted,
          }}
        >
          {subline ?? ""}
        </div>
      ) : (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            position: "absolute",
            left: g.fieldX,
            top: OG_GEOMETRY.og.headlineTop,
            width: g.fieldW,
            gap: 14,
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: OG_GEOMETRY.og.headlineSize,
              lineHeight: 1.06,
              letterSpacing: "-0.025em",
              fontWeight: 600,
              color: palette.ink,
            }}
          >
            {headline}
          </div>
          {subline ? (
            <div style={{ display: "flex", fontSize: 20, lineHeight: 1.3, color: palette.muted }}>
              {subline}
            </div>
          ) : null}
        </div>
      )}

      {/* The address, bottom of the field, in line with the mark above it. */}
      {isEmail ? null : (
        <div
          style={{
            display: "flex",
            position: "absolute",
            left: g.fieldX,
            top: g.h - OG_GEOMETRY.og.urlBottom - OG_GEOMETRY.og.urlSize,
            width: g.fieldW,
            justifyContent: "flex-end",
            fontSize: OG_GEOMETRY.og.urlSize,
            color: palette.muted,
          }}
        >
          {OG_HOST_LABEL}
        </div>
      )}

      {/* Spot, standing on the seam. */}
      {input.spot ? (
        <img
          src={input.spot}
          width={spotSize}
          height={spotSize}
          alt=""
          style={{
            position: "absolute",
            left: spotStart,
            top: g.h - spotSize,
            width: spotSize,
            height: spotSize,
          }}
        />
      ) : null}
    </div>
  );
}

export default ogTemplate;
