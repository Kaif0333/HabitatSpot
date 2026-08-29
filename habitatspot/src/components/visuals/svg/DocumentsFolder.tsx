/**
 * "Documents the owner declares" folder: layered SVG (back sheet, two peeking
 * sheet edges, front cover, three raised blank tabs) with soft gradients for
 * the clay top-light. No text inside; a small accent-2 "owner-declared" dot
 * sits lower-right. Hover/focus lifts the top tab by 2 px.
 */

const FOLDER_STYLES = `
.hs-folder{display:inline-block;background:none;border:0;padding:0;border-radius:24px;cursor:pointer;color:inherit}
.hs-folder svg{filter:drop-shadow(0 2px 2px rgba(27,26,23,0.08)) drop-shadow(0 12px 22px rgba(27,26,23,0.16));display:block}
.hs-folder [data-tab]{transition:transform var(--hs-dur-fast) var(--hs-ease-out)}
.hs-folder:hover [data-tab="1"],.hs-folder:focus-visible [data-tab="1"]{transform:translateY(-2px)}
.hs-folder:focus-visible{outline:2px solid var(--hs-accent-2);outline-offset:4px}
@media (prefers-reduced-motion:reduce){.hs-folder [data-tab]{transition:none}}
`;

export function DocumentsFolder({
  size = 200,
  label = "Documents the owner declares",
  onClick,
}: {
  size?: number;
  label?: string;
  onClick?: () => void;
}) {
  return (
    <button type="button" className="hs-folder" aria-label={label} onClick={onClick}>
      <style href="hs-documents-folder" precedence="default">{FOLDER_STYLES}</style>
      <svg viewBox="0 0 200 200" width={size} height={size} aria-hidden="true">
        <defs>
          <linearGradient id="hs-fold-top" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="0.35" stopColor="#fff" stopOpacity="0.08" />
            <stop offset="1" stopColor="#000" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="hs-fold-tab" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* back sheet */}
        <rect x={28} y={46} width={144} height={118} rx={16} fill="var(--hs-ground-2)" />
        <rect x={28} y={46} width={144} height={118} rx={16} fill="url(#hs-fold-top)" />

        {/* two peeking sheet edges */}
        <rect x={40} y={60} width={120} height={80} rx={10} fill="var(--hs-surface)" />
        <rect x={40} y={60} width={120} height={80} rx={10} fill="none" stroke="var(--hs-line)" strokeWidth={1} />
        <rect x={46} y={68} width={108} height={70} rx={10} fill="var(--hs-cream)" />
        <rect x={46} y={68} width={108} height={70} rx={10} fill="none" stroke="var(--hs-line)" strokeWidth={1} />

        {/* three raised tabs (blank, no text) */}
        <g data-tab="3">
          <rect x={118} y={64} width={38} height={22} rx={8} fill="var(--hs-ground-2)" />
          <rect x={118} y={64} width={38} height={22} rx={8} fill="url(#hs-fold-tab)" />
        </g>
        <g data-tab="2">
          <rect x={80} y={58} width={38} height={22} rx={8} fill="var(--hs-accent-soft)" />
          <rect x={80} y={58} width={38} height={22} rx={8} fill="url(#hs-fold-tab)" />
        </g>
        <g data-tab="1">
          <rect x={42} y={52} width={38} height={22} rx={8} fill="var(--hs-accent)" />
          <rect x={42} y={52} width={38} height={22} rx={8} fill="url(#hs-fold-tab)" />
        </g>

        {/* front cover */}
        <path
          d="M28 92c0-8 6-14 14-14h116c8 0 14 6 14 14v56c0 8-6 16-16 16H44c-10 0-16-8-16-16Z"
          fill="var(--hs-surface)"
        />
        <path
          d="M28 92c0-8 6-14 14-14h116c8 0 14 6 14 14v56c0 8-6 16-16 16H44c-10 0-16-8-16-16Z"
          fill="url(#hs-fold-top)"
        />
        <path
          d="M28 92c0-8 6-14 14-14h116c8 0 14 6 14 14v56c0 8-6 16-16 16H44c-10 0-16-8-16-16Z"
          fill="none"
          stroke="var(--hs-line)"
          strokeWidth={1}
        />

        {/* raised blank bar, top-left of the cover */}
        <rect x={44} y={96} width={54} height={8} rx={4} fill="var(--hs-ground-2)" />
        <rect x={44} y={96} width={54} height={8} rx={4} fill="url(#hs-fold-tab)" />

        {/* owner-declared dot, lower-right */}
        <circle cx={150} cy={146} r={7} fill="var(--hs-accent-2)" />
        <circle cx={150} cy={146} r={7} fill="url(#hs-fold-tab)" />
      </svg>
    </button>
  );
}

/** Gallery stage. */
export function DocumentsFolderDemo() {
  return (
    <div className="flex flex-col items-center gap-2">
      <DocumentsFolder size={220} />
      <span className="text-[11px] text-hs-muted">Hover: the top tab lifts 2 px. Labels sit beside it as real text.</span>
    </div>
  );
}
