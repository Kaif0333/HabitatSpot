"use client";

import Link from "next/link";
import type { CSSProperties, KeyboardEvent, MouseEvent, Ref } from "react";

import { href } from "@/lib/href";
import { MODE_META, type Mode } from "@/lib/mode";
import { ToggleIcon } from "@/components/visuals/brand/ToggleIcons";
import { MODE_MEDIA, ModeMedia } from "@/components/visuals/three/RootTriptych";

/**
 * One door: a framed picture of a mode, its icon, its name and one line.
 *
 * Plain English, top to bottom:
 *
 *  - The card is a real link to /stay, /buy or /jobs. It works with scripting
 *    off, it opens in a new tab with the usual keys, and a screen reader hears
 *    "Stay & Rentals. A room that's ready when you are."
 *  - Inside the 24 px card sits the picture at 16 px — the concentric rule
 *    from the design system — with the card's own surface showing as a thin
 *    frame around it, so it reads as a photograph in a mount and not as a
 *    banner. Under a pointer the mount warms toward the mode's own ground
 *    colour and the picture eases very slightly closer, over the slow step.
 *  - The picture is always the loop's poster still, drawn by the server. When
 *    this door is the one allowed to move, the film is laid over that still
 *    and fades up on top of it over the slow step. When the turn passes to
 *    another door the film fades back down to the identical still, so a
 *    handover is a crossfade and never a blink. Under reduced motion the film
 *    is never mounted at all: the still is the design.
 *  - The picture is cut like a photograph in a mount: the card is a window,
 *    the picture is laid out at its true 16:9 shape behind the window, and the
 *    window is placed over the part of the scene that matters. Two placements
 *    are written down per mode. The wide one is the mode home's own crop and
 *    is used on a phone, where the card is itself 16:9. The tall one is used
 *    from the tablet width up, where the card is a portrait: there the picture
 *    is laid out a little larger than the window and the window is lowered, so
 *    the top of the film — ceiling, haze, bare wall — stays outside the frame
 *    and the room, the plots and the person at the desk sit in the middle of
 *    the card rather than under the words. The swap is a stylesheet rule, so
 *    it needs no script and never jumps.
 *  - The words sit in the lower part over a short charcoal gradient that only
 *    reaches as high as the words do. Never a full-height dark wash — the
 *    picture is the point.
 */

/** "34% 46%" → the two shares, as numbers between 0 and 1. */
function anchor(position: string): { x: number; y: number } {
  const [x = "50%", y = "50%"] = position.trim().split(/\s+/);
  return { x: parseFloat(x) / 100, y: parseFloat(y) / 100 };
}

/**
 * Where the window sits over the film when the card is tall, and how much
 * larger than the window the film is laid out. Chosen by looking at each
 * loop's poster frame: the numbers put the subject in the middle of the card.
 *
 *  - Stay: the room's ceiling is the top fifth of the frame. Lowering the
 *    window keeps the sofa, the table and the floor and loses the ceiling.
 *  - Buy: the sky is the top half of the frame, so the window is lowered the
 *    most and the film is laid out a little larger still; the horizon with
 *    the buildings sits a third of the way down the card, the plots below.
 *  - Jobs: the window sits over the window and the woman at the desk; the
 *    bare wall on the left and the ceiling stay outside the frame.
 */
const TALL_CUT: Record<Mode, { x: number; y: number; zoom: number }> = {
  stay: { x: 0.4, y: 0.7, zoom: 1.3 },
  buy: { x: 0.6, y: 0.9, zoom: 1.35 },
  jobs: { x: 0.62, y: 0.6, zoom: 1.3 },
};

/**
 * The placement rules. The picture reads three custom properties — where its
 * window sits, left to right and top to bottom, and how large it is laid out —
 * and this decides which of the two written-down placements they take. Below
 * the tablet width the card is 16:9, the same shape as the film, so the wide
 * placement shows the whole frame; from the tablet width the card is a
 * portrait and the tall placement is used. The dark theme's mat tint is here
 * too: a mode's light ground would glare on a dark card, so only a little of
 * it is let in.
 */
const DOOR_STYLES = `
.hs-door-picture {
  --hs-door-ax: var(--hs-door-ax-wide);
  --hs-door-ay: var(--hs-door-ay-wide);
  --hs-door-zoom: 1;
}
@media (min-width: 768px) {
  .hs-door-picture {
    --hs-door-ax: var(--hs-door-ax-tall);
    --hs-door-ay: var(--hs-door-ay-tall);
    --hs-door-zoom: var(--hs-door-zoom-tall);
  }
}
.dark [data-hs-door]:hover {
  background-color: color-mix(in oklab, var(--hs-surface) 86%, var(--hs-door-mat));
}
`;

export type DoorProps = {
  mode: Mode;
  /** Is the film on this door allowed to play right now? */
  playing: boolean;
  /**
   * Has this door just handed its turn to another? The film stays mounted for
   * one slow step while it fades to the still, so the handover is a crossfade.
   */
  leaving: boolean;
  /** Reduced motion: no film is ever mounted, whatever `playing` says. */
  still: boolean;
  /** The card's height rule, which differs between the phone and the row. */
  className?: string;
  ref?: Ref<HTMLAnchorElement>;
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLAnchorElement>) => void;
};

