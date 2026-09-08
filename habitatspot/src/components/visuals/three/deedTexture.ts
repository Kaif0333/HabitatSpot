import { MODE_META } from "@/lib/mode";
import { CARD_RADIUS_UV } from "./cardGeometry";
import type { HsTokens } from "./useHsTokens";

/**
 * Paints the two faces of the Buy "deed" card at runtime. This is the PLACEHOLDER
 * face: the real front is a generated 1024 x 1536 texture that arrives later and is
 * swapped in through DeedCard3D's `faceTextureSrc` prop (see DEED_FACE_TEXTURE_SRC).
 * Until then the artwork is painted here so the object is never a grey box.
 *
 * Each face returns a colour canvas (what you see) and a bump canvas (what the light
 * feels): raised areas are lighter than the flat 50% grey, so the rim light catches
 * their edges.
 *
 * Colours: the deed only ever appears in Buy, so the band, the rule and the seal are
 * fixed Buy colours rather than the live mode's accent. The paper stays cream and the
 * seal stays terracotta in dark theme too — it is a physical object; only the room
 * light around it changes.
 */
export const DEED_W = 1024;
export const DEED_H = 1536; // 1 : 1.5, same as the mesh

/** Corner radius in texture pixels, taken from the mesh so the two agree exactly. */
export const DEED_RADIUS = CARD_RADIUS_UV * DEED_W;
/** Fixed Buy green for the inset band and the header rule. */
const DEED_BAND = MODE_META.buy.accent;

/** Distance from the trimmed edge to the inset border band. */
const BAND_INSET = 46;
const BAND_WIDTH = 5;
/** Left and right margin for the rule, the bars and the seal. */
const MARGIN = 118;

export type DeedFace = "front" | "back";
export type DeedPaint = { color: HTMLCanvasElement; bump: HTMLCanvasElement };

type Ctx = CanvasRenderingContext2D;

