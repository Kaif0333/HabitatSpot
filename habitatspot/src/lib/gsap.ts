"use client";

/**
 * GSAP, registered once.
 *
 * Plain English: GSAP is the animation engine we use for anything tied to the
 * scroll bar - a section arriving as it scrolls into view, the plot outline
 * drawing itself, the stopwatch filling. Two things go wrong with it in a site like
 * ours, and this file exists to stop both:
 *
 *  1. Its scroll plugin has to be "registered" before it works, and registering
 *     it in fifteen different files is how one of them ends up forgetting.
 *     Import GSAP from here and it is already registered.
 *  2. A scroll animation that is still running when the visitor navigates away
 *     keeps a hold of an element that no longer exists. `useSceneGSAP` wraps
 *     the official React hook, which tears every animation and scroll trigger
 *     down when the component leaves the page - so nothing is left behind.
 *
 * It also enforces the standing rule that an element is animated by one tool
 * and one tool only: `gsapTargets()` refuses an element that the other
 * animation library has already claimed.
 */

import gsapCore from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useMode } from "@/components/mode/ModeProvider";
import { claimAnimationOwner, motionTokens, type MotionTokens } from "@/lib/motion";

// ---------------------------------------------------------------------------
// Registration, exactly once for the whole application.
// ---------------------------------------------------------------------------

let registered = false;

/** Register the plugins. Safe to call as often as you like; it only acts once. */
export function registerGsap(): typeof gsapCore {
  if (!registered) {
    registered = true;
    // `useGSAP` is registered as well so GSAP knows about the React hook and
    // can attach its cleanup to it.
    gsapCore.registerPlugin(useGSAP, ScrollTrigger);
  }
  return gsapCore;
}

/** True once the plugins have been registered. Shown on the demo page. */
export function isGsapRegistered(): boolean {
  return registered;
}

// Extra plugins are kept out of this module on purpose: importing one here
// would put it in the bundle of every page, including the ones that never use
// it. A scene that needs one registers it through the same door instead.
const extraPlugins = new Set<object>();

/**
 * Register an extra GSAP plugin once (the shape morph, for example).
 *
 * Call it from the one scene that needs the plugin, next to its import, so the
 * plugin is only downloaded by pages that actually use it - but is still
 * registered in one place, exactly once, like everything else here.
 */
export function registerGsapPlugin(...plugins: object[]): typeof gsapCore {
  registerGsap();
  for (const plugin of plugins) {
    if (extraPlugins.has(plugin)) continue;
    extraPlugins.add(plugin);
    gsapCore.registerPlugin(plugin);
  }
  return gsapCore;
}

const gsap = registerGsap();

export { gsap, ScrollTrigger, useGSAP };

// ---------------------------------------------------------------------------
// One tool per element.
// ---------------------------------------------------------------------------

/**
 * Claim one or more elements for GSAP and hand them back.
 *
 * Pass the result straight to `gsap.to(...)`. If any of the elements is already
 * being animated by the other library this throws while you are building the
 * page, with a message that says what to do about it, rather than shipping a
 * quietly stuttering animation.
 */
export function gsapTargets<T extends Element>(targets: T | T[] | null | undefined): T[] {
  if (!targets) return [];
  const list = Array.isArray(targets) ? targets : [targets];
  const owned: T[] = [];
  for (const element of list) {
    if (!element) continue;
    claimAnimationOwner(element, "gsap");
    owned.push(element);
  }
  return owned;
}

/** Every element inside `scope` matching `selector`, claimed for GSAP. */
export function gsapTargetsIn<T extends Element>(scope: Element | null | undefined, selector: string): T[] {
  if (!scope) return [];
  return gsapTargets(Array.from(scope.querySelectorAll<T>(selector)));
}

/** How many scroll triggers are alive right now. Zero after a clean unmount. */
export function activeScrollTriggerCount(): number {
  return ScrollTrigger.getAll().length;
}

// ---------------------------------------------------------------------------
// The hook every scroll scene uses.
// ---------------------------------------------------------------------------

export type SceneGsapContext = {
  /** the design tokens, in seconds - never write a duration by hand */
  tokens: MotionTokens;
  /**
   * true when the visitor has asked for reduced motion. Do not skip the scene:
   * set it to its finished state instead, so nothing is missing from the page.
   */
  still: boolean;
  /**
   * Wrap any function that creates an animation *later* (a click handler, a
   * pointer move) so it is torn down with the rest of the scene.
   */
  contextSafe: <T extends (...args: never[]) => unknown>(fn: T) => T;
};

export type SceneGsapOptions = {
  /** the container the scene lives in; selectors are limited to it */
  scope: { current: Element | null } | Element | string;
  /** re-run the scene when one of these changes */
  dependencies?: readonly unknown[];
};

/**
 * Build a scroll scene.
 *
 * Everything created inside the callback - tweens, timelines, scroll triggers -
 * is reverted when the component leaves the page or when a dependency changes,
 * so navigating away in the middle of an animation leaves nothing behind.
 *
 * The reduced-motion setting is a dependency, which is why switching it on the
 * device rebuilds every scene at once with no page reload.
 */
export function useSceneGSAP(
  setup: (context: SceneGsapContext) => void | (() => void),
  options: SceneGsapOptions,
): void {
  const { reducedMotion } = useMode();
  const dependencies = options.dependencies ?? [];

  useGSAP(
    (_context, contextSafe) => {
      return setup({
        tokens: motionTokens(),
        still: reducedMotion,
        contextSafe: contextSafe as SceneGsapContext["contextSafe"],
      });
    },
    {
      scope: options.scope,
      // Rebuilding on a dependency change also runs the cleanup, which is what
      // makes the reduced-motion switch take effect immediately.
      revertOnUpdate: true,
      dependencies: [reducedMotion, ...dependencies],
    },
  );
}