export function Door({
  mode,
  playing,
  leaving,
  still,
  className = "",
  ref,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  onClick,
  onKeyDown,
}: DoorProps) {
  const meta = MODE_META[mode];
  const media = MODE_MEDIA[mode];
  const wide = anchor(media.objectPosition.landscape);
  const tall = TALL_CUT[mode];
  const filmMounted = !still && (playing || leaving);

  // The window and the picture behind it. Every hero loop is cut at 16:9, so
  // the picture is laid out at that shape, just large enough to cover the
  // window — or, in the tall placement, a little larger, so the window can be
  // lowered onto the subject. The lean layer is the container the picture
  // measures itself against, and it bleeds 8 px past the frame on every side
  // so the pointer drift (up to 6 px) never shows an edge. Which placement the
  // three properties take is decided by the stylesheet above.
  const pictureStyle = {
    "--hs-door-ax-wide": wide.x,
    "--hs-door-ay-wide": wide.y,
    "--hs-door-ax-tall": tall.x,
    "--hs-door-ay-tall": tall.y,
    "--hs-door-zoom-tall": tall.zoom,
    width: "calc(max(100cqw, 100cqh * 16 / 9) * var(--hs-door-zoom))",
    height: "calc(max(100cqh, 100cqw * 9 / 16) * var(--hs-door-zoom))",
    insetInlineStart:
      "calc((100cqw - max(100cqw, 100cqh * 16 / 9) * var(--hs-door-zoom)) * var(--hs-door-ax))",
    top: "calc((100cqh - max(100cqh, 100cqw * 9 / 16) * var(--hs-door-zoom)) * var(--hs-door-ay))",
  } as CSSProperties;

  // The mat's own colour under a pointer: the mode's ground, from the one
  // registry, so the tint is the same colour the mode home is painted in.
  const linkStyle = { "--hs-door-mat": meta.ground } as CSSProperties;

  return (
    <Link
      ref={ref}
      href={href(`/${mode}`)}
      prefetch={false}
      aria-label={`${meta.label}. ${meta.tagline}`}
      data-hs-door={mode}
      style={linkStyle}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onFocus={onFocus}
      onBlur={onBlur}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className={`group relative block min-h-hs-tap overflow-hidden rounded-hs-card border border-hs-line bg-hs-surface p-2 shadow-hs-rest transition-[transform,box-shadow,background-color] [transition-duration:var(--hs-dur-base),var(--hs-dur-base),var(--hs-dur-mode)] ease-hs-out hover:-translate-y-1 hover:bg-[var(--hs-door-mat)] hover:shadow-hs-lift focus-visible:hs-focus-ring motion-reduce:hover:translate-y-0 ${className}`}
    >
      <style href="hs-door" precedence="default">
        {DOOR_STYLES}
      </style>

      {/* The mount: the picture's window, 16 px inside the card's 24 px. Its
          name carries the picture across into the mode page's backdrop. */}
      <span
        className="relative block h-full w-full overflow-hidden rounded-hs-photo bg-hs-ground-2"
        style={{ viewTransitionName: `hs-mode-${mode}` }}
      >
        {/* The lean layer: what the pointer drift moves. */}
        <span
          data-hs-lean
          aria-hidden="true"
          className="absolute -inset-2 block will-change-transform"
          style={{ containerType: "size" }}
        >
          {/* The picture itself. Under a pointer it eases 3% closer over the
              slow step — on this span, never on the lean layer, so the drift
              and the hover never share an element. Off under reduced motion. */}
          <span
            className="hs-door-picture absolute block overflow-hidden transition-transform hs-dur-slow ease-hs-out group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
            style={pictureStyle}
          >
            {/* The still, always. It is the loop's own first frame, so the film
                laid over it later starts on the very picture already there. */}
            <ModeMedia mode={mode} playing={false} sizes="(min-width: 768px) 34vw, 100vw" />
            {filmMounted && (
              <span
                className="absolute inset-0 block transition-opacity hs-dur-slow ease-hs-out"
                style={{ opacity: playing ? 1 : 0 }}
                data-hs-film={playing ? "playing" : "leaving"}
              >
                <ModeMedia mode={mode} playing sizes="(min-width: 768px) 34vw, 100vw" />
              </span>
            )}
          </span>
        </span>

        {/* Legibility for the words, and only as high as the words reach:
            about half the card, solid enough at the foot to read cream on. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 block h-[52%]"
          style={{
            background:
              "linear-gradient(to top, color-mix(in srgb, var(--hs-charcoal) 82%, transparent), color-mix(in srgb, var(--hs-charcoal) 42%, transparent) 50%, transparent)",
          }}
        />

        {/* The words: real text, never baked into the picture. The block is
            anchored to the foot of the card and the one-line box under the
            name is always two lines tall, so the icon and the name of all
            three doors sit on one baseline whether a line wraps or not. */}
        <span className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-4 text-hs-cream md:p-5">
          {/* The icon keeps its own mode's colour whatever mode the page wears —
              this page belongs to none of the three. */}
          <ToggleIcon mode={mode} selected size={30} disc={false} />
          <span className="flex flex-col gap-1">
            <span className="hs-display text-[22px] leading-[1.1] font-semibold tracking-[-0.01em] md:text-[24px] lg:text-[26px]">
              {meta.label}
            </span>
            <span
              className="min-h-[2.8em] max-w-[26ch] text-[16px] leading-[1.4] text-hs-cream/85"
              style={{ textWrap: "balance" }}
            >
              {meta.tagline}
            </span>
          </span>
        </span>
      </span>
    </Link>
  );
}

export default Door;
