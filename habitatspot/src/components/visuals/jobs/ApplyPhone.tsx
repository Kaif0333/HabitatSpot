"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Check, MapPin } from "lucide-react";
import { useMode } from "@/components/mode/ModeProvider";
import { Badge } from "@/components/visuals/svg/Badges";
import { MaskedContactChip } from "@/components/visuals/brand/MaskedContactChip";

gsap.registerPlugin(ScrollTrigger);

/**
 * "Apply in 3 taps": a matte CSS phone (rounded slab, no notch, no brand look)
 * showing our own apply flow as real HTML.
 *   tap 1 Apply     -> the job card gives way to a short profile-confirm sheet
 *   tap 2 Send      -> chat opens with an "Application sent" bubble and the masked-contact chip
 *   tap 3 Open chat -> the employer's first reply and the composer appear
 * In the gallery the three steps auto-play on a loop with a visible ripple. On
 * the page (`once`) the same story starts when the phone first comes into view,
 * plays through once and rests on the open chat — nothing is pinned and nothing
 * follows the scroll bar. The three dots step by hand and stop the loop, and
 * the in-phone buttons advance it too. The scroll-pinned page mode still exists
 * for anyone who passes `demo={false}`, but no page uses it.
 * Each step also leans the phone 3 degrees, on top of a pointer lean of up to 6
 * degrees on desktop. Reduced motion: step 2, no float, dots still work.
 */

type Phase = 0 | 1 | 2 | 3;

const SOFT = { type: "spring", stiffness: 260, damping: 28 } as const;
const EASE = [0.22, 1, 0.36, 1] as const;

// The screen is designed at a true 9:16 (198 x 352) and scaled to whatever
// height the section gives the phone, so the frame's visible screen is exactly
// SCREEN_W x SCREEN_H at that scale and nothing is clipped.
const SCREEN_W = 198;
const SCREEN_H = 352;
const BEZEL = 8; // cool-grey frame around the screen
const PAD = 2; // charcoal bezel inside it
const INSET = BEZEL + PAD;
const FALLBACK_H = 520; // used for the first paint, before the box is measured

// Tilt: 3 degrees of change per step, added to the pointer lean.
const STEP_TILT = 3;

// Auto-play (gallery only): hold on a screen, ripple, then advance.
const HOLD: Record<Phase, number> = { 0: 1700, 1: 1700, 2: 1900, 3: 2600 };
const RIPPLE_MS = 520;
// Where each tap lands, in screen coordinates: the primary button, bottom centre.
const TAP: Record<Exclude<Phase, 3>, { x: number; y: number }> = {
  0: { x: SCREEN_W / 2, y: SCREEN_H - 30 },
  1: { x: SCREEN_W / 2, y: SCREEN_H - 30 },
  2: { x: SCREEN_W / 2, y: SCREEN_H - 30 },
};

/* ------------------------------------------------------------------ pieces */

/* Every small line inside the phone is drawn in the second ink rather than the
   muted grey: at nine to twelve pixels the muted grey on the surface colour sits
   just under the 4.5:1 contrast the accessibility audit asks for, and these are
   real words on the page, not artwork. */
function Header({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="flex items-center gap-2 px-3.5 pt-3 pb-2">
      <span className="grid size-6 place-items-center rounded-full bg-hs-accent-soft">
        <MapPin size={12} strokeWidth={2.2} className="text-hs-accent" aria-hidden="true" />
      </span>
      <div className="min-w-0 leading-tight">
        <div className="truncate text-[12px] font-semibold text-hs-ink">{title}</div>
        {sub ? <div className="truncate text-[10px] text-hs-ink-2">{sub}</div> : null}
      </div>
    </div>
  );
}