/** Normalise any CSS colour to rgba() with the given alpha, via the canvas parser. */
function rgba(ctx: Ctx, color: string, alpha: number) {
  ctx.fillStyle = color;
  const hex = String(ctx.fillStyle);
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return color;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Faint paper grain: a few levels of luminance noise, nothing patterned. */
function grain(ctx: Ctx, amount = 9) {
  const img = ctx.getImageData(0, 0, DEED_W, DEED_H);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * amount;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

function raised(bump: Ctx, draw: (c: Ctx) => void, level: number, blur = 2) {
  bump.save();
  bump.fillStyle = `rgb(${level},${level},${level})`;
  bump.filter = `blur(${blur}px)`;
  draw(bump);
  bump.fill();
  bump.restore();
}

/**
 * The thin inset border band, following the card's own corner radius so the band and
 * the moulded edge are concentric. A generated face texture must use the same inset
 * and the same radius.
 */
function band(c: Ctx, b: Ctx) {
  const w = DEED_W - BAND_INSET * 2;
  const h = DEED_H - BAND_INSET * 2;
  const r = Math.max(6, DEED_RADIUS - BAND_INSET);
  c.save();
  c.strokeStyle = DEED_BAND;
  c.lineWidth = BAND_WIDTH;
  roundRect(c, BAND_INSET, BAND_INSET, w, h, r);
  c.stroke();
  c.restore();
  b.save();
  b.strokeStyle = "rgb(146,146,146)";
  b.lineWidth = BAND_WIDTH;
  b.filter = "blur(1px)";
  roundRect(b, BAND_INSET, BAND_INSET, w, h, r);
  b.stroke();
  b.restore();
}

/** Thin accent rule under the head of the deed. */
function rule(c: Ctx, b: Ctx, x: number, y: number, w: number) {
  c.fillStyle = DEED_BAND;
  roundRect(c, x, y, w, 4, 2);
  c.fill();
  raised(b, (k) => roundRect(k, x, y, w, 4, 2), 150, 1);
}

/** A blank, softly raised bar: bright edge above, soft shadow below. */
function bar(c: Ctx, b: Ctx, t: HsTokens, x: number, y: number, w: number, h: number) {
  // top highlight peeking out above the bar
  c.fillStyle = rgba(c, t.cream, 0.95);
  roundRect(c, x, y - 1.5, w, h, h / 2);
  c.fill();
  // the bar with a soft drop shadow beneath
  c.save();
  c.shadowColor = rgba(c, t.charcoal, 0.13);
  c.shadowBlur = 7;
  c.shadowOffsetY = 3;
  c.fillStyle = t.stone;
  roundRect(c, x, y, w, h, h / 2);
  c.fill();
  c.restore();
  raised(b, (k) => roundRect(k, x, y, w, h, h / 2), 172, 2);
}

/** An eight-pointed star, centred, as a path on the given context. */
function starPath(c: Ctx, cx: number, cy: number, r: number) {
  const inner = r * 0.44;
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const rad = i % 2 === 0 ? r : inner;
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.closePath();
}

/** Round embossed seal in terracotta with an eight-pointed star pressed into it. */
function seal(c: Ctx, b: Ctx, t: HsTokens, cx: number, cy: number, r: number) {
  c.save();
  c.shadowColor = rgba(c, t.charcoal, 0.22);
  c.shadowBlur = 14;
  c.shadowOffsetY = 5;
  c.fillStyle = t.terracotta;
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // a soft light from the upper-left so the disc reads as a dome
  const g = c.createRadialGradient(cx - r * 0.45, cy - r * 0.5, r * 0.1, cx, cy, r);
  g.addColorStop(0, rgba(c, t.cream, 0.22));
  g.addColorStop(1, rgba(c, t.charcoal, 0.08));
  c.fillStyle = g;
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.fill();

  // inner ring, like a pressed seal
  c.strokeStyle = rgba(c, t.cream, 0.5);
  c.lineWidth = Math.max(2, r * 0.03);
  c.beginPath();
  c.arc(cx, cy, r * 0.86, 0, Math.PI * 2);
  c.stroke();

  // the eight-pointed star, standing proud of the disc
  c.save();
  c.shadowColor = rgba(c, t.charcoal, 0.2);
  c.shadowBlur = 6;
  c.shadowOffsetY = 3;
  c.fillStyle = rgba(c, t.cream, 0.94);
  starPath(c, cx, cy, r * 0.58);
  c.fill();
  c.restore();

  raised(
    b,
    (k) => {
      k.beginPath();
      k.arc(cx, cy, r, 0, Math.PI * 2);
    },
    198,
    3,
  );
  raised(b, (k) => starPath(k, cx, cy, r * 0.58), 226, 2);
}

export function paintDeedFace(face: DeedFace, t: HsTokens): DeedPaint {
  const color = document.createElement("canvas");
  const bump = document.createElement("canvas");
  color.width = bump.width = DEED_W;
  color.height = bump.height = DEED_H;
  const c = color.getContext("2d");
  const b = bump.getContext("2d");
  if (!c || !b) return { color, bump };

  // Paper-clay base. The card stays cream in dark theme on purpose: it is a physical object.
  c.fillStyle = t.cream;
  c.fillRect(0, 0, DEED_W, DEED_H);
  grain(c);
  b.fillStyle = "#808080";
  b.fillRect(0, 0, DEED_W, DEED_H);
  band(c, b);

  if (face === "front") {
    // Head rule, then the two blank bars in the upper half.
    rule(c, b, MARGIN, 150, DEED_W - MARGIN * 2);
    bar(c, b, t, MARGIN, 330, 640, 48);
    bar(c, b, t, MARGIN, 430, 470, 48);
    // The seal sits in the lower-right third, clear of the band.
    seal(c, b, t, DEED_W - MARGIN - 150, DEED_H - MARGIN - 150, 150);
  }
  // The back is deliberately bare: its three bars are real geometry, not paint.
  return { color, bump };
}
