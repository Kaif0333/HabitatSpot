"use client";

import type { Route } from "next";
import { usePathname, useRouter } from "next/navigation";
import { preload } from "react-dom";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
} from "react";

import { gsap, gsapTargetsIn, useSceneGSAP } from "@/lib/gsap";
import { href } from "@/lib/href";
import { MODES, MODE_META, type Mode } from "@/lib/mode";
import { motionTokens } from "@/lib/motion";
import { useMode } from "@/components/mode/ModeProvider";
import { SpotMascot } from "@/components/visuals/spot/SpotMascot";
import { Wordmark } from "@/components/visuals/svg/LogoMark";
import { MODE_MEDIA } from "@/components/visuals/three/RootTriptych";

import { Door } from "./Door";
import { GREETING } from "./copy";

/**
 * The front door: one screen, three doors.
 *
 * Plain English, for the founder who asked for this screen to be redone:
 *
 *  1. The top row is the wordmark and Spot, and nothing else. There is no
 *     header bar because a header carries the mode toggle, and on this page
 *     no mode has been chosen yet — the whole screen is the toggle.
 *  2. Under it, the one headline and the one paragraph that say what this
 *     place is. They start at the start of the line, like everything else on
 *     the site.
 *  3. The three doors, equal, in a row: a framed picture, the mode's icon, its
 *     name and one line. On a phone they stack, wide; on a tablet they are
 *     three-by-four portraits; on a laptop and up they fill the screen.
 *
 * **What moves, and why it is allowed to.**
 *
 *  - Exactly one film plays at a time. On a machine with a pointer it is the
 *    door under the pointer or the keyboard, otherwise the middle door. On a
 *    touch screen it is the door most in view. Handovers are crossfades. Under
 *    reduced motion no film is ever mounted; the stills are the design.
 *  - The light follows the pointer: resting on a door warms or cools the whole
 *    stage toward that mode's own ground colour, over the mode step. This is
 *    the site's idea that the light does the dividing. It is a colour on this
 *    one element — it does not switch the site's mode, which only happens when
 *    a door is actually chosen.
 *  - The door under the pointer lifts 4 px. The other two stay exactly where
 *    they are: nothing grows, nothing overlaps a neighbour.
 *  - On arrival the headline rises one line at a time from behind a mask, the
 *    paragraph fades up after it, then the three doors rise together with a
 *    short stagger. Every duration is a token. The words and the doors are in
 *    the page the server sent; the script only changes how they turn up.
 *
 *    How it avoids flashing: the root layout's boot script marks the document
 *    the moment scripting is known to be running (`data-hs-js`), and only
 *    under that mark does this page's own stylesheet hold the arriving pieces
 *    at their starting places — words below their masks, the paragraph and the
 *    doors clear — until the scene takes over on its first frame and marks the
 *    stage as arrived. So nothing is drawn, hidden and drawn again on a slow
 *    connection; with scripting off nothing is ever held back; and under
 *    reduced motion (the system's or the site's own switch) the scene marks
 *    the stage arrived at once, so the page is simply there.
 *  - With a pointer, the pictures drift up to 6 px against it — one write per
 *    frame, the same pattern as the Jobs hero objects. Off on touch screens and
 *    under reduced motion.
 *
 * **Choosing.** A click sets the mode and walks into it with a view transition
 * where the browser has one, so the picture stays put while the page changes
 * around it. Modifier-key clicks are left alone. Arrow keys, Home and End move
 * between the three doors; Enter follows the link.
 */

/** The door in the middle of the row. It is the one that plays when nothing is pointed at. */
const MIDDLE_MODE: Mode = MODES[Math.floor(MODES.length / 2)]!;

/**
 * A machine with a real pointer that can hover — a laptop or a desktop. A phone
 * and a tablet answer no to this, which is what "on touch" means below.
 */
const HOVER_QUERY = "(hover: hover) and (pointer: fine)";

/** How far a picture drifts against the pointer, at most. Subtle on purpose. */
const DRIFT = 6;

