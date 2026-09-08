/**
 * The mode shell — the frame every Stay, Buy and Jobs page sits inside.
 *
 * Plain English: this is the part of the screen that does not change when you
 * move between pages in one mode. Ticket HS-017 fills it in with the header,
 * the footer and the docked liquid-glass toggle, and adds the backdrop
 * crossfade when the mode changes. Until then it is the page frame only: the
 * wide content width, the page gutter and the section rhythm, all from tokens.
 */
/**
 * Everything under this shell is allowed to take a moment before it appears.
 *
 * Plain English: two things stop the framework preparing a mode page ahead of
 * time. The mode provider in the root layout reads the address itself, and the
 * mode guard one folder down answers "page not found" for anything that is not
 * stay, buy or jobs — which is exactly what it is meant to do, but it looks like
 * a failure to the framework's dry run. This line says: do not dry-run this part
 * of the site. `/stay`, `/buy` and `/jobs` themselves are still built ahead of
 * time. Ticket HS-017 moves the provider's read down to the one small part of
 * the page that needs it; after that only the guard's half is left.
 */
export const instant = false;

export default function ModeGroupLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto w-full max-w-hs-wide flex-1 px-hs-gutter py-hs-section">{children}</main>
  );
}
