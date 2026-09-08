import Link from "next/link";
import { href } from "@/lib/href";
import { MODES, MODE_REGISTRY } from "@/features/mode-registry";

/**
 * The front door.
 *
 * Plain English: this is the interim version. Ticket HS-019 replaces it with
 * the real chooser — three tall panels showing each mode's own hero loop, the
 * zero-brokerage promise strip and the view transition into whichever one you
 * pick. Until then it is a plain door: the three modes. The review workbench
 * (/gallery and friends) is reached by its address on preview builds only and
 * is not part of the live site, so nothing on the front door points at it.
 *
 * Every link on this page is written through `href()`, which is the one place
 * an internal address is built anywhere on the site.
 */
export default function ChooserPage() {
  return (
    <main className="mx-auto grid w-full max-w-hs-content flex-1 place-items-center px-hs-gutter py-hs-section">
      <div className="flex w-full max-w-xl flex-col items-center gap-8 text-center">
        <div className="flex flex-col gap-4">
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-hs-muted">One account, three modes</p>
          <h1 className="hs-display text-5xl font-bold leading-[1.02]">HabitatSpot</h1>
          <p className="text-lg leading-relaxed text-hs-ink-2">
            A room, a piece of land or a job — straight from the person who owns it. No brokerage, and no money
            between two people through us.
          </p>
        </div>

        <nav aria-label="Choose what you are here for" className="grid w-full gap-3 sm:grid-cols-3">
          {MODES.map((mode) => {
            const entry = MODE_REGISTRY[mode];
            return (
              <Link
                key={mode}
                href={href(`/${mode}`)}
                className="hs-tap flex flex-col items-start gap-1 rounded-hs-card border border-hs-line bg-hs-surface px-5 py-4 text-start shadow-hs-rest transition-[transform,box-shadow] hs-dur-base ease-hs-out hover:-translate-y-0.5 hover:shadow-hs-lift focus-visible:hs-focus-ring motion-reduce:hover:translate-y-0"
              >
                <span className="hs-display text-lg font-semibold leading-tight">{entry.short}</span>
                <span className="text-sm leading-snug text-hs-ink-2">{entry.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </main>
  );
}
