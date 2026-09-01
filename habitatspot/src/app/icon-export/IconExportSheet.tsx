"use client";

import { useEffect } from "react";
import { AppIcon } from "@/components/visuals/svg/AppIconPreview";

/**
 * Every PNG in public/icons and public/splash is a screenshot of one stage on
 * this sheet. scripts/export-icons.mjs reads the [data-export] stages, so the
 * list below is the single source of truth for what gets exported.
 *
 * App icons are mode-neutral by design: the sheet pins Stay + light while it
 * is open so the tokens resolve to the warm neutral (#faf6f0 → #efe6da) and
 * the Stay accent, whatever the visitor last picked.
 */

type IconTarget = {
  file: string;
  size: number;
  shape: "squircle" | "square";
  mark?: number;
  why: string;
};

const ICONS: IconTarget[] = [
  { file: "icons/icon-192.png", size: 192, shape: "squircle", why: "PWA icon, clear corners" },
  { file: "icons/apple-touch-icon-180.png", size: 180, shape: "square", why: "iOS home screen (iOS cuts its own corner)" },
  { file: "icons/icon-512.png", size: 512, shape: "squircle", why: "PWA icon, clear corners" },
  { file: "icons/maskable-512.png", size: 512, shape: "square", mark: 0.56, why: "Android adaptive icon, pin inside the safe zone" },
  { file: "icons/icon-1024.png", size: 1024, shape: "square", why: "store master, full-bleed (stores cut the corner)" },
];

// iOS launch-image sizes (portrait). Landscape twins are generated below.
const SPLASH_PORTRAIT: Array<[number, number, string]> = [
  [1284, 2778, "iPhone 12/13 Pro Max, 14 Plus"],
  [1170, 2532, "iPhone 12/13/14, 12/13 Pro"],
  [1125, 2436, "iPhone X/XS/11 Pro, 12/13 mini"],
  [828, 1792, "iPhone XR/11"],
  [750, 1334, "iPhone 6/7/8/SE"],
  [2048, 2732, "iPad Pro 12.9"],
];

const SPLASH = SPLASH_PORTRAIT.flatMap(([w, h, device]) => [
  { w, h, device: `${device}, portrait` },
  { w: h, h: w, device: `${device}, landscape` },
]);

/** Icon size on a splash: 22% of the short edge. */
const SPLASH_ICON = 0.22;

export function IconExportSheet() {
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prev = {
      mode: html.dataset.mode,
      dark: html.classList.contains("dark"),
      htmlBg: html.style.background,
      bodyBg: body.style.background,
    };
    // Pin Stay + light without touching the visitor's stored preference.
    html.dataset.mode = "stay";
    html.classList.remove("dark");
    // Transparent page so the squircle icons export with clear corners.
    html.style.background = "transparent";
    body.style.background = "transparent";
    return () => {
      if (prev.mode) html.dataset.mode = prev.mode;
      html.classList.toggle("dark", prev.dark);
      html.style.background = prev.htmlBg;
      body.style.background = prev.bodyBg;
    };
  }, []);

  return (
    <main className="px-8 py-10 text-hs-ink">
      <header className="mb-10 max-w-xl">
        <h1 className="hs-display text-2xl font-semibold tracking-[-0.02em]">Icon export sheet</h1>
        <p className="mt-2 text-sm text-hs-muted">
          Each stage below is screenshotted pixel-for-pixel by{" "}
          <code className="font-mono text-[13px]">node scripts/export-icons.mjs</code>. Nothing here is
          hand-drawn: it is the same app icon the gallery shows.
        </p>
      </header>

      <section aria-labelledby="icons-h" className="mb-14">
        <h2 id="icons-h" className="mb-4 font-mono text-[11px] uppercase tracking-[0.14em] text-hs-muted">
          App icons
        </h2>
        <div className="flex flex-wrap items-end gap-10">
          {ICONS.map((t) => (
            <figure key={t.file} className="flex flex-col gap-3">
              <div data-export={t.file} data-w={t.size} data-h={t.size} style={{ width: t.size, height: t.size }}>
                <AppIcon
                  size={t.size}
                  shape={t.shape}
                  shadow={false}
                  mark={t.mark}
                  label={`HabitatSpot app icon, ${t.size} px`}
                />
              </div>
              <figcaption className="max-w-[16rem] font-mono text-[11px] leading-5 text-hs-muted">
                <span className="text-hs-ink">{t.file}</span>
                <br />
                {t.size} × {t.size} · {t.why}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section aria-labelledby="splash-h">
        <h2 id="splash-h" className="mb-4 font-mono text-[11px] uppercase tracking-[0.14em] text-hs-muted">
          Splash screens
        </h2>
        <div className="flex flex-col gap-10">
          {SPLASH.map(({ w, h, device }) => {
            const file = `splash/splash-${w}x${h}.png`;
            const icon = Math.round(Math.min(w, h) * SPLASH_ICON);
            return (
              <figure key={file} className="flex flex-col gap-3">
                <div
                  data-export={file}
                  data-w={w}
                  data-h={h}
                  className="grid place-items-center bg-hs-ground"
                  style={{ width: w, height: h }}
                >
                  <AppIcon size={icon} label="HabitatSpot" />
                </div>
                <figcaption className="font-mono text-[11px] leading-5 text-hs-muted">
                  <span className="text-hs-ink">{file}</span>
                  <br />
                  {w} × {h} · {device} · icon {icon} px
                </figcaption>
              </figure>
            );
          })}
        </div>
      </section>
    </main>
  );
}
