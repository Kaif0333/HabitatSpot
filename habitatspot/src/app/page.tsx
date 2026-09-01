import Link from "next/link";

export default function Home() {
  return (
    <main className="flex-1 grid place-items-center p-8">
      <div className="max-w-xl text-center">
        <p className="text-xs uppercase tracking-[0.12em] text-hs-muted mb-3">Build stage 4 of 4</p>
        <h1 className="hs-display text-5xl font-bold leading-[1.02] mb-4">HabitatSpot</h1>
        <p className="text-hs-ink-2 mb-8">
          The pages arrive in later stages. Right now the code-built visuals are ready for review.
        </p>
        <Link href="/gallery" className="inline-flex items-center rounded-full bg-hs-accent px-7 py-3.5 text-[19px] font-bold text-hs-on-accent transition-[transform,box-shadow,filter] duration-[var(--hs-dur-fast)] ease-[var(--hs-ease-out)] hover:-translate-y-px hover:shadow-[0_6px_16px_-8px_rgba(27,26,23,0.35)] hover:brightness-[1.05] motion-reduce:hover:translate-y-0 active:translate-y-0">
          Open the visual gallery
        </Link>
      </div>
    </main>
  );
}
