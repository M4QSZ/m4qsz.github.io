// Unified pinhole-3D monitor assembly (stand base, sculpted aluminum neck, VESA hinge & screen rig)
// Shares the exact camera (F=1040, VX=800, VY=460, CAM_Y=300) and yaw (PAD_YAW=21deg) with the
// deskmat, mechanical keyboard, and wireless mouse so base -> neck -> screen share one unbroken perspective.
import {
  F,
  VX,
  VY,
  PAD_YAW,
  frame,
  proj,
  poly,
  linePath,
  smoothOpen,
  smoothClosed,
  roundedRectLocal,
  r1,
  type P2,
} from './projection';

export interface MonitorCssRig {
  /** Perspective distance matching projection.ts F=1040 (65cqw) */
  perspectiveCqw: string;
  /** Perspective origin matching projection.ts (VX=800, VY=460) in .bench coordinates */
  perspectiveOrigin: string;
  /** 2x supersampled layout width (% of .bench width) */
  widthPct: string;
  /** 2x supersampled layout left (% of .bench width) */
  leftPct: string;
  /** 2x supersampled layout top (% of .bench height) */
  topPct: string;
  /** World-Z translation into shared pinhole space (cqw) */
  translateZCqw: string;
  /** Exact yaw rotation matching standFrame (-21deg) */
  rotateYDeg: string;
}

export interface MonitorAssemblyGeometry {
  /** Projected desk shadows under the stand base */
  baseAmbientShadow: string;
  baseContactShadow: string;
  /** Recessed dark rubber foot under-bevel */
  baseFootBevel: string;
  /** True 3D extruded metallic front/side rim wall connecting bottom to top deck */
  baseFrontWall: string;
  /** Brushed anodized aluminum top deck */
  baseTopDeck: string;
  /** Subtle monitor glow reflection pool across the front brushed deck (clipped to baseTopDeck) */
  baseScreenGlow: string;
  /** Selective front + left machined chamfer catchlight (no harsh back-right outline) */
  baseFrontRimHighlight: string;
  /** Subtle dark hairline separating rear top edge from wood */
  baseBackEdgeShade: string;
  /** Cast & contact shadows of the aluminum column onto baseTopDeck (clipped to baseTopDeck) */
  neckBaseAmbientShadow: string;
  neckBaseContactShadow: string;
  /** Curved machined L-bend collar where column flares cleanly into baseTopDeck */
  neckFootCollar: string;
  neckFootFilletHighlight: string;
  /** True 3D left thickness face of the column (visible since camU < -neckHalfWidth) */
  neckLeftSide: string;
  /** Subtle back-right edge thickness bevel */
  neckRightBevel: string;
  /** Main brushed anodized aluminum column front face */
  neckFrontFace: string;
  /** Subtle vertical anodized brushed highlight band along left-center of column */
  neckFrontSheen: string;
  /** Crisp machined left-corner specular chamfer running from VESA down into foot collar */
  neckLeftChamfer: string;
  /** Subtle dark anodized right-corner contour line */
  neckRightEdgeLine: string;
  /** Overhanging monitor chin cast shadows falling onto upper stand column (clipped to neckFrontFace) */
  neckChinShadowSoft: string;
  neckChinShadowTight: string;
  /** Dark anodized rear VESA articulation hub behind bottom monitor bezel */
  vesaHubBody: string;
  vesaHubLeftEdge: string;
  vesaHubLipShadow: string;
  /** Projected front bezel outline (useful for exact glow/alignment checks) */
  screenOutline: string;
  /** Projected key anchor points for cable & shadow alignment */
  anchors: {
    botLeft: P2;
    botRight: P2;
    topLeft: P2;
    topRight: P2;
    neckLeftAtCableY: number;
    neckRightAtCableY: number;
    chinYAtDpCable: number;
    chinYAtPowerCable: number;
  };
  /** Exact CSS 3D rig parameters placing <svg class="monitor"> in the identical pinhole camera */
  css: MonitorCssRig;
  /** Gradient vectors in SVG userSpaceOnUse aligned to the projected stand geometry */
  grad: {
    baseTop: { x1: number; y1: number; x2: number; y2: number };
    baseWall: { x1: number; y1: number; x2: number; y2: number };
    baseGlow: { cx: number; cy: number; rx: number; ry: number };
    neckFront: { x1: number; y1: number; x2: number; y2: number };
    neckSide: { x1: number; y1: number; x2: number; y2: number };
    neckSheen: { x1: number; y1: number; x2: number; y2: number };
  };
}

