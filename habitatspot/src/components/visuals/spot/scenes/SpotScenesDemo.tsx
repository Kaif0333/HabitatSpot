"use client";

import { SpotScene, type SpotSceneVariant } from "./SpotScene";

const SCENES: { variant: SpotSceneVariant; label: string; action?: string }[] = [
  { variant: "not-found", label: "404 page", action: "Back to home" },
  { variant: "empty-results", label: "No search results", action: "Clear filters" },
  { variant: "empty-messages", label: "Empty inbox", action: "Browse listings" },
  { variant: "empty-notifications", label: "No notifications" },
  { variant: "onboarding", label: "Welcome panel", action: "Get started" },
  { variant: "chat-empty", label: "Chat, before the first message" },
  { variant: "success", label: "Enquiry sent", action: "Open messages" },
  { variant: "offline", label: "Offline page", action: "Try again" },
];

/** Gallery demo: all eight scenes in a two-column grid, each on a plain surface card. */
export default function SpotScenesDemo() {
  return (
    <div className="grid w-full max-w-[1180px] grid-cols-1 gap-4 md:grid-cols-2">
      {SCENES.map((s) => (
        <div
          key={s.variant}
          className="rounded-[var(--hs-radius-card)] border border-hs-line bg-hs-surface p-6 sm:p-8"
        >
          <p className="mb-4 text-[12px] font-medium uppercase tracking-[0.08em] text-hs-muted">{s.label}</p>
          <SpotScene variant={s.variant} action={s.action ? { label: s.action } : undefined} />
        </div>
      ))}
    </div>
  );
}
