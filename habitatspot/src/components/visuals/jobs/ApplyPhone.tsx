"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { Check, Lock, MapPin, Phone } from "lucide-react";
import { useMode } from "@/components/mode/ModeProvider";
import { Badge } from "@/components/visuals/svg/Badges";

/**
 * "Apply in 3 taps": a matte CSS phone (rounded slab, no notch, no brand look)
 * showing our own apply flow as real HTML.
 *   tap 1 Apply     -> the job card gives way to a short profile-confirm sheet
 *   tap 2 Send      -> chat opens with an "Application sent" bubble and the masked-contact chip
 *   tap 3 Open chat -> the employer's first reply and the composer appear
 * The three taps auto-play on a loop with a visible ripple; the three dots step
 * manually and stop the loop. The phone bobs on a 5 s cycle and leans up to 6
 * degrees toward the cursor on desktop. Reduced motion: final state, no float.
 */

type Phase = 0 | 1 | 2 | 3;

const SOFT = { type: "spring", stiffness: 260, damping: 28 } as const;
const EASE = [0.22, 1, 0.36, 1] as const;

// Screen designed at 180 x 360 and scaled to fit the 300 px frame: crisp text, sane sizes.
const SCREEN_W = 180;
const SCREEN_H = 360;
const SCALE = 0.8;
const BEZEL = 6;

// Auto-play: hold on a screen, ripple, then advance.
const HOLD: Record<Phase, number> = { 0: 1700, 1: 1700, 2: 1900, 3: 2600 };
const RIPPLE_MS = 520;
// Where each tap lands, in screen coordinates.
const TAP: Record<Exclude<Phase, 3>, { x: number; y: number }> = {
  0: { x: 90, y: 318 },
  1: { x: 90, y: 318 },
  2: { x: 90, y: 318 },
};

/* ------------------------------------------------------------------ pieces */

function Header({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="flex items-center gap-2 px-3.5 pt-3 pb-2">
      <span className="grid size-6 place-items-center rounded-full bg-hs-accent-soft">
        <MapPin size={12} strokeWidth={2.2} className="text-hs-accent" aria-hidden="true" />
      </span>
      <div className="min-w-0 leading-tight">
        <div className="truncate text-[12px] font-semibold text-hs-ink">{title}</div>
        {sub ? <div className="truncate text-[10px] text-hs-muted">{sub}</div> : null}
      </div>
    </div>
  );
}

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
function JobCard() {
  return (
    <div className="flex h-full flex-col">
      <Header title="Jobs near you" sub="Indiranagar, 2 km" />
      <div className="mx-3 mt-1 rounded-[14px] border border-hs-line bg-hs-surface p-3 shadow-[0_1px_2px_rgba(27,26,23,0.05)]">
        <div className="hs-display text-[14px] leading-tight font-semibold text-hs-ink">Barista, morning shift</div>
        <div className="mt-1 truncate text-[11px] text-hs-ink-2">Third Wave Roasters</div>
        <div className="mt-2.5 flex items-baseline gap-1 whitespace-nowrap">
          <span className="hs-tabular text-[15px] font-semibold text-hs-ink">₹18,000</span>
          <span className="text-[10px] text-hs-muted">/ month</span>
        </div>
        <div className="mt-0.5 text-[10px] text-hs-muted">1.2 km away · mornings</div>
        <div className="mt-2.5 origin-left" style={{ transform: "scale(0.9)" }}>
          <Badge kind="premium" />
        </div>
      </div>
      <div className="mx-3 mt-2.5 space-y-1.5" aria-hidden="true">
        <div className="h-2 w-[86%] rounded-full bg-hs-ground-2" />
        <div className="h-2 w-[64%] rounded-full bg-hs-ground-2" />
      </div>
      <div className="mt-auto px-3 pb-3">
        <PrimaryButton label="Apply" />
      </div>
    </div>
  );
}

/** Screen 2: confirm sheet slides over the card. */
function ConfirmSheet() {
  return (
    <div className="flex h-full flex-col">
      <Header title="Apply" sub="Barista, morning shift" />
      <div className="mt-auto rounded-t-[18px] border-t border-hs-line bg-hs-surface px-3.5 pt-3 pb-3 shadow-[0_-8px_24px_-12px_rgba(27,26,23,0.25)]">
        <div className="mx-auto mb-3 h-1 w-8 rounded-full bg-hs-line" aria-hidden="true" />
        <div className="text-[13px] font-semibold text-hs-ink">Send your profile?</div>
        <div className="mt-2.5 flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-full bg-hs-accent-soft text-[11px] font-semibold text-hs-ink">AS</span>
          <div className="leading-tight">
            <div className="text-[12px] font-medium text-hs-ink">Aarav S.</div>
            <div className="text-[10px] text-hs-muted">Barista · 2 yrs · mornings</div>
          </div>
          <span className="ml-auto grid size-5 place-items-center rounded-full bg-hs-accent text-hs-on-accent">
            <Check size={11} strokeWidth={2.6} aria-hidden="true" />
          </span>
        </div>
        <p className="mt-2.5 text-[10px] leading-snug text-hs-muted">The employer sees your profile, not your number.</p>
        <div className="mt-3">
          <PrimaryButton label="Send" />
        </div>
      </div>
    </div>
  );
}

