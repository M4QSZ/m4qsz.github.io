// Physically grounded twin rear monitor cables (DisplayPort / USB-C + AC Power) for Workbench.astro.
// Routes both cables cleanly behind the aluminum monitor stand neck, sweeps organically across the
// back wooden desk corridor behind the stand base, and tucks completely behind the foreground-right
// ceramic plant pot (x = 1568). Leaves the open wooden desk (x < 1200) 100% clean with zero grommet.
import { r1, smoothClosed, smoothOpen, type P2 } from './projection';
import { monitor } from './monitor';

export type CableId = 'power' | 'displayport';

export interface CubicSegment {
  p0: P2;
  c1: P2;
  c2: P2;
  p3: P2;
}

export interface StudioCable {
  id: CableId;
  label: string;
  width: number;
  sheathStroke: string;
  path: string;
  coreStroke: string;
  coreWidth: number;
  corePath: string;
  highlightStroke: string;
  highlightWidth: number;
  highlightOpacity: number;
  highlightPath: string;
  ambientShadowPath: string;
  contactShadowPath: string;
  shadowStrokePath: string;
  start: P2;
  end: P2;
}

export interface CableShadowPath {
  id: CableId;
  ambientPath: string;
  ambientFill: string;
  ambientOpacity: number;
  contactPath: string;
  contactFill: string;
  contactOpacity: number;
  strokePath: string;
  strokeWidth: number;
}

export interface CableOcclusionShadow {
  id: string;
  cableId: CableId;
  path: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
}

export interface StudioCablesGeometry {
  cables: StudioCable[];
  displayPort: StudioCable;
  power: StudioCable;
  cableShadowPaths: CableShadowPath[];
  occlusionShadows: CableOcclusionShadow[];
}

export const CABLE_PALETTE = {
  sheath: '#111026',
  core: '#1a1838',
  highlight: '#7d75c6',
  ambientShadow: '#080717',
  contactShadow: '#050411',
  occlusion: '#070614',
} as const;

// Upper-left studio key light (warm lamp + overhead indigo monitor glow + forward camera bias)
// Normalized 3D vector pointing toward the light source: produces continuous, jump-free
// cylindrical specular ridges along both vertical drops and horizontal desk sweeps.
const LIGHT_DIR: readonly [number, number, number] = [-0.36, -0.84, 0.41];

// Wooden desk back rim sits at y = 660 (stroke-width 2 -> y = 659..661).
// Keep every desk shadow vertex strictly below the bright #eca3a9 rim line.
const DESK_SHADOW_MIN_Y = 661.4;

interface SampledPoint {
  x: number;
  y: number;
  tx: number;
  ty: number;
  s: number;
}

function evalCubic(seg: CubicSegment, t: number): Omit<SampledPoint, 's'> {
  const { p0, c1, c2, p3 } = seg;
  const u = 1 - t;
  const x =
    u * u * u * p0[0] +
    3 * u * u * t * c1[0] +
    3 * u * t * t * c2[0] +
    t * t * t * p3[0];
  const y =
    u * u * u * p0[1] +
    3 * u * u * t * c1[1] +
    3 * u * t * t * c2[1] +
    t * t * t * p3[1];
  const dx =
    3 * u * u * (c1[0] - p0[0]) +
    6 * u * t * (c2[0] - c1[0]) +
    3 * t * t * (p3[0] - c2[0]);
  const dy =
    3 * u * u * (c1[1] - p0[1]) +
    6 * u * t * (c2[1] - c1[1]) +
    3 * t * t * (p3[1] - c2[1]);
  const len = Math.hypot(dx, dy) || 1;
  return { x, y, tx: dx / len, ty: dy / len };
}

function cubicChainPath(segs: CubicSegment[]): string {
  if (segs.length === 0) return '';
  let d = `M${r1(segs[0].p0[0])} ${r1(segs[0].p0[1])}`;
  for (const { c1, c2, p3 } of segs) {
    d += `C${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${r1(p3[0])} ${r1(p3[1])}`;
  }
  return d;
}

