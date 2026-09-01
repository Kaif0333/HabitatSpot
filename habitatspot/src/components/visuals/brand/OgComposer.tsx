"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";
import { MODE_META, type Mode } from "@/lib/mode";
import { LogoMark } from "@/components/visuals/svg/LogoMark";
import { SpotMascot } from "@/components/visuals/spot/SpotMascot";
import { Segmented } from "@/components/visuals/shared/Segmented";

/**
 * OG / social image and transactional email header, composed in HTML.
 *
 * One component draws both formats at their exact export size (1200x630 and
 * 600x200) for root and the three modes. Every dimension is a number in the
 * export's own pixels multiplied by `scale`, so the gallery can show the card
 * at 70% and a next/og (ImageResponse) route can render it at 100% with the
 * identical layout. Nothing here is a CSS transform: the Spot mascot is a live
 * WebGL canvas that measures its own box, so the frame is laid out at the
 * final size rather than shrunk after the fact.
 *
 * Colour comes only from the hs tokens: the neutral field is --hs-ground of
 * the active mode (root swaps it for --hs-cream / --hs-charcoal), the mark and
 * the mascot's window follow --hs-accent / --hs-accent-2. Dark theme therefore
 * composes on its own.
 */
export type OgVariant = "root" | Mode;
export type OgFormat = "og" | "email";

export const OG_SIZES: Record<OgFormat, { w: number; h: number }> = {
  og: { w: 1200, h: 630 },
  email: { w: 600, h: 200 },
};

export const OG_HEADLINES: Record<OgVariant, string> = {
  root: "Stays, property and jobs — direct.",
  stay: MODE_META.stay.tagline,
  buy: MODE_META.buy.tagline,
  jobs: MODE_META.jobs.tagline,
};

/** Hero stills per variant. Buy and Jobs have no still yet: they draw a token placeholder. */
const HERO_STILL: Record<OgVariant, string | null> = {
  root: "/assets/stay/hero/stay-hero-first-16x9.png",
  stay: "/assets/stay/hero/stay-hero-first-16x9.png",
  buy: null,
  jobs: null,
};

const VARIANT_LABEL: Record<OgVariant, string> = {
  root: "HabitatSpot",
  stay: MODE_META.stay.label,
  buy: MODE_META.buy.label,
  jobs: MODE_META.jobs.label,
};

/* Fine film-like noise for the placeholder still, so the flat gradient reads as a photo slot, not a swatch. */
const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 1 0'/></filter><rect width='160' height='160' filter='url(%23n)'/></svg>\")";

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

  // Root is brand-neutral: cream field, peach window. Spot's window is --hs-accent-2,
  // which is the Stay peach, so root only has to re-point the neutral.
  const rootVars: CSSProperties =
    variant === "root"
      ? ({
          "--hs-ground": dark ? "var(--hs-charcoal)" : "var(--hs-cream)",
          "--hs-accent-2": MODE_META.stay.accent2,
        } as CSSProperties)
      : {};

  // Geometry in export pixels. Photo width includes the dissolve; the mascot stands on
  // the visual seam (55% OG, 45% email) at 38% of the frame height.
  const photoW = isEmail ? 0.56 : 0.64;
  const seam = isEmail ? 0.45 : 0.55;
  const spot = Math.round(h * 0.38);
  const spotBottom = isEmail ? 10 : 52;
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
      {/* Left: hero still (or its placeholder) dissolving into the field through a mask. */}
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
        {still ? (
          <Image
            src={still}
            alt=""
            fill
            sizes={`${Math.round(u(w * photoW))}px`}
            draggable={false}
            className="select-none object-cover"
            style={{ objectPosition: "50% 46%" }}
          />
        ) : (
          <PlaceholderStill variant={variant} u={u} compact={isEmail} />
        )}
        {/* Dark theme: quieten the still with the ground colour so the field and photo share one light. */}
        {dark && <div className="absolute inset-0" style={{ background: "var(--hs-ground)", opacity: 0.3 }} />}
      </motion.div>

      {/* Mark + wordmark, top-left of the field (email: centred block). */}
      <div
        className="absolute flex items-center"
        style={{
          left: u(fieldX),
          top: isEmail ? u(58) : u(62),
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
            style={{ right: u(w - (fieldX + fieldW)), bottom: u(58), fontSize: u(17), letterSpacing: "0.005em", color: "var(--hs-muted)" }}
          >
            habitatspot.com
          </p>
        </>
      )}

      {/* Spot on the seam. `follow` is off: an export must be still. */}
      <div className="absolute" style={{ left: u(w * seam) - u(spot) / 2, bottom: u(spotBottom) }}>
        <SpotMascot expression="happy" size={u(spot)} follow={false} />
      </div>
    </div>
  );
}

/** Token-built stand-in for a hero still that does not exist yet (Buy, Jobs). */
function PlaceholderStill({ variant, u, compact }: { variant: OgVariant; u: (n: number) => number; compact: boolean }) {
  return (
    <div
      className="absolute inset-0"
      style={{
        background:
          "linear-gradient(180deg, var(--hs-accent-soft) 0%, color-mix(in srgb, var(--hs-accent-soft) 55%, var(--hs-ground-2)) 54%, var(--hs-ground-2) 100%)",
      }}
    >
      <div className="absolute inset-0" style={{ backgroundImage: NOISE, backgroundSize: u(160), opacity: 0.08, mixBlendMode: "multiply" }} />
      {/* faint horizon */}
      <div
        className="absolute inset-x-0"
        style={{ top: "54%", height: 1, background: "color-mix(in srgb, var(--hs-accent) 28%, transparent)" }}
      />
      <span
        className="absolute font-mono uppercase"
        style={{
          left: u(compact ? 20 : 40),
          top: u(compact ? 18 : 40),
          fontSize: u(compact ? 9 : 11),
          letterSpacing: "0.1em",
          color: "var(--hs-muted)",
        }}
      >
        {VARIANT_LABEL[variant]} · video still slot
      </span>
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
        Production export runs this same component through next/og (ImageResponse) with Spot as a pre-rendered PNG
        sprite; Buy and Jobs draw a token placeholder until their hero stills exist.
      </p>
    </div>
  );
}

export default OgComposerDemo;