// Shared workstation alignment: exact same yaw (21deg) as deskmat, keyboard & mouse
export const STAND_X = 602;
export const STAND_Z = 1282;
export const STAND_YAW = PAD_YAW;

// Monitor panel physical world dimensions (exact 420:266 aspect ratio of <svg class="monitor">)
const MON_W = 456;
const MON_H = MON_W * (266 / 420); // 288.8
const MON_Y_BOT = 100; // bottom bezel clearance above desk surface (y=0)
const MON_Y_MID = MON_Y_BOT + MON_H / 2; // 244.4
const MON_V = 16; // front glass plane sits 16 world units forward of stand center

// Stand base dimensions
const BASE_W = 234;
const BASE_D = 122;
const BASE_H = 7.4;
const BASE_RAD = 11.5;

const sf = frame(STAND_X, STAND_Z, STAND_YAW);
const p = (u: number, y: number, v: number): P2 => proj(...sf.toWorld(u, y, v));

function ribbon(edgeA: P2[], edgeB: P2[]): string {
  return poly([...edgeA, ...[...edgeB].reverse()]);
}

function buildMonitorAssembly(): MonitorAssemblyGeometry {
  // --- 1. Stand Base (true 3D extruded rounded-rect aluminum plate) ---
  const baseOuter = roundedRectLocal(BASE_W, BASE_D, BASE_RAD, 5);
  const baseTopLocal = roundedRectLocal(BASE_W - 4.4, BASE_D - 4.4, BASE_RAD - 1.5, 5);
  const baseFootLocal = roundedRectLocal(BASE_W - 3.0, BASE_D - 3.0, BASE_RAD - 1.0, 4);

  // Soft ambient + tight contact shadows on wooden desk (y = 0)
  const baseAmbientShadow = poly(
    roundedRectLocal(BASE_W + 24, BASE_D + 20, BASE_RAD + 6, 4).map(([u, v]) =>
      p(u + 9, 0, v + 7)
    )
  );
  const baseContactShadow = poly(
    roundedRectLocal(BASE_W + 6, BASE_D + 5, BASE_RAD + 1.5, 4).map(([u, v]) =>
      p(u + 2.2, 0, v + 2.2)
    )
  );

  // Subtle recessed dark foot bevel along bottom contact (matches full outer footprint so back bevel is watertight)
  const baseFootBevel = poly(baseOuter.map(([u, v]) => p(u, 0, v)));

  // Project bottom & top rings for clean 3D extruded perimeter wall
  const botRing = baseOuter.map(([u, v]) => p(u, 0.8, v));
  const topRing = baseTopLocal.map(([u, v]) => p(u, BASE_H, v));

  // Build visible front/side silhouette ribbon by taking the full closed loop from leftmost
  // projected vertex along the lower/front arc to the rightmost projected vertex
  let minXIdx = 0;
  let maxXIdx = 0;
  for (let i = 1; i < botRing.length; i++) {
    if (botRing[i][0] < botRing[minXIdx][0]) minXIdx = i;
    if (botRing[i][0] > botRing[maxXIdx][0]) maxXIdx = i;
  }
  const nPts = botRing.length;
  // Walk clockwise from maxXIdx -> minXIdx (which traverses the front edge + front corners!)
  const frontIndices: number[] = [];
  let idx = maxXIdx;
  for (let step = 0; step <= nPts; step++) {
    frontIndices.push(idx);
    if (idx === minXIdx) break;
    idx = (idx + 1) % nPts;
  }
  const baseFrontWall = ribbon(
    frontIndices.map((i) => topRing[i]),
    frontIndices.map((i) => botRing[i])
  );

  const baseTopDeck = poly(topRing);

  // Soft cool indigo reflection pool of the screen across the front brushed aluminum deck
  const baseScreenGlow = smoothClosed([
    p(-76, BASE_H + 0.1, 8),
    p(0, BASE_H + 0.1, 4),
    p(74, BASE_H + 0.1, 10),
    p(92, BASE_H + 0.1, 44),
    p(0, BASE_H + 0.1, 52),
    p(-86, BASE_H + 0.1, 42),
  ]);

  // Selective front + left machined chamfer catchlight derived directly from exact topRing vertices
  // (zero Catmull-Rom overshoot on long straight edges -> 0.0px corner alignment!)
  let topMinXIdx = 0;
  let topMaxXIdx = 0;
  for (let i = 1; i < topRing.length; i++) {
    if (topRing[i][0] < topRing[topMinXIdx][0]) topMinXIdx = i;
    if (topRing[i][0] > topRing[topMaxXIdx][0]) topMaxXIdx = i;
  }
  const nTop = topRing.length;
  // Walk counter-clockwise (-1) from left-rear along the left edge -> front-left corner -> front edge -> front-right arc.
  const rimPts: P2[] = [];
  const startRim = (topMinXIdx + 2) % nTop;
  const endRim = (topMaxXIdx + 2) % nTop;
  let ri = startRim;
  for (let step = 0; step <= nTop; step++) {
    rimPts.push(topRing[ri]);
    if (ri === endRim) break;
    ri = (ri - 1 + nTop) % nTop;
  }
  const baseFrontRimHighlight = linePath(rimPts);

  // Subtle dark contour along the exact back-left -> back -> back-right -> right top edges
  const backPts: P2[] = [];
  let bi = startRim;
  for (let step = 0; step <= nTop; step++) {
    backPts.push(topRing[bi]);
    if (bi === endRim) break;
    bi = (bi + 1) % nTop;
  }
  const baseBackEdgeShade = linePath(backPts);

  // --- 2. Sculpted 3D Brushed-Aluminum Stand Column / Neck ---
  // Anchored dead-center (u=0) in the rear half of baseTopDeck (v_front=-14, v_back=-36),
  // curving smoothly into a machined L-foot collar at bottom and angling slightly forward
  // as it rises up into the VESA mount behind the monitor panel (y=124).
  const NECK_STEPS = 12;
  const neckY0 = BASE_H;
  const neckY1 = MON_Y_BOT + 26; // tucks 26 world units behind the monitor bezel

  // Parametric neck profile along t in [0..1] (0 = stand base, 1 = behind monitor)
  const neckHalfW = (t: number) => {
    // Gentle machined flare at the base foot (t < 0.18), sleek taper upward
    const footFlare = 3.2 * Math.pow(Math.max(0, 1 - t / 0.22), 2.2);
    return 32.5 - 4.0 * t + footFlare;
  };
  const neckFrontV = (t: number) => {
    // Sweeps slightly forward at the very bottom into a curved L-fillet onto baseTopDeck,
    // then leans gently forward toward the monitor VESA mount
    const footCurve = 6.5 * Math.pow(Math.max(0, 1 - t / 0.2), 2.4);
    return -15.5 + 11.5 * t + footCurve;
  };
  const neckBackV = (t: number) => -37.0 + 14.5 * t;

  const frontLeftPts: P2[] = [];
  const frontRightPts: P2[] = [];
  const backLeftPts: P2[] = [];
  const backRightPts: P2[] = [];
  const sheenLeftPts: P2[] = [];
  const sheenRightPts: P2[] = [];

  for (let i = 0; i <= NECK_STEPS; i++) {
    const t = i / NECK_STEPS;
    const y = neckY0 + (neckY1 - neckY0) * t;
    const hw = neckHalfW(t);
    const vf = neckFrontV(t);
    const vb = neckBackV(t);
    frontLeftPts.push(p(-hw, y, vf));
    frontRightPts.push(p(hw, y, vf));
    backLeftPts.push(p(-hw, y, vb));
    backRightPts.push(p(hw, y, vb));
    sheenLeftPts.push(p(-hw * 0.72, y, vf + 0.15));
    sheenRightPts.push(p(-hw * 0.22, y, vf + 0.15));
  }

  // True 3D left thickness face (clearly visible from camU ≈ -101)
  const neckLeftSide = ribbon(backLeftPts, frontLeftPts);
  // Subtle right thickness bevel
  const neckRightBevel = ribbon(frontRightPts, backRightPts);
  // Main sculpted brushed-aluminum front column face
  const neckFrontFace = ribbon(frontLeftPts, frontRightPts);
  // Satin vertical brushed-aluminum sheen strip catching left studio light
  const neckFrontSheen = ribbon(sheenLeftPts, sheenRightPts);

  // Crisp machined specular chamfer along front-left edge
  const neckLeftChamfer = smoothOpen(
    Array.from({ length: NECK_STEPS + 1 }, (_, i) => {
      const t = i / NECK_STEPS;
      const y = neckY0 + (neckY1 - neckY0) * t;
      return p(-neckHalfW(t) + 1.3, y, neckFrontV(t) + 0.1);
    })
  );

  // Subtle dark right-edge contour defining the sharp machined corner
  const neckRightEdgeLine = smoothOpen(frontRightPts);

  // Grounded shadows cast by the column onto baseTopDeck (clipped strictly to baseTopDeck)
  const neckBaseAmbientShadow = smoothClosed([
    p(-40, BASE_H + 0.15, -40),
    p(38, BASE_H + 0.15, -40),
    p(54, BASE_H + 0.15, -16),
    p(48, BASE_H + 0.15, 2),
    p(10, BASE_H + 0.15, 5),
    p(-34, BASE_H + 0.15, -2),
    p(-43, BASE_H + 0.15, -18),
  ]);
  const neckBaseContactShadow = smoothClosed([
    p(-38.5, BASE_H + 0.18, -38),
    p(37.5, BASE_H + 0.18, -38),
    p(40.5, BASE_H + 0.18, -8),
    p(35.5, BASE_H + 0.18, -4.5),
    p(-35.5, BASE_H + 0.18, -5.5),
    p(-39.5, BASE_H + 0.18, -12),
  ]);

  // Machined L-foot transition collar aligned seamlessly to frontLeftPts[0]..frontRightPts[0]
  const footHw0 = neckHalfW(0);
  const footV0 = neckFrontV(0);
  const neckFootCollar = poly([
    p(-footHw0 - 0.6, BASE_H + 0.15, footV0 + 0.6),
    p(footHw0 + 0.6, BASE_H + 0.15, footV0 + 0.6),
    p(footHw0 - 1.2, BASE_H + 4.8, footV0 - 4.2),
    p(-footHw0 + 1.2, BASE_H + 4.8, footV0 - 4.2),
  ]);
  const neckFootFilletHighlight = linePath([
    p(-footHw0 + 1.5, BASE_H + 1.1, footV0 - 0.3),
    p(footHw0 - 2.0, BASE_H + 1.1, footV0 - 0.3),
  ]);

  // Realistic overhanging cast shadows from the monitor bottom chin onto the upper column
  // Angled along the exact 3D monitor plane so shadow edges run parallel to the bottom bezel!
  const neckChinShadowSoft = poly([
    p(-34, MON_Y_BOT + 18, -3),
    p(34, MON_Y_BOT + 18, -3),
    p(34, MON_Y_BOT - 24, -10.5),
    p(-34, MON_Y_BOT - 18, -10.5),
  ]);
  const neckChinShadowTight = poly([
    p(-34, MON_Y_BOT + 18, -3),
    p(34, MON_Y_BOT + 18, -3),
    p(34, MON_Y_BOT - 9, -7.2),
    p(-34, MON_Y_BOT - 6, -7.2),
  ]);

  // --- 3. Rear VESA Articulation Hub (peeking cleanly behind monitor bottom center) ---
  const vesaHubBody = poly([
    p(-37, MON_Y_BOT - 3.5, -1),
    p(37, MON_Y_BOT - 3.5, -1),
    p(37, MON_Y_BOT + 22, -1),
    p(-37, MON_Y_BOT + 22, -1),
  ]);
  const vesaHubLeftEdge = poly([
    p(-37, MON_Y_BOT - 3.5, -14),
    p(-37, MON_Y_BOT - 3.5, -1),
    p(-37, MON_Y_BOT + 22, -1),
    p(-37, MON_Y_BOT + 22, -14),
  ]);
  const vesaHubLipShadow = poly([
    p(-39, MON_Y_BOT - 4.2, -2),
    p(39, MON_Y_BOT - 4.2, -2),
    p(36, MON_Y_BOT + 3, -1),
    p(-36, MON_Y_BOT + 3, -1),
  ]);

  // --- 4. Exact Projected Screen Corners & Shared-Camera CSS 3D Rig ---
  const hw = MON_W / 2;
  const hh = MON_H / 2;
  const topLeft = p(-hw, MON_Y_MID + hh, MON_V);
  const topRight = p(hw, MON_Y_MID + hh, MON_V);
  const botRight = p(hw, MON_Y_MID - hh, MON_V);
  const botLeft = p(-hw, MON_Y_MID - hh, MON_V);
  const screenOutline = poly([topLeft, topRight, botRight, botLeft]);

  const [monCx, monCy, monCz] = sf.toWorld(0, MON_Y_MID, MON_V);
  const px = VX + monCx; // .bench x (1600 space)
  const py = 100 - monCy; // .bench y (since VY=460, desk sill=660 -> -200 + (300 - monCy))
  const pz = F - monCz; // CSS Z in .monitor-rig

  const css: MonitorCssRig = {
    perspectiveCqw: `${(F / 16).toFixed(4)}cqw`,
    perspectiveOrigin: `${((VX / 1600) * 100).toFixed(4)}% ${(((VY - 660) / 1080) * 100).toFixed(4)}%`,
    widthPct: `${(((MON_W * 2) / 1600) * 100).toFixed(4)}%`,
    leftPct: `${(((px - MON_W) / 1600) * 100).toFixed(4)}%`,
    topPct: `${(((py - MON_H) / 1080) * 100).toFixed(4)}%`,
    translateZCqw: `${(pz / 16).toFixed(4)}cqw`,
    rotateYDeg: `${-STAND_YAW}deg`,
  };

  // Exact cable intersection anchors for cables.ts
  const botSlope = (botRight[1] - botLeft[1]) / (botRight[0] - botLeft[0]);
  const cableRefPtLeft = p(-33.5, 22, -16);
  const cableRefPtRight = p(33.5, 22, -16);

  // Gradient vectors aligned directly to projected 3D geometry
  const baseTopGrad0 = p(-BASE_W / 2, BASE_H, BASE_D / 2);
  const baseTopGrad1 = p(BASE_W / 2, BASE_H, -BASE_D / 2);
  const baseWallGrad0 = p(-BASE_W / 2, BASE_H, BASE_D / 2);
  const baseWallGrad1 = p(BASE_W / 2, 0, BASE_D / 2);
  const baseGlowCenter = p(0, BASE_H, 28);
  const neckGrad0 = p(-34, 52, -12);
  const neckGrad1 = p(34, 52, -12);
  const neckSide0 = p(-34, MON_Y_BOT, -10);
  const neckSide1 = p(-34, BASE_H, -34);

  return {
    baseAmbientShadow,
    baseContactShadow,
    baseFootBevel,
    baseFrontWall,
    baseTopDeck,
    baseScreenGlow,
    baseFrontRimHighlight,
    baseBackEdgeShade,
    neckBaseAmbientShadow,
    neckBaseContactShadow,
    neckFootCollar,
    neckFootFilletHighlight,
    neckLeftSide,
    neckRightBevel,
    neckFrontFace,
    neckFrontSheen,
    neckLeftChamfer,
    neckRightEdgeLine,
    neckChinShadowSoft,
    neckChinShadowTight,
    vesaHubBody,
    vesaHubLeftEdge,
    vesaHubLipShadow,
    screenOutline,
    anchors: {
      botLeft,
      botRight,
      topLeft,
      topRight,
      neckLeftAtCableY: r1(cableRefPtLeft[0]),
      neckRightAtCableY: r1(cableRefPtRight[0]),
      chinYAtDpCable: r1(botLeft[1] + (1228 - botLeft[0]) * botSlope),
      chinYAtPowerCable: r1(botLeft[1] + (1318 - botLeft[0]) * botSlope),
    },
    css,
    grad: {
      baseTop: {
        x1: r1(baseTopGrad0[0]),
        y1: r1(baseTopGrad0[1]),
        x2: r1(baseTopGrad1[0]),
        y2: r1(baseTopGrad1[1]),
      },
      baseWall: {
        x1: r1(baseWallGrad0[0]),
        y1: r1(baseWallGrad0[1]),
        x2: r1(baseWallGrad1[0]),
        y2: r1(baseWallGrad1[1]),
      },
      baseGlow: {
        cx: r1(baseGlowCenter[0]),
        cy: r1(baseGlowCenter[1]),
        rx: 78,
        ry: 17,
      },
      neckFront: {
        x1: r1(neckGrad0[0]),
        y1: r1(neckGrad0[1]),
        x2: r1(neckGrad1[0]),
        y2: r1(neckGrad1[1]),
      },
      neckSide: {
        x1: r1(neckSide0[0]),
        y1: r1(neckSide0[1]),
        x2: r1(neckSide1[0]),
        y2: r1(neckSide1[1]),
      },
      neckSheen: {
        x1: r1(neckGrad0[0]),
        y1: r1(p(-20, MON_Y_BOT, -8)[1]),
        x2: r1(neckGrad0[0] + 18),
        y2: r1(p(-20, BASE_H, -15)[1]),
      },
    },
  };
}

export const monitor = buildMonitorAssembly();
