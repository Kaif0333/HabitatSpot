/**
 * Default avatars: eight faceless clay busts, each with its own hair or
 * headwear silhouette (short crop, bun, curls, headscarf, cap, long hair,
 * beard, turban), drawn as plain filled shapes on a 32-unit grid.
 *
 * Colour comes only from tokens. The tile is --hs-accent-soft or --hs-ground-2
 * (alternating by seed). The whole figure is --hs-ink-2: hair, headwear and
 * shoulders at 85 %, the face at 70 %, so the face reads as the lit part of a
 * single clay material inside darker hair. One hair-thin white line on the
 * crown gives the clay light. No strokes on the shapes, no faces.
 *
 * Nothing needs clipping: the shoulders and the headscarf end on an arc of
 * the tile circle itself, so there are no clipPaths or ids to collide.
 *
 * The variant and tile are picked deterministically from a hash of the seed
 * (name or user id), so the same person always gets the same avatar.
 */

/** djb2 string hash, always positive. */
export function hashSeed(seed: string): number {
  let h = 5381;
  for (let i = 0; i < seed.length; i++) h = ((h << 5) + h + seed.charCodeAt(i)) | 0;
  return Math.abs(h);
}

const TILE_R = 16;
const FIGURE_OPACITY = 0.85; // hair, headwear, shoulders -> 0.85 of ink-2
const FACE_OPACITY = 0.82; // inside the group -> 0.85 * 0.82 = 0.70 of ink-2

type Circle = [cx: number, cy: number, r: number];

type Variant = {
  name: string;
  /** face ellipse: cx, cy, rx, ry */
  face: [number, number, number, number];
  /** hair / headwear paths, drawn after the face so they sit on top of it */
  hair: string[];
  /** extra round hair masses (bun, curls) drawn after the hair paths */
  knots?: Circle[];
  /** the face is drawn last, into a hole cut in the headwear (headscarf) */
  faceOnTop?: boolean;
  /** y of the shoulder line at the centre; omitted when the headwear forms the shoulders */
  shoulders?: number;
  /** the crown light: a circle whose upper arc is traced, or a custom path */
  crown: Circle | string;
};

/** Shoulders: a soft dome that meets the tile circle and follows it round the bottom. */
function shouldersPath(top: number): string {
  const yEdge = top + 5;
  const dx = Math.sqrt(TILE_R * TILE_R - (yEdge - TILE_R) ** 2);
  const x1 = (TILE_R - dx).toFixed(2);
  const x2 = (TILE_R + dx).toFixed(2);
  const yc = ((top - 0.25 * yEdge) / 0.75).toFixed(2);
  return `M${x1} ${yEdge}C9 ${yc} 23 ${yc} ${x2} ${yEdge}A${TILE_R} ${TILE_R} 0 0 1 ${x1} ${yEdge}Z`;
}

/** The 1 px light along the top of a round mass, from -140deg to -40deg, 0.9 units inside its edge. */
function crownPath(crown: Circle | string): string {
  if (typeof crown === "string") return crown;
  const [cx, cy, r] = crown;
  const R = r - 0.9;
  const dx = R * 0.766; // cos 40deg
  const dy = R * 0.643; // sin 40deg
  return `M${(cx - dx).toFixed(2)} ${(cy - dy).toFixed(2)}A${R.toFixed(2)} ${R.toFixed(2)} 0 0 1 ${(cx + dx).toFixed(2)} ${(cy - dy).toFixed(2)}`;
}

