import type { Metadata } from "next";
import { notFound } from "next/navigation";

/**
 * The token sheet.
 *
 * Plain English: this page draws every design setting we have — every
 * colour, corner, shadow, size, speed and stacking level — six times over:
 * once for each of the three modes, in both the light and the dark theme.
 * If a setting looks wrong here, it is wrong everywhere on the site.
 *
 * Two rules this page proves, not just states:
 *  - Every setting is reachable from a class name. Nothing below is drawn
 *    with a typed-in colour or size; if a class were missing, its square
 *    would come out blank.
 *  - The four status colours are the same in all three modes. Read the
 *    status row across the three panels: it must not change.
 *
 * It is a workbench, not a page of the site. It is only served while the
 * site is running on a developer's machine, and it is never indexed.
 */

export const metadata: Metadata = {
  title: "Design tokens",
  description: "Every design setting, in three modes, light and dark.",
  robots: { index: false, follow: false },
};

type Mode = "stay" | "buy" | "jobs";

const MODES: readonly { id: Mode; label: string; story: string }[] = [
  { id: "stay", label: "Stay", story: "warm morning light" },
  { id: "buy", label: "Buy", story: "grounded earth" },
  { id: "jobs", label: "Jobs", story: "electric, never dark" },
];

type Swatch = { name: string; box: string; note?: string };

/** Colours that change with the mode. */
const MODE_COLOURS: readonly Swatch[] = [
  { name: "accent", box: "bg-hs-accent" },
  { name: "accent-2", box: "bg-hs-accent-2" },
  { name: "accent-soft", box: "bg-hs-accent-soft" },
  { name: "accent-ink", box: "bg-hs-accent-ink", note: "as text on the ground" },
  { name: "on-accent", box: "bg-hs-on-accent", note: "text on an accent fill" },
  { name: "ground", box: "bg-hs-ground" },
  { name: "ground-2", box: "bg-hs-ground-2" },
  { name: "surface", box: "bg-hs-surface" },
  { name: "ink", box: "bg-hs-ink" },
  { name: "ink-2", box: "bg-hs-ink-2" },
  { name: "muted", box: "bg-hs-muted" },
  { name: "line", box: "bg-hs-line" },
  { name: "map-pin", box: "bg-hs-map-pin" },
  { name: "skeleton", box: "bg-hs-skeleton" },
  { name: "skeleton-hi", box: "bg-hs-skeleton-hi" },
  { name: "sage", box: "bg-hs-sage" },
  { name: "buy-olive", box: "bg-hs-buy-olive" },
  { name: "buy-terracotta", box: "bg-hs-buy-terracotta" },
];

/** Colours that are the same in every mode and every theme. */
const FIXED_COLOURS: readonly Swatch[] = [
  { name: "charcoal", box: "bg-hs-charcoal" },
  { name: "cream", box: "bg-hs-cream" },
  { name: "clay-cream", box: "bg-hs-clay-cream" },
  { name: "spot-eye", box: "bg-hs-spot-eye" },
  { name: "bezel", box: "bg-hs-bezel" },
  { name: "here", box: "bg-hs-here" },
  { name: "map-pin-charcoal", box: "bg-hs-map-pin-charcoal" },
];

const AVATARS: readonly Swatch[] = [
  { name: "cream", box: "bg-hs-avatar-cream" },
  { name: "ivory", box: "bg-hs-avatar-ivory" },
  { name: "stone", box: "bg-hs-avatar-stone" },
  { name: "sage", box: "bg-hs-avatar-sage" },
  { name: "olive", box: "bg-hs-avatar-olive" },
  { name: "terracotta", box: "bg-hs-avatar-terracotta" },
  { name: "cool-grey", box: "bg-hs-avatar-cool-grey" },
  { name: "charcoal", box: "bg-hs-avatar-charcoal" },
];