/** The in-phone primary button. It really advances the flow, so it is a real stop for the keyboard. */
function PrimaryButton({ label, onClick }: { label: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-9 w-full rounded-full bg-hs-accent text-[12px] font-semibold text-hs-on-accent outline-none transition-[transform,box-shadow,filter] duration-[var(--hs-dur-fast)] ease-[var(--hs-ease-out)] hover:-translate-y-px hover:shadow-[0_6px_16px_-8px_rgba(27,26,23,0.35)] hover:brightness-[1.05] motion-reduce:hover:translate-y-0 active:translate-y-0 focus-visible:ring-2 focus-visible:ring-hs-accent-2 focus-visible:ring-offset-1"
    >
      {label}
    </button>
  );
}

/** Screen 1: the job card. */
function JobCard({ onStep }: { onStep: () => void }) {
  return (
    <div className="flex h-full flex-col bg-hs-ground">
      <Header title="Jobs near you" sub="Indiranagar, 2 km" />
      <div className="mx-3 mt-1 rounded-[14px] border border-hs-line bg-hs-surface p-3 shadow-[0_1px_2px_rgba(27,26,23,0.05)]">
        <div className="hs-display text-[14px] leading-tight font-semibold text-hs-ink">Barista, morning shift</div>
        <div className="mt-1 truncate text-[11px] text-hs-ink-2">Third Wave Roasters</div>
        <div className="mt-2.5 flex items-baseline gap-1 whitespace-nowrap">
          <span className="hs-tabular text-[15px] font-semibold text-hs-ink">₹18,000</span>
          <span className="text-[10px] text-hs-ink-2">/ month</span>
        </div>
        <div className="mt-0.5 text-[10px] text-hs-ink-2">1.2 km away · mornings</div>
        <div className="mt-2.5 origin-left" style={{ transform: "scale(0.9)" }}>
          <Badge kind="premium" />
        </div>
      </div>
      <div className="mx-3 mt-2.5 space-y-1.5" aria-hidden="true">
        <div className="h-2 w-[86%] rounded-[var(--hs-radius-bar)] bg-hs-ground-2" />
        <div className="h-2 w-[64%] rounded-[var(--hs-radius-bar)] bg-hs-ground-2" />
      </div>
      <div className="mt-auto px-3 pb-3">
        <PrimaryButton label="Apply" onClick={onStep} />
      </div>
    </div>
  );
}

/** Screen 2: confirm sheet slides over the card. */
function ConfirmSheet({ onStep }: { onStep: () => void }) {
  return (
    <div className="flex h-full flex-col bg-hs-ground">
      <Header title="Apply" sub="Barista, morning shift" />
      <div className="mt-auto rounded-t-[18px] border-t border-hs-line bg-hs-surface px-3.5 pt-3 pb-3 shadow-[0_-8px_24px_-12px_rgba(27,26,23,0.25)]">
        <div className="mx-auto mb-3 h-1 w-8 rounded-full bg-hs-line" aria-hidden="true" />
        <div className="text-[13px] font-semibold text-hs-ink">Send your profile?</div>
        <div className="mt-2.5 flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-full bg-hs-accent-soft text-[11px] font-semibold text-hs-ink">AS</span>
          <div className="leading-tight">
            <div className="text-[12px] font-medium text-hs-ink">Aarav S.</div>
            <div className="text-[10px] text-hs-ink-2">Barista · 2 yrs · mornings</div>
          </div>
          <span className="ml-auto grid size-5 place-items-center rounded-full bg-hs-accent text-hs-on-accent">
            <Check size={11} strokeWidth={2.6} aria-hidden="true" />
          </span>
        </div>
        <p className="mt-2.5 text-[10px] leading-snug text-hs-ink-2">The employer sees your profile, not your number.</p>
        <div className="mt-3">
          <PrimaryButton label="Send" onClick={onStep} />
        </div>
      </div>
    </div>
  );
}

