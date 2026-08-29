"use client";

import { useSyncExternalStore } from "react";

/**
 * Tiny external stores for things that live outside React:
 * the <html> theme class, the reduced-motion media query, and localStorage
 * blobs. Using useSyncExternalStore keeps effects free of setState calls
 * and gives a stable server snapshot for hydration.
 */

// ---- theme ---------------------------------------------------------------
const THEME_EVENT = "hs:theme";
function themeSnapshot(): "light" | "dark" {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}
function subscribeTheme(cb: () => void) {
  window.addEventListener(THEME_EVENT, cb);
  const mq = matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", cb);
  return () => {
    window.removeEventListener(THEME_EVENT, cb);
    mq.removeEventListener("change", cb);
  };
}
export function useThemeStore() {
  return useSyncExternalStore(subscribeTheme, themeSnapshot, () => "light" as const);
}
export function applyTheme(t: "light" | "dark") {
  document.documentElement.classList.toggle("dark", t === "dark");
  try {
    localStorage.setItem("hs:theme", t);
  } catch {}
  window.dispatchEvent(new Event(THEME_EVENT));
}

// ---- mode (data-mode on <html>) --------------------------------------------
// The boot script sets data-mode before paint; React reads it through this
// store so the first client render matches the server ("stay") and then
// updates after hydration without a mismatch.
const MODE_EVENT = "hs:mode";
function modeSnapshot(): string {
  return document.documentElement.dataset.mode ?? "stay";
}
function subscribeMode(cb: () => void) {
  window.addEventListener(MODE_EVENT, cb);
  return () => window.removeEventListener(MODE_EVENT, cb);
}
export function useModeStore() {
  return useSyncExternalStore(subscribeMode, modeSnapshot, () => "stay");
}
export function applyMode(m: string) {
  document.documentElement.dataset.mode = m;
  try {
    localStorage.setItem("hs:mode", m);
  } catch {}
  window.dispatchEvent(new Event(MODE_EVENT));
}

// ---- reduced motion --------------------------------------------------------
function rmSnapshot() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function subscribeRm(cb: () => void) {
  const mq = matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
export function useReducedMotionStore() {
  return useSyncExternalStore(subscribeRm, rmSnapshot, () => false);
}

// ---- localStorage JSON blob ----------------------------------------------
const listeners = new Map<string, Set<() => void>>();
const cache = new Map<string, { raw: string | null; value: unknown }>();

function readRaw(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function getSnapshot<T>(key: string, fallback: T): T {
  const raw = readRaw(key);
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value: T = fallback;
  if (raw) {
    try {
      value = JSON.parse(raw) as T;
    } catch {}
  }
  cache.set(key, { raw, value });
  return value;
}
export function useStoredJson<T>(key: string, fallback: T): [T, (next: T) => void] {
  const subscribe = (cb: () => void) => {
    let set = listeners.get(key);
    if (!set) listeners.set(key, (set = new Set()));
    set.add(cb);
    return () => {
      set!.delete(cb);
    };
  };
  const value = useSyncExternalStore(subscribe, () => getSnapshot(key, fallback), () => fallback);
  const setValue = (next: T) => {
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
    listeners.get(key)?.forEach((cb) => cb());
  };
  return [value, setValue];
}