const STATUSES: readonly { name: string; dot: string; chip: string; ink: string; means: string }[] = [
  { name: "success", dot: "bg-hs-success", chip: "bg-hs-success-soft", ink: "text-hs-success-ink", means: "Live" },
  { name: "warning", dot: "bg-hs-warning", chip: "bg-hs-warning-soft", ink: "text-hs-warning-ink", means: "Under review" },
  { name: "danger", dot: "bg-hs-danger", chip: "bg-hs-danger-soft", ink: "text-hs-danger-ink", means: "Payment failed" },
  { name: "info", dot: "bg-hs-info", chip: "bg-hs-info-soft", ink: "text-hs-info-ink", means: "Never pay a deposit" },
];

const CHARTS: readonly { name: string; bar: string; height: string }[] = [
  { name: "chart-1", bar: "bg-hs-chart-1", height: "h-24" },
  { name: "chart-2", bar: "bg-hs-chart-2", height: "h-16" },
  { name: "chart-3", bar: "bg-hs-chart-3", height: "h-20" },
  { name: "chart-4", bar: "bg-hs-chart-4", height: "h-10" },
  { name: "chart-5", bar: "bg-hs-chart-5", height: "h-14" },
];

const CORNERS: readonly { name: string; box: string; used: string }[] = [
  { name: "sheet 28", box: "rounded-hs-sheet", used: "dialogs, bottom sheets" },
  { name: "card 24", box: "rounded-hs-card", used: "cards, panels, map frame" },
  { name: "photo 16", box: "rounded-hs-photo", used: "picture inside a card" },
  { name: "control 12", box: "rounded-hs-control", used: "buttons, inputs, selects" },
  { name: "bar 6", box: "rounded-hs-bar", used: "skeleton and text bars" },
  { name: "pill", box: "rounded-hs-pill", used: "chips, badges, avatars" },
];

const SHADOWS: readonly { name: string; box: string; used: string }[] = [
  { name: "rest", box: "shadow-hs-rest", used: "a card sitting still" },
  { name: "lift", box: "shadow-hs-lift", used: "the 2px hover" },
  { name: "float", box: "shadow-hs-float", used: "a dialog over the page" },
];

const SPEEDS: readonly { name: string; dur: string }[] = [
  { name: "fast 150", dur: "hs-dur-fast" },
  { name: "base 250", dur: "hs-dur-base" },
  { name: "slow 400", dur: "hs-dur-slow" },
  { name: "mode 600", dur: "hs-dur-mode" },
];

const STACK: readonly { name: string; z: string; offset: string; top: string }[] = [
  { name: "map 10", z: "hs-z-map", offset: "start-0", top: "top-0" },
  { name: "sticky 20", z: "hs-z-sticky", offset: "start-6", top: "top-5" },
  { name: "toggle 30", z: "hs-z-toggle", offset: "start-12", top: "top-10" },
  { name: "sheet 40", z: "hs-z-sheet", offset: "start-18", top: "top-15" },
  { name: "dialog 50", z: "hs-z-dialog", offset: "start-24", top: "top-20" },
  { name: "toast 60", z: "hs-z-toast", offset: "start-30", top: "top-25" },
];

const WIDTHS: readonly { name: string; box: string; used: string }[] = [
  { name: "prose 68ch", box: "w-hs-prose", used: "guides and legal pages" },
  { name: "content 1200", box: "w-hs-content", used: "ordinary page content" },
  { name: "wide 1440", box: "w-hs-wide", used: "results pages and the map" },
];

/** A small heading inside a panel. */
function Row({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-hs-line pt-4">
      <h3 className="hs-display text-[13px] font-semibold tracking-[0.08em] text-hs-muted uppercase">
        {title}
      </h3>
      {hint ? <p className="mt-1 text-[13px] leading-snug text-hs-muted">{hint}</p> : null}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Chip({ name, box, note }: Swatch) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className={`h-11 w-full rounded-hs-bar border border-hs-line ${box}`} />
      <span className="truncate font-mono text-[11px] leading-none text-hs-ink-2">{name}</span>
      {note ? <span className="truncate text-[11px] leading-none text-hs-muted">{note}</span> : null}
    </div>
  );
}