/** Screens 3 and 4: chat with the sent bubble, then the open conversation. */
function Chat({ open, reduced, onStep }: { open: boolean; reduced: boolean; onStep: () => void }) {
  const pop = reduced ? { duration: 0 } : SOFT;
  return (
    <div className="flex h-full flex-col bg-hs-ground">
      <Header title="Third Wave Roasters" sub="Replies within a day" />
      <div className="flex flex-1 flex-col gap-2 px-3 pt-1">
        <motion.div
          className="self-end"
          initial={reduced ? false : { opacity: 0, y: 8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={pop}
        >
          <div className="rounded-[14px] rounded-br-[4px] bg-hs-accent px-3 py-2 text-[11px] leading-snug text-hs-on-accent">Application sent</div>
          {/* The masked chip has one source: the shared component at its
              chat-bubble size. Glass belongs to it and to the mode toggle. */}
          <div className="mt-1.5 flex justify-end">
            <MaskedContactChip size="sm" />
          </div>
          <div className="mt-1 text-end text-[9px] text-hs-ink-2">Your number stays hidden</div>
        </motion.div>

        {open && (
          <motion.div
            className="self-start"
            initial={reduced ? false : { opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ ...pop, delay: reduced ? 0 : 0.25 }}
          >
            <div className="rounded-[14px] rounded-bl-[4px] border border-hs-line bg-hs-surface px-3 py-2 text-[11px] leading-snug text-hs-ink">
              Hi Aarav, can you start Monday at 7?
            </div>
          </motion.div>
        )}
      </div>

      <div className="px-3 pb-3">
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <motion.div
              key="composer"
              className="flex h-9 items-center gap-2 rounded-full border border-hs-line bg-hs-surface pl-3.5 pr-1.5"
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={reduced ? { duration: 0 } : { duration: 0.25, ease: EASE }}
            >
              <span className="text-[11px] text-hs-ink-2">Message</span>
              <span className="ml-auto grid size-6 place-items-center rounded-full bg-hs-accent-soft">
                <span className="size-1.5 rounded-full bg-hs-accent" />
              </span>
            </motion.div>
          ) : (
            <motion.div key="open" initial={false} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
              <PrimaryButton label="Open chat" onClick={onStep} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ phone */

const DOTS = ["Apply", "Send", "Open chat"] as const;

export type ApplyPhoneProps = {
  demo?: boolean;
  className?: string;
  /**
   * Phone height. Defaults to 60vh under md and clamp(420px, 70vh, 760px) above
   * it; a section can pass its own (a number in px, or any CSS length).
   */
  height?: number | string;
  /** The section to pin on the page. Defaults to the component's own root. */
  pinTarget?: HTMLElement | null;
  /**
   * Play the story through once, starting when the phone first comes into
   * view, and rest on the open chat. For the page: a reader who stops with the
   * phone mid-screen sees the whole story exactly once and is never looped.
   */
  once?: boolean;
};

export function ApplyPhone({ demo = true, className = "", height, pinTarget, once = false }: ApplyPhoneProps) {
  const { reducedMotion } = useMode();
  // Reduced motion opens on step 2 (the one-tap apply sheet) and the dots still
  // work from there, so aria-selected always tells the truth.
  const [phase, setPhase] = useState<Phase>(() => (reducedMotion ? 1 : 0));
  const [autoOn, setAuto] = useState(true);
  // With `once`, the clock waits until the phone is really on the screen.
  const [seen, setSeen] = useState(!once);
  const [ripple, setRipple] = useState<{ id: number; x: number; y: number } | null>(null);
  const rippleId = useRef(0);
  const tapTimer = useRef<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  // The timed loop is the gallery's fallback only; the page is scroll-driven.
  const auto = autoOn && demo && seen && !reducedMotion;

  // `once`: start the clock when half the phone has come into view, and only then.
  useEffect(() => {
    if (!once || seen) return;
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setSeen(true);
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [once, seen]);

  // A tap = ripple, then the screen changes after the ripple has mostly bloomed.
  const tap = useCallback((from: Phase) => {
    if (from === 3) return;
    const at = TAP[from];
    setRipple({ id: ++rippleId.current, x: at.x, y: at.y });
    if (tapTimer.current) window.clearTimeout(tapTimer.current);
    tapTimer.current = window.setTimeout(() => {
      tapTimer.current = null;
      setPhase((from + 1) as Phase);
    }, 220);
  }, []);

  // A pending tap must never land after a manual step or after unmount.
  const cancelTap = useCallback(() => {
    if (tapTimer.current) window.clearTimeout(tapTimer.current);
    tapTimer.current = null;
  }, []);
  useEffect(() => cancelTap, [cancelTap]);

  // The in-phone buttons: they drive the same step the ripple does, and they
  // stop the loop, exactly like the dots.
  const step = useCallback(() => {
    cancelTap();
    setAuto(false);
    if (phase === 3) return;
    const at = TAP[phase];
    setRipple({ id: ++rippleId.current, x: at.x, y: at.y });
    setPhase((phase + 1) as Phase);
  }, [cancelTap, phase]);

  // Auto-play: the gallery loops for ever; the page (`once`) plays through and rests.
  useEffect(() => {
    if (!auto) return;
    if (phase === 3 && once) return;
    const t = window.setTimeout(() => {
      if (phase === 3) setPhase(0);
      else tap(phase);
    }, HOLD[phase]);
    return () => window.clearTimeout(t);
  }, [auto, once, phase, tap]);

  // On the page: pin the section and step the screens by scroll progress.
  useGSAP(
    () => {
      if (demo || reducedMotion) return;
      const el = pinTarget ?? root.current;
      if (!el) return;
      const st = ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "+=180%",
        pin: el,
        anticipatePin: 1,
        onUpdate: (self) => {
          const p = self.progress;
          const next: Phase = p < 0.28 ? 0 : p < 0.55 ? 1 : p < 0.8 ? 2 : 3;
          setPhase((prev) => (prev === next ? prev : next));
        },
      });
      return () => st.kill();
    },
    { dependencies: [demo, reducedMotion, pinTarget] },
  );

  // Lean toward the cursor (desktop only), plus 3 degrees per step.
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-1, 1], [6, -6]), { stiffness: 120, damping: 18 });
  const ryPointer = useSpring(useTransform(mx, [-1, 1], [-6, 6]), { stiffness: 120, damping: 18 });
  const stepTilt = useSpring(0, { stiffness: 120, damping: 18 });
  const ry = useTransform([ryPointer, stepTilt], (v: number[]) => v[0] + v[1]);
  useEffect(() => {
    stepTilt.set(reducedMotion ? 0 : (phase - 1.5) * STEP_TILT);
  }, [phase, reducedMotion, stepTilt]);

  const area = useRef<HTMLDivElement>(null);
  const onMove = (e: React.PointerEvent) => {
    if (reducedMotion || e.pointerType !== "mouse" || !area.current) return;
    const r = area.current.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width - 0.5) * 2);
    my.set(((e.clientY - r.top) / r.height - 0.5) * 2);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  // The frame takes its height from CSS (or the section) and the screen scale is
  // measured from it, so the visible screen is always a true 9:16.
  const frameRef = useRef<HTMLDivElement>(null);
  const [frameH, setFrameH] = useState(FALLBACK_H);
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    // offsetHeight, not the bounding rect: the frame is tilted, and the layout
    // height is what the screen scale has to follow.
    const measure = () => setFrameH(el.offsetHeight);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = Math.max(0.4, (frameH - 2 * INSET) / SCREEN_H);
  const frameW = SCREEN_W * scale + 2 * INSET;

  const chatOpen = phase === 3;
  const dotIndex = Math.min(phase, 2);

  const screen = (
    // The empty-state background the card asks for. Every screen paints its own
    // ground over it, so the gradient is only ever seen with no screen mounted.
    <div
      className="relative h-full w-full overflow-hidden"
      style={{ borderRadius: 18, background: "linear-gradient(180deg, var(--hs-ground), var(--hs-accent))" }}
    >
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SCREEN_W, height: SCREEN_H, transform: `scale(${scale})` }}>
        {/* Base screens crossfade / slide; the sheet rises over the card. */}
        <AnimatePresence initial={false} mode="popLayout">
          {phase === 0 && (
            <motion.div
              key="card"
              className="absolute inset-0"
              initial={reducedMotion ? false : { opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24, transition: { duration: 0.18, ease: EASE } }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.32, ease: EASE }}
            >
              <JobCard onStep={step} />
            </motion.div>
          )}
          {phase === 1 && (
            <motion.div
              key="sheet"
              className="absolute inset-0"
              initial={reducedMotion ? false : { opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10, transition: { duration: 0.18, ease: EASE } }}
              transition={reducedMotion ? { duration: 0 } : SOFT}
            >
              <ConfirmSheet onStep={step} />
            </motion.div>
          )}
          {phase >= 2 && (
            <motion.div
              key="chat"
              className="absolute inset-0"
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.18, ease: EASE } }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.3, ease: EASE }}
            >
              <Chat open={chatOpen} reduced={reducedMotion} onStep={step} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tap ripple: one ring blooming from the button. */}
        <AnimatePresence>
          {ripple && !reducedMotion && (
            <motion.span
              key={ripple.id}
              aria-hidden="true"
              className="pointer-events-none absolute size-8 rounded-full"
              style={{ left: ripple.x - 16, top: ripple.y - 16, background: "var(--hs-accent-2)", mixBlendMode: "multiply" }}
              initial={{ scale: 0.4, opacity: 0.45 }}
              animate={{ scale: 3.2, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: RIPPLE_MS / 1000, ease: EASE }}
              onAnimationComplete={() => setRipple((r) => (r?.id === ripple.id ? null : r))}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );

  const frame = (
    <motion.div
      ref={frameRef}
      className={`relative will-change-transform ${height === undefined ? "h-[60vh] md:h-[clamp(420px,70vh,760px)]" : ""}`}
      style={{ width: frameW, height, rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
      animate={reducedMotion ? undefined : { y: [0, -6, 0] }}
      transition={reducedMotion ? undefined : { duration: 5, repeat: Infinity, ease: "easeInOut" }}
    >
      {/* Matte slab: cool-grey body, bezel-dark inner frame, soft shadow. No notch, no buttons. */}
      <div
        className="absolute inset-0"
        style={{
          borderRadius: 28,
          background: "var(--hs-ground-2)",
          boxShadow:
            "inset 0 1px 0 rgba(255,255,255,0.35), 0 1px 2px rgba(27,26,23,0.08), 0 24px 48px -18px rgba(27,26,23,0.35), 0 40px 80px -30px rgba(27,26,23,0.25)",
        }}
      />
      <div className="absolute" style={{ inset: BEZEL, borderRadius: 22, background: "var(--hs-bezel)", padding: PAD }}>
        {screen}
      </div>
    </motion.div>
  );

  if (!demo) {
    return (
      <div ref={root} className={`relative ${className}`} style={{ perspective: 900 }}>
        <div ref={area} className="relative flex justify-center" onPointerMove={onMove} onPointerLeave={onLeave}>
          {frame}
        </div>
      </div>
    );
  }

  return (
    <div ref={root} className={`flex flex-col items-center gap-5 ${className}`}>
      {/* The side padding is room for the pointer lean; a phone column has none to spare. */}
      <div ref={area} className="relative px-4 py-4 sm:px-16" style={{ perspective: 900 }} onPointerMove={onMove} onPointerLeave={onLeave}>
        {frame}
      </div>

      <div className="flex items-center gap-3" role="tablist" aria-label="Apply steps">
        {DOTS.map((label, i) => {
          const active = dotIndex === i;
          return (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`Step ${i + 1}: ${label}`}
              onClick={() => {
                cancelTap();
                setAuto(false);
                setRipple(null);
                setPhase(i === 2 ? 3 : (i as Phase));
              }}
              className="group flex min-h-hs-tap items-center gap-1.5 rounded-full py-1 pe-2 ps-1 outline-none focus-visible:ring-2 focus-visible:ring-hs-accent-2"
            >
              <span className={`size-2 rounded-full transition-colors duration-[var(--hs-dur-base)] ${active ? "bg-hs-accent" : "bg-hs-line group-hover:bg-hs-muted"}`} />
              <span className={`text-[12px] transition-colors duration-[var(--hs-dur-base)] ${active ? "font-medium text-hs-ink" : "text-hs-ink-2"}`}>{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ApplyPhone;
