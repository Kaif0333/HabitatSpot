import * as THREE from "three";

/**
 * A plump rounded card as one ExtrudeGeometry: rounded corners in the plane and a
 * bevel around the depth edge. The default extrude gives both lids the same
 * material and leaves UVs in world units, so this rebuilds the groups
 * (0 = front, 1 = sides, 2 = back) and normalises the lid UVs to 0..1, mirroring
 * the back so its artwork reads correctly when the card is turned around.
 */
export const CARD = { width: 1.6, height: 1.0, depth: 0.06, radius: 0.08, bevel: 0.02 } as const;

function roundedRectShape(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  s.closePath();
  return s;
}

export function makeCardGeometry({ width, height, depth, radius, bevel } = CARD): THREE.ExtrudeGeometry {
  const shape = roundedRectShape(width - bevel * 2, height - bevel * 2, radius - bevel);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: 0,
    bevelSegments: 4,
    curveSegments: 16,
  });
  geo.center();

  const pos = geo.getAttribute("position");
  const nor = geo.getAttribute("normal");
  const uv = geo.getAttribute("uv");
  const tris = pos.count / 3;
  geo.clearGroups();
  let runStart = 0;
  let runMat = -1;
  for (let t = 0; t < tris; t++) {
    const i = t * 3;
    const nz = (nor.getZ(i) + nor.getZ(i + 1) + nor.getZ(i + 2)) / 3;
    // Lids are perfectly flat; anything on the bevel already leans away from ±z.
    const mat = nz > 0.9995 ? 0 : nz < -0.9995 ? 2 : 1;
    if (mat !== runMat) {
      if (runMat >= 0) geo.addGroup(runStart * 3, (t - runStart) * 3, runMat);
      runStart = t;
      runMat = mat;
    }
    if (mat !== 1) {
      for (let k = 0; k < 3; k++) {
        const x = pos.getX(i + k);
        const y = pos.getY(i + k);
        const u = (x + width / 2) / width;
        const v = (y + height / 2) / height;
        uv.setXY(i + k, mat === 2 ? 1 - u : u, v);
      }
    }
  }
  geo.addGroup(runStart * 3, (tris - runStart) * 3, runMat);
  uv.needsUpdate = true;
  return geo;
}
