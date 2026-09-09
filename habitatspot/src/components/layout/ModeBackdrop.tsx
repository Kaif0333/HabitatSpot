/**
 * The mode backdrop — the wash of colour behind every page.
 *
 * Plain English: each mode has its own temperature. Stay is warm, Buy is
 * earthy, Jobs is bright and cool. Rather than repainting every card when the
 * mode changes, the whole page sits on one very faint wash of the mode's own
 * colour, strongest along the top edge and gone by a third of the way down.
 * When somebody switches mode the wash changes colour over the mode duration
 * (`--hs-dur-mode`), and because it is fixed behind the page and nothing on
 * the page moves, the whole screen changes temperature without a single thing
 * jumping.
 *
 * Two details worth knowing:
 *
 *  · The shape of the wash is a mask, not a gradient of colour. A gradient
 *    cannot fade from one gradient to another, so it would snap between modes;
 *    a flat colour behind a fixed mask can. That is what makes this a real
 *    crossfade rather than a switch.
 *  · It sits behind everything (`z-index: -1`), catches no taps, and is hidden
 *    from screen readers. It is decoration in the honest sense: remove it and
 *    every word on the page is still there.
 *
 * The tiny stylesheet is written here rather than in `globals.css` because it
 * belongs to this one piece of furniture, and React hoists it into the head
 * once per page however many times this component is rendered.
 */
const BACKDROP_STYLES = `
.hs-mode-backdrop {
  position: fixed;
  inset: 0;
  /* Behind everything on the page, but still in front of the page's own
     ground colour. A negative value here is the whole point, so it is not a
     stacking token. */
  z-index: -1;
  pointer-events: none;
}
.hs-mode-backdrop::after {
  content: "";
  position: absolute;
  inset: 0;
  background-color: var(--hs-accent-2);
  opacity: 0.07;
  /* Strong along the top edge, gone by a third of the way down. */
  -webkit-mask-image: radial-gradient(150% 62% at 50% 0%, black 0%, transparent 72%);
  mask-image: radial-gradient(150% 62% at 50% 0%, black 0%, transparent 72%);
  /* The crossfade. The site-wide rule only reaches real elements, so this
     drawn layer states its own — with the same token, so there is still only
     one speed to change. */
  transition-property: background-color;
  transition-duration: var(--hs-dur-mode);
  transition-timing-function: var(--hs-ease-out);
}
@media (prefers-reduced-motion: reduce) {
  /* Asked for calm: the colour simply changes, with no fade at all. */
  .hs-mode-backdrop::after { transition-property: none; }
}
`;

export function ModeBackdrop() {
  return (
    <>
      <style href="hs-mode-backdrop" precedence="default">
        {BACKDROP_STYLES}
      </style>
      <div className="hs-mode-backdrop" aria-hidden="true" />
    </>
  );
}

export default ModeBackdrop;