/** The headline breaks after this word from the tablet width up. */
const HEADLINE_BREAK_AFTER = "account.";

function subscribeHover(onChange: () => void) {
  const query = matchMedia(HOVER_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const readHover = () => matchMedia(HOVER_QUERY).matches;
/** The server assumes a pointer, so the middle door is the one drawn as playing. */
const assumeHover = () => true;

/**
 * The stage's own light. Two custom properties name the colour the stage is
 * leaning toward; at rest both are the page ground, so the mix is the ground
 * itself. In the dark theme a mode's light ground would lift the page, so
 * there only its second accent is let in, and only a little.
 */
const STAGE_STYLES = `
.hs-front-door {
  --hs-door-ground: var(--hs-ground);
  --hs-door-accent: var(--hs-ground);
  background-color: color-mix(in oklab, var(--hs-door-ground) 94%, var(--hs-door-accent));
  transition-property: background-color;
  transition-duration: var(--hs-dur-mode);
  transition-timing-function: var(--hs-ease-out);
}
.dark .hs-front-door {
  background-color: color-mix(in oklab, var(--hs-ground) 91%, var(--hs-door-accent));
}
@media (prefers-reduced-motion: reduce) {
  .hs-front-door { transition-property: none; }
}
/* The word masks. The headline's line height is tighter than its letters, so
   each mask is given a little room above and below — taken back again with a
   matching margin — and no ascender or descender is cut off at rest. */
.hs-front-door-word {
  display: inline-block;
  overflow: hidden;
  vertical-align: top;
  padding-block: 0.08em 0.16em;
  margin-block: -0.08em -0.16em;
}
.hs-front-door-word > span { display: inline-block; }
/* The arrival's starting places, held by the stylesheet until the scene takes
   over — but only when scripting is known to be running (the boot script's
   mark), only until the stage says it has arrived, and never for somebody who
   has asked for less motion. Everything else stays exactly as the server
   drew it. */
@media (prefers-reduced-motion: no-preference) {
  html[data-hs-js] .hs-front-door:not([data-hs-arrived]) .hs-front-door-word > span {
    transform: translateY(110%);
  }
  html[data-hs-js] .hs-front-door:not([data-hs-arrived]) [data-hs-lead] {
    opacity: 0;
  }
  /* The doors are held a little low, never faded: a picture at opacity zero
     is a picture the browser has not painted, and on a slow phone that would
     push the first real paint of the page out to whenever the script arrived.
     Held low, the posters paint at once and simply rise into place. */
  html[data-hs-js] .hs-front-door:not([data-hs-arrived]) [data-hs-door-cell] {
    transform: translateY(24px);
  }
}
`;

export function FrontDoor() {
  const { setMode, reducedMotion } = useMode();
  const router = useRouter();
  const pathname = usePathname();
  const canHover = useSyncExternalStore(subscribeHover, readHover, assumeHover);

  const [hot, setHot] = useState<Mode | null>(null);
  const [focused, setFocused] = useState<Mode | null>(null);
  const [inView, setInView] = useState<Mode | null>(null);
  const [leaving, setLeaving] = useState<Mode | null>(null);

  const stage = useRef<HTMLElement | null>(null);
  const doors = useRef<Partial<Record<Mode, HTMLAnchorElement | null>>>({});
  // Set while a view transition is waiting for the next page to be drawn.
  const finishTransition = useRef<(() => void) | null>(null);

  // The first door's still is the largest thing above the fold, so the browser
  // is told about it before it has parsed as far as the picture.
  const firstLoop = MODE_MEDIA[MODES[0]].loop;
  const firstPoster = firstLoop ? `${firstLoop.landscape}/poster.webp` : MODE_MEDIA[MODES[0]].landscape;
  preload(firstPoster, { as: "image", fetchPriority: "high" });

  /** The door whose light the stage is leaning toward. */
  const lit = hot ?? focused;

  /**
   * The one door allowed to move, decided in one place. Reduced motion: none.
   * Touch: the door most in view. A pointer: the door under it or under the
   * keyboard, otherwise the middle door.
   */
  const active: Mode | null = useMemo(() => {
    if (reducedMotion) return null;
    if (!canHover) return inView;
    return lit ?? MIDDLE_MODE;
  }, [reducedMotion, canHover, inView, lit]);

  // When the turn passes from one door to another, the old door keeps its film
  // for one slow step while it fades to its still. Only ever one door leaves at
  // a time, so with the active door that is two films at most on the page.
  const previous = useRef<Mode | null>(null);
  useEffect(() => {
    const before = previous.current;
    previous.current = active;
    if (!before || before === active || reducedMotion) return;
    setLeaving(before);
    const wait = Math.round(motionTokens().slow * 1000);
    const timer = setTimeout(() => setLeaving((l) => (l === before ? null : l)), wait);
    return () => clearTimeout(timer);
  }, [active, reducedMotion]);

  // Touch: watch which door is most on screen, so exactly one of them plays.
  // With a pointer there is nothing to watch, so no observer is made at all.
  useEffect(() => {
    if (canHover || reducedMotion) return;
    const seen = new Map<Mode, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const m = (entry.target as HTMLElement).dataset.hsDoor as Mode | undefined;
          if (m) seen.set(m, entry.intersectionRatio);
        }
        let best: Mode | null = null;
        let bestRatio = 0;
        for (const m of MODES) {
          const ratio = seen.get(m) ?? 0;
          if (ratio > bestRatio) {
            bestRatio = ratio;
            best = m;
          }
        }
        setInView(best);
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    for (const m of MODES) {
      const el = doors.current[m];
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [canHover, reducedMotion]);

  // The other half of the view transition: the browser holds the old screen
  // until we say the new page is drawn, and the address changing is how we know.
  useEffect(() => {
    finishTransition.current?.();
    finishTransition.current = null;
  }, [pathname]);
  useEffect(() => () => finishTransition.current?.(), []);

  /**
   * Arrival, and the pointer drift.
   *
   * The stylesheet holds every arriving piece at its starting place from the
   * first paint (see the stage styles); on its first frame the script writes
   * the very same starting places inline, marks the stage as arrived so the
   * stylesheet lets go, and plays the entrance from there. Under reduced
   * motion (`still`) the stage is marked arrived at once and nothing else
   * runs, so the page is complete on its first frame. The doors are moved by
   * their grid cells, not the links themselves, so the link's own hover lift
   * and this arrival never share an element.
   */
  useSceneGSAP(
    ({ tokens, still }) => {
      const host = stage.current;
      if (!host) return;
      if (still) {
        // The finished state, immediately: nothing held, nothing moving.
        host.dataset.hsArrived = "1";
        return;
      }

      const words = gsapTargetsIn<HTMLElement>(host, ".hs-front-door-word > span");
      const lead = gsapTargetsIn<HTMLElement>(host, "[data-hs-lead]");
      const cells = gsapTargetsIn<HTMLElement>(host, "[data-hs-door-cell]");
      const pictures = gsapTargetsIn<HTMLElement>(host, "[data-hs-lean]");

      // Which words share a line: the browser has already laid them out, so
      // their top edges say. The offset is read rather than the drawn box, so
      // the words being held below their masks does not confuse the count.
      // Each line then rises together from behind its mask.
      const lines = new Map<number, HTMLElement[]>();
      for (const word of words) {
        const top = Math.round(word.offsetTop);
        const line = lines.get(top) ?? [];
        line.push(word);
        lines.set(top, line);
      }
      const lineOrder = [...lines.entries()].sort((a, b) => a[0] - b[0]).map((entry) => entry[1]);

      // The same starting places the stylesheet has been holding, now written
      // inline — and then the stylesheet is told to let go. Both happen before
      // the next paint, so there is no frame in between.
      gsap.set(words, { yPercent: 110 });
      gsap.set(lead, { opacity: 0, y: 12 });
      gsap.set(cells, { y: 24 });
      host.dataset.hsArrived = "1";

      // The doors are the point of the page, so they are not made to wait for
      // the last line of the headline: they start rising while the second line
      // is still settling, and everything has landed within about a second.
      const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });
      lineOrder.forEach((line, index) => {
        timeline.to(line, { yPercent: 0, duration: tokens.slow * 2 }, index * (tokens.slow / 3));
      });
      timeline.to(lead, { opacity: 1, y: 0, duration: tokens.slow }, tokens.slow);
      timeline.to(
        cells,
        { y: 0, duration: tokens.slow * 1.5, stagger: tokens.stagger * 2 },
        tokens.slow * 0.75,
      );
      // Once landed, everything hands its transform and opacity back so
      // nothing inline lingers under the words or the cards for the rest of
      // the visit.
      timeline.set([...words, ...lead, ...cells], { clearProps: "transform,opacity" });

      // The drift, with a fine pointer only. Nothing is attached otherwise —
      // not a listener, not a tween, not a frame.
      if (!window.matchMedia(HOVER_QUERY).matches || pictures.length === 0) return;

      const movers = pictures.map((node) => ({
        x: gsap.quickTo(node, "x", { duration: tokens.slow * 1.75, ease: "power3.out" }),
        y: gsap.quickTo(node, "y", { duration: tokens.slow * 1.75, ease: "power3.out" }),
      }));

      // The pointer handler does no arithmetic and touches no element: it only
      // writes down where the pointer was. One frame later, one pass, one draw.
      let pointerX = 0;
      let pointerY = 0;
      let frame = 0;
      const surface = host.querySelector<HTMLElement>("[data-hs-doors]") ?? host;

      const apply = () => {
        frame = 0;
        const box = surface.getBoundingClientRect();
        if (box.width === 0 || box.height === 0) return;
        const nx = ((pointerX - box.left) / box.width - 0.5) * 2;
        const ny = ((pointerY - box.top) / box.height - 0.5) * 2;
        for (const mover of movers) {
          mover.x(-nx * DRIFT);
          mover.y(-ny * DRIFT);
        }
      };
      const onMove = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        pointerX = event.clientX;
        pointerY = event.clientY;
        if (frame === 0) frame = requestAnimationFrame(apply);
      };
      const onLeave = () => {
        if (frame !== 0) {
          cancelAnimationFrame(frame);
          frame = 0;
        }
        for (const mover of movers) {
          mover.x(0);
          mover.y(0);
        }
      };

      surface.addEventListener("pointermove", onMove);
      surface.addEventListener("pointerleave", onLeave);
      return () => {
        surface.removeEventListener("pointermove", onMove);
        surface.removeEventListener("pointerleave", onLeave);
        if (frame !== 0) cancelAnimationFrame(frame);
      };
    },
    { scope: stage },
  );

  /**
   * Walk into a mode. Where the browser supports it, the two screens are
   * joined by a view transition: the door's picture keeps its name across into
   * the mode page's backdrop, so the same photograph simply stays while
   * everything else changes. Otherwise the page simply opens.
   */
  const walkInto = (target: Route) => {
    const start = (document as Document & {
      startViewTransition?: (callback: () => Promise<void> | void) => unknown;
    }).startViewTransition;
    if (!start || reducedMotion) {
      router.push(target);
      return;
    }
    start.call(document, () =>
      new Promise<void>((resolve) => {
        finishTransition.current = resolve;
        router.push(target);
        // A safety net: if the next page never arrives, let go of the screen
        // rather than leaving the visitor looking at a frozen picture.
        const limit = Math.round(motionTokens().slow * 8 * 1000);
        setTimeout(() => {
          finishTransition.current?.();
          finishTransition.current = null;
        }, limit);
      }),
    );
  };

  const onDoorKeyDown = (current: Mode) => (event: KeyboardEvent<HTMLAnchorElement>) => {
    const i = MODES.indexOf(current);
    let next = i;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (i + 1) % MODES.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (i - 1 + MODES.length) % MODES.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = MODES.length - 1;
    else return;
    event.preventDefault();
    doors.current[MODES[next]!]?.focus();
  };

  const onDoorClick = (mode: Mode) => (event: MouseEvent<HTMLAnchorElement>) => {
    // A click with a modifier key is the visitor asking for a new tab or
    // window. Leave it entirely alone.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    setMode(mode);
    walkInto(href(`/${mode}`));
  };

  const stageStyle: CSSProperties | undefined = lit
    ? ({
        "--hs-door-ground": MODE_META[lit].ground,
        "--hs-door-accent": MODE_META[lit].accent2,
      } as CSSProperties)
    : undefined;

  const words = GREETING.heading.split(" ");

  return (
    <section
      ref={stage}
      aria-labelledby="hs-front-door-heading"
      className="hs-front-door flex flex-col lg:min-h-[min(100svh,1040px)]"
      style={stageStyle}
    >
      <style href="hs-front-door" precedence="default">
        {STAGE_STYLES}
      </style>

      <div className="mx-auto flex w-full max-w-hs-wide flex-1 flex-col gap-6 px-hs-gutter pt-4 pb-6 md:gap-8 md:pt-6 md:pb-8">
        {/* The top row: whose site this is at the start, Spot at the end, and
            nothing else. Apart, because the wordmark carries its own pin and
            Spot is a pin too — side by side they read as one mark drawn twice. */}
        <div className="flex h-16 items-center justify-between gap-3">
          <Wordmark size={26} className="text-hs-ink" />
          <SpotMascot expression="happy" size={60} follow className="shrink-0" />
        </div>

        {/* The headline block: the headline, and beside it from the tablet width
            up, the one paragraph, their bottoms on one line — so the block is
            short and the doors sit high on a laptop, where the screen is wide
            but not tall. The headline's size answers to the height of the
            screen as well as its width, and from the tablet width it breaks
            after "account." so the first line is the short sentence and the
            long one sits under it in two even lines. */}
        <div className="flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end md:gap-10 lg:gap-16">
          <h1
            id="hs-front-door-heading"
            className="hs-display max-w-[20ch] text-[clamp(40px,min(4.2vw,8svh),60px)] leading-[1.02] font-semibold tracking-[-0.02em] text-hs-ink"
          >
            {words.map((word, index) => (
              <span key={`${word}-${index}`}>
                <span className="hs-front-door-word">
                  <span>{word}</span>
                </span>
                {index < words.length - 1 ? " " : null}
                {word === HEADLINE_BREAK_AFTER ? <br className="hidden md:inline" /> : null}
              </span>
            ))}
          </h1>
          <p
            data-hs-lead
            className="max-w-[46ch] text-[18px] leading-[1.5] text-hs-ink-2 md:text-[19px] lg:text-[20px]"
            style={{ textWrap: "pretty" }}
          >
            {GREETING.lead}
          </p>
        </div>

        {/* The three doors. On a laptop and up this row is the one that grows:
            the stage is a screen tall, the rows above it take what they need,
            and the doors take the rest — never less than three fifths of the
            screen. */}
        <div
          role="group"
          aria-label="Choose what you are here for"
          data-hs-doors
          className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:flex-1 lg:grid-rows-[minmax(0,1fr)] lg:gap-6"
        >
          {MODES.map((mode) => (
            <div
              key={mode}
              data-hs-door-cell
              className="flex lg:h-full lg:min-h-[clamp(360px,60svh,640px)]"
            >
              <Door
                mode={mode}
                playing={active === mode}
                leaving={leaving === mode && active !== mode}
                still={reducedMotion}
                className="aspect-video w-full md:aspect-[3/4] lg:aspect-auto lg:h-full"
                ref={(element) => {
                  doors.current[mode] = element;
                }}
                onPointerEnter={() => setHot(mode)}
                onPointerLeave={() => setHot((h) => (h === mode ? null : h))}
                onFocus={() => setFocused(mode)}
                onBlur={() => setFocused((f) => (f === mode ? null : f))}
                onClick={onDoorClick(mode)}
                onKeyDown={onDoorKeyDown(mode)}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default FrontDoor;
