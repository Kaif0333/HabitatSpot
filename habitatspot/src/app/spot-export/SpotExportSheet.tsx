"use client";

import { useEffect } from "react";
import { SPOT_EXPRESSIONS, SpotMascot } from "@/components/visuals/spot/SpotMascot";

/**
 * Every PNG in public/spot is a screenshot of one stage on this sheet.
 * scripts/export-spot.mjs reads the [data-export] stages, so the list below is
 * the single source of truth for what gets exported.
 *
 * The sprites are the same scene the app renders, never a hand-drawn copy: they
 * feed the OG / email composites and the no-WebGL fallback, so any drift would
 * show up as two different Spots on the same page.
 *
 * The sheet pins Stay + light while it is open, so the window glows the peach
 * #F4A261 the card locks as Spot's default, whatever the visitor last picked.
 */

const SIZE = 1024;

export function SpotExportSheet() {
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prev = {
      mode: html.dataset.mode,
      dark: html.classList.contains("dark"),
      htmlBg: html.style.background,
      bodyBg: body.style.background,
    };
    html.dataset.mode = "stay";
    html.classList.remove("dark");
    // Transparent page so the sprites export with clear corners.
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
        <h1 className="hs-display text-2xl font-semibold tracking-[-0.02em]">Spot export sheet</h1>
        <p className="mt-2 text-sm text-hs-muted">
          Each stage below is screenshotted pixel-for-pixel by{" "}
          <code className="font-mono text-[13px]">node scripts/export-spot.mjs</code>. Spot holds a
          still pose and ignores the pointer here, so every sprite is repeatable.
        </p>
      </header>

      <div className="flex flex-col gap-10">
        {SPOT_EXPRESSIONS.map((expression) => {
          const file = `spot/spot-${expression}-${SIZE}.png`;
          return (
            <figure key={expression} className="flex flex-col gap-3">
              <div
                data-export={file}
                data-w={SIZE}
                data-h={SIZE}
                style={{ width: SIZE, height: SIZE }}
              >
                <SpotMascot expression={expression} size={SIZE} follow={false} forceCanvas />
              </div>
              <figcaption className="font-mono text-[11px] leading-5 text-hs-muted">
                <span className="text-hs-ink">{file}</span>
                <br />
                {SIZE} × {SIZE} · {expression} · transparent
              </figcaption>
            </figure>
          );
        })}
      </div>
    </main>
  );
}
