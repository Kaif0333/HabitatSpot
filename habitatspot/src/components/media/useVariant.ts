"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Which set of prepared files a viewport gets: the 1280-px ones or the 640-px ones. */
export type Variant = "desktop" | "mobile";

/**
 * null on the server and during hydration, then "mobile" or "desktop"; follows resizes.
 *
 * Shared by LoopVideo and StoryVideo so both pick the same files at the same
 * breakpoint. Returning null first is deliberate: the markup the server sends
 * and the markup the first client render produces must match, so no <video> is
 * chosen until after hydration.
 */
export function useVariant(maxWidth: number): Variant | null {
  const query = `(max-width: ${maxWidth}px)`;
  const subscribe = useCallback(
    (cb: () => void) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    [query],
  );
  const read = useCallback(() => (window.matchMedia(query).matches ? "mobile" : "desktop") as Variant, [query]);
  return useSyncExternalStore(subscribe, read, () => null);
}
