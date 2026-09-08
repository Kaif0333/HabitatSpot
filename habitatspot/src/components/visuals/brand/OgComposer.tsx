"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";
import { MODE_META } from "@/lib/mode";
import { OG_SIZES, type OgFormat, type OgVariant } from "./ogSizes";
import { LogoMark } from "@/components/visuals/svg/LogoMark";
import { SPOT_FIGURE_SHARE, SpotMascot } from "@/components/visuals/spot/SpotMascot";
import { Segmented } from "@/components/visuals/shared/Segmented";

/**
 * OG / social image and transactional email header, composed in HTML.
 *
 * One component draws both formats at their exact export size (1200x630 and
 * 600x200) for root and the three modes. Every dimension is a number in the
 * export's own pixels multiplied by `scale`, so the gallery can show the card
 * at 70% and the /og-export route can render it at 100% (OG) and 200% (email)
 * for scripts/export-og.mjs to screenshot. Nothing here is a CSS transform: Spot
 * measures his own box (a live canvas on screen, the pre-rendered sprite under
 * reduced motion, which is how the export runs), so the frame is laid out at the
 * final size rather than shrunk after the fact.
 *
 * Colour comes only from the hs tokens: the neutral field is --hs-ground of
 * the active mode (root swaps it for --hs-cream / --hs-charcoal), the mark and
 * the mascot's window follow --hs-accent / --hs-accent-2. Dark theme therefore
 * composes on its own.
 */
// The sizes and the two little type names live in ogSizes.ts so the server-rendered
// /og-export sheet can read them too; this file only runs in the browser.
export type { OgFormat, OgVariant };

export const OG_HEADLINES: Record<OgVariant, string> = {
  root: "Stays, property and jobs — direct.",
  stay: MODE_META.stay.tagline,
  buy: MODE_META.buy.tagline,
  jobs: MODE_META.jobs.tagline,
};

/** Hero stills per variant — the same files the mode landing pages use, so cards match pages. */
const HERO_STILL: Record<OgVariant, string> = {
  root: "/assets/stay/hero/stay-hero-16x9-start.webp",
  stay: "/assets/stay/hero/stay-hero-16x9-start.webp",
  buy: "/assets/buy/hero/buy-hero-16x9-start.webp",
  jobs: "/assets/jobs/hero/jobs-hero-16x9-start.webp",
};

/** Spot's visible body as a fraction of the frame height. */
const SPOT_BODY_OF_FRAME = 0.38;

/** The window colour per composite. Root keeps the neutral peach, whatever the page mode. */
const WINDOW_TINT: Record<OgVariant, string> = {
  root: MODE_META.stay.accent2,
  stay: MODE_META.stay.accent2,
  buy: MODE_META.buy.accent2,
  jobs: MODE_META.jobs.accent2,
};

const VARIANT_LABEL: Record<OgVariant, string> = {
  root: "HabitatSpot",
  stay: MODE_META.stay.label,
  buy: MODE_META.buy.label,
  jobs: MODE_META.jobs.label,
};

export type OgComposerProps = {
  variant: OgVariant;
  format: OgFormat;
  /** Overrides the default headline for the variant (page titles, translations). */
  headline?: string;
  /** 1 = export size. The gallery passes the fraction that fits the card. */
  scale?: number;
  className?: string;
};