// 32 x 32 grid, figure centred on x = 16, tile is the circle (16, 16, 16).
const VARIANTS: Variant[] = [
  {
    name: "short crop",
    face: [16, 12.8, 5.6, 5.6],
    hair: ["M9.9 13.1C9.9 8.2 12.4 6.3 16 6.3C19.6 6.3 22.1 8.2 22.1 13.1C22.1 11.3 19.8 10.1 16 10.1C12.2 10.1 9.9 11.3 9.9 13.1Z"],
    shoulders: 21.6,
    crown: [16, 12.4, 6.1],
  },
  {
    name: "bun",
    face: [16, 13.2, 5.5, 5.5],
    hair: ["M10.2 13.5C10.2 8.6 12.6 6.9 16 6.9C19.4 6.9 21.8 8.6 21.8 13.5C21.8 11.7 19.6 10.5 16 10.5C12.4 10.5 10.2 11.7 10.2 13.5Z"],
    knots: [[16, 5.4, 2.7]],
    shoulders: 22,
    crown: [16, 5.4, 2.7],
  },
  {
    name: "curls",
    face: [16, 13.4, 5.3, 5.3],
    hair: ["M9.8 13.8C9.8 8.4 12.3 6.6 16 6.6C19.7 6.6 22.2 8.4 22.2 13.8C22.2 12 19.9 10.8 16 10.8C12.1 10.8 9.8 12 9.8 13.8Z"],
    knots: [
      [16, 6.4, 3.1],
      [12.4, 7.5, 2.9],
      [19.6, 7.5, 2.9],
      [9.7, 10.6, 2.7],
      [22.3, 10.6, 2.7],
      [9.3, 14.2, 2.3],
      [22.7, 14.2, 2.3],
    ],
    shoulders: 22.2,
    crown: [16, 6.4, 3.1],
  },
  {
    name: "headscarf",
    face: [16, 13.6, 4.3, 5],
    // Scarf from crown to the tile edge, with the face cut out (even-odd) so the face tone shows through.
    hair: [
      "M16 5.2C20.8 5.2 23.4 9 23.4 13.4C23.4 17.6 24.8 21 27.98 26.6A16 16 0 0 1 4.02 26.6C7.2 21 8.6 17.6 8.6 13.4C8.6 9 11.2 5.2 16 5.2ZM16 8.7A4.2 4.9 0 1 1 16 18.5A4.2 4.9 0 1 1 16 8.7Z",
    ],
    faceOnTop: true,
    crown: [16, 12.6, 7.4],
  },
  {
    name: "cap",
    face: [16, 13.6, 5.5, 5.5],
    hair: [
      "M9.6 13A6.4 6.4 0 0 1 22.4 13Z",
      "M10.2 12.1H25.4A1.05 1.05 0 0 1 25.4 14.2H10.2A1.05 1.05 0 0 1 10.2 12.1Z",
    ],
    shoulders: 21.8,
    crown: [16, 13, 6.4],
  },
  {
    name: "long hair",
    face: [16, 12.8, 5.5, 5.5],
    // Rounder crown so the hair reads as hair, not an arch; the strands fall straight into the shoulders.
    hair: ["M8.6 24.2V13.2C8.6 8.4 11.4 5.7 16 5.7C20.6 5.7 23.4 8.4 23.4 13.2V24.2H20.6V13.4C20.6 10.9 18.8 9.6 16 9.6C13.2 9.6 11.4 10.9 11.4 13.4V24.2Z"],
    shoulders: 21.6,
    crown: [16, 12.9, 7.2],
  },
  {
    name: "beard",
    face: [16, 12, 5.5, 5.8],
    // Full beard: wider than the jaw and rounder below the chin, top edge a U from ear to ear.
    hair: ["M10.2 12.6C9.8 18.4 12.2 21 16 21C19.8 21 22.2 18.4 21.8 12.6C21.4 15.2 19.2 16.2 16 16.2C12.8 16.2 10.6 15.2 10.2 12.6Z"],
    shoulders: 23.4,
    crown: [16, 12, 5.6],
  },
  {
    name: "turban",
    face: [16, 14, 5.3, 5.3],
    // A broad symmetric dome wider than the head, with a small top knot.
    // The lower corners sit just inside the face so the dome meets the head without a tail.
    hair: ["M10.8 13.8C9.4 8.6 11.6 4.6 16 4.6C20.4 4.6 22.6 8.6 21.2 13.8C21 12 20.4 10.6 16 10.6C11.6 10.6 11 12 10.8 13.8Z"],
    knots: [[16, 4.9, 1.7]],
    shoulders: 22.4,
    // The light follows the wrap instead of the crown.
    crown: "M11.2 11C11.8 8.2 14 6.3 17.6 5.8",
  },
];

export function DefaultAvatar({
  seed,
  size = 40,
  label,
  className = "",
}: {
  seed: string;
  size?: number;
  label?: string;
  className?: string;
}) {
  const h = hashSeed(seed);
  const v = VARIANTS[h % VARIANTS.length];
  const tile = (h >> 3) & 1 ? "var(--hs-ground-2)" : "var(--hs-accent-soft)";
  const [fx, fy, frx, fry] = v.face;
  const face = <ellipse cx={fx} cy={fy} rx={frx} ry={fry} fillOpacity={FACE_OPACITY} />;

  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
      data-avatar={v.name}
    >
      <circle cx={TILE_R} cy={TILE_R} r={TILE_R} fill={tile} />
      <g fill="var(--hs-ink-2)" opacity={FIGURE_OPACITY}>
        {v.shoulders !== undefined ? <path d={shouldersPath(v.shoulders)} /> : null}
        {v.faceOnTop ? null : face}
        {v.hair.map((d) => (
          <path key={d} d={d} fillRule="evenodd" />
        ))}
        {v.knots?.map(([cx, cy, r]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
        ))}
        {v.faceOnTop ? face : null}
      </g>
      <path
        d={crownPath(v.crown)}
        fill="none"
        stroke="#fff"
        strokeOpacity={0.35}
        strokeWidth={1}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

// Names chosen so the eight variants all appear once (the hash decides, not the order).
const DEMO_NAMES = ["Aarav", "Nila", "Riya", "Zara", "Imran", "Tara", "Kabir", "Ravi Kumar"];

/** Gallery stage: the eight variants at 56 with names, then the same eight at 40 and 32. */
export function DefaultAvatars() {
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex flex-wrap justify-center gap-4">
        {DEMO_NAMES.map((n) => (
          <div key={n} className="flex flex-col items-center gap-1.5">
            <DefaultAvatar seed={n} size={56} label={`Default avatar for ${n}`} />
            <span className="text-[11px] text-hs-muted">{n}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-col items-center gap-3">
        <div className="flex gap-2.5">
          {DEMO_NAMES.map((n) => (
            <DefaultAvatar key={n} seed={n} size={40} />
          ))}
        </div>
        <div className="flex gap-2">
          {DEMO_NAMES.map((n) => (
            <DefaultAvatar key={n} seed={n} size={32} />
          ))}
        </div>
      </div>
      <span className="text-[11px] text-hs-muted">Same name, same avatar. Eight heads, no faces; tones follow the mode.</span>
    </div>
  );
}
