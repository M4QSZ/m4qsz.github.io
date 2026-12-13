// True 3D pinhole-projected ergonomic wireless mouse for Workbench.astro
// Modeled after a sleek minimalist wireless pro mouse (Logitech G Pro X Superlight / Keychron M3)
// resting naturally on the deskmat to the right of the 65% keyboard.
import {
  PAD_H,
  frame,
  padToWorld,
  proj,
  r1,
  smoothClosed,
  smoothOpen,
  type P2,
  type P3,
} from './projection';

export interface GradVec {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface MouseBBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
}

export interface MouseGeometry {
  // Grounded shadows on deskmat (shifted down-right from upper-left monitor glow)
  ambientShadow: string;
  contactShadow: string;

  // Recessed dark matte lower skirt / PTFE glide base peeking under overhanging shell
  chassisBase: string;
  chassisRim: string;

  // Buttery-smooth 3D projected upper shell contour (also used as clipPath)
  shellSilhouette: string;

  // Clipped interior surface layers (render inside clip-path of shellSilhouette)
  leftPaddle: string;
  rightPaddle: string;
  palmCrownSheen: string;
  thumbScoopShadow: string;
  hingeSeam: string;
  hingeHighlight: string;
  centerSplit: string;

  // True 3D upright cylindrical scroll wheel sitting inside recessed deck well
  wheelWell: string;
  wheelLeftRing: string;
  wheelBody: string;
  wheelHighlight: string;
  wheelTreads: string[];

  // Subtle indicator dot behind scroll wheel along exact 3D spine
  dpiDot: { cx: number; cy: number; r: number };

  // Two ultra-slim flush dark-indigo ergonomic thumb pills + upper hairline highlights
  thumbBtnFront: string;
  thumbBtnFrontHighlight: string;
  thumbBtnBack: string;
  thumbBtnBackHighlight: string;

  // Partial rim light hugging ONLY the monitor-lit upper-left & top shell ridge
  rimHighlight: string;

  // Exact screen-space gradient vectors & bounding box for userSpaceOnUse SVG gradients
  gradBox: GradVec;
  wheelGradBox: GradVec;
  wheelRingGradBox: GradVec;
  sheenGradBox: GradVec;
  bbox: MouseBBox;
}

// Placement on deskmat (clear of keyboard right edge u=71 and deskmat stitch u=191)
const M_U0 = 132;
const M_V0 = 4;
// Natural ergonomic yaw showing a sleek 3/4 product-design silhouette with centered scroll wheel
const M_YAW = 7;
// Sleek 2.22:1 elongated pro wireless proportions (Logitech G Pro X Superlight silhouette)
const M_LEN = 112;
const M_HALF_W = 25.2;
const M_PEAK_H = 24.2;
const HL = M_LEN / 2;
const SKATE_Y = PAD_H + 0.7;

// Aerodynamic dome arch: sleek low front click deck sloping up into plush palm hump behind center (t = +0.20 -> s = 0.60)
const PEAK_S = 0.60;
const ARCH_A = 1.62;
const ARCH_B = ARCH_A * ((1 - PEAK_S) / PEAK_S);
const ARCH_NORM = Math.pow(PEAK_S, ARCH_A) * Math.pow(1 - PEAK_S, ARCH_B);

function smoothstep(edge0: number, edge1: number, x: number): number {
  const k = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return k * k * (3 - 2 * k);
}

function halfWidthSide(t: number, isLeft: boolean): number {
  const ct = Math.max(-1, Math.min(1, t));
  // Smooth superellipse planform: sleek rounded click nose (p=2.34), lush rounded palm tail (p=2.12)
  const p = 2.34 - 0.22 * smoothstep(-0.35, 0.35, ct);
  const env = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(ct), p)), 1 / p);
  // Aerodynamic slight front taper swelling smoothly into rear palm
  const taper = 0.89 + 0.14 * smoothstep(-0.65, 0.55, ct);
  // Subtle ergonomic mid-body waist pinch
  const waist = 1 - 0.055 * Math.exp(-Math.pow((ct + 0.06) / 0.34, 2));
  // Gentle ergonomic thumb contour along left flank
  const thumbContour = isLeft
    ? 1 - 0.048 * Math.exp(-Math.pow((ct + 0.05) / 0.38, 2))
    : 1;
  return M_HALF_W * env * taper * waist * thumbContour;
}

