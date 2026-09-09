"use client";

import { useMemo, useState } from "react";
import { allEntries, groupLabels } from "@/gallery/registries";
import type { GalleryEntry, GalleryGroup } from "@/gallery/types";
import { useMode } from "@/components/mode/ModeProvider";
import { MODES, MODE_META } from "@/lib/mode";
import { useStoredJson } from "@/lib/clientStore";

type Decision = "approved" | "changes" | undefined;
type Review = { decisions: Record<string, Decision>; notes: Record<string, string> };

const STORAGE = "hs:gallery-decisions";
const EMPTY: Review = { decisions: {}, notes: {} };

export function GalleryClient() {
  const { mode, setMode, theme, setTheme } = useMode();
  const [review, setReview] = useStoredJson<Review>(STORAGE, EMPTY);
  const decisions = review.decisions ?? {};
  const notes = review.notes ?? {};
  const setDecisions = (fn: (s: Record<string, Decision>) => Record<string, Decision>) =>
    setReview({ ...review, decisions: fn(decisions) });
  const setNotes = (fn: (s: Record<string, string>) => Record<string, string>) =>
    setReview({ ...review, notes: fn(notes) });
  const [filter, setFilter] = useState<GalleryGroup | "all">("all");

  const groups = useMemo(() => {
    const map = new Map<GalleryGroup, GalleryEntry[]>();
    for (const e of allEntries) {
      if (filter !== "all" && e.group !== filter) continue;
      map.set(e.group, [...(map.get(e.group) ?? []), e]);
    }
    return map;
  }, [filter]);

  const total = allEntries.length;
  const approved = Object.values(decisions).filter((d) => d === "approved").length;
  const changes = Object.values(decisions).filter((d) => d === "changes").length;

  function exportJson() {
    const payload = allEntries.map((e) => ({ id: e.id, name: e.name, decision: decisions[e.id] ?? "pending", note: notes[e.id] ?? "" }));
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `habitatspot-gallery-review-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  }

  return (
    <div className="min-h-dvh">
      {/* Sticky review bar — a floating control, so it may be glass. */}
      <header className="sticky top-3 z-40 mx-auto max-w-6xl px-4">
        <div className="hs-glass rounded-[22px] px-4 py-3 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 mr-auto">
            <h1 className="hs-display text-lg font-semibold">Visual gallery</h1>
            <span className="text-xs text-hs-muted hs-tabular">
              {approved}/{total} approved · {changes} need changes
            </span>
          </div>
          <div role="tablist" aria-label="Mode" className="flex rounded-full bg-hs-ground-2/70 p-1">
            {MODES.map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className="px-3 py-1.5 text-sm rounded-full transition-[color,background-color,filter] hover:bg-hs-ground-2 aria-selected:bg-hs-accent aria-selected:text-hs-on-accent aria-selected:hover:bg-hs-accent aria-selected:hover:brightness-[1.06]"
              >
                {MODE_META[m].short}
              </button>
            ))}
          </div>
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="px-3 py-1.5 text-sm rounded-full bg-hs-ground-2/70"
            aria-label="Toggle dark mode"
          >
            {theme === "dark" ? "Light" : "Dark"}
          </button>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as GalleryGroup | "all")}
            className="px-3 py-1.5 text-sm rounded-full bg-hs-ground-2/70"
            aria-label="Filter by group"
          >
            <option value="all">All groups</option>
            {(Object.keys(groupLabels) as GalleryGroup[]).map((g) => (
              <option key={g} value={g}>
                {groupLabels[g]}
              </option>
            ))}
          </select>
          <button onClick={exportJson} className="px-3 py-1.5 text-sm rounded-full bg-hs-ink text-hs-ground">
            Export review
          </button>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-4 pt-10 pb-24">
        <p className="max-w-2xl text-hs-ink-2 mb-10">
          Every visual below is built in code and follows the mode and theme you pick above. Mark each one
          <strong> Approve</strong> or <strong>Changes</strong>, add a note if you like, then export the review and send it to me.
        </p>

        {[...groups.entries()].map(([group, items]) => (
          <section key={group} className="mb-16">
            <h2 className="hs-display text-2xl font-semibold mb-6">{groupLabels[group]}</h2>
            <div className="grid gap-6 md:grid-cols-2">
              {items.map((e) => (
                <Card key={e.id} entry={e} decision={decisions[e.id]} note={notes[e.id] ?? ""}
                  onDecision={(d) => setDecisions((s) => ({ ...s, [e.id]: d }))}
                  onNote={(n) => setNotes((s) => ({ ...s, [e.id]: n }))} />
              ))}
            </div>
          </section>
        ))}

        {total === 0 && <p className="text-hs-muted">No visuals registered yet.</p>}
      </main>
    </div>
  );
}

function Card({ entry, decision, note, onDecision, onNote }: {
  entry: GalleryEntry; decision: Decision; note: string;
  onDecision: (d: Decision) => void; onNote: (n: string) => void;
}) {
  const heights = { s: "min-h-40", m: "min-h-64", l: "min-h-96", xl: "min-h-[32rem]" } as const;
  const stageBg = entry.stage === "contrast" ? "bg-[#2a2622] dark:bg-[#0e0d0c]" : entry.stage === "surface" ? "bg-hs-surface" : "bg-hs-ground";
  const span = entry.size === "xl" || entry.size === "l" ? "md:col-span-2" : "";
  return (
    <article id={entry.id} className={`rounded-[var(--hs-radius-card)] border border-hs-line bg-hs-surface overflow-hidden ${span}`}>
      <div className={`relative ${heights[entry.size ?? "m"]} ${stageBg} border-b border-hs-line grid place-items-center p-6 overflow-hidden`}>
        <entry.Component demo />
      </div>
      <div className="p-5">
        <div className="flex items-start gap-3 flex-wrap">
          <div className="mr-auto">
            <h3 className="hs-display text-lg font-semibold">{entry.name}</h3>
            <code className="text-[11px] text-hs-muted">{entry.id}</code>
          </div>
          <div className="flex gap-1.5">
            <button onClick={() => onDecision("approved")}
              className={`px-3 py-1 text-xs rounded-full border transition-[background-color,filter] ${decision === "approved" ? "bg-hs-accent text-hs-on-accent border-hs-accent hover:brightness-[1.06]" : "border-hs-line hover:bg-hs-ground-2"}`}>Approve</button>
            <button onClick={() => onDecision("changes")}
              className={`px-3 py-1 text-xs rounded-full border ${decision === "changes" ? "bg-hs-ink text-hs-ground border-hs-ink" : "border-hs-line"}`}>Changes</button>
          </div>
        </div>
        <dl className="mt-3 grid gap-2 text-sm">
          <div><dt className="text-[11px] uppercase tracking-wider text-hs-muted">Used where</dt><dd className="text-hs-ink-2">{entry.usedWhere}</dd></div>
          <div><dt className="text-[11px] uppercase tracking-wider text-hs-muted">How it works</dt><dd className="text-hs-ink-2">{entry.technique}</dd></div>
          {entry.notes && <div><dt className="text-[11px] uppercase tracking-wider text-hs-muted">Look at</dt><dd className="text-hs-ink-2">{entry.notes}</dd></div>}
        </dl>
        <textarea value={note} onChange={(e) => onNote(e.target.value)} placeholder="Your note (optional)"
          className="mt-3 w-full rounded-xl border border-hs-line bg-hs-ground px-3 py-2 text-sm" rows={2} />
      </div>
    </article>
  );
}
