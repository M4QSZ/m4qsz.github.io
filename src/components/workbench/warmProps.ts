// Warm-zone 3D props geometry for Workbench.astro:
// 1. Sculpted 3D stoneware ceramic mug handle (lineless, fired-in-one-piece glazed ceramic matching #ceramic)
// 2. Stack of 3 true pinhole-projected 3D hardcover books (overhanging boards, curved spines, recessed page
//    blocks, French hinge grooves, debossed cover frame, raised spine bands, foil rules & trailing ribbon)

import {
  proj,
  frame,
  poly,
  linePath,
  smoothOpen,
  smoothClosed,
  r1,
  type P2,
} from './projection';

export interface GradientStop {
  offset?: string;
  color: string;
  opacity?: string;
}

export interface LinearGradientDef {
  id: string;
  x1: string;
  y1: string;
  x2: string;
  y2: string;
  units?: 'userSpaceOnUse' | 'objectBoundingBox';
  stops: GradientStop[];
}

export interface MugHandleGeometry {
  /** 3D inner-wall clay thickness visible inside the D-loop (render first, behind outerBody) */
  innerThickness: string;
  /** Upward-facing inner ledge along the bottom of the D-loop catching soft bounced lamplight */
  innerFloorLight: string;
  /** Main sculpted stoneware ceramic handle face (compound path: outer silhouette + inner hole, evenodd) */
  outerBody: string;
  /** Broad lamp-facing upper-outer shoulder bevel catching direct overhead golden lamplight */
  topCrest: string;
  /** Soft rounded lower-outer underside shading (zero dark cartoon outline stroke) */
  lowerUnderside: string;
  /** Soft rounded ceiling underside shading along the top interior of the D-hole */
  upperUnderside: string;
  /** Translucent satin ceramic glaze specular ribbon matching the mug's own vertical glaze pass */
  glazeHighlight: string;
  /** Ultra-fine satin glaze catchlight hugging the upper arch crest */
  glazeFineRim: string;
  /** Soft ceramic contact shadows cast onto the mug's left wall beneath joins (render inside wb-mug-body-clip) */
  wallContactShadow: string;
  /** Subtle warm ceramic weld flare seamlessly fusing upper handle stem across the mug boundary (render OVER mug body) */
  upperJoinLight: string;
  /** Subtle warm ceramic weld flare seamlessly fusing lower handle stem across the mug boundary (render OVER mug body) */
  lowerJoinLight: string;
  /** Soft upper contact shadow tucked cleanly beneath upper clay weld (render inside wb-mug-body-clip with soft gradient) */
  upperWallShadow: string;
  /** Soft lower contact shadow tucked cleanly beneath lower clay weld (render inside wb-mug-body-clip with soft gradient) */
  lowerWallShadow: string;
}

export interface BookSpineBand {
  body: string;
  highlight: string;
  shadow: string;
}

export interface BookFoilRule {
  path: string;
  width: number;
  opacity: number;
}

export interface BookTitleBar {
  path: string;
  width: number;
  opacity: number;
}

export interface BookPageLine {
  path: string;
  opacity: number;
}

export interface BookRibbonGeometry {
  shadow: string;
  body: string;
  edgeShade: string;
  sheen: string;
}

export interface HardcoverBookGeometry {
  id: 'bottom' | 'middle' | 'top';
  /** ClipPath ID for clipping the next book's cast/contact shadows strictly to this book's top board */
  topCoverClipId: string;
  /** Gradient IDs and accent hex colors referenced by this book */
  fills: {
    topCover: string;
    spine: string;
    boardEdge: string;
    pageBlock: string;
    foilColor: string;
    headbandColor: string;
    lipHighlightColor: string;
  };
  /** Shadows cast onto the book directly below (undefined for bottom book) */
  castShadowOnBelow?: string;
  contactShadowOnBelow?: string;
  /** Overhanging bottom cover board */
  bottomBoardRightEdge: string;
  bottomBoardTopLip: string;
  bottomBoardLipHighlight: string;
  /** Recessed fore/tail-edge paper block */
  pageBlock: string;
  pageBlockOverhangShadow: string;
  pageBlockTightOcclusion: string;
  pageBlockSpineShadow: string;
  pageBlockLines: BookPageLine[];
  headband: string;
  /** Right-end curved spine cloth wrap & inner spine hollow */
  spineHollowDark: string;
  spineCapRight: string;
  /** Top overhanging cover board & surface blind-embossing */
  topBoardTop: string;
  topBoardRightEdge: string;
  topBoardRimLight: string;
  hingeGrooveDark: string;
  hingeGrooveLight: string;
  coverDebossShadow?: string;
  coverDebossLight?: string;
  coverEmblemDark?: string;
  coverEmblemLight?: string;
  /** Gently rounded front cloth spine */
  spineFront: string;
  spineTopSheen: string;
  spineBottomShade: string;
  spineTopEdgeHighlight: string;
  spineBands: BookSpineBand[];
  spineFoilRules: BookFoilRule[];
  spineTitleBars: BookTitleBar[];
  spineEmblem?: string;
  /** Optional trailing satin ribbon bookmark (on middle book) */
  ribbon?: BookRibbonGeometry;
}

export interface BookStackGeometry {
  deskAmbientShadow: string;
  deskContactShadow: string;
  books: HardcoverBookGeometry[];
}

// ============================================================================
// 1. ARTISAN 3D STONEWARE CERAMIC MUG HANDLE
// ============================================================================
// Matches Workbench.astro mug cylinder: MUG_CX=380, MUG_TOP_Y=639, MUG_BOT_Y=742,
// left wall straight segment from (326, 639) down to (332, 730):
//   xWall(y) = 326 + 6 * (y - 639) / 91
// Lamp is overhead-right at (324, 399); pinhole vanishing point is (800, 460).

function mugLeftWallX(y: number): number {
  return 326 + (6 * (y - 639)) / 91;
}

// Shift a screen point deeper into the scene along +Z (toward vanishing point (800, 460))
// to obtain the true 3D pinhole back-edge of the ceramic strap handle.
function shiftHandleDepth(pt: P2, depthRatio: number): P2 {
  const [x, y] = pt;
  return [x + (800 - x) * depthRatio, y + (460 - y) * depthRatio];
}

// Evaluate cubic Bezier at t in [0, 1]
function evalCubic(p0: P2, p1: P2, p2: P2, p3: P2, t: number): P2 {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return [
    uuu * p0[0] + 3 * uu * t * p1[0] + 3 * u * tt * p2[0] + ttt * p3[0],
    uuu * p0[1] + 3 * uu * t * p1[1] + 3 * u * tt * p2[1] + ttt * p3[1],
  ];
}

function sampleCubicChain(
  segments: [P2, P2, P2, P2][],
  stepsPerSeg = 10
): P2[] {
  const out: P2[] = [];
  for (let s = 0; s < segments.length; s++) {
    const [p0, p1, p2, p3] = segments[s];
    const start = s === 0 ? 0 : 1;
    for (let i = start; i <= stepsPerSeg; i++) {
      out.push(evalCubic(p0, p1, p2, p3, i / stepsPerSeg));
    }
  }
  return out;
}

