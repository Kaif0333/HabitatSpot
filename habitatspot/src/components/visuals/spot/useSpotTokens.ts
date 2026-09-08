"use client";

import { useEffect, useState } from "react";

/**
 * Reads the brand tokens Spot needs straight from the live CSS variables on
 * <html>, and re-reads them whenever the mode (data-mode) or theme (.dark)
 * changes. Spot never hard-codes a mode colour: the only tint on the mascot is
 * the window glow, which follows --hs-accent-2 (or a windowTint prop).
 */
export type SpotTokens = {
  accent2: string;
  accentSoft: string;
  cream: string;
  charcoal: string;
  /** Spot's eyes: locked to --hs-spot-eye, never the mode or the theme */
  eye: string;
  ground: string;
  ink: string;
  line: string;
  /** true when the ground colour is dark (dark theme) */
  isDark: boolean;
};

const FALLBACK: SpotTokens = {
  accent2: "#f4a261",
  accentSoft: "#fbe9e2",
  cream: "#f5f5f3",
  charcoal: "#1b1a17",
  eye: "#2b2b2b",
  ground: "#faf6f0",
  ink: "#1b1a17",
  line: "#e6dfd4",
  isDark: false,
};

function relLuminance(hex: string): number {
  const h = hex.replace("#", "");
  if (h.length !== 6) return 1;
  const n = parseInt(h, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

export function readSpotTokens(): SpotTokens {
  if (typeof document === "undefined") return FALLBACK;
  const cs = getComputedStyle(document.documentElement);
  const read = (name: string, fb: string) => cs.getPropertyValue(name).trim() || fb;
  const ground = read("--hs-ground", FALLBACK.ground);
  return {
    accent2: read("--hs-accent-2", FALLBACK.accent2),
    accentSoft: read("--hs-accent-soft", FALLBACK.accentSoft),
    cream: read("--hs-cream", FALLBACK.cream),
    charcoal: read("--hs-charcoal", FALLBACK.charcoal),
    eye: read("--hs-spot-eye", FALLBACK.eye),
    ground,
    ink: read("--hs-ink", FALLBACK.ink),
    line: read("--hs-line", FALLBACK.line),
    isDark: document.documentElement.classList.contains("dark") || relLuminance(ground) < 0.5,
  };
}

export function useSpotTokens(): SpotTokens {
  const [tokens, setTokens] = useState<SpotTokens>(FALLBACK);

  useEffect(() => {
    const update = () => setTokens(readSpotTokens());
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode", "class", "style"] });
    return () => observer.disconnect();
  }, []);

  return tokens;
}