/** Masked-contact chip, chat-bubble size. */
function MiniChip() {
  return (
    <span className="hs-glass inline-flex h-7 items-center gap-1.5 rounded-full pl-2.5 pr-1.5">
      <Phone size={11} strokeWidth={2} className="relative z-[1] text-hs-ink-2" aria-hidden="true" />
      <span className="hs-tabular relative z-[1] text-[11px] font-medium text-hs-ink">+91 98</span>
      <span className="relative z-[1] flex items-center gap-[3px]" style={{ filter: "blur(1px)" }} aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="size-1.5 rounded-full bg-hs-ink-2" style={{ opacity: 0.55 }} />
        ))}
      </span>
      <span className="relative z-[1] grid size-4.5 place-items-center rounded-full bg-hs-accent-soft text-hs-ink">
        <Lock size={9} strokeWidth={2.2} aria-hidden="true" />
      </span>
    </span>
  );
}

/** Screens 3 and 4: chat with the sent bubble, then the open conversation. */
function Chat({ open, reduced }: { open: boolean; reduced: boolean }) {
  const pop = reduced ? { duration: 0 } : SOFT;
  return (
    <div className="flex h-full flex-col">
      <Header title="Third Wave Roasters" sub="Replies within a day" />
      <div className="flex flex-1 flex-col gap-2 px-3 pt-1">
        <motion.div
          className="self-end"
          initial={reduced ? false : { opacity: 0, y: 8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={pop}
        >
          <div className="rounded-[14px] rounded-br-[4px] bg-hs-accent px-3 py-2 text-[11px] leading-snug text-hs-on-accent">Application sent</div>
          <div className="mt-1.5 flex justify-end">
            <MiniChip />
          </div>
          <div className="mt-1 text-right text-[9px] text-hs-muted">Your number stays hidden</div>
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
              <span className="text-[11px] text-hs-muted">Message</span>
              <span className="ml-auto grid size-6 place-items-center rounded-full bg-hs-accent-soft">
                <span className="size-1.5 rounded-full bg-hs-accent" />
              </span>
            </motion.div>
          ) : (
            <motion.div key="open" initial={false} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
              <PrimaryButton label="Open chat" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ phone */

const DOTS = ["Apply", "Send", "Open chat"] as const;

export function ApplyPhone({ demo = true, className = "" }: { demo?: boolean; className?: string }) {
  const { reducedMotion } = useMode();
  const [rawPhase, setPhase] = useState<Phase>(0);
  const [rawAuto, setAuto] = useState(true);
  const [ripple, setRipple] = useState<{ id: number; x: number; y: number } | null>(null);
  const rippleId = useRef(0);
  const tapTimer = useRef<number | null>(null);
  // Reduced motion: final screen, no loop (derived, so it never fights the stored state).
  const phase: Phase = reducedMotion ? 3 : rawPhase;
  const auto = rawAuto && !reducedMotion;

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

  // Auto-play loop.
  useEffect(() => {
    if (!auto) return;
    const t = window.setTimeout(() => {
      if (phase === 3) setPhase(0);
      else tap(phase);
    }, HOLD[phase]);
    return () => window.clearTimeout(t);
  }, [auto, phase, tap]);

  // Lean toward the cursor (desktop only).
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-1, 1], [6, -6]), { stiffness: 120, damping: 18 });
  const ry = useSpring(useTransform(mx, [-1, 1], [-6, 6]), { stiffness: 120, damping: 18 });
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

  const height = 300;
  const width = Math.round(SCREEN_W * SCALE + BEZEL * 2);
  const chatOpen = phase === 3;
  const dotIndex = Math.min(phase, 2);

  const screen = (
    <div className="relative h-full w-full overflow-hidden bg-hs-ground" style={{ borderRadius: 18 }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SCREEN_W, height: SCREEN_H, transform: `scale(${SCALE})` }}>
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
              <JobCard />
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
              <ConfirmSheet />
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
              <Chat open={chatOpen} reduced={reducedMotion} />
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
      className="relative will-change-transform"
      style={{ width, height, rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
      animate={reducedMotion ? undefined : { y: [0, -6, 0] }}
      transition={reducedMotion ? undefined : { duration: 5, repeat: Infinity, ease: "easeInOut" }}
    >
      {/* Matte slab: ground-2 body, charcoal inner bezel, soft shadow. No notch, no buttons. */}
      <div
        className="absolute inset-0"
        style={{
          borderRadius: 28,
          background: "var(--hs-ground-2)",
          boxShadow:
            "inset 0 1px 0 rgba(255,255,255,0.35), 0 1px 2px rgba(27,26,23,0.08), 0 24px 48px -18px rgba(27,26,23,0.35), 0 40px 80px -30px rgba(27,26,23,0.25)",
        }}
      />
      <div className="absolute" style={{ inset: BEZEL, borderRadius: 22, background: "var(--hs-charcoal)", padding: 2 }}>
        {screen}
      </div>
    </motion.div>
  );

  if (!demo) {
    return (
      <div ref={area} className={`relative ${className}`} style={{ perspective: 900 }} onPointerMove={onMove} onPointerLeave={onLeave}>
        {frame}
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-center gap-5 ${className}`}>
      <div ref={area} className="relative px-16 py-4" style={{ perspective: 900 }} onPointerMove={onMove} onPointerLeave={onLeave}>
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
              className="group flex items-center gap-1.5 rounded-full py-1 pr-2 pl-1 outline-none focus-visible:ring-2 focus-visible:ring-hs-accent-2"
            >
              <span className={`size-2 rounded-full transition-colors duration-[var(--hs-dur-base)] ${active ? "bg-hs-accent" : "bg-hs-line group-hover:bg-hs-muted"}`} />
              <span className={`text-[12px] transition-colors duration-[var(--hs-dur-base)] ${active ? "font-medium text-hs-ink" : "text-hs-muted"}`}>{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ApplyPhone;