/**
 * One mode in one theme. Everything inside is drawn by a class name, so a
 * blank square means a missing token, not a missing colour.
 */
function Panel({ mode, dark }: { mode: (typeof MODES)[number]; dark: boolean }) {
  return (
    <div
      data-mode={mode.id}
      className={
        dark
          ? "dark overflow-hidden rounded-hs-card border border-hs-line bg-hs-ground"
          : "overflow-hidden rounded-hs-card border border-hs-line bg-hs-ground"
      }
    >
      <header className="flex items-baseline justify-between gap-3 border-b border-hs-line bg-hs-surface px-5 py-4">
        <h2 className="hs-display text-[22px] leading-tight font-semibold text-hs-ink">
          {mode.label}
          <span className="ms-2 text-[13px] font-normal text-hs-muted">{mode.story}</span>
        </h2>
        <span className="rounded-hs-pill bg-hs-ground-2 px-3 py-1 font-mono text-[11px] text-hs-ink-2">
          {dark ? "dark" : "light"}
        </span>
      </header>

      <div className="flex flex-col gap-6 p-5">
        <Row title="Mode colour">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {MODE_COLOURS.map((s) => (
              <Chip key={s.name} {...s} />
            ))}
          </div>
        </Row>

        <Row title="Fixed brand colour" hint="The same in every mode and every theme.">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {FIXED_COLOURS.map((s) => (
              <Chip key={s.name} {...s} />
            ))}
          </div>
        </Row>

        <Row title="Video wash" hint="Laid over hero footage, so it only reads on top of something.">
          <div className="flex h-16 overflow-hidden rounded-hs-photo bg-hs-ink">
            <div className="flex-1 bg-hs-tint-video" />
            <div className="flex-1" />
          </div>
          <p className="mt-1.5 font-mono text-[11px] text-hs-muted">
            bg-hs-tint-video, over bg-hs-ink — washed on the left, bare on the right
          </p>
        </Row>

        <Row title="Avatar tints" hint="Eight, locked. They never follow the mode.">
          <div className="flex flex-wrap gap-2">
            {AVATARS.map((a) => (
              <div key={a.name} className="flex flex-col items-center gap-1">
                <div className={`size-10 rounded-hs-pill border border-hs-line ${a.box}`} />
                <span className="font-mono text-[10px] text-hs-muted">{a.name}</span>
              </div>
            ))}
          </div>
        </Row>

        <Row
          title="Status"
          hint="Identical in all three modes: safety must not change colour when the mode does. Never the mode accent, and never colour on its own — a word comes with it."
        >
          <div className="flex flex-col gap-2">
            {STATUSES.map((s) => (
              <div key={s.name} className="flex items-center gap-3">
                <span className={`size-3 shrink-0 rounded-hs-pill ${s.dot}`} />
                <span
                  className={`inline-flex items-center rounded-hs-pill px-3 py-1 text-[13px] font-medium ${s.chip} ${s.ink}`}
                >
                  {s.means}
                </span>
                <span className="font-mono text-[11px] text-hs-muted">{s.name}</span>
              </div>
            ))}
          </div>
        </Row>

        <Row title="Chart ramp" hint="Five per mode: the accent, through sage, to stone. Not a rainbow.">
          <div className="flex items-end gap-2">
            {CHARTS.map((c) => (
              <div key={c.name} className="flex flex-1 flex-col items-center gap-1.5">
                <div className={`w-full rounded-hs-bar ${c.bar} ${c.height}`} />
                <span className="font-mono text-[10px] text-hs-muted">{c.name.replace("chart-", "")}</span>
              </div>
            ))}
          </div>
        </Row>

        <Row title="Corners" hint="A rounded thing inside a rounded thing always takes the smaller number.">
          {/* The rule itself: a card, the picture inside it, the button inside that. */}
          <div className="rounded-hs-card border border-hs-line bg-hs-surface p-3">
            <div className="rounded-hs-photo bg-hs-ground-2 p-3">
              <div className="rounded-hs-control bg-hs-accent px-3 py-2 text-center text-[12px] font-semibold text-hs-on-accent">
                card 24 › photo 16 › control 12
              </div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {CORNERS.map((c) => (
              <div key={c.name} className="flex flex-col gap-1.5">
                <div className={`h-24 w-full bg-hs-accent-soft ring-1 ring-hs-accent ${c.box}`} />
                <span className="font-mono text-[10px] text-hs-ink-2">{c.name}</span>
                <span className="text-[10px] leading-tight text-hs-muted">{c.used}</span>
              </div>
            ))}
          </div>
        </Row>

        <Row title="Shadows" hint="Three steps, warm — mixed from the brand charcoal, never pure black.">
          <div className="grid grid-cols-3 gap-4 rounded-hs-photo bg-hs-ground-2 p-4">
            {SHADOWS.map((s) => (
              <div key={s.name} className="flex flex-col gap-1.5">
                <div className={`h-20 w-full rounded-hs-card bg-hs-surface ${s.box}`} />
                <span className="font-mono text-[10px] text-hs-ink-2">{s.name}</span>
                <span className="text-[10px] leading-tight text-hs-muted">{s.used}</span>
              </div>
            ))}
          </div>
        </Row>

        <Row title="Focus and touch" hint="Tab to the button to see the ring. The dotted square is the 44px minimum.">
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              className="hs-tap inline-flex items-center rounded-hs-control bg-hs-accent px-5 text-[15px] font-semibold text-hs-on-accent transition-[transform,filter] hs-dur-fast ease-hs-out hover:-translate-y-px hover:brightness-[1.05] focus-visible:hs-focus-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              Focus me
            </button>
            <div className="hs-tap grid place-items-center rounded-hs-control border-2 border-dashed border-hs-line">
              <span className="font-mono text-[10px] text-hs-muted">44</span>
            </div>
          </div>
        </Row>

        <Row title="Spacing and bars" hint="Section rhythm, the page gutter, the header and the phone bottom bar.">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex flex-col items-center gap-1.5">
              <div className="h-hs-section w-8 rounded-hs-bar bg-hs-accent-soft" />
              <span className="font-mono text-[10px] text-hs-muted">section</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <div className="h-16 w-hs-gutter rounded-hs-bar bg-hs-accent-soft" />
              <span className="font-mono text-[10px] text-hs-muted">gutter</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <div className="h-hs-bar-top w-12 rounded-hs-bar bg-hs-ground-2" />
              <span className="font-mono text-[10px] text-hs-muted">bar-top</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <div className="h-hs-bar-bottom w-12 rounded-hs-bar bg-hs-ground-2" />
              <span className="font-mono text-[10px] text-hs-muted">bar-bottom</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <div className="h-hs-bar-bottom-total w-12 rounded-hs-bar bg-hs-skeleton" />
              <span className="font-mono text-[10px] text-hs-muted">+ safe area</span>
            </div>
          </div>
          <div className="mt-4 p-hs-gutter rounded-hs-card bg-hs-ground-2 text-[12px] text-hs-ink-2">
            This box is padded with the page gutter, so it grows on a wider screen.
          </div>
        </Row>

        <Row
          title="Content widths"
          hint="Three, and nothing in between. Drawn at true size, so scroll sideways to reach the end of the longer two."
        >
          <div className="overflow-x-auto pb-2">
            <div className="flex w-hs-wide flex-col gap-3">
              {WIDTHS.map((w) => (
                <div key={w.name} className="flex flex-col gap-1">
                  <span className="font-mono text-[10px] text-hs-muted">
                    {w.name} — {w.used}
                  </span>
                  <div className={`h-2.5 rounded-hs-pill bg-hs-accent ${w.box}`} />
                </div>
              ))}
            </div>
          </div>
        </Row>

        <Row title="Stacking order" hint="Fixed once, so the map, the bars, the sheets and the toasts never fight.">
          <div className="relative h-36">
            {STACK.map((s) => (
              <span
                key={s.name}
                className={`absolute inline-flex items-center rounded-hs-control border border-hs-line bg-hs-surface px-3 py-2 font-mono text-[10px] whitespace-nowrap text-hs-ink-2 shadow-hs-rest ${s.z} ${s.offset} ${s.top}`}
              >
                {s.name}
              </span>
            ))}
          </div>
        </Row>

        <Row title="Speeds and easing" hint="Hover the row. Each bar moves at one of the four speeds.">
          <div className="group flex flex-col gap-2">
            {SPEEDS.map((s) => (
              <div key={s.name} className="flex items-center gap-3">
                <div className="h-2.5 flex-1 overflow-hidden rounded-hs-pill bg-hs-ground-2">
                  <div
                    className={`h-full w-1/4 rounded-hs-pill bg-hs-accent transition-transform ease-hs-out group-hover:translate-x-[300%] motion-reduce:transition-none ${s.dur}`}
                  />
                </div>
                <span className="w-20 shrink-0 font-mono text-[10px] text-hs-muted">{s.name}</span>
              </div>
            ))}
            <div className="flex items-center gap-3">
              <div className="h-2.5 flex-1 overflow-hidden rounded-hs-pill bg-hs-ground-2">
                <div className="h-full w-1/4 rounded-hs-pill bg-hs-accent-2 transition-transform hs-dur-slow ease-hs-spring group-hover:translate-x-[300%] motion-reduce:transition-none" />
              </div>
              <span className="w-20 shrink-0 font-mono text-[10px] text-hs-muted">spring</span>
            </div>
          </div>
        </Row>

        <Row title="Glass" hint="Floating controls only — the mode toggle and the masked contact chip. Never content.">
          <div className="relative flex h-20 items-center justify-center overflow-hidden rounded-hs-photo bg-hs-accent">
            <span className="hs-glass hs-glass--toggle rounded-hs-pill px-4 py-2 text-[13px] font-medium text-hs-ink">
              Stay · Buy · Jobs
            </span>
          </div>
        </Row>
      </div>
    </div>
  );
}