function sampleChain(segs: CubicSegment[], stepsPerSeg = 40): SampledPoint[] {
  const pts: SampledPoint[] = [];
  let arc = 0;
  for (let s = 0; s < segs.length; s++) {
    const startI = s === 0 ? 0 : 1;
    for (let i = startI; i <= stepsPerSeg; i++) {
      const p = evalCubic(segs[s], i / stepsPerSeg);
      if (pts.length > 0) {
        const prev = pts[pts.length - 1];
        arc += Math.hypot(p.x - prev.x, p.y - prev.y);
      }
      pts.push({ ...p, s: arc });
    }
  }
  return pts;
}

function resampleByStep(pts: SampledPoint[], minStep: number): SampledPoint[] {
  if (pts.length <= 2) return pts;
  const out: SampledPoint[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    if (pts[i].s - out[out.length - 1].s >= minStep) {
      out.push(pts[i]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// Exact 3D circular-cylinder specular ridge offset for directional light L = (lx, ly, lz):
// Maximizes dot(sin(phi)*N_perp + cos(phi)*Z, L) -> sin(phi*) = dot(N_perp, L) / hypot(dot(N_perp, L), lz).
function cylinderLightOffset(p: SampledPoint, offsetRadius: number): P2 {
  const nx = p.ty;
  const ny = -p.tx;
  const dotNL = nx * LIGHT_DIR[0] + ny * LIGHT_DIR[1];
  const sinPhi = dotNL / Math.hypot(dotNL, LIGHT_DIR[2]);
  return [p.x + nx * offsetRadius * sinPhi, p.y + ny * offsetRadius * sinPhi];
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

interface ShadowRibbonOptions {
  startY: number;
  rampIn: number;
  rampOut: number;
  halfWidth: number;
  dxGround: number;
  dyGround: number;
  hoverShiftX: number;
  hoverShiftY: number;
  hoverSpan: number;
}

// Builds a smoothly tapered filled shadow ribbon strictly on the wooden desk surface (y >= 661.4).
// While the descending cable hovers just above the back desk edge, its shadow shifts subtly down-right
// away from the upper-left light and converges smoothly directly underneath the sheath on touchdown.
function buildDeskShadowRibbon(pts: SampledPoint[], opts: ShadowRibbonOptions): string {
  const idx0 = pts.findIndex((p) => p.y >= opts.startY);
  if (idx0 < 0 || idx0 >= pts.length - 2) return '';
  const sub = resampleByStep(pts.slice(idx0), 10);
  if (sub.length < 3) return '';

  const s0 = sub[0].s;
  const s1 = sub[sub.length - 1].s;
  const upper: P2[] = [];
  const lower: P2[] = [];

  for (let i = 0; i < sub.length; i++) {
    const p = sub[i];
    const dIn = p.s - s0;
    const dOut = s1 - p.s;
    const env = smoothstep(0, opts.rampIn, dIn) * smoothstep(0, opts.rampOut, dOut);
    const hover = 1 - smoothstep(0, opts.hoverSpan, dIn);
    const cx = p.x + opts.dxGround + hover * opts.hoverShiftX;
    const cy = Math.max(DESK_SHADOW_MIN_Y, p.y + opts.dyGround + hover * opts.hoverShiftY);
    const nx = p.ty;
    const ny = -p.tx;
    const hw = opts.halfWidth * env;

    if (i === 0 || i === sub.length - 1) {
      upper.push([cx, cy]);
    } else {
      upper.push([cx + nx * hw, Math.max(DESK_SHADOW_MIN_Y, cy + ny * hw)]);
      lower.push([cx - nx * hw, Math.max(DESK_SHADOW_MIN_Y, cy - ny * hw)]);
    }
  }

  return smoothClosed([...upper, ...lower.reverse()]);
}

function interpolateAt(a: SampledPoint, b: SampledPoint, f: number): SampledPoint {
  const tx = a.tx + (b.tx - a.tx) * f;
  const ty = a.ty + (b.ty - a.ty) * f;
  const len = Math.hypot(tx, ty) || 1;
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    tx: tx / len,
    ty: ty / len,
    s: a.s + (b.s - a.s) * f,
  };
}

// Slices a smooth sub-curve between exact arc-length positions [sStart, sEnd].
function sliceByArc(pts: SampledPoint[], sStart: number, sEnd: number): string {
  const lo = Math.max(0, Math.min(sStart, sEnd));
  const hi = Math.min(pts[pts.length - 1].s, Math.max(sStart, sEnd));
  if (hi - lo < 1.5) return '';

  const sliced: SampledPoint[] = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if (b.s < lo) continue;
    if (a.s > hi) break;
    if (sliced.length === 0) {
      const f0 = b.s > a.s ? (lo - a.s) / (b.s - a.s) : 0;
      sliced.push(interpolateAt(a, b, Math.max(0, Math.min(1, f0))));
    }
    if (b.s <= hi) {
      sliced.push(b);
    } else {
      const f1 = b.s > a.s ? (hi - a.s) / (b.s - a.s) : 1;
      sliced.push(interpolateAt(a, b, Math.max(0, Math.min(1, f1))));
      break;
    }
  }

  const compact = resampleByStep(sliced, 4.5);
  return smoothOpen(compact.map((p) => [p.x, p.y]));
}

function findArcWhere(pts: SampledPoint[], pred: (p: SampledPoint) => boolean): number {
  for (let i = 1; i < pts.length; i++) {
    if (pred(pts[i])) {
      return pts[i].s;
    }
  }
  return pts[pts.length - 1].s;
}

// --- Exact C1-continuous studio cable trajectories ---

// 1. Left-port cable (DisplayPort / USB-C, width = 4.6):
// Emerges cleanly behind monitor left of stand neck (1244, 584) -> graceful weighted gravity drape
// down-left to x = 1222 -> curves smoothly onto the wooden desk above standBaseTop (y = 672..679)
// -> passes cleanly BEHIND the aluminum stand neck (x = 1242..1312) -> emerges right of neck and
// sweeps organically across the back wood corridor -> tucks behind ceramic plant pot (1548, 671.5).
const DISPLAYPORT_SEGMENTS: CubicSegment[] = [
  { p0: [1244, 584], c1: [1235, 606], c2: [1222, 624], p3: [1222, 646] },
  { p0: [1222, 646], c1: [1222, 668.5], c2: [1241, 676.6], p3: [1280, 678.8] },
  { p0: [1280, 678.8], c1: [1326.8, 681.44], c2: [1378, 682.0], p3: [1426, 678.4] },
  { p0: [1426, 678.4], c1: [1466.8, 675.34], c2: [1508, 672.9], p3: [1548, 671.5] },
];

// 2. Right-port cable (Monitor AC Power, width = 5.2):
// Emerges cleanly behind monitor right of stand neck (1314, 574) -> descends beside the right edge
// of the aluminum stand neck with natural heavier bend stiffness (minR >= 26px) -> settles smoothly
// onto the back wooden desk at y = 673..664 -> sweeps alongside the DisplayPort cable with organic
// 6.6-9.3px spacing -> tucks cleanly behind the ceramic plant pot (1548, 663.5).
const POWER_SEGMENTS: CubicSegment[] = [
  { p0: [1314, 574], c1: [1316.5, 602], c2: [1320, 626], p3: [1325, 647] },
  { p0: [1325, 647], c1: [1330.25, 669.05], c2: [1354, 674.6], p3: [1396, 673.2] },
  { p0: [1396, 673.2], c1: [1444.3, 671.59], c2: [1494, 665.8], p3: [1548, 663.5] },
];

interface CableBuildConfig {
  id: CableId;
  label: string;
  width: number;
  coreWidth: number;
  highlightWidth: number;
  highlightOpacity: number;
  segments: CubicSegment[];
}

function buildCable(cfg: CableBuildConfig): {
  cable: StudioCable;
  shadow: CableShadowPath;
  dense: SampledPoint[];
} {
  const dense = sampleChain(cfg.segments, 40);
  const offsetSample = resampleByStep(dense, 9);
  const radius = cfg.width / 2;

  // Volumetric satin-matte core biased subtly toward the key light (0.20 * R)
  const corePts = offsetSample.map((p) => cylinderLightOffset(p, radius * 0.2));
  // Crisp 3D tubular specular ridge along the upper-left cylindrical crown (0.58 * R)
  const highlightPts = offsetSample.map((p) => cylinderLightOffset(p, radius * 0.58));

  const ambientShadowPath = buildDeskShadowRibbon(dense, {
    startY: 662.0,
    rampIn: 24,
    rampOut: 16,
    halfWidth: radius + 2.3,
    dxGround: 0.9,
    dyGround: 2.5,
    hoverShiftX: 2.8,
    hoverShiftY: 1.4,
    hoverSpan: 28,
  });

  const contactShadowPath = buildDeskShadowRibbon(dense, {
    startY: 666.0,
    rampIn: 18,
    rampOut: 12,
    halfWidth: radius + 0.55,
    dxGround: 0.45,
    dyGround: 1.75,
    hoverShiftX: 0.9,
    hoverShiftY: 0.5,
    hoverSpan: 18,
  });

  // Grounded-only stroke path (strictly y >= 664.5) for clean fallback or subtle stroke overlays
  const groundedStart = dense.findIndex((p) => p.y >= 664.5);
  const groundedPts = resampleByStep(dense.slice(Math.max(0, groundedStart)), 12);
  const shadowStrokePath = smoothOpen(
    groundedPts.map((p) => [p.x + 0.6, Math.max(DESK_SHADOW_MIN_Y + 0.8, p.y + 2.1)])
  );

  const path = cubicChainPath(cfg.segments);
  const first = cfg.segments[0].p0;
  const last = cfg.segments[cfg.segments.length - 1].p3;

  const cable: StudioCable = {
    id: cfg.id,
    label: cfg.label,
    width: cfg.width,
    sheathStroke: CABLE_PALETTE.sheath,
    path,
    coreStroke: CABLE_PALETTE.core,
    coreWidth: cfg.coreWidth,
    corePath: smoothOpen(corePts),
    highlightStroke: CABLE_PALETTE.highlight,
    highlightWidth: cfg.highlightWidth,
    highlightOpacity: cfg.highlightOpacity,
    highlightPath: smoothOpen(highlightPts),
    ambientShadowPath,
    contactShadowPath,
    shadowStrokePath,
    start: first,
    end: last,
  };

  const shadow: CableShadowPath = {
    id: cfg.id,
    ambientPath: ambientShadowPath,
    ambientFill: CABLE_PALETTE.ambientShadow,
    ambientOpacity: 0.34,
    contactPath: contactShadowPath,
    contactFill: CABLE_PALETTE.contactShadow,
    contactOpacity: 0.62,
    strokePath: shadowStrokePath,
    strokeWidth: r1(cfg.width + 2.6),
  };

  return { cable, shadow, dense };
}

function buildOcclusionTiers(
  baseId: string,
  cableId: CableId,
  pts: SampledPoint[],
  cableWidth: number,
  anchorArc: number,
  hiddenOffset: number,
  tiers: readonly [number, number][]
): CableOcclusionShadow[] {
  const out: CableOcclusionShadow[] = [];
  for (let i = 0; i < tiers.length; i++) {
    const [reach, opacity] = tiers[i];
    const path = sliceByArc(pts, anchorArc + hiddenOffset, anchorArc + reach);
    if (!path) continue;
    out.push({
      id: `${baseId}-${i + 1}`,
      cableId,
      path,
      stroke: CABLE_PALETTE.occlusion,
      strokeWidth: cableWidth,
      opacity,
    });
  }
  return out;
}

export function buildStudioCables(): StudioCablesGeometry {
  const powerBuilt = buildCable({
    id: 'power',
    label: 'Monitor AC Power',
    width: 5.2,
    coreWidth: 3.4,
    highlightWidth: 1.15,
    highlightOpacity: 0.56,
    segments: POWER_SEGMENTS,
  });

  const dpBuilt = buildCable({
    id: 'displayport',
    label: 'DisplayPort / USB-C',
    width: 4.6,
    coreWidth: 3.0,
    highlightWidth: 1.0,
    highlightOpacity: 0.52,
    segments: DISPLAYPORT_SEGMENTS,
  });

  // Soft 3-tier hardware cast occlusion shadows ONTO each cable sheath:
  // 1) Overhanging monitor chin shadow (y ~ 622..628)
  // 2) Aluminum monitor stand neck tuck (left) & directional cast shadow (right)
  // 3) Ceramic plant pot rear crevice shadow (left wall at x ~ 1506)
  const dpChinArc = findArcWhere(dpBuilt.dense, (p) => p.y >= monitor.anchors.chinYAtDpCable);
  const dpNeckInArc = findArcWhere(
    dpBuilt.dense,
    (p) => p.y > 650 && p.x >= monitor.anchors.neckLeftAtCableY
  );
  const dpNeckOutArc = findArcWhere(
    dpBuilt.dense,
    (p) => p.y > 650 && p.x >= monitor.anchors.neckRightAtCableY
  );
  const dpPotArc = findArcWhere(dpBuilt.dense, (p) => p.x >= 1507.0);

  const pwrChinArc = findArcWhere(powerBuilt.dense, (p) => p.y >= monitor.anchors.chinYAtPowerCable);
  const pwrPotArc = findArcWhere(powerBuilt.dense, (p) => p.x >= 1506.0);

  const occlusionShadows: CableOcclusionShadow[] = [
    // Overhanging monitor bottom bezel shadows
    ...buildOcclusionTiers('pwr-chin', 'power', powerBuilt.dense, 5.2, pwrChinArc, -14, [
      [16, 0.11],
      [10, 0.17],
      [5, 0.24],
    ]),
    ...buildOcclusionTiers('dp-chin', 'displayport', dpBuilt.dense, 4.6, dpChinArc, -14, [
      [15, 0.11],
      [9.5, 0.17],
      [4.5, 0.24],
    ]),
    // Monitor stand neck left tuck & directional right cast shadow on DisplayPort cable
    ...buildOcclusionTiers('dp-neck-left', 'displayport', dpBuilt.dense, 4.6, dpNeckInArc, 10, [
      [-11, 0.13],
      [-5.5, 0.22],
    ]),
    ...buildOcclusionTiers('dp-neck-right', 'displayport', dpBuilt.dense, 4.6, dpNeckOutArc, -12, [
      [19, 0.11],
      [12, 0.18],
      [6, 0.25],
    ]),
    // Ceramic plant pot rear left-wall crevice occlusion on both cables
    ...buildOcclusionTiers('pwr-pot', 'power', powerBuilt.dense, 5.2, pwrPotArc, 14, [
      [-11, 0.13],
      [-5, 0.24],
    ]),
    ...buildOcclusionTiers('dp-pot', 'displayport', dpBuilt.dense, 4.6, dpPotArc, 14, [
      [-11, 0.13],
      [-5, 0.24],
    ]),
  ];

  // Ordered back-to-front (power sits slightly further back on the wood than displayport)
  return {
    cables: [powerBuilt.cable, dpBuilt.cable],
    displayPort: dpBuilt.cable,
    power: powerBuilt.cable,
    cableShadowPaths: [powerBuilt.shadow, dpBuilt.shadow],
    occlusionShadows,
  };
}

export const studioCables = buildStudioCables();
export const cables = studioCables.cables;
export const cableShadowPaths = studioCables.cableShadowPaths;
export const cableOcclusionShadows = studioCables.occlusionShadows;
export const cableDisplayPort = studioCables.displayPort;
export const cablePower = studioCables.power;
