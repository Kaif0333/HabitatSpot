import { SiteShell } from "@/components/layout/SiteShell";

/**
 * The mode shell — the frame every Stay, Buy and Jobs page sits inside.
 *
 * Plain English: this is the part of the screen that does not change when you
 * move between pages in one mode — the header with the liquid-glass mode
 * toggle docked into it, the wash of the mode's own colour behind the page,
 * and the footer. Move from `/stay` to `/stay/search` and none of it is built
 * again; move from `/stay` to `/buy` and the colour temperature crossfades
 * while everything stays exactly where it is.
 *
 * Mode pages are the wide ones: results, maps and photo grids need the room.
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
 * time.
 */
export const instant = false;

export default function ModeGroupLayout({ children }: LayoutProps<"/">) {
  return <SiteShell width="wide">{children}</SiteShell>;
}
