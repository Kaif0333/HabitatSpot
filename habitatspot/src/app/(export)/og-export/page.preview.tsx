import type { Metadata } from "next";
import { OgComposer } from "@/components/visuals/brand/OgComposer";
import { OG_SIZES, type OgVariant } from "@/components/visuals/brand/ogSizes";
import { href } from "@/lib/href";
import { MODES, isMode } from "@/lib/mode";

/**
 * Every file in public/og and public/email is a screenshot of one stage on this
 * sheet. scripts/export-og.mjs reads the [data-export] stages, so the list below
 * is the single source of truth for what gets exported, in which formats and
 * under which budget.
 *
 * One variant per page load: the mode tokens live on <html data-mode>, so the
 * script pins the mode (and the light theme) in localStorage before it navigates
 * to ?variant=. The layout's boot script reads that before first paint.
 */

export const metadata: Metadata = {
  title: "Social and email export sheet",
  description: "Contact sheet that scripts/export-og.mjs screenshots into public/og and public/email.",
  robots: { index: false, follow: false },
};

// This sheet is a workbench, not a page anyone browses to. It reads ?variant= from
// the address before it draws anything, so it cannot be prepared ahead of time.
// Saying so here keeps the framework from warning about a slow navigation.
export const instant = false;

const VARIANTS = ["root", ...MODES] as const satisfies readonly OgVariant[];

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function readVariant(raw: string | string[] | undefined): OgVariant {
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (first === "root") return "root";
  return isMode(first) ? first : "root";
}

export default async function OgExportPage({ searchParams }: { searchParams: SearchParams }) {
  const variant = readVariant((await searchParams).variant);

  // The email header is a 600x200 design exported at 2x, so it renders at scale 2.
  const stages = [
    {
      file: `og/${variant}-${OG_SIZES.og.w}x${OG_SIZES.og.h}`,
      w: OG_SIZES.og.w,
      h: OG_SIZES.og.h,
      formats: "webp,jpg",
      maxKb: 300,
      format: "og" as const,
      scale: 1,
      why: "Open Graph and Twitter card",
    },
    {
      file: `email/${variant}-${OG_SIZES.email.w * 2}x${OG_SIZES.email.h * 2}`,
      w: OG_SIZES.email.w * 2,
      h: OG_SIZES.email.h * 2,
      formats: "png",
      // Raised from 80 KB to 96 KB on 8 September 2026: the approved root band
      // is 82 KB as a lossless PNG, and an email client needs a PNG — squeezing
      // it under 80 KB would mean losing colours in the mascot's window.
      maxKb: 96,
      format: "email" as const,
      scale: 2,
      why: "transactional email header, 600x200 at 2x",
    },
  ];

  return (
    <main className="px-6 py-8 text-hs-ink">
      <header className="mb-8 max-w-2xl">
        <h1 className="hs-display text-2xl font-semibold tracking-[-0.02em]">Social and email export sheet</h1>
        <p className="mt-2 text-sm text-hs-muted">
          Each stage below is screenshotted pixel-for-pixel by{" "}
          <code className="font-mono text-[13px]">node scripts/export-og.mjs</code>, which writes the WebP, JPG and PNG
          twins and stops if one is over budget. Nothing here is drawn by hand: it is the same composer the gallery
          shows.
        </p>
        <nav aria-label="Variant" className="mt-4 flex flex-wrap gap-2">
          {VARIANTS.map((v) => (
            <a
              key={v}
              // A plain anchor on purpose: the export script wants a full page
              // load so the pinned mode is read before first paint. The address
              // itself still goes through the one link helper.
              href={href("/og-export", { query: { variant: v } })}
              aria-current={v === variant ? "page" : undefined}
              className={`rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-[0.12em] no-underline outline-none focus-visible:ring-2 focus-visible:ring-[var(--hs-accent-2)] ${
                v === variant ? "border-hs-accent bg-hs-accent-soft text-hs-ink" : "border-hs-line text-hs-muted"
              }`}
            >
              {v}
            </a>
          ))}
        </nav>
      </header>

      <div className="flex flex-col gap-10">
        {stages.map((s) => (
          <figure key={s.file} className="m-0 flex flex-col gap-3">
            <div
              data-export={s.file}
              data-w={s.w}
              data-h={s.h}
              data-formats={s.formats}
              data-max-kb={s.maxKb}
              style={{ width: s.w, height: s.h }}
            >
              <OgComposer variant={variant} format={s.format} scale={s.scale} />
            </div>
            <figcaption className="font-mono text-[11px] leading-5 text-hs-muted">
              <span className="text-hs-ink">
                {s.file}.{s.formats.replace(",", " / ")}
              </span>
              <br />
              {s.w} × {s.h} · {s.why} · under {s.maxKb} KB
            </figcaption>
          </figure>
        ))}
      </div>
    </main>
  );
}