function localU(uNorm: number, t: number): number {
  if (uNorm < 0) return uNorm * halfWidthSide(t, true);
  return uNorm * halfWidthSide(t, false);
}

function spineArch(t: number): number {
  const s = Math.max(0, Math.min(1, (t + 1) / 2));
  if (s <= 0 || s >= 1) return 0;
  return (Math.pow(s, ARCH_A) * Math.pow(1 - s, ARCH_B)) / ARCH_NORM;
}

function waistH(t: number): number {
  const s = Math.max(0, Math.min(1, (t + 1) / 2));
  // Low aerodynamic click lip at nose (4.0), sculpted mid-flank (~8.0), smooth tucked tail (5.2)
  const ends = 4.0 * (1 - s) + 5.2 * s;
  const lift = 3.6 * Math.pow(Math.sin(Math.PI * s), 1.18);
  return ends + lift;
}

function spineH(t: number): number {
  const s = Math.max(0, Math.min(1, (t + 1) / 2));
  const ends = 4.0 * (1 - s) + 5.2 * s;
  return ends + (M_PEAK_H - 4.72) * spineArch(t);
}

function shellH(uNorm: number, t: number): number {
  const u = Math.max(-1, Math.min(1, uNorm));
  const wh = waistH(t);
  const sh = spineH(t);
  const crown = Math.max(0, sh - wh);
  // Broad sculpted click paddles in front transitioning to plush curved palm dome in rear
  const domeExp = 2.38 - 0.36 * smoothstep(-0.55, 0.35, t);
  const domePow = 0.62 - 0.06 * smoothstep(-0.55, 0.35, t);
  const dome = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), domeExp)), domePow);
  // Subtle right-handed ergonomic tilt: left click ridge catches upper-left monitor glow
  const ergoCant = -0.85 * u * (1 - u * u) * (1 - t * t);
  return wh + crown * dome + ergoCant;
}

// Curved hinge seam separating front L/R click paddles from palm shell (generous pro-mouse paddles)
function hingeT(uNorm: number): number {
  return -0.06 - 0.08 * uNorm * uNorm;
}

// Computes an ultra-smooth C1 closed silhouette from a dense 3D projected point cloud using
// fine radial angular binning + circular moving-average smoothing (zero polygon kinks or facets).
function computeSmoothSilhouette(
  pts: P2[],
  fineBins = 180,
  outSamples = 42,
  smoothPasses = 3
): { pts: P2[]; cx: number; cy: number; bbox: MouseBBox } {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const [x, y] of pts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  const maxR = new Float64Array(fineBins);
  const binStep = (Math.PI * 2) / fineBins;

  for (const [x, y] of pts) {
    const dx = x - cx;
    const dy = y - cy;
    const r = Math.hypot(dx, dy);
    if (r < 1e-6) continue;
    let a = Math.atan2(dy, dx);
    if (a < 0) a += Math.PI * 2;
    const idx = Math.floor(a / binStep) % fineBins;
    if (r > maxR[idx]) maxR[idx] = r;
  }

  // Defensive circular fill for any empty angular bin
  for (let i = 0; i < fineBins; i++) {
    if (maxR[i] === 0) {
      let l = 1;
      while (l < fineBins && maxR[(i - l + fineBins) % fineBins] === 0) l++;
      let r = 1;
      while (r < fineBins && maxR[(i + r) % fineBins] === 0) r++;
      const rl = maxR[(i - l + fineBins) % fineBins];
      const rr = maxR[(i + r) % fineBins];
      maxR[i] = (rl * r + rr * l) / (l + r);
    }
  }

  // Circular moving average (0.2, 0.6, 0.2) guarantees silky smooth curvature
  let cur = maxR;
  for (let pass = 0; pass < smoothPasses; pass++) {
    const next = new Float64Array(fineBins);
    for (let i = 0; i < fineBins; i++) {
      next[i] =
        0.2 * cur[(i - 1 + fineBins) % fineBins] +
        0.6 * cur[i] +
        0.2 * cur[(i + 1) % fineBins];
    }
    cur = next;
  }

  const out: P2[] = [];
  let sMinX = Infinity;
  let sMaxX = -Infinity;
  let sMinY = Infinity;
  let sMaxY = -Infinity;

  for (let k = 0; k < outSamples; k++) {
    const f = (k / outSamples) * fineBins;
    const i0 = Math.floor(f) % fineBins;
    const i1 = (i0 + 1) % fineBins;
    const frac = f - Math.floor(f);
    const r = cur[i0] * (1 - frac) + cur[i1] * frac;
    const theta = (f + 0.5) * binStep;
    const px = cx + r * Math.cos(theta);
    const py = cy + r * Math.sin(theta);
    out.push([px, py]);
    if (px < sMinX) sMinX = px;
    if (px > sMaxX) sMaxX = px;
    if (py < sMinY) sMinY = py;
    if (py > sMaxY) sMaxY = py;
  }

  return {
    pts: out,
    cx,
    cy,
    bbox: {
      minX: r1(sMinX),
      minY: r1(sMinY),
      maxX: r1(sMaxX),
      maxY: r1(sMaxY),
      width: r1(sMaxX - sMinX),
      height: r1(sMaxY - sMinY),
      cx: r1((sMinX + sMaxX) / 2),
      cy: r1((sMinY + sMaxY) / 2),
    },
  };
}

