"use client";

import { LoopVideo } from "@/components/media/LoopVideo";
import wide from "../../../../public/media/stay/curtain-loop/manifest.json";
import tall from "../../../../public/media/stay/curtain-loop-9x16/manifest.json";

type Manifest = typeof wide;

const LOOP_LABEL: Record<string, string> = {
  xfade: "cross-fade loop",
  pingpong: "ping-pong loop",
  none: "no loop treatment",
};

function kb(bytes: number) {
  return `${Math.round(bytes / 1024).toLocaleString("en-IN")} KB`;
}

function mb(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** One loop's numbers, straight from its manifest.json (nothing typed by hand). */
function ManifestStrip({ m, title }: { m: Manifest; title: string }) {
  const videos = Object.entries(m.files).filter(([, f]) => f.codec !== "webp");
  const posters = Object.entries(m.files).filter(([, f]) => f.codec === "webp");
  const d = m.sizes.desktop;
  return (
    <div className="min-w-0">
      <p className="hs-display text-sm font-semibold text-hs-ink">{title}</p>
      <p className="mt-0.5 font-mono text-[11px] text-hs-muted hs-tabular">
        {d.width} × {d.height} · {m.durationSec.toFixed(2)} s · {LOOP_LABEL[m.loop] ?? m.loop}
        {m.cropPct > 0 ? ` · crop ${m.cropPct}%` : ""}
      </p>
      <ul className="mt-3 space-y-1.5">
        {videos.map(([name, f]) => {
          const pct = Math.min(100, (f.bytes / m.budgetBytes) * 100);
          return (
            <li key={name} className="grid grid-cols-[minmax(0,9.5rem)_1fr_4.5rem] items-center gap-3">
              <span className="truncate font-mono text-[11px] text-hs-ink-2">{name}</span>
              <span className="h-1 rounded-full bg-hs-ground-2 overflow-hidden" aria-hidden="true">
                <span
                  className="block h-full rounded-full bg-hs-accent origin-left"
                  style={{ transform: `scaleX(${pct / 100})` }}
                />
              </span>
              <span className="text-right font-mono text-[11px] text-hs-ink hs-tabular">{kb(f.bytes)}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 font-mono text-[11px] text-hs-muted hs-tabular">
        {posters.map(([name, f]) => `${name} ${kb(f.bytes)}`).join(" · ")} · source {m.sourceHash}
      </p>
    </div>
  );
}

/**
 * Gallery demo: the Stay curtain loop in both aspect ratios through LoopVideo,
 * with the real manifest numbers underneath. Bars show each file against the
 * 1.5 MB budget, so an oversized encode would be visible at a glance.
 */
export function PosterManifestDemo() {
  return (
    <div className="w-full max-w-[960px]">
      <div className="grid gap-4 sm:grid-cols-[256fr_81fr]">
        <LoopVideo
          base="/media/stay/curtain-loop"
          ratio="16/9"
          sizes="(min-width: 640px) 740px, 100vw"
          className="rounded-[14px]"
        />
        <LoopVideo
          base="/media/stay/curtain-loop-9x16"
          ratio="9/16"
          sizes="(min-width: 640px) 240px, 60vw"
          className="mx-auto w-full max-w-[220px] rounded-[14px] sm:max-w-none"
        />
      </div>
      <div className="mt-5 grid gap-6 border-t border-hs-line pt-4 sm:grid-cols-2">
        <ManifestStrip m={wide} title="curtain-loop · 16:9" />
        <ManifestStrip m={tall} title="curtain-loop-9x16 · 9:16" />
      </div>
      <p className="mt-3 font-mono text-[11px] text-hs-muted hs-tabular">
        Budget {mb(wide.budgetBytes)} per video file · AV1 by {wide.av1 ?? "none"} · H.264 for every browser
      </p>
    </div>
  );
}

export default PosterManifestDemo;