export default function TokensPage() {
  // A workbench, not a page of the site. It exists only while the site is
  // running on a developer's machine.
  if (process.env.VERCEL_ENV === "production") notFound();

  return (
    <main className="mx-auto max-w-hs-wide px-hs-gutter py-hs-section">
      <header className="max-w-hs-prose">
        <p className="font-mono text-[12px] tracking-[0.08em] text-hs-muted uppercase">
          Development only
        </p>
        <h1 className="hs-display mt-2 text-[40px] leading-[1.02] font-bold text-hs-ink md:text-[56px]">
          The token sheet
        </h1>
        <p className="mt-4 text-[18px] leading-relaxed text-hs-ink-2">
          Every design setting the site has, drawn six times: the three modes, each in the light and
          the dark theme. Nothing here is coloured or sized by hand — each square asks for a setting
          by name, so a blank square means a missing setting rather than a missing colour.
        </p>
        <ul className="mt-4 flex flex-col gap-1.5 text-[15px] text-hs-muted">
          <li>
            Read the <strong className="font-semibold text-hs-ink-2">status</strong> row across the
            three modes: those four colours must not change.
          </li>
          <li>
            Read the <strong className="font-semibold text-hs-ink-2">corners</strong> block downwards:
            each one must be smaller than the one above it.
          </li>
          <li>
            Tab into a panel: the <strong className="font-semibold text-hs-ink-2">focus ring</strong>{" "}
            must look the same in all six.
          </li>
        </ul>
      </header>

      <div className="mt-hs-section flex flex-col gap-hs-section">
        {MODES.map((mode) => (
          <div key={mode.id} className="grid gap-6 lg:grid-cols-2">
            <Panel mode={mode} dark={false} />
            <Panel mode={mode} dark />
          </div>
        ))}
      </div>
    </main>
  );
}