// Build a smooth closed ribbon path between an upper/outer edge and a lower/inner edge
function ribbonPath(edgeA: P2[], edgeB: P2[]): string {
  const revB = [...edgeB].reverse();
  const head = smoothOpen(edgeA);
  const tail = smoothOpen(revB).replace(/^M[^L^C]+/, `L${r1(revB[0][0])} ${r1(revB[0][1])}`);
  return `${head}${tail}Z`;
}

function buildMugHandle(): MugHandleGeometry {
  // Exact mug wall anchors at upper & lower potter's clay welds (lower join cleanly above the y=722 dipped-clay line!)
  const xTopOuter = mugLeftWallX(648.5); // ~326.6
  const xTopInner = mugLeftWallX(667.0); // ~327.8
  const xBotInner = mugLeftWallX(699.5); // ~330.0
  const xBotOuter = mugLeftWallX(717.5); // ~331.2

  // Outer sculpted D-ear contour (from upper mug weld clockwise to lower mug weld)
  // Designed with classic hand-pulled ceramic proportions: generous upper thumb-rest shoulder,
  // widest ergonomic ear curve slightly above vertical mid (x=286.4 @ y=676), gently tapering heel.
  const outerSegments: [P2, P2, P2, P2][] = [
    // Upper potter's fillet sweeping off mug wall onto top arch
    [
      [335.5, 648.0],
      [xTopOuter + 2.5, 649.4],
      [318.5, 650.2],
      [304.5, 651.5],
    ],
    // Upper-left shoulder rounding into outer spine
    [
      [304.5, 651.5],
      [292.5, 652.8],
      [286.4, 662.2],
      [286.4, 676.0],
    ],
    // Outer ergonomic curve sweeping down into lower heel
    [
      [286.4, 676.0],
      [286.4, 692.0],
      [293.8, 706.0],
      [307.5, 712.8],
    ],
    // Lower sweep flaring smoothly into lower potter's fillet at mug wall (cleanly above y=722 clay dip!)
    [
      [307.5, 712.8],
      [318.0, 717.8],
      [xBotOuter - 1.2, 717.0],
      [336.5, 717.8],
    ],
  ];

  // Inner front hole contour (from upper mug weld counter-clockwise around the open finger loop)
  const innerSegments: [P2, P2, P2, P2][] = [
    // Upper inner fillet emerging from mug wall into top ceiling of D-hole
    [
      [335.0, 666.4],
      [xTopInner + 0.5, 666.8],
      [319.5, 663.2],
      [309.5, 664.0],
    ],
    // Upper-left inner arch rounding down the inner left curve
    [
      [309.5, 664.0],
      [301.2, 664.8],
      [298.4, 671.8],
      [298.6, 680.5],
    ],
    // Lower-left inner curve transitioning onto bottom floor of D-hole
    [
      [298.6, 680.5],
      [298.8, 690.5],
      [304.2, 698.4],
      [313.8, 701.2],
    ],
    // Lower inner floor flaring gently into lower mug wall fillet
    [
      [313.8, 701.2],
      [321.8, 703.4],
      [xBotInner + 0.5, 700.2],
      [336.0, 701.5],
    ],
  ];

  const outerPts = sampleCubicChain(outerSegments, 10);
  const innerPts = sampleCubicChain(innerSegments, 10);

  // Build watertight compound path for outerBody (outer clockwise, inner counter-clockwise)
  const outerStr = smoothOpen(outerPts);
  const innerRev = [...innerPts].reverse();
  const innerRevStr = smoothOpen(innerRev);
  const outerBody = `${outerStr}L336.5 717.8L335.5 648Z ${innerRevStr}L335 666.4L336 701.5Z`;

  // True 3D pinhole back-inner contour (strap depth ~11.5 world units -> ~5.6px right, ~2.5px up)
  const innerBackPts = innerPts.map((pt) => shiftHandleDepth(pt, 0.0112));

  // Tuck the hidden side of innerThickness ~3px inside outerBody so SVG AA never shows a hairline gap
  const holeCx = 316;
  const holeCy = 685;
  const innerTuckedPts: P2[] = innerPts.map(([x, y]) => {
    const dx = x - holeCx;
    const dy = y - holeCy;
    const len = Math.hypot(dx, dy) || 1;
    return [x + (dx / len) * 3.0, y + (dy / len) * 3.0];
  });

  // 3D inner-wall clay thickness visible along the inside-left wall & bottom floor of the D-loop
  const innerThickness = ribbonPath(innerTuckedPts, innerBackPts);

  // Upward-facing warm ceramic ledge along the bottom of the D-loop (indices from lower-left bend to wall)
  const floorStartIdx = Math.floor(innerPts.length * 0.52);
  const floorFront = innerTuckedPts.slice(floorStartIdx);
  const floorBack = innerBackPts.slice(floorStartIdx);
  const innerFloorLight = ribbonPath(floorFront, floorBack);

  // Broad lamp-facing upper-outer shoulder bevel (top 0%..44% of outer contour)
  const crestEndIdx = Math.floor(outerPts.length * 0.44);
  const crestOuter = outerPts.slice(0, crestEndIdx + 1);
  const crestInner: P2[] = crestOuter.map(([x, y], i) => {
    const t = i / crestEndIdx;
    // Broad ~5.2px top shelf across the upper arch, tapering smoothly into the left outer spine
    const insetY = 5.4 * Math.pow(1 - t, 0.72) + 0.6;
    const insetX = 4.2 * Math.sin(t * Math.PI * 0.85) + 0.4;
    return [x + insetX, y + insetY];
  });
  const topCrest = ribbonPath(crestOuter, crestInner);

  // Soft rounded lower-outer underside bevel (48%..100% of outer contour)
  const underStartIdx = Math.floor(outerPts.length * 0.48);
  const underOuter = outerPts.slice(underStartIdx);
  const underInner: P2[] = underOuter.map(([x, y], i) => {
    const t = i / (underOuter.length - 1);
    const taper = Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.88);
    const liftY = 4.4 * taper + 1.0 * t;
    const shiftX = 2.8 * (1 - t) * taper;
    return [x + shiftX, y - liftY];
  });
  const lowerUnderside = ribbonPath(underOuter, underInner);

  // Soft rounded underside along the ceiling of the D-hole (first 34% of inner contour)
  const ceilEndIdx = Math.floor(innerPts.length * 0.36);
  const ceilBot = innerPts.slice(0, ceilEndIdx + 1);
  const ceilTop: P2[] = ceilBot.map(([x, y], i) => {
    const t = i / ceilEndIdx;
    const lift = 2.6 * Math.sin((1 - t * 0.82) * Math.PI * 0.82);
    return [x - 0.6 * t, y - lift];
  });
  const upperUnderside = ribbonPath(ceilBot, ceilTop);

  // Translucent satin ceramic glaze specular ribbon sweeping smoothly along the lamp-lit upper-outer curve
  // (echoing the mug body's own soft satin vertical glaze reflection)
  const glazeTopEdge = sampleCubicChain(
    [
      [
        [324.5, 651.2],
        [314.0, 651.8],
        [301.5, 652.8],
        [294.2, 658.2],
      ],
      [
        [294.2, 658.2],
        [289.2, 662.2],
        [288.2, 670.5],
        [288.8, 681.5],
      ],
      [
        [288.8, 681.5],
        [289.4, 689.5],
        [291.5, 695.5],
        [294.8, 700.5],
      ],
    ],
    6
  );
  const glazeBotEdge: P2[] = glazeTopEdge.map(([x, y], i) => {
    const t = i / (glazeTopEdge.length - 1);
    const w = 3.8 * Math.sin(t * Math.PI) + 0.5;
    // Offset slightly down-right toward center of strap cross-section
    return [x + w * 0.65, y + w * 0.78];
  });
  const glazeHighlight = ribbonPath(glazeTopEdge, glazeBotEdge);

  // Ultra-fine specular glaze catchlight hairline along the crest of the upper arch
  const glazeFineRim = smoothOpen(
    sampleCubicChain(
      [
        [
          [323.5, 651.0],
          [312.5, 651.6],
          [300.5, 652.5],
          [293.6, 657.8],
        ],
        [
          [293.6, 657.8],
          [289.6, 661.2],
          [288.2, 667.8],
          [288.4, 674.5],
        ],
      ],
      6
    )
  );

  // Subtle, natural feathered contact shadows tucked tightly beneath the clay joins (never hard oval blobs!)
  const upperWallShadow = smoothClosed([
    [xTopInner - 0.8, 664.5],
    [xTopInner + 4.0, 664.8],
    [xTopInner + 6.5, 667.8],
    [xTopInner + 3.8, 671.0],
    [xTopInner - 0.6, 670.5],
  ]);
  const lowerWallShadow = smoothClosed([
    [xBotOuter - 0.8, 715.2],
    [xBotOuter + 3.6, 715.6],
    [xBotOuter + 5.8, 718.4],
    [xBotOuter + 3.2, 720.8],
    [xBotOuter - 0.6, 720.2],
  ]);
  const wallContactShadow = `${upperWallShadow} ${lowerWallShadow}`;

  // Seamless fired-clay weld flares bridging straight ACROSS the mug left-wall edge (x=320..338)
  // so there is ZERO vertical seam cutting off the handle from the mug cylinder!
  const upperJoinLight = smoothClosed([
    [321.0, 650.2],
    [xTopOuter + 2.0, 648.6],
    [xTopOuter + 9.2, 649.8],
    [xTopInner + 8.6, 658.2],
    [xTopInner + 5.8, 665.8],
    [321.5, 663.6],
  ]);

  const lowerJoinLight = smoothClosed([
    [322.8, 701.8],
    [xBotInner + 6.5, 701.2],
    [xBotInner + 9.2, 709.5],
    [xBotOuter + 6.8, 716.8],
    [xBotOuter - 1.5, 717.0],
    [322.2, 715.8],
  ]);

  return {
    innerThickness,
    innerFloorLight,
    outerBody,
    topCrest,
    lowerUnderside,
    upperUnderside,
    glazeHighlight,
    glazeFineRim,
    wallContactShadow,
    upperWallShadow,
    lowerWallShadow,
    upperJoinLight,
    lowerJoinLight,
  };
}

