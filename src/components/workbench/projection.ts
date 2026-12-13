// Shared pinhole 3D projection and spline utilities for Workbench.astro
export const F = 1040;
export const CAM_Y = 300;
export const VX = 800;
export const VY = 460;

export const PAD_X = 450;
export const PAD_Z = 998;
export const PAD_YAW = 21;
export const PAD_W = 396;
export const PAD_D = 194;
export const PAD_H = 3.5;

export type P2 = [number, number];
export type P3 = [number, number, number];

export const r1 = (n: number) => Math.round(n * 10) / 10;

export function proj(x: number, y: number, z: number): P2 {
  const s = F / z;
  return [VX + x * s, VY + (CAM_Y - y) * s];
}

export function frame(cx: number, cz: number, yawDeg: number) {
  const rad = (yawDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return {
    toWorld: (u: number, y: number, v: number): P3 => [
      cx + u * c - v * s,
      y,
      cz - u * s - v * c,
    ],
    camLocal: (): [number, number] => {
      const dx = -cx;
      const dz = -cz;
      return [dx * c - dz * s, -dx * s - dz * c];
    },
  };
}

export const padFrame = frame(PAD_X, PAD_Z, PAD_YAW);
export const padToWorld = padFrame.toWorld;

export const poly = (pts: P2[]) =>
  'M' + pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L') + 'Z';

export const linePath = (pts: P2[]) =>
  'M' + pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L');

// Open Catmull-Rom to cubic Bezier spline for smooth organic ridges & seams.
export function smoothOpen(pts: P2[]): string {
  const n = pts.length;
  if (n < 2) return '';
  if (n === 2) return linePath(pts);
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C${r1(c1x)} ${r1(c1y)} ${r1(c2x)} ${r1(c2y)} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return d;
}

// Closed Catmull-Rom to cubic Bezier spline for buttery-smooth molded contours (no polygon facets).
export function smoothClosed(pts: P2[]): string {
  const n = pts.length;
  if (n < 3) return poly(pts);
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C${r1(c1x)} ${r1(c1y)} ${r1(c2x)} ${r1(c2y)} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return d + 'Z';
}

export function roundedRectLocal(w: number, d: number, rad: number, segs = 4): [number, number][] {
  const hw = w / 2;
  const hd = d / 2;
  const rr = Math.min(rad, hw, hd);
  const corners: [number, number, number][] = [
    [hw - rr, -hd + rr, -Math.PI / 2],
    [hw - rr, hd - rr, 0],
    [-hw + rr, hd - rr, Math.PI / 2],
    [-hw + rr, -hd + rr, Math.PI],
  ];
  const out: [number, number][] = [];
  for (const [cx, cy, a0] of corners) {
    for (let i = 0; i <= segs; i++) {
      const a = a0 + (i / segs) * (Math.PI / 2);
      out.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
  }
  return out;
}