export function buildMouse(): MouseGeometry {
  const [mWorldX, , mWorldZ] = padToWorld(M_U0, PAD_H, M_V0);
  const mf = frame(mWorldX, mWorldZ, M_YAW);

  const mWorld = (u: number, y: number, v: number): P3 => mf.toWorld(u, y, v);
  const mProj = (u: number, y: number, v: number): P2 => proj(...mWorld(u, y, v));

  const shellWorld = (uNorm: number, t: number, yOffset = 0): P3 =>
    mWorld(localU(uNorm, t), PAD_H + shellH(uNorm, t) + yOffset, t * HL);
  const shellProj = (uNorm: number, t: number, yOffset = 0): P2 =>
    proj(...shellWorld(uNorm, t, yOffset));

  // Exact 3D front-facing visibility test (dot(outwardNormal, viewVector) > 0) so seams never fold back across the dome!
  const isFrontFacing = (uNorm: number, t: number): boolean => {
    const eps = 0.015;
    const p = shellWorld(uNorm, t);
    const pu0 = shellWorld(Math.max(-1, uNorm - eps), t);
    const pu1 = shellWorld(Math.min(1, uNorm + eps), t);
    const pt0 = shellWorld(uNorm, Math.max(-1, t - eps));
    const pt1 = shellWorld(uNorm, Math.min(1, t + eps));
    const dux = pu1[0] - pu0[0];
    const duy = pu1[1] - pu0[1];
    const duz = pu1[2] - pu0[2];
    const dtx = pt1[0] - pt0[0];
    const dty = pt1[1] - pt0[1];
    const dtz = pt1[2] - pt0[2];
    // Pu x Pt points outward/upward (+Y) on the mouse shell
    const nx = duy * dtz - duz * dty;
    const ny = duz * dtx - dux * dtz;
    const nz = dux * dty - duy * dtx;
    // View vector from surface point P toward camera at (0, 300, 0)
    return nx * -p[0] + ny * (300 - p[1]) + nz * -p[2] > 0;
  };

  // --- 1. Grounded 3D shadows on deskmat (light from upper-left monitor -> cast down-right) ---
  const shadowLoop = (
    scaleU: number,
    scaleV: number,
    shiftU: number,
    shiftV: number,
    steps = 40
  ): string => {
    const pts: P2[] = [];
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const t = Math.sin(a);
      const isLeft = Math.cos(a) < 0;
      const hw = halfWidthSide(t, isLeft);
      const u = (isLeft ? -1 : 1) * Math.abs(Math.cos(a)) * hw;
      // Wait: to trace exact perimeter of planform, sample half-width at t directly via sign(cos)
      // Avoid squishing width near t=±1 where env(t) already goes to 0:
      const uExact = (Math.cos(a) >= 0 ? 1 : -1) * hw;
      void u;
      pts.push(mProj(uExact * scaleU + shiftU, PAD_H + 0.15, t * HL * scaleV + shiftV));
    }
    return smoothClosed(pts);
  };

  // Sample exact smooth planform perimeter at uniform arc angle (avoiding duplicate poles)
  const planformPerimeter = (
    scaleU: number,
    scaleV: number,
    shiftU: number,
    shiftV: number,
    y: number,
    halfSteps = 22
  ): P2[] => {
    const pts: P2[] = [];
    // Front nose (-1) down right flank (+u) to rear tail (+1)
    for (let i = 0; i <= halfSteps; i++) {
      const t = -Math.cos((Math.PI * i) / halfSteps);
      const hw = halfWidthSide(t, false);
      pts.push(mProj(hw * scaleU + shiftU, y, t * HL * scaleV + shiftV));
    }
    // Rear tail (+1) back up left flank (-u) to front nose (-1)
    for (let i = 1; i < halfSteps; i++) {
      const t = Math.cos((Math.PI * i) / halfSteps);
      const hw = halfWidthSide(t, true);
      pts.push(mProj(-hw * scaleU + shiftU, y, t * HL * scaleV + shiftV));
    }
    return pts;
  };
  void shadowLoop;

  const ambientShadow = smoothClosed(
    planformPerimeter(1.12, 1.1, 7.2, 6.4, PAD_H + 0.15, 20)
  );
  const contactShadow = smoothClosed(
    planformPerimeter(0.95, 0.96, 2.2, 2.4, PAD_H + 0.2, 20)
  );

  // --- 2. Dense 3D upper shell surface sampling -> ultra-smooth C1 silhouette ---
  const shellCloud: P2[] = [];
  const NT = 96;
  const NU = 60;
  for (let it = 0; it <= NT; it++) {
    // Cosine clustering gives ultra-high resolution at front nose & rear palm
    const t = -Math.cos((Math.PI * it) / NT);
    for (let iu = 0; iu <= NU; iu++) {
      const uNorm = -Math.cos((Math.PI * iu) / NU);
      shellCloud.push(shellProj(uNorm, t));
    }
  }

  const shellSil = computeSmoothSilhouette(shellCloud, 180, 48, 7);
  const shellSilhouette = smoothClosed(shellSil.pts);

  // --- 3. Recessed dark matte lower chassis / skirt (tucked cleanly inside shellSilhouette) ---
  const chassisCloud: P2[] = [];
  const NL = 16;
  for (let it = 0; it <= 72; it++) {
    const t = -Math.cos((Math.PI * it) / 72);
    const wh = waistH(t);
    for (let il = 0; il <= NL; il++) {
      const f = il / NL; // 0 = bottom PTFE skate plane, 1 = tucked under waist lip
      const y = SKATE_Y + (PAD_H + wh - SKATE_Y) * f;
      // Smoothly tapered undercut skirt tucked cleanly inside shellSilhouette (zero silhouette step)
      const uScale = 0.76 + 0.13 * Math.pow(f, 0.65);
      const vScale = 0.87 + 0.07 * Math.pow(f, 0.65);
      for (const isLeft of [true, false]) {
        const hw = halfWidthSide(t, isLeft);
        chassisCloud.push(mProj((isLeft ? -1 : 1) * hw * uScale, y, t * HL * vScale));
      }
    }
  }
  const chassisSil = computeSmoothSilhouette(chassisCloud, 180, 48, 7);
  const chassisBase = smoothClosed(chassisSil.pts);

  // Subtle matte bevel catch-light curving along camera-facing lower-left chassis skirt
  const chassisRimPts: P2[] = [];
  for (let i = 0; i <= 18; i++) {
    const t = -0.62 + (1.26 * i) / 18;
    const f = 0.34;
    const y = SKATE_Y + (PAD_H + waistH(t) - SKATE_Y) * f;
    const uScale = 0.76 + 0.13 * Math.pow(f, 0.65);
    const vScale = 0.87 + 0.07 * Math.pow(f, 0.65);
    chassisRimPts.push(mProj(-halfWidthSide(t, true) * uScale, y, t * HL * vScale));
  }
  const chassisRim = smoothOpen(chassisRimPts);

  // Find exact front-facing right horizon along the hinge curve (stops seams right at silhouette edge)
  let hingeMaxU = 0.98;
  for (let u = 0; u <= 1; u += 0.01) {
    if (!isFrontFacing(u, hingeT(u))) {
      hingeMaxU = Math.max(0.1, u - 0.01);
      break;
    }
  }

  // --- 4. Clipped Left & Right Click Paddles (exact 3D internal seams, generous outer bleed for gap-free clip) ---
  const bleedPad = 14;
  // Left Click paddle: uNorm <= 0, t <= hingeT(uNorm)
  const leftPaddlePts: P2[] = [];
  // Center split from nose back to hinge center
  for (let i = 0; i <= 16; i++) {
    const t = -1 + ((hingeT(0) + 1) * i) / 16;
    leftPaddlePts.push(shellProj(0, t));
  }
  // Curved hinge seam from center out to left edge
  for (let i = 1; i <= 16; i++) {
    const uNorm = -i / 16;
    leftPaddlePts.push(shellProj(uNorm, hingeT(uNorm)));
  }
  // Generous outer bleed past shellSilhouette clip so zero slivers ever appear at the edge
  const leftHingeEnd = shellProj(-1, hingeT(-1));
  const frontLeftCorner = shellProj(-0.92, -0.88);
  const frontNose = shellProj(0, -1);
  leftPaddlePts.push([leftHingeEnd[0] - bleedPad, leftHingeEnd[1] + 5]);
  leftPaddlePts.push([frontLeftCorner[0] - bleedPad, frontLeftCorner[1] - bleedPad * 0.6]);
  leftPaddlePts.push([frontNose[0] - 4, frontNose[1] - bleedPad]);
  const leftPaddle = smoothClosed(leftPaddlePts);

  // Right Click paddle: uNorm in [0, hingeMaxU], t <= hingeT(uNorm) (never folds behind horizon!)
  const rightPaddlePts: P2[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = -1 + ((hingeT(0) + 1) * i) / 16;
    rightPaddlePts.push(shellProj(0, t));
  }
  for (let i = 1; i <= 16; i++) {
    const uNorm = (hingeMaxU * i) / 16;
    rightPaddlePts.push(shellProj(uNorm, hingeT(uNorm)));
  }
  const rightHingeEnd = shellProj(hingeMaxU, hingeT(hingeMaxU));
  const frontRightCorner = shellProj(Math.min(0.85, hingeMaxU), -0.85);
  rightPaddlePts.push([rightHingeEnd[0] + bleedPad, rightHingeEnd[1] - bleedPad * 0.6]);
  rightPaddlePts.push([frontRightCorner[0] + bleedPad, frontRightCorner[1] - bleedPad]);
  rightPaddlePts.push([frontNose[0] + 4, frontNose[1] - bleedPad]);
  const rightPaddle = smoothClosed(rightPaddlePts);

  // --- 5. Soft 3D Specular Palm Crown Sheen (upper-left monitor reflection along ridge) ---
  const sheenPts: P2[] = [];
  const sheenSteps = 26;
  for (let i = 0; i < sheenSteps; i++) {
    const a = (i / sheenSteps) * Math.PI * 2;
    const t = 0.04 + 0.52 * Math.cos(a);
    const uCenter = -0.28 + 0.05 * Math.sin(a * 0.5);
    const uHalf = 0.26 + 0.04 * Math.cos(a);
    const uNorm = Math.max(-0.88, Math.min(0.28, uCenter + uHalf * Math.sin(a)));
    sheenPts.push(shellProj(uNorm, t, 0.2));
  }
  const palmCrownSheen = smoothClosed(sheenPts);

  // --- 6. Soft Concave Left Thumb-Scoop Shading Band (tapers smoothly to zero width at both ends!) ---
  const scoopPts: P2[] = [];
  for (let i = 0; i <= 20; i++) {
    const f = i / 20;
    const t = -0.56 + 1.24 * f;
    // Tapers smoothly from outer edge (-1.0) inward to -0.66 at mid-waist and back to -1.0 (zero harsh corners!)
    const uInner = -1.0 + 0.34 * Math.pow(Math.sin(Math.PI * f), 0.85);
    scoopPts.push(shellProj(uInner, t));
  }
  for (let i = 20; i >= 0; i--) {
    const f = i / 20;
    const t = -0.56 + 1.24 * f;
    const edgePt = shellProj(-1, t);
    scoopPts.push([edgePt[0] - 8, edgePt[1] + 9]);
  }
  const thumbScoopShadow = smoothClosed(scoopPts);

  // --- 7. Hinge Seam, Delicate Back-Edge Highlight & Center Click Split (clipped cleanly at 3D horizon) ---
  const hingePts: P2[] = [];
  for (let i = 0; i <= 28; i++) {
    const uNorm = -0.99 + ((hingeMaxU + 0.99) * i) / 28;
    hingePts.push(shellProj(uNorm, hingeT(uNorm), 0.08));
  }
  const hingeSeam = smoothOpen(hingePts);

  const hingeHiPts: P2[] = [];
  const hiMaxU = Math.min(hingeMaxU - 0.04, 0.62);
  for (let i = 0; i <= 22; i++) {
    const uNorm = -0.88 + ((hiMaxU + 0.88) * i) / 22;
    hingeHiPts.push(shellProj(uNorm, hingeT(uNorm) + 0.026, 0.2));
  }
  const hingeHighlight = smoothOpen(hingeHiPts);

  const splitPts: P2[] = [];
  for (let i = 0; i <= 18; i++) {
    const t = -0.995 + ((hingeT(0) + 0.995) * i) / 18;
    splitPts.push(shellProj(0, t, 0.08));
  }
  const centerSplit = smoothOpen(splitPts);

  // --- 8. True 3D Upright Cylindrical Scroll Wheel (recessed cleanly inside click deck) ---
  const W_T0 = -0.72;
  const W_T1 = -0.44;
  const W_TMID = (W_T0 + W_T1) / 2;
  const W_HT = (W_T1 - W_T0) / 2;
  const WELL_HW = 3.9; // recessed slot half-width
  const WHEEL_HW = 2.7; // cylinder wheel half-width
  const WHEEL_RISE = 1.15; // sleek low-seated scroll wheel tucked cleanly inside click valley

  const deckY = (u: number, t: number): number => {
    const hw = halfWidthSide(t, u < 0);
    const uNorm = hw > 0.5 ? Math.max(-1, Math.min(1, u / hw)) : 0;
    return PAD_H + shellH(uNorm, t);
  };

  // Dark recessed wheel well directly on the 3D sloped click deck
  const wellPts: P2[] = [];
  const wellSteps = 28;
  for (let i = 0; i < wellSteps; i++) {
    const a = (i / wellSteps) * Math.PI * 2;
    // Rounded stadium / capsule outline on click deck
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const u = Math.sign(ca) * Math.pow(Math.abs(ca), 0.72) * WELL_HW;
    const t = W_TMID + Math.sign(sa) * Math.pow(Math.abs(sa), 0.78) * (W_HT + 0.026);
    wellPts.push(mProj(u, deckY(u, t) - 0.15, t * HL));
  }
  const wheelWell = smoothClosed(wellPts);

  const wheelArchH = (s: number): number =>
    WHEEL_RISE * Math.sqrt(Math.max(0, 1 - s * s));

  // Left arched cylinder side-face (warm subtle coral metallic accent ring, facing camera)
  const leftRingPts: P2[] = [];
  const wSegs = 14;
  for (let i = 0; i <= wSegs; i++) {
    const s = -1 + (2 * i) / wSegs;
    const t = W_TMID + s * W_HT;
    leftRingPts.push(mProj(-WHEEL_HW, deckY(-WHEEL_HW, t) + wheelArchH(s), t * HL));
  }
  for (let i = wSegs; i >= 0; i--) {
    const s = -1 + (2 * i) / wSegs;
    const t = W_TMID + s * W_HT;
    leftRingPts.push(mProj(-WHEEL_HW, deckY(-WHEEL_HW, t) - 0.35, t * HL));
  }
  const wheelLeftRing = smoothClosed(leftRingPts);

  // Arched 3D cylindrical wheel crown (from left rim u=-WHEEL_HW across to right rim u=+WHEEL_HW)
  // Slight offset (+0.65) on left side keeps a crisp ~1.5px coral metallic side band visible!
  const crownLeftU = -WHEEL_HW + 0.72;
  const wheelBodyPts: P2[] = [];
  for (let i = 0; i <= wSegs; i++) {
    const s = -1 + (2 * i) / wSegs;
    const t = W_TMID + s * W_HT;
    wheelBodyPts.push(mProj(crownLeftU, deckY(crownLeftU, t) + wheelArchH(s), t * HL));
  }
  for (let i = wSegs; i >= 0; i--) {
    const s = -1 + (2 * i) / wSegs;
    const t = W_TMID + s * W_HT;
    wheelBodyPts.push(mProj(WHEEL_HW, deckY(WHEEL_HW, t) + wheelArchH(s) * 0.92, t * HL));
  }
  const wheelBody = smoothClosed(wheelBodyPts);

  // Crisp subtle highlight catching upper-left ridge of the arched scroll wheel crown
  const wheelHiPts: P2[] = [];
  for (let i = 1; i <= wSegs - 1; i++) {
    const s = -1 + (2 * i) / wSegs;
    const t = W_TMID + s * W_HT;
    wheelHiPts.push(
      mProj(crownLeftU + 0.25, deckY(crownLeftU + 0.25, t) + wheelArchH(s) + 0.12, t * HL)
    );
  }
  const wheelHighlight = smoothOpen(wheelHiPts);

  // 5 fine 3D-projected cross-tread grooves curving over the arched cylinder crown
  const treadStations = [-0.64, -0.32, 0, 0.32, 0.64];
  const wheelTreads: string[] = treadStations.map((s) => {
    const t = W_TMID + s * W_HT;
    const ah = wheelArchH(s);
    const pts: P2[] = [];
    for (let j = 0; j <= 6; j++) {
      const f = j / 6;
      const u = crownLeftU + 0.35 + (WHEEL_HW - 0.35 - (crownLeftU + 0.35)) * f;
      const uRel = (u - (crownLeftU + WHEEL_HW) / 2) / ((WHEEL_HW - crownLeftU) / 2);
      const crownCurve = 0.22 * (1 - uRel * uRel);
      pts.push(mProj(u, deckY(u, t) + ah * (0.98 - 0.05 * f) + crownCurve, t * HL));
    }
    return smoothOpen(pts);
  });

  // --- 9. Crisp Tiny Subtle DPI / Status Indicator Dot Behind Scroll Wheel ---
  // Seated cleanly on the click deck just behind the scroll wheel, tucked inside the silhouette below top rim
  const dpiPt = shellProj(-0.14, -0.28, -0.35);
  const dpiDot = { cx: r1(dpiPt[0]), cy: r1(dpiPt[1]), r: 0.9 };

  // --- 10. Two Ultra-Sleek, Slim, Flush Dark-Indigo Ergonomic Thumb Pills ---
  // Tucked cleanly along the upper-left ergonomic thumb crease (uNorm = -0.96, thin vertical profile)
  const buildThumbPill = (tStart: number, tEnd: number): { fill: string; highlight: string } => {
    const tMid = (tStart + tEnd) / 2;
    const tHalf = (tEnd - tStart) / 2;
    const pillHalfH = 0.96; // ultra-slim flush matte side pills
    const pillPts: P2[] = [];
    const steps = 20;

    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      // Sleek elongated capsule shape in (t, h) along the curved left ergonomic crease
      const t = tMid + Math.sign(ca) * Math.pow(Math.abs(ca), 0.62) * tHalf;
      const hRel = Math.sign(sa) * Math.pow(Math.abs(sa), 0.85) * pillHalfH;
      const yCenter = PAD_H + waistH(t) + 1.5;
      // Tuck flush onto the curved left shell surface at uNorm = -0.97 (minimal relief)
      const uBase = -halfWidthSide(t, true) * 0.97 - 0.16;
      const u = uBase + (hRel < 0 ? Math.abs(hRel) * 0.24 : 0);
      pillPts.push(mProj(u, yCenter + hRel, t * HL));
    }

    // Delicate top hairline catching soft monitor light ONLY on the upper lip of each pill
    const hiPts: P2[] = [];
    for (let i = 0; i <= 8; i++) {
      const f = -0.78 + (1.56 * i) / 8;
      const t = tMid + f * tHalf;
      const yTop = PAD_H + waistH(t) + 1.5 + pillHalfH * 0.9;
      const uTop = -halfWidthSide(t, true) * 0.97 - 0.16;
      hiPts.push(mProj(uTop, yTop, t * HL));
    }

    return {
      fill: smoothClosed(pillPts),
      highlight: smoothOpen(hiPts),
    };
  };

  const frontThumb = buildThumbPill(-0.30, -0.06);
  const backThumb = buildThumbPill(0.02, 0.24);

  // --- 11. Delicate Partial Rim Highlight (ONLY monitor-lit upper-left & top ridge) ---
  // Extract points from shellSil.pts whose angle around centroid lies in the upper-left lit arc:
  // screen angles: 0=right, -PI/2=top, ±PI=left, +PI/2=bottom.
  // Lit arc runs smoothly from left-lower flank (+152deg) through left/nose (180deg/-180deg)
  // up over top palm crown (-90deg) fading smoothly around upper-right (-32deg).
  const rimPts: P2[] = [];
  const totalSil = shellSil.pts.length;
  // Build wrapped list sorted cleanly along the lit sweep [152deg -> 328deg] in [0, 360)
  const startDeg = 152;
  const endDeg = 328;
  const angled: { deg: number; pt: P2 }[] = [];
  for (let i = 0; i < totalSil; i++) {
    const [px, py] = shellSil.pts[i];
    let deg = (Math.atan2(py - shellSil.cy, px - shellSil.cx) * 180) / Math.PI;
    if (deg < 0) deg += 360;
    if (deg >= startDeg && deg <= endDeg) {
      // Pull inward by 0.35px so the rim light hugs cleanly inside the sculpted shell silhouette
      const dx = px - shellSil.cx;
      const dy = py - shellSil.cy;
      const d = Math.hypot(dx, dy) || 1;
      angled.push({ deg, pt: [px - (dx / d) * 0.35, py - (dy / d) * 0.35] });
    }
  }
  angled.sort((a, b) => a.deg - b.deg);
  for (const item of angled) rimPts.push(item.pt);
  const rimHighlight = smoothOpen(rimPts);

  // --- 12. Exact Screen-Space Gradient Coordinates ---
  const litStart = shellProj(-0.68, -0.78);
  const shadowEnd = shellProj(0.72, 0.78);
  const gradBox: GradVec = {
    x1: r1(litStart[0]),
    y1: r1(litStart[1]),
    x2: r1(shadowEnd[0]),
    y2: r1(shadowEnd[1]),
  };

  const wFrontTop = mProj(crownLeftU, deckY(crownLeftU, W_T0) + WHEEL_RISE, W_T0 * HL);
  const wBackBot = mProj(WHEEL_HW, deckY(WHEEL_HW, W_T1), W_T1 * HL);
  const wheelGradBox: GradVec = {
    x1: r1(wFrontTop[0]),
    y1: r1(wFrontTop[1]),
    x2: r1(wBackBot[0]),
    y2: r1(wBackBot[1]),
  };

  const wRingTop = mProj(-WHEEL_HW, deckY(-WHEEL_HW, W_TMID) + WHEEL_RISE, W_TMID * HL);
  const wRingBot = mProj(-WHEEL_HW, deckY(-WHEEL_HW, W_TMID) - 0.35, W_TMID * HL);
  const wheelRingGradBox: GradVec = {
    x1: r1(wRingTop[0]),
    y1: r1(wRingTop[1]),
    x2: r1(wRingBot[0]),
    y2: r1(wRingBot[1]),
  };

  const sheenStart = shellProj(-0.55, -0.45);
  const sheenEnd = shellProj(0.08, 0.48);
  const sheenGradBox: GradVec = {
    x1: r1(sheenStart[0]),
    y1: r1(sheenStart[1]),
    x2: r1(sheenEnd[0]),
    y2: r1(sheenEnd[1]),
  };

  return {
    ambientShadow,
    contactShadow,
    chassisBase,
    chassisRim,
    shellSilhouette,
    leftPaddle,
    rightPaddle,
    palmCrownSheen,
    thumbScoopShadow,
    hingeSeam,
    hingeHighlight,
    centerSplit,
    wheelWell,
    wheelLeftRing,
    wheelBody,
    wheelHighlight,
    wheelTreads,
    dpiDot,
    thumbBtnFront: frontThumb.fill,
    thumbBtnFrontHighlight: frontThumb.highlight,
    thumbBtnBack: backThumb.fill,
    thumbBtnBackHighlight: backThumb.highlight,
    rimHighlight,
    gradBox,
    wheelGradBox,
    wheelRingGradBox,
    sheenGradBox,
    bbox: shellSil.bbox,
  };
}

export const mouse: MouseGeometry = buildMouse();
