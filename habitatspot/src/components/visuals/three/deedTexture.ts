import { LOGO_PATH, PIN_HEAD } from "@/components/visuals/svg/LogoMark";
import type { HsTokens } from "./useHsTokens";

/**
 * Paints the two faces of the Buy "deed" card at runtime, so the artwork always
 * matches the live tokens (no texture file to keep in sync). Each face returns a
 * colour canvas (what you see) and a bump canvas (what the light feels): raised
 * areas are lighter than the flat 50% grey, so the rim light catches their edges.
 */
export const DEED_W = 1024;
export const DEED_H = 640; // 1.6 : 1, same as the mesh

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

function parseRgb(ctx: Ctx, color: string): [number, number, number] | null {
  ctx.fillStyle = color;
  const m = /^#([0-9a-f]{6})$/i.exec(String(ctx.fillStyle));
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Relative luminance 0..1 (sRGB approximation) — used to tell a dark ground from a light one. */
function luminance(ctx: Ctx, color: string) {
  const c = parseRgb(ctx, color);
  if (!c) return 1;
  return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
}

function mix(ctx: Ctx, a: string, b: string, t: number) {
  const ca = parseRgb(ctx, a);
  const cb = parseRgb(ctx, b);
  if (!ca || !cb) return a;
  const ch = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${ch[0]},${ch[1]},${ch[2]})`;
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

/** Thin accent rule along the top. */
function rule(c: Ctx, b: Ctx, x: number, y: number, w: number, color: string) {
  c.fillStyle = color;
  roundRect(c, x, y, w, 4, 2);
  c.fill();
  raised(b, (k) => roundRect(k, x, y, w, 4, 2), 150, 1);
}

/** A blank, softly raised bar: bright edge above, soft shadow below. */
function bar(c: Ctx, b: Ctx, t: HsTokens, x: number, y: number, w: number, h: number, fill: string) {
  // top highlight peeking out above the bar
  c.fillStyle = rgba(c, t.cream, 0.95);
  roundRect(c, x, y - 1.5, w, h, h / 2);
  c.fill();
  // the bar with a soft drop shadow beneath
  c.save();
  c.shadowColor = rgba(c, t.charcoal, 0.13);
  c.shadowBlur = 7;
  c.shadowOffsetY = 3;
  c.fillStyle = fill;
  roundRect(c, x, y, w, h, h / 2);
  c.fill();
  c.restore();
  raised(b, (k) => roundRect(k, x, y, w, h, h / 2), 172, 2);
}

/** Round embossed seal in accent-2 with the HabitatSpot pin knocked out in cream. */
function seal(c: Ctx, b: Ctx, t: HsTokens, cx: number, cy: number, r: number) {
  c.save();
  c.shadowColor = rgba(c, t.charcoal, 0.22);
  c.shadowBlur = 14;
  c.shadowOffsetY = 5;
  c.fillStyle = t.accent2;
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

  // the pin glyph, from the master logo path (24-unit grid)
  const glyphH = r * 1.08;
  const s = glyphH / (PIN_HEAD.grid - 1);
  c.save();
  c.translate(cx - (PIN_HEAD.grid / 2) * s, cy - (PIN_HEAD.grid / 2) * s - r * 0.02);
  c.scale(s, s);
  c.fillStyle = t.cream;
  c.fill(new Path2D(LOGO_PATH), "evenodd");
  c.restore();

  raised(
    b,
    (k) => {
      k.beginPath();
      k.arc(cx, cy, r, 0, Math.PI * 2);
    },
    205,
    3,
  );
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

  // Bars take the mode's second neutral in light theme. In dark theme that token becomes a
  // deep ground, which would read as black ink on the card, so the bars fall back to cream
  // pressed with a little charcoal: the same object, only the room got darker.
  const dark = luminance(c, t.ground) < 0.5;
  const barFill = dark ? mix(c, t.cream, t.charcoal, 0.09) : t.ground2;

  const inset = 76;
  if (face === "front") {
    rule(c, b, inset, 62, DEED_W - inset * 2, t.accent);
    bar(c, b, t, inset, 214, 536, 40, barFill);
    bar(c, b, t, inset, 282, 392, 40, barFill);
    seal(c, b, t, DEED_W - inset - 104, DEED_H - inset - 104, 104);
  } else {
    bar(c, b, t, inset, DEED_H / 2 - 20, 448, 40, barFill);
    seal(c, b, t, DEED_W - inset - 70, DEED_H - inset - 70, 70);
  }
  return { color, bump };
}