export const mugHandle: MugHandleGeometry = buildMugHandle();

// ============================================================================
// 2. STACK OF 3 SCULPTED 3D HARDCOVER BOOKS (TRUE PINHOLE PROJECTION)
// ============================================================================

interface BookSpec {
  id: 'bottom' | 'middle' | 'top';
  cx: number;
  cz: number;
  yaw: number;
  y0: number;
  w: number;
  d: number;
  h: number;
  boardT: number;
  overhang: number;
  spineBulge: number;
  spineWall: number;
  pageLineTs: { t: number; opacity: number }[];
  bands: { u: number; width: number }[];
  foilRules: { u: number; width: number; opacity: number }[];
  titleBars: { u0: number; u1: number; t: number; width: number; opacity: number }[];
  spineEmblemU?: number;
  hasCoverEmblem?: boolean;
  fills: HardcoverBookGeometry['fills'];
}

function buildBookBoardCorners(hw: number, hd: number, backRad = 2.6, frontRad = 1.1): [number, number][] {
  // Ordered clockwise around top face in (u, v): back-left -> back-right -> front-right -> front-left
  return [
    [-hw, -hd + backRad],
    [-hw + backRad, -hd],
    [hw - backRad, -hd],
    [hw, -hd + backRad],
    [hw, hd - frontRad],
    [hw - frontRad, hd],
    [-hw + frontRad, hd],
    [-hw, hd - frontRad],
  ];
}

