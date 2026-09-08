"use client";

/**
 * `useSceneMotion` - how a screen asks for movement.
 *
 * Plain English: a component says which of the seven named movements it wants
 * ("fadeUp", "sheetIn", and so on) and gets back a small bundle of props to
 * hand to the element. It never writes a speed, a curve or a distance itself.
 *
 * The hook decides, on every render, whether to give back the real movement or
 * its designed still version. That decision comes from `useMode().reducedMotion`,
 * which is wired to the device's own "reduce motion" setting - so turning that
 * setting on changes every animation on the page at once, with no reload.
 */

import { useMemo } from "react";
import { useMode } from "@/components/mode/ModeProvider";
import {
  motionTokens,
  sceneMotion,
  staggerChild,
  type MotionTokens,
  type MotionVariantName,
  type SceneMotion,
} from "@/lib/motion";

export type UseSceneMotionOptions = {
  /**
   * Force the designed still version on or off. Leave it out everywhere in the
   * product - only the demo page sets it, so it can show both versions of a
   * movement side by side on one screen.
   */
  still?: boolean;
};

/** The design tokens, in the units the animation library wants. */
export function useMotionTokens(): MotionTokens {
  // Read once on the first browser render and shared from then on; the speeds
  // do not change when the mode or the theme changes.
  return useMemo(() => motionTokens(), []);
}

/** One named movement, in its normal or its designed still form. */
export function useSceneMotion(name: MotionVariantName, options?: UseSceneMotionOptions): SceneMotion {
  const { reducedMotion } = useMode();
  const tokens = useMotionTokens();
  const still = options?.still ?? reducedMotion;
  return useMemo(() => sceneMotion(name, tokens, still), [name, tokens, still]);
}

/**
 * The child half of a staggered group: variants and timing only, so the child
 * inherits its state from the container. Give the container "stagger" and each
 * child the movement it should arrive with.
 */
export function useStaggerChild(name: MotionVariantName, options?: UseSceneMotionOptions) {
  const scene = useSceneMotion(name, options);
  return useMemo(() => staggerChild(scene), [scene]);
}

export type { SceneMotion, MotionVariantName, MotionTokens };
