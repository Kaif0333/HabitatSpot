import type { Metadata } from "next";
import { notFound } from "next/navigation";
import MotionSpecimens from "./MotionSpecimens";

/**
 * The motion sheet.
 *
 * Plain English: this page shows every movement the site is allowed to make -
 * seven of them, and no more - twice over. On the left, the way it normally
 * plays. On the right, the calmer version anyone gets who has asked their
 * device to reduce motion. Between them they are the whole vocabulary: if a
 * screen wants something that is not on this page, either the movement is
 * wrong for us or it belongs here first.
 *
 * Three rules this page proves rather than states:
 *  - Every speed and curve comes from the stylesheet. The strip at the top
 *    reads them live; change a token and the numbers here change with it.
 *  - The reduced-motion version is designed, not switched off. Nothing is
 *    missing from the right-hand column; it is simply calm.
 *  - Nothing leaks. Remove the scroll section while it is halfway through and
 *    the count of live scroll triggers falls back to zero.
 *
 * It is a workbench, not a page of the site. It is only served while the site
 * is running on a developer's machine, and it is never indexed.
 */

export const metadata: Metadata = {
  title: "Motion",
  description: "Every named movement, in its normal and its designed still form.",
  robots: { index: false, follow: false },
};

export default function MotionPage() {
  // Never reachable on the live site.
  if (process.env.VERCEL_ENV === "production") notFound();
  return <MotionSpecimens />;
}