function buildHardcoverBook(spec: BookSpec, belowSpec?: BookSpec): HardcoverBookGeometry {
  const f = frame(spec.cx, spec.cz, spec.yaw);
  const p = (u: number, y: number, v: number): P2 => proj(...f.toWorld(u, y, v));

  const hw = spec.w / 2;
  const hd = spec.d / 2;
  const y0 = spec.y0;
  const y1 = y0 + spec.h;
  const yPageBot = y0 + spec.boardT;
  const yPageTop = y1 - spec.boardT;
  const uPage = hw - spec.overhang;

  // Gently convex rounded front spine profile: v(t) = +hd + spineBulge * sin(pi * t)
  const spineV = (t: number) => hd + spec.spineBulge * Math.sin(Math.PI * t);
  const pSpine = (u: number, t: number, extraBulge = 0): P2 =>
    p(u, y0 + spec.h * t, spineV(t) + extraBulge * Math.sin(Math.PI * t));

  // Page block front curve tucked inside the rounded spine
  const pageFrontV = (t: number) =>
    hd - spec.spineWall + spec.spineBulge * 0.42 * Math.sin(Math.PI * t);
  const pageBackV = -hd + spec.overhang;

  const spineSteps = 8;
  const sampleSpineVert = (u: number, t0 = 0, t1 = 1, extraBulge = 0): P2[] => {
    const pts: P2[] = [];
    for (let i = 0; i <= spineSteps; i++) {
      const t = t0 + ((t1 - t0) * i) / spineSteps;
      pts.push(pSpine(u, t, extraBulge));
    }
    return pts;
  };

  // --- A. Cast & contact shadows onto the book directly below (at y = y0) ---
  let castShadowOnBelow: string | undefined;
  let contactShadowOnBelow: string | undefined;
  if (belowSpec) {
    // Lamp is above-right (x=324, y=399), so the upper book casts shadow leftward (-u)
    // and slightly forward (+v), with tight AO contact around all edges.
    const castPts: P2[] = [
      p(-hw - 15, y0, -hd - 2),
      p(hw + 3.5, y0, -hd - 1),
      p(hw + 4.5, y0, hd + 5.5),
      p(-hw - 13, y0, hd + 6.5),
    ];
    castShadowOnBelow = poly(castPts);

    const contactPts: P2[] = [
      p(-hw - 5.5, y0, -hd - 2.5),
      p(hw + 2.8, y0, -hd - 2.0),
      p(hw + 3.6, y0, hd + 4.8),
      p(-hw - 4.5, y0, hd + 5.2),
    ];
    contactShadowOnBelow = poly(contactPts);
  }

  // --- B. Overhanging Bottom Cover Board (right edge + exposed top shelf lip) ---
  const bottomBoardRightEdge = poly([
    p(hw, y0, -hd + 2.2),
    p(hw, y0, hd - 0.8),
    p(hw, yPageBot + 0.2, hd - 0.8),
    p(hw, yPageBot + 0.2, -hd + 2.2),
  ]);

  // Visible exposed top ledge of bottom cover board extending proud past the recessed page block
  const bottomBoardTopLip = poly([
    p(uPage - 2.2, yPageBot, -hd + 2.2),
    p(hw, yPageBot, -hd + 2.2),
    p(hw, yPageBot, hd - 0.8),
    p(uPage - 2.2, yPageBot, hd - 0.8),
  ]);

  const bottomBoardLipHighlight = linePath([
    p(hw, yPageBot, -hd + 2.5),
    p(hw, yPageBot, hd - 1.2),
  ]);

  // --- C. Recessed Paper Page Block (+u right face) ---
  // Sample curved front edge of pages (t from 0 to 1) for realistic spine-nested text block
  const pageFrontPts: P2[] = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const y = yPageBot - 0.35 + (yPageTop - yPageBot + 0.75) * t;
    pageFrontPts.push(p(uPage, y, pageFrontV(t)));
  }
  const pageBlock = poly([
    p(uPage, yPageBot - 0.35, pageBackV),
    ...pageFrontPts,
    p(uPage, yPageTop + 0.4, pageBackV),
  ]);

  // Soft cast shadow cast onto upper pages by the overhanging top cover board
  const shadowDepth = Math.min(5.2, (yPageTop - yPageBot) * 0.30);
  const pageBlockOverhangShadow = poly([
    p(uPage, yPageTop + 0.35, pageBackV),
    p(uPage, yPageTop + 0.35, pageFrontV(0.98)),
    p(uPage, yPageTop - shadowDepth, pageFrontV(0.74)),
    p(uPage, yPageTop - shadowDepth * 0.82, pageBackV),
  ]);

  // Crisp dark contact occlusion tucked immediately underneath the overhanging top board lip
  const pageBlockTightOcclusion = poly([
    p(uPage, yPageTop + 0.35, pageBackV),
    p(uPage, yPageTop + 0.35, pageFrontV(0.98)),
    p(uPage, yPageTop - 1.85, pageFrontV(0.90)),
    p(uPage, yPageTop - 1.65, pageBackV),
  ]);

  // Subtle vertical shaded recess where pages nestle into the spine hollow
  const pageBlockSpineShadow = poly([
    p(uPage, yPageBot - 0.2, pageFrontV(0.05) - 7.5),
    ...pageFrontPts,
    p(uPage, yPageTop + 0.2, pageFrontV(0.95) - 7.5),
  ]);

  // Crisp perspective-projected paper-leaf striation lines
  const pageBlockLines: BookPageLine[] = spec.pageLineTs.map(({ t, opacity }) => {
    const y = yPageBot + (yPageTop - yPageBot) * t;
    return {
      path: linePath([
        p(uPage, y, pageBackV + 2.0),
        p(uPage, y, pageFrontV(t) - 2.2),
      ]),
      opacity,
    };
  });

  // Authentic woven silk headband nestled at the top-front corner of the page block
  const hbPts: P2[] = [];
  for (let i = 0; i <= 4; i++) {
    const t = 0.78 + (0.19 * i) / 4;
    const y = yPageBot + (yPageTop - yPageBot) * t;
    hbPts.push(p(uPage + 0.7, y, pageFrontV(t) + 0.4));
  }
  const headband = poly([
    p(uPage + 0.4, yPageBot + (yPageTop - yPageBot) * 0.78, pageFrontV(0.78) - 2.6),
    ...hbPts,
    p(uPage + 0.4, yPageBot + (yPageTop - yPageBot) * 0.97, pageFrontV(0.97) - 2.8),
  ]);

  // --- D. Curved Spine Right End-Cap & Spine Hollow ---
  const rightOuterCurve = sampleSpineVert(hw, 0, 1);
  const rightInnerHollowCurve: P2[] = [];
  for (let i = spineSteps; i >= 0; i--) {
    const t = i / spineSteps;
    rightInnerHollowCurve.push(p(uPage, y0 + spec.h * t, pageFrontV(t)));
  }
  const spineHollowDark = poly([...rightOuterCurve, ...rightInnerHollowCurve]);

  // Thin curved cloth wrap right end-cap profile
  const rightClothInnerCurve: P2[] = [];
  for (let i = spineSteps; i >= 0; i--) {
    const t = i / spineSteps;
    const vInner = hd - spec.spineWall * 0.75 + spec.spineBulge * 0.65 * Math.sin(Math.PI * t);
    rightClothInnerCurve.push(p(hw, y0 + spec.h * t, vInner));
  }
  const spineCapRight = poly([...rightOuterCurve, ...rightClothInnerCurve]);

  // --- E. Overhanging Top Cover Board + French Hinge Groove + Blind Debossing ---
  const topBoardPts = buildBookBoardCorners(hw, hd).map(([u, v]) => p(u, y1, v));
  const topBoardTop = poly(topBoardPts);

  const topBoardRightEdge = poly([
    p(hw, yPageTop, -hd + 2.2),
    p(hw, yPageTop, hd - 0.8),
    p(hw, y1 + 0.15, hd - 0.8),
    p(hw, y1 + 0.15, -hd + 2.2),
  ]);

  // Warm golden lamp specular rim along the lamp-facing right & front-right top edge
  const topBoardRimLight = linePath([
    p(hw - 1.5, y1, -hd + 2.0),
    p(hw, y1, -hd + 2.6),
    p(hw, y1, hd - 1.2),
    p(hw - 34, y1, hd),
  ]);

  // Authentic pressed French bookbinding hinge groove running parallel to front spine
  const vHinge = hd - 11.5;
  const hingeGrooveDark = linePath([
    p(-hw + 2.5, y1, vHinge - 0.8),
    p(hw - 2.5, y1, vHinge - 0.8),
  ]);
  const hingeGrooveLight = linePath([
    p(-hw + 2.5, y1, vHinge + 1.0),
    p(hw - 2.5, y1, vHinge + 1.0),
  ]);

  // Blind-debossed rectangular border frame & subtle monograph cover emblem (hero top cover + subtle lower covers)
  const frameInsetU = 13;
  const frameBackV = -hd + 12;
  const frameFrontV = vHinge - 8.5;
  const coverDebossShadow = poly([
    p(-hw + frameInsetU, y1, frameBackV),
    p(hw - frameInsetU, y1, frameBackV),
    p(hw - frameInsetU, y1, frameFrontV),
    p(-hw + frameInsetU, y1, frameFrontV),
  ]);
  const coverDebossLight = linePath([
    p(-hw + frameInsetU + 1.2, y1, frameFrontV - 1.0),
    p(hw - frameInsetU - 1.2, y1, frameFrontV - 1.0),
    p(hw - frameInsetU - 1.2, y1, frameBackV + 1.2),
  ]);

  let coverEmblemDark: string | undefined;
  let coverEmblemLight: string | undefined;
  if (spec.hasCoverEmblem) {
    // Quiet-luxury blind-stamped geometric diamond + studio rule centered inside Book 2's cover frame
    const eu = 4;
    const ev = -6;
    const r = 11.5;
    coverEmblemDark =
      poly([
        p(eu, y1, ev - r),
        p(eu + r * 1.18, y1, ev),
        p(eu, y1, ev + r),
        p(eu - r * 1.18, y1, ev),
      ]) +
      ' ' +
      linePath([p(eu - 30, y1, ev + 21), p(eu + 30, y1, ev + 21)]) +
      ' ' +
      linePath([p(eu - 17, y1, ev + 27), p(eu + 17, y1, ev + 27)]);

    coverEmblemLight =
      linePath([
        p(eu - r * 1.18 + 1.2, y1, ev + 0.8),
        p(eu, y1, ev + r - 1.0),
        p(eu + r * 1.18 - 1.2, y1, ev + 0.8),
      ]) +
      ' ' +
      linePath([p(eu - 30, y1, ev + 22.2), p(eu + 30, y1, ev + 22.2)]);
  }

  // --- F. Gently Curved 3D Front Cloth Spine ---
  const leftSpineCurve = sampleSpineVert(-hw, 0, 1);
  const rightSpineCurveTopDown = sampleSpineVert(hw, 1, 0);
  // Subtle +0.2 overlap at top crease eliminates any subpixel hairline against topBoardTop
  const spineFront = poly([
    p(-hw, y1 + 0.15, hd),
    p(hw, y1 + 0.15, hd),
    ...rightSpineCurveTopDown.slice(1),
    ...leftSpineCurve.slice(0, -1),
  ]);

  // Cylindrical upper-shoulder lamplight sheen along curved spine (t in [0.68, 0.96])
  const spineTopSheen = poly([
    ...sampleSpineVert(-hw, 0.68, 0.96),
    ...sampleSpineVert(hw, 0.96, 0.68),
  ]);

  // Cylindrical underside shadow curving away from overhead lamp (t in [0.0, 0.28])
  const spineBottomShade = poly([
    ...sampleSpineVert(-hw, 0.0, 0.28),
    ...sampleSpineVert(hw, 0.28, 0.0),
  ]);

  // Soft cloth fold edge catchlight along the upper spine crease
  const spineTopEdgeHighlight = linePath([
    p(-hw + 12, y1, hd),
    p(hw - 1.5, y1, hd),
  ]);

  // Raised bookbinding hub bands projected cleanly along the curved 3D spine
  const spineBands: BookSpineBand[] = spec.bands.map(({ u, width }) => {
    const half = width / 2;
    const leftEdge = sampleSpineVert(u - half, 0.03, 0.97, 1.35);
    const rightEdge = sampleSpineVert(u + half, 0.97, 0.03, 1.35);
    return {
      body: poly([...leftEdge, ...rightEdge]),
      highlight: smoothOpen(sampleSpineVert(u + half - 0.5, 0.06, 0.94, 1.55)),
      shadow: smoothOpen(sampleSpineVert(u - half - 0.8, 0.06, 0.94, 0.45)),
    };
  });

  // Crisp gold/antique-brass foil rules wrapping along the curved 3D spine
  const spineFoilRules: BookFoilRule[] = spec.foilRules.map(({ u, width, opacity }) => ({
    path: smoothOpen(sampleSpineVert(u, 0.09, 0.91, 0.15)),
    width,
    opacity,
  }));

  // Minimalist foil title bars running horizontally along the curved spine
  const spineTitleBars: BookTitleBar[] = spec.titleBars.map(({ u0, u1, t, width, opacity }) => ({
    path: linePath([pSpine(u0, t, 0.15), pSpine(u1, t, 0.15)]),
    width,
    opacity,
  }));

  // Optional tiny foil diamond emblem centered on spine height
  let spineEmblem: string | undefined;
  if (spec.spineEmblemU !== undefined) {
    const eu = spec.spineEmblemU;
    spineEmblem = poly([
      pSpine(eu, 0.72, 0.2),
      pSpine(eu + 4.4, 0.50, 0.2),
      pSpine(eu, 0.28, 0.2),
      pSpine(eu - 4.4, 0.50, 0.2),
    ]);
  }

  return {
    id: spec.id,
    topCoverClipId: `wb-book-${spec.id === 'bottom' ? '0' : spec.id === 'middle' ? '1' : '2'}-top-clip`,
    fills: spec.fills,
    castShadowOnBelow,
    contactShadowOnBelow,
    bottomBoardRightEdge,
    bottomBoardTopLip,
    bottomBoardLipHighlight,
    pageBlock,
    pageBlockOverhangShadow,
    pageBlockTightOcclusion,
    pageBlockSpineShadow,
    pageBlockLines,
    headband,
    spineHollowDark,
    spineCapRight,
    topBoardTop,
    topBoardRightEdge,
    topBoardRimLight,
    hingeGrooveDark,
    hingeGrooveLight,
    coverDebossShadow,
    coverDebossLight,
    coverEmblemDark,
    coverEmblemLight,
    spineFront,
    spineTopSheen,
    spineBottomShade,
    spineTopEdgeHighlight,
    spineBands,
    spineFoilRules,
    spineTitleBars,
    spineEmblem,
  };
}