export function OgComposer({ variant, format, headline, scale = 1, className }: OgComposerProps) {
  const { theme, reducedMotion } = useMode();
  const dark = theme === "dark";
  const { w, h } = OG_SIZES[format];
  const fade = {
    initial: reducedMotion ? false : { opacity: 0 },
    animate: { opacity: 1 },
    transition: reducedMotion ? { duration: 0 } : { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
  };
  const u = (n: number) => n * scale;
  const isEmail = format === "email";
  const still = HERO_STILL[variant];
  const text = headline ?? OG_HEADLINES[variant];

  // Root is brand-neutral: cream field, peach window. The window colour is set
  // explicitly through windowTint below, so root only has to re-point the neutral.
  const rootVars: CSSProperties =
    variant === "root"
      ? ({
          "--hs-ground": dark ? "var(--hs-charcoal)" : "var(--hs-cream)",
          "--hs-accent-2": MODE_META.stay.accent2,
        } as CSSProperties)
      : {};

  // Geometry in export pixels. Photo width includes the dissolve; the mascot stands on
  // the visual seam (55% OG, 45% email).
  const photoW = isEmail ? 0.56 : 0.64;
  const seam = isEmail ? 0.45 : 0.55;
  // The card asks for Spot's visible BODY at 38% of the frame height, so the canvas
  // is that divided by the share of the box the figure actually fills. The figure is
  // centred in its box, so with the canvas resting on the bottom edge the tip lands
  // about 15% of the canvas above it, on the seam and never cut.
  const spot = Math.round((h * SPOT_BODY_OF_FRAME) / SPOT_FIGURE_SHARE);
  const spotBottom = 0;
  const fieldX = isEmail ? 318 : 704;
  const fieldW = isEmail ? 258 : 376;

  return (
    <div
      className={`relative overflow-hidden ${className ?? ""}`}
      style={{
        width: u(w),
        height: u(h),
        background: "var(--hs-ground)",
        color: "var(--hs-ink)",
        flex: "none",
        ...rootVars,
      }}
      role="img"
      aria-label={`${VARIANT_LABEL[variant]} — ${text}`}
      data-og-variant={variant}
      data-og-format={format}
    >
      {/* Left: the mode's hero still, dissolving into the neutral field through a mask. */}
      <motion.div
        key={`still-${variant}-${format}`}
        {...fade}
        className="absolute inset-y-0 left-0"
        style={{
          width: `${photoW * 100}%`,
          WebkitMaskImage: "linear-gradient(to right, #000 68%, transparent 100%)",
          maskImage: "linear-gradient(to right, #000 68%, transparent 100%)",
        }}
      >
        <Image
          src={still}
          alt=""
          fill
          sizes={`${Math.round(u(w * photoW))}px`}
          draggable={false}
          className="select-none object-cover"
          style={{ objectPosition: "50% 46%" }}
        />
        {/* Dark theme: quieten the still with the ground colour so the field and photo share one light. */}
        {dark && <div className="absolute inset-0" style={{ background: "var(--hs-ground)", opacity: 0.3 }} />}
      </motion.div>

      {/* Mark + wordmark, top-left of the field (email: centred block). */}
      <div
        className="absolute flex items-center"
        style={{
          left: u(fieldX),
          top: isEmail ? u(58) : u(64),
          gap: u(isEmail ? 9 : 11),
          lineHeight: 1,
        }}
      >
        <LogoMark size={u(isEmail ? 30 : 36)} style={{ color: variant === "root" ? "var(--hs-ink)" : "var(--hs-accent)" }} />
        <span
          className="hs-display font-semibold"
          style={{ fontSize: u(isEmail ? 24 : 29), letterSpacing: "-0.02em", color: "var(--hs-ink)" }}
        >
          HabitatSpot
        </span>
      </div>

      {isEmail ? (
        <p
          className="absolute m-0 font-medium"
          style={{ left: u(fieldX), top: u(104), width: u(fieldW), fontSize: u(15), lineHeight: 1.3, color: "var(--hs-muted)" }}
        >
          {variant === "root" ? "Direct from owners and employers" : VARIANT_LABEL[variant]}
        </p>
      ) : (
        <>
          <motion.h2
            key={`headline-${variant}`}
            {...fade}
            className="hs-display absolute m-0 font-semibold"
            style={{
              left: u(fieldX),
              top: u(132),
              width: u(fieldW),
              fontSize: u(44),
              lineHeight: 1.06,
              letterSpacing: "-0.025em",
              color: "var(--hs-ink)",
            }}
          >
            {text}
          </motion.h2>
          <p
            className="absolute m-0 text-right font-medium hs-tabular"
            /* bottom 64 keeps the URL inside the centre 80%, like the logo row at top 64. */
            style={{ right: u(w - (fieldX + fieldW)), bottom: u(64), fontSize: u(17), letterSpacing: "0.005em", color: "var(--hs-muted)" }}
          >
            habitatspot.com
          </p>
        </>
      )}

      {/* Spot on the seam. `follow` is off: an export must be still. One shadow only —
          the mascot casts its own contact shadow, so the wrapper adds no drop-shadow. */}
      <div className="absolute" style={{ left: u(w * seam) - u(spot) / 2, bottom: u(spotBottom) }}>
        <SpotMascot expression="happy" size={u(spot)} follow={false} windowTint={WINDOW_TINT[variant]} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------ */

const VARIANTS = [
  { value: "root", label: "Root" },
  { value: "stay", label: "Stay" },
  { value: "buy", label: "Buy" },
  { value: "jobs", label: "Jobs" },
] as const satisfies readonly { value: OgVariant; label: string }[];

const FORMATS = [
  { value: "og", label: "Social 1200×630" },
  { value: "email", label: "Email 600×200" },
] as const satisfies readonly { value: OgFormat; label: string }[];

const MAX_W = 880;

/**
 * Gallery demo: variant × format switcher above the composer, scaled to fit.
 * Picking Stay / Buy / Jobs changes the gallery's mode (the same thing the toggle does),
 * because the composer's colours are the live tokens. Root uses the Stay tokens with the
 * neutral swapped for cream, which is also what gives it the peach window.
 */
export function OgComposerDemo() {
  const { mode, setMode } = useMode();
  const [root, setRoot] = useState(false);
  const [format, setFormat] = useState<OgFormat>("og");
  const variant: OgVariant = root ? "root" : mode;

  const hostRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.7);
  useLayoutEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, el.clientWidth / OG_SIZES.og.w));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pick = (v: OgVariant) => {
    if (v === "root") {
      setRoot(true);
      setMode("stay");
    } else {
      setRoot(false);
      setMode(v);
    }
  };

  const { w, h } = OG_SIZES[format];
  const emailScale = Math.min(1, (scale * OG_SIZES.og.w) / OG_SIZES.email.w);
  const shown = format === "email" ? emailScale : scale;

  return (
    <div className="flex w-full flex-col items-center gap-5" style={{ maxWidth: MAX_W }}>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Segmented options={VARIANTS} value={variant} onChange={pick} label="Page" />
        <Segmented options={FORMATS} value={format} onChange={setFormat} label="Format" />
      </div>

      <div ref={hostRef} className="flex w-full justify-center">
        {/* Not keyed on purpose: Spot is a WebGL canvas and must stay mounted across switches;
            the composer fades its own text and photo layers. */}
        <div
          className="rounded-[12px] overflow-hidden"
          style={{ boxShadow: "0 1px 2px rgba(27,26,23,0.08), 0 18px 40px -24px rgba(27,26,23,0.35)" }}
        >
          <OgComposer variant={variant} format={format} scale={shown} />
        </div>
      </div>

      <p className="m-0 max-w-[60ch] text-center text-[12px] leading-5 text-hs-muted">
        <span className="hs-tabular">
          {w} × {h} px, shown at {Math.round(shown * 100)}%.
        </span>{" "}
        The eight files come from <code className="font-mono">node scripts/export-og.mjs</code>, which screenshots this
        same component on the /og-export route: OG at 100%, the email band at 200%.
      </p>
    </div>
  );
}

export default OgComposerDemo;
