"use client";

import { useSyncExternalStore } from "react";

/**
 * The hs colour tokens as plain strings, for code that cannot read CSS variables
 * itself (WebGL materials, <canvas> painters). Values are re-read whenever
 * <html class> or <html data-mode> changes, so a scene follows the mode and the
 * theme exactly like the DOM does.
 */
export type HsTokens = {
  accent: string;
  accent2: string;
  accentSoft: string;
  ground: string;
  ground2: string;
  surface: string;
  ink: string;
  ink2: string;
  muted: string;
  line: string;
  charcoal: string;
  cream: string;
  /** Locked object tints: these two never follow the mode or the theme, so a clay
   *  or paper object keeps its own colour while only the room light changes. */
  stone: string;
  terracotta: string;
};

const CSS_NAMES: Record<keyof HsTokens, string> = {
  accent: "--hs-accent",
  accent2: "--hs-accent-2",
  accentSoft: "--hs-accent-soft",
  ground: "--hs-ground",
  ground2: "--hs-ground-2",
  surface: "--hs-surface",
  ink: "--hs-ink",
  ink2: "--hs-ink-2",
  muted: "--hs-muted",
  line: "--hs-line",
  charcoal: "--hs-charcoal",
  cream: "--hs-cream",
  stone: "--hs-avatar-stone",
  terracotta: "--hs-avatar-terracotta",
};

/** Stay / light values (the server default) so a first paint never flashes a wrong colour. */
const FALLBACK: HsTokens = {
  accent: "#e76f51",
  accent2: "#f4a261",
  accentSoft: "#fbe9e2",
  ground: "#faf6f0",
  ground2: "#efe6da",
  surface: "#ffffff",
  ink: "#1b1a17",
  ink2: "#4a463f",
  muted: "#6f6a60",
  line: "#e6dfd4",
  charcoal: "#1b1a17",
  cream: "#f5f5f3",
  stone: "#d9d4c7",
  terracotta: "#c9683f",
};

const KEYS = Object.keys(CSS_NAMES) as (keyof HsTokens)[];

export function readHsTokens(): HsTokens {
  if (typeof document === "undefined") return FALLBACK;
  const cs = getComputedStyle(document.documentElement);
  const out: HsTokens = { ...FALLBACK };
  for (const k of KEYS) {
    const v = cs.getPropertyValue(CSS_NAMES[k]).trim();
    if (v) out[k] = v;
  }
  return out;
}

function same(a: HsTokens, b: HsTokens) {
  return KEYS.every((k) => a[k] === b[k]);
}

// One shared snapshot for every subscriber; a new object only when a value really changed.
let cached: HsTokens | null = null;
let observer: MutationObserver | null = null;
const listeners = new Set<() => void>();

function refresh() {
  const next = readHsTokens();
  if (!cached || !same(cached, next)) cached = next;
}

function snapshot(): HsTokens {
  if (!cached) refresh();
  return cached as HsTokens;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (!observer) {
    refresh();
    observer = new MutationObserver(() => {
      const before = cached;
      refresh();
      if (before !== cached) listeners.forEach((l) => l());
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-mode"] });
  }
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0 && observer) {
      observer.disconnect();
      observer = null;
    }
  };
}

export function useHsTokens(): HsTokens {
  return useSyncExternalStore(subscribe, snapshot, () => FALLBACK);
}