// Build a trailing 3D satin ribbon bookmark emerging from Book 1's right page block,
// arching smoothly over Book 1's lower overhanging cover edge, resting onto Book 0's exposed
// top cover ledge, and draping gracefully with a classic dovetail V-notch tip!
function buildRibbonBookmark(midSpec: BookSpec, botSpec: BookSpec): BookRibbonGeometry {
  const fMid = frame(midSpec.cx, midSpec.cz, midSpec.yaw);
  const fBot = frame(botSpec.cx, botSpec.cz, botSpec.yaw);

  // Convert local Book-1 points and local Book-0 points into shared 3D world space
  const midPt = (u: number, y: number, v: number) => fMid.toWorld(u, y, v);
  const botPt = (u: number, y: number, v: number) => fBot.toWorld(u, y, v);

  const hwMid = midSpec.w / 2;
  const hwBot = botSpec.w / 2;
  const yBotTop = botSpec.y0 + botSpec.h; // 26

  // Smooth natural gravity cascade control points (zero tight horizontal S-kink!):
  const w0 = midPt(hwMid - midSpec.overhang - 1.5, midSpec.y0 + 10.2, 14);
  const w1 = midPt(hwMid + 2.8, midSpec.y0 + 7.2, 20);
  const w2 = botPt(hwBot - 11.0, yBotTop + 2.0, 26);
  const w3 = botPt(hwBot + 0.2, yBotTop - 0.6, 33);
  const w4 = botPt(hwBot + 8.0, yBotTop - 7.8, 39);
  const wTip = botPt(hwBot + 11.8, yBotTop - 16.5, 42);

  const centerWorld = [w0, w1, w2, w3, w4, wTip];

  // Sample smooth 3D Catmull-Rom along the ribbon centerline
  const samples = 18;
  const ribbonCenters: [number, number, number][] = [];
  for (let i = 0; i <= samples; i++) {
    const s = (i / samples) * (centerWorld.length - 1);
    const seg = Math.min(centerWorld.length - 2, Math.floor(s));
    const t = s - seg;
    const p0 = centerWorld[Math.max(0, seg - 1)];
    const p1 = centerWorld[seg];
    const p2 = centerWorld[seg + 1];
    const p3 = centerWorld[Math.min(centerWorld.length - 1, seg + 2)];
    const t2 = t * t;
    const t3 = t2 * t;
    const interp = (k: 0 | 1 | 2) =>
      0.5 *
      (2 * p1[k] +
        (-p0[k] + p2[k]) * t +
        (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
        (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
    ribbonCenters.push([interp(0), interp(1), interp(2)]);
  }

  // Project ribbon edges using gentle world-Z width offset (~4.2 world units half-width,
  // widening very slightly toward the fluttering dovetail tail)
  const backEdge: P2[] = [];
  const frontEdge: P2[] = [];
  const sheenPts: P2[] = [];
  const shadowBack: P2[] = [];
  const shadowFront: P2[] = [];

  for (let i = 0; i < ribbonCenters.length; i++) {
    const f = i / (ribbonCenters.length - 1);
    const [x, y, z] = ribbonCenters[i];
    const halfW = 3.4 + 1.2 * f;
    // Ribbon lies roughly across the +u/+v surface, so width spans along Z (front-back) & slight X
    const pBack = proj(x - halfW * 0.22, y + 0.15, z + halfW);
    const pFront = proj(x + halfW * 0.22, y - 0.15, z - halfW);
    backEdge.push(pBack);
    frontEdge.push(pFront);

    if (i >= 1 && i <= ribbonCenters.length - 3) {
      sheenPts.push(proj(x - halfW * 0.08, y + 0.35, z + halfW * 0.32));
    }

    // Cast shadow sits slightly lower-left beneath the hanging ribbon
    const drop = 1.4 + 1.8 * Math.sin(f * Math.PI);
    shadowBack.push([pBack[0] - 2.6, pBack[1] + drop]);
    shadowFront.push([pFront[0] - 2.2, pFront[1] + drop + 0.9]);
  }

  // Classic dovetail V-notch cut into the ribbon tail tip
  const tipPrev = ribbonCenters[ribbonCenters.length - 3];
  const tipEnd = ribbonCenters[ribbonCenters.length - 1];
  const notchWorld: [number, number, number] = [
    tipEnd[0] * 0.72 + tipPrev[0] * 0.28,
    tipEnd[1] * 0.72 + tipPrev[1] * 0.28,
    tipEnd[2] * 0.72 + tipPrev[2] * 0.28,
  ];
  const notchPt = proj(...notchWorld);
  const shadowNotch: P2 = [notchPt[0] - 2.4, notchPt[1] + 1.6];

  const body = poly([...backEdge, notchPt, ...[...frontEdge].reverse()]);
  const shadow = poly([...shadowBack, shadowNotch, ...[...shadowFront].reverse()]);

  // Subtle darker fold crease along the front-lower half of the satin ribbon for 3D silk sheen
  const midPts: P2[] = ribbonCenters.map(([x, y, z]) => proj(x, y, z));
  const edgeShade = poly([...midPts, notchPt, ...[...frontEdge].reverse()]);

  const sheen = smoothOpen(sheenPts);

  return { shadow, body, edgeShade, sheen };
}

function buildBookStack(): BookStackGeometry {
  // Carefully balanced 3-book stack in exact left warm-zone desk footprint:
  // Target sx in [-50..250], sy in [666..772], clear of mug handle (x=286) & mug (x=326),
  // sitting naturally in front of the lamp base (cx=153, cy=694) catching the golden lamp cone!
  const specs: BookSpec[] = [
    {
      id: 'bottom',
      cx: -708,
      cz: 1084,
      yaw: -2.2,
      y0: 0,
      w: 214,
      d: 142,
      h: 26,
      boardT: 3.1,
      overhang: 3.6,
      spineBulge: 5.0,
      spineWall: 2.6,
      pageLineTs: [
        { t: 0.18, opacity: 0.34 },
        { t: 0.36, opacity: 0.44 },
        { t: 0.54, opacity: 0.38 },
        { t: 0.72, opacity: 0.46 },
        { t: 0.87, opacity: 0.30 },
      ],
      bands: [
        { u: 44, width: 5.8 },
        { u: 72, width: 5.8 },
      ],
      foilRules: [
        { u: 38.5, width: 1.15, opacity: 0.62 },
        { u: 49.5, width: 1.15, opacity: 0.56 },
        { u: 66.5, width: 1.15, opacity: 0.58 },
        { u: 77.5, width: 1.15, opacity: 0.68 },
        { u: -52, width: 1.05, opacity: 0.42 },
      ],
      titleBars: [
        { u0: -32, u1: 22, t: 0.55, width: 2.1, opacity: 0.56 },
        { u0: -20, u1: 12, t: 0.36, width: 1.2, opacity: 0.36 },
      ],
      fills: {
        topCover: 'url(#wb-book-0-top)',
        spine: 'url(#wb-book-0-spine)',
        boardEdge: 'url(#wb-book-0-edge)',
        pageBlock: 'url(#wb-book-0-pages)',
        foilColor: '#e8aa72',
        headbandColor: '#b85b52',
        lipHighlightColor: '#a66d7d',
      },
    },
    {
      id: 'middle',
      cx: -718,
      cz: 1094,
      yaw: 4.1,
      y0: 26,
      w: 194,
      d: 132,
      h: 23,
      boardT: 2.9,
      overhang: 3.4,
      spineBulge: 4.6,
      spineWall: 2.4,
      pageLineTs: [
        { t: 0.20, opacity: 0.32 },
        { t: 0.39, opacity: 0.45 },
        { t: 0.58, opacity: 0.38 },
        { t: 0.76, opacity: 0.44 },
        { t: 0.89, opacity: 0.28 },
      ],
      bands: [],
      foilRules: [
        { u: 56, width: 1.5, opacity: 0.74 },
        { u: 63, width: 1.0, opacity: 0.52 },
        { u: 76, width: 1.3, opacity: 0.72 },
        { u: -48, width: 1.1, opacity: 0.44 },
        { u: -42, width: 0.9, opacity: 0.32 },
      ],
      titleBars: [
        { u0: -24, u1: 30, t: 0.54, width: 1.9, opacity: 0.64 },
        { u0: -10, u1: 18, t: 0.36, width: 1.1, opacity: 0.42 },
      ],
      spineEmblemU: 43,
      fills: {
        topCover: 'url(#wb-book-1-top)',
        spine: 'url(#wb-book-1-spine)',
        boardEdge: 'url(#wb-book-1-edge)',
        pageBlock: 'url(#wb-book-1-pages)',
        foilColor: '#f5be82',
        headbandColor: '#e6a56c',
        lipHighlightColor: '#e89074',
      },
    },
    {
      id: 'top',
      cx: -708,
      cz: 1096,
      yaw: -3.6,
      y0: 49,
      w: 182,
      d: 124,
      h: 21,
      boardT: 2.8,
      overhang: 3.3,
      spineBulge: 4.3,
      spineWall: 2.3,
      pageLineTs: [
        { t: 0.22, opacity: 0.34 },
        { t: 0.44, opacity: 0.46 },
        { t: 0.66, opacity: 0.40 },
        { t: 0.84, opacity: 0.34 },
      ],
      bands: [],
      foilRules: [
        { u: 58, width: 1.4, opacity: 0.72 },
        { u: 65, width: 1.4, opacity: 0.78 },
        { u: -44, width: 1.1, opacity: 0.44 },
      ],
      titleBars: [
        { u0: -26, u1: 32, t: 0.55, width: 1.8, opacity: 0.58 },
        { u0: -14, u1: 20, t: 0.35, width: 1.05, opacity: 0.38 },
      ],
      hasCoverEmblem: true,
      fills: {
        topCover: 'url(#wb-book-2-top)',
        spine: 'url(#wb-book-2-spine)',
        boardEdge: 'url(#wb-book-2-edge)',
        pageBlock: 'url(#wb-book-2-pages)',
        foilColor: '#f3bb7c',
        headbandColor: '#c96b59',
        lipHighlightColor: '#d49078',
      },
    },
  ];

  const books = specs.map((spec, idx) => buildHardcoverBook(spec, idx > 0 ? specs[idx - 1] : undefined));

  // Attach trailing satin ribbon bookmark to Book 1 (middle book) draping onto Book 0
  books[1].ribbon = buildRibbonBookmark(specs[1], specs[0]);

  // Grounded desk shadows projected directly from Book 0's true 3D base footprint at y = 0
  const bot = specs[0];
  const fBot = frame(bot.cx, bot.cz, bot.yaw);
  const pDesk = (u: number, v: number): P2 => proj(...fBot.toWorld(u, 0, v));
  const bhw = bot.w / 2;
  const bhd = bot.d / 2;

  // Soft broader ambient shadow (extending gently away from the right-side lamp + soft right AO)
  const deskAmbientShadow = smoothClosed([
    pDesk(-bhw - 22, -bhd - 8),
    pDesk(0, -bhd - 10),
    pDesk(bhw + 13, -bhd - 5),
    pDesk(bhw + 16, 4),
    pDesk(bhw + 12, bhd + 14),
    pDesk(0, bhd + 17),
    pDesk(-bhw - 18, bhd + 14),
    pDesk(-bhw - 26, 2),
  ]);

  // Tight dark ambient-occlusion contact shadow hugging Book 0's exact footprint on the desk
  const deskContactShadow = smoothClosed([
    pDesk(-bhw - 6, -bhd - 3),
    pDesk(bhw + 4.5, -bhd - 2),
    pDesk(bhw + 6.0, bhd + 6.5),
    pDesk(-bhw - 5, bhd + 6.0),
  ]);

  return {
    deskAmbientShadow,
    deskContactShadow,
    books,
  };
}

export const bookStack: BookStackGeometry = buildBookStack();

// ============================================================================
// 3. SHARED LINEAR GRADIENTS FOR WORKBENCH.ASTRO <defs>
// ============================================================================
// Every warm-prop gradient matches Workbench.astro's exact warm lamp (#ffedb6 / #ffba7a / #c9604f)
// to twilight plum-indigo (#693148 / #271b3b / #1d1430) painterly lighting.

export const warmPropGradients: LinearGradientDef[] = [
  // --- Sculpted Ceramic Mug Handle Gradients ---
  {
    // Main outer ceramic stoneware face (angled from lamp-lit upper-right toward lower-left heel,
    // matching #ceramic's exact left-wall glaze #ffba7a -> #c9604f -> #693148 -> #371b36!)
    id: 'wb-handle-ceramic',
    units: 'userSpaceOnUse',
    x1: '332',
    y1: '652',
    x2: '282',
    y2: '716',
    stops: [
      { color: '#ffc082' },
      { offset: '.20', color: '#e3805c' },
      { offset: '.48', color: '#ad4d4f' },
      { offset: '.76', color: '#693046' },
      { offset: '1', color: '#3b1d37' },
    ],
  },
  {
    // Seamless fired-clay upper weld gradient bridging the mug left wall into the upper handle stem
    id: 'wb-handle-weld-top',
    units: 'userSpaceOnUse',
    x1: '321',
    y1: '656',
    x2: '336',
    y2: '658',
    stops: [
      { color: '#ffbf82', opacity: '0' },
      { offset: '.35', color: '#ffb979', opacity: '.88' },
      { offset: '.62', color: '#e68c63', opacity: '.72' },
      { offset: '1', color: '#c9604f', opacity: '0' },
    ],
  },
  {
    // Seamless fired-clay lower weld gradient bridging the mug left wall into the lower handle heel
    id: 'wb-handle-weld-bot',
    units: 'userSpaceOnUse',
    x1: '322',
    y1: '709',
    x2: '338',
    y2: '710',
    stops: [
      { color: '#cf6f57', opacity: '0' },
      { offset: '.35', color: '#d87a5b', opacity: '.82' },
      { offset: '.64', color: '#ba5a50', opacity: '.64' },
      { offset: '1', color: '#9c484c', opacity: '0' },
    ],
  },
  {
    // Feathered soft contact shadow beneath upper & lower handle joins (zero hard dark spots!)
    id: 'wb-handle-wall-shadow',
    x1: '0',
    y1: '0',
    x2: '1',
    y2: '1',
    stops: [
      { color: '#2b1227', opacity: '.24' },
      { offset: '.55', color: '#3b1930', opacity: '.10' },
      { offset: '1', color: '#3b1930', opacity: '0' },
    ],
  },
  {
    // 3D inner-wall clay thickness inside the finger hole (deep shaded glazed stoneware plum)
    id: 'wb-handle-inner',
    units: 'userSpaceOnUse',
    x1: '324',
    y1: '706',
    x2: '296',
    y2: '664',
    stops: [
      { color: '#6b3044' },
      { offset: '.42', color: '#452038' },
      { offset: '.78', color: '#2a1530' },
      { offset: '1', color: '#1d1028' },
    ],
  },
  {
    // Upward-facing inner ledge along the bottom of the D-loop catching soft bounced lamplight
    id: 'wb-handle-inner-lit',
    units: 'userSpaceOnUse',
    x1: '332',
    y1: '704',
    x2: '298',
    y2: '696',
    stops: [
      { color: '#c46251' },
      { offset: '.55', color: '#843947' },
      { offset: '1', color: '#462037', opacity: '0' },
    ],
  },
  {
    // Lamp-facing upper-outer shoulder bevel catching direct golden overhead light
    id: 'wb-handle-top',
    units: 'userSpaceOnUse',
    x1: '316',
    y1: '648',
    x2: '288',
    y2: '678',
    stops: [
      { color: '#ffe1b0' },
      { offset: '.42', color: '#ffba7a', opacity: '.82' },
      { offset: '.82', color: '#d97156', opacity: '.28' },
      { offset: '1', color: '#b5524e', opacity: '0' },
    ],
  },
  {
    // Soft lower-outer underside shading (gives cylindrical 3D clay roll-off without any outline stroke)
    id: 'wb-handle-under',
    units: 'userSpaceOnUse',
    x1: '298',
    y1: '724',
    x2: '306',
    y2: '706',
    stops: [
      { color: '#211029', opacity: '.72' },
      { offset: '.55', color: '#331833', opacity: '.32' },
      { offset: '1', color: '#472139', opacity: '0' },
    ],
  },
  {
    // Satin ceramic glaze reflection sweeping over the upper-outer arch (matches #wb-mug-glaze)
    id: 'wb-handle-glaze',
    units: 'userSpaceOnUse',
    x1: '316',
    y1: '651',
    x2: '290',
    y2: '696',
    stops: [
      { color: '#ffebd1', opacity: '.42' },
      { offset: '.45', color: '#ffe0b8', opacity: '.18' },
      { offset: '1', color: '#ffd5a8', opacity: '0' },
    ],
  },

  // --- Book 0 (Bottom — Deep Plum-Indigo Architectural Reference Tome) ---
  {
    id: 'wb-book-0-top',
    x1: '1',
    y1: '.2',
    x2: '.05',
    y2: '.9',
    stops: [
      { color: '#6e496b' },
      { offset: '.34', color: '#47345e' },
      { offset: '.72', color: '#2f2347' },
      { offset: '1', color: '#1f1735' },
    ],
  },
  {
    id: 'wb-book-0-spine',
    x1: '.96',
    y1: '0',
    x2: '.08',
    y2: '1',
    stops: [
      { color: '#684569' },
      { offset: '.28', color: '#493561' },
      { offset: '.68', color: '#2f2247' },
      { offset: '1', color: '#1c1532' },
    ],
  },
  {
    id: 'wb-book-0-edge',
    x1: '0',
    y1: '0',
    x2: '1',
    y2: '1',
    stops: [
      { color: '#784e6f' },
      { offset: '.55', color: '#4a335c' },
      { offset: '1', color: '#291d3f' },
    ],
  },
  {
    id: 'wb-book-0-pages',
    x1: '1',
    y1: '.08',
    x2: '0',
    y2: '.95',
    stops: [
      { color: '#f2c18a' },
      { offset: '.42', color: '#d4936a' },
      { offset: '.82', color: '#ad6b56' },
      { offset: '1', color: '#8a4f4a' },
    ],
  },

  // --- Book 1 (Middle — Warm Burgundy-Terracotta Collector's Hardcover) ---
  {
    id: 'wb-book-1-top',
    x1: '1',
    y1: '.15',
    x2: '.05',
    y2: '.92',
    stops: [
      { color: '#d97663' },
      { offset: '.32', color: '#a84c57' },
      { offset: '.72', color: '#6d2d45' },
      { offset: '1', color: '#441d34' },
    ],
  },
  {
    id: 'wb-book-1-spine',
    x1: '.96',
    y1: '0',
    x2: '.08',
    y2: '1',
    stops: [
      { color: '#c45e5f' },
      { offset: '.30', color: '#9c4655' },
      { offset: '.70', color: '#6b2c44' },
      { offset: '1', color: '#421c33' },
    ],
  },
  {
    id: 'wb-book-1-edge',
    x1: '0',
    y1: '0',
    x2: '1',
    y2: '1',
    stops: [
      { color: '#d46c60' },
      { offset: '.55', color: '#8f3c4e' },
      { offset: '1', color: '#522238' },
    ],
  },
  {
    id: 'wb-book-1-pages',
    x1: '1',
    y1: '.05',
    x2: '0',
    y2: '.95',
    stops: [
      { color: '#f7cca0' },
      { offset: '.40', color: '#db9b70' },
      { offset: '.80', color: '#b57159' },
      { offset: '1', color: '#91524a' },
    ],
  },

  // --- Book 2 (Top — Twilight-Slate Hardcover with Lamp-Lit Bronze-Amber Top Cover) ---
  {
    id: 'wb-book-2-top',
    x1: '1',
    y1: '.12',
    x2: '.04',
    y2: '.92',
    stops: [
      { color: '#e69464' },
      { offset: '.26', color: '#bd6550' },
      { offset: '.56', color: '#793d4f' },
      { offset: '.82', color: '#412b4f' },
      { offset: '1', color: '#271e3f' },
    ],
  },
  {
    id: 'wb-book-2-spine',
    x1: '.96',
    y1: '0',
    x2: '.06',
    y2: '1',
    stops: [
      { color: '#855162' },
      { offset: '.28', color: '#543f6b' },
      { offset: '.68', color: '#342a52' },
      { offset: '1', color: '#1f1938' },
    ],
  },
  {
    id: 'wb-book-2-edge',
    x1: '0',
    y1: '0',
    x2: '1',
    y2: '1',
    stops: [
      { color: '#d48261' },
      { offset: '.45', color: '#73445e' },
      { offset: '1', color: '#33274a' },
    ],
  },
  {
    id: 'wb-book-2-pages',
    x1: '1',
    y1: '.05',
    x2: '0',
    y2: '.95',
    stops: [
      { color: '#fce0b4' },
      { offset: '.40', color: '#e3a576' },
      { offset: '.82', color: '#bc795d' },
      { offset: '1', color: '#96574c' },
    ],
  },

  // --- Shared Book Spine Cylindrical Shading & Satin Ribbon Bookmark ---
  {
    id: 'wb-book-spine-sheen',
    x1: '.85',
    y1: '0',
    x2: '.2',
    y2: '1',
    stops: [
      { color: '#ffd8a8', opacity: '.28' },
      { offset: '.55', color: '#f5b384', opacity: '.10' },
      { offset: '1', color: '#e89b72', opacity: '0' },
    ],
  },
  {
    id: 'wb-book-spine-shade',
    x1: '0',
    y1: '1',
    x2: '0',
    y2: '0',
    stops: [
      { color: '#0d081c', opacity: '.48' },
      { offset: '.65', color: '#170f2b', opacity: '.18' },
      { offset: '1', color: '#170f2b', opacity: '0' },
    ],
  },
  {
    id: 'wb-book-ribbon',
    x1: '.15',
    y1: '0',
    x2: '.88',
    y2: '1',
    stops: [
      { color: '#f27c69' },
      { offset: '.36', color: '#c43e4c' },
      { offset: '.76', color: '#87243b' },
      { offset: '1', color: '#54152a' },
    ],
  },
];
