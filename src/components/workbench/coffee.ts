// Rich coffee surface (meniscus, golden crema swirl, overhead lamp specular reflection & heat shimmer)
// and tapered volumetric rising steam plumes for Workbench.astro's stoneware mug (cx=380, cy=639).
import { r1, smoothOpen, smoothClosed, type P2 } from './projection';

export interface SteamPlume {
  id: string;
  /** Closed variable-width organic curling vapor ribbon path */
  path: string;
  /** CSS class controlling compositor-only rise/drift/scale animation */
  className: string;
  /** Animation duration & negative delay for non-repeating organic rhythm */
  duration: string;
  delay: string;
  /** Static / reduced-motion base opacity */
  staticOpacity: number;
}

export interface MicroBubble {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  opacity: number;
  fill: string;
}

export interface CoffeeGeometry {
  /** Exact inner ceramic opening ellipse (clip path for recessed interior & coffee surface) */
  openingClip: { cx: number; cy: number; rx: number; ry: number };
  /** Recessed hot coffee liquid ellipse seated cleanly below the ceramic rim */
  liquidEllipse: { cx: number; cy: number; rx: number; ry: number };
  /** Subtle ambient occlusion waterline band along the inner ceramic wall just above the coffee */
  waterlineAo: string;
  /** Soft warm subsurface glow pool inside the espresso */
  subsurfacePool: string;
  /** Tapered velvety crema crescent hugging the mug's concave capillary meniscus */
  cremaOuterRing: string;
  /** Delicate swirling inner crema marbling curling gracefully across the dark roast */
  cremaSwirlPrimary: string;
  cremaSwirlSecondary: string;
  /** Luminous concave meniscus catchlight where hot coffee clings to the lamp-lit ceramic wall */
  meniscusBackLit: string;
  meniscusFrontSoft: string;
  /** Soft overhead brass-lamp reflection + tight glossy highlight on the liquid mirror */
  lampReflectionHalo: string;
  lampReflectionCore: string;
  /** Faint cool twilight sky reflection toward the back-right dark side of the coffee */
  skyReflection: string;
  /** Subtle concentric thermal ripple arcs (slow gentle shimmer) */
  rippleOuter: string;
  rippleInner: string;
  /** Tiny organic micro-crema foam flecks tucked along the rim */
  microBubbles: MicroBubble[];
  /** Glazed ceramic rim highlight arcs (outer left lamp catchlight + back-right inner lip) */
  rimCatchlightLeft: string;
  rimCatchlightBackRight: string;
  rimFrontInnerEdge: string;
  /** Broad soft atmospheric mist plumes (rendered with wider Gaussian blur) */
  mistPlumes: SteamPlume[];
  /** Primary curling tapered vapor wisps (rendered with soft wispy Gaussian blur) */
  wispPlumes: SteamPlume[];
  /** Delicate sunlit inner core curls catching the golden lamp beam */
  corePlumes: SteamPlume[];
}

// Mug rim anchor constants matching Workbench.astro
const CX = 380;
const TOP_Y = 639;
const LIQ_Y = 643.2;
const LIQ_RX = 50.6;
const LIQ_RY = 9.8;

function liqPt(theta: number, scaleR = 1): P2 {
  return [CX + Math.cos(theta) * LIQ_RX * scaleR, LIQ_Y + Math.sin(theta) * LIQ_RY * scaleR];
}

// Build a smooth closed ribbon between two sampled edge polylines
function buildRibbon(edgeA: P2[], edgeB: P2[]): string {
  const revB = [...edgeB].reverse();
  const aStr = smoothOpen(edgeA);
  const bStr = smoothOpen(revB).replace(/^M[^LC]+/, `L${r1(revB[0][0])} ${r1(revB[0][1])}`);
  return `${aStr}${bStr}Z`;
}

// Evaluate cubic Bezier point & unit tangent
function evalCubic(p0: P2, p1: P2, p2: P2, p3: P2, t: number): { pt: P2; tx: number; ty: number } {
  const u = 1 - t;
  const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
  const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
  const dx =
    3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
  const dy =
    3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
  const len = Math.hypot(dx, dy) || 1;
  return { pt: [x, y], tx: dx / len, ty: dy / len };
}

// Build a closed, organically tapered & gently swelling S-curl vapor plume along a cubic spline chain
function buildVaporPlume(
  segments: [P2, P2, P2, P2][],
  maxHalfWidth: number,
  spreadTopFactor: number,
  swellPhase = 0
): string {
  const stepsPerSeg = 9;
  const samples: { pt: P2; nx: number; ny: number; f: number }[] = [];
  const totalSteps = segments.length * stepsPerSeg;
  let idx = 0;

  for (let s = 0; s < segments.length; s++) {
    const [p0, p1, p2, p3] = segments[s];
    const start = s === 0 ? 0 : 1;
    for (let i = start; i <= stepsPerSeg; i++) {
      const { pt, tx, ty } = evalCubic(p0, p1, p2, p3, i / stepsPerSeg);
      samples.push({ pt, nx: -ty, ny: tx, f: idx / totalSteps });
      idx++;
    }
  }

  const leftEdge: P2[] = [];
  const rightEdge: P2[] = [];

  for (const s of samples) {
    // Smooth organic envelope: delicate narrow base emerging from hot coffee, gentle billowing
    // swell through the mid-beam, softly widening and tapering smoothly to zero at top tip
    const env = Math.pow(Math.sin(Math.PI * s.f), 0.72);
    const expansion = 0.72 + spreadTopFactor * s.f;
    const undulation = 1 + 0.18 * Math.sin(Math.PI * 2.6 * s.f + swellPhase);
    const hw = Math.max(0.25, maxHalfWidth * env * expansion * undulation);
    leftEdge.push([s.pt[0] - s.nx * hw, s.pt[1] - s.ny * hw]);
    rightEdge.push([s.pt[0] + s.nx * hw, s.pt[1] + s.ny * hw]);
  }

  return buildRibbon(leftEdge, rightEdge);
}

// Build a crescent band along an angular arc of the coffee ellipse
function buildArcCrescent(
  startRad: number,
  endRad: number,
  outerScale: number,
  maxInnerInset: number,
  steps = 16
): string {
  const outer: P2[] = [];
  const inner: P2[] = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const th = startRad + (endRad - startRad) * f;
    const w = Math.sin(Math.PI * f);
    outer.push(liqPt(th, outerScale));
    inner.push(liqPt(th, outerScale - maxInnerInset * Math.pow(w, 0.85)));
  }
  return buildRibbon(outer, inner);
}

function buildCoffeeGeometry(): CoffeeGeometry {
  // --- 1. Inner wall waterline ambient occlusion crescent ---
  const aoTop: P2[] = [];
  const aoBot: P2[] = [];
  for (let i = 0; i <= 16; i++) {
    const th = Math.PI + (Math.PI * i) / 16; // back arc from left (-1,0) over top (0,-1) to right (+1,0)
    const [x, y] = liqPt(th, 1.02);
    aoTop.push([x, y - 3.0]);
    aoBot.push([x, y + 1.4]);
  }
  const waterlineAo = buildRibbon(aoTop, aoBot);

  // --- 2. Subsurface warm amber espresso pool (lit by overhead-left desk lamp) ---
  const subsurfacePool = smoothClosed([
    [354, 640.4],
    [376, 638.8],
    [401, 640.5],
    [408, 644.4],
    [388, 647.2],
    [356, 646.2],
    [345, 643.2],
  ]);

  // --- 3. Velvety golden-caramel crema ring & organic inner marbling ---
  // Broadest on the lamp-lit back-right rim and curving softly along the front rim
  const cremaOuterRing = buildArcCrescent(-Math.PI * 0.92, Math.PI * 0.88, 0.985, 0.145, 22);

  // Delicate velvety crema swirl drifting inward from the right-front meniscus
  const cremaSwirlPrimary = buildVaporPlume(
    [
      [
        [414, 642.8],
        [406, 645.8],
        [390, 647.0],
        [372, 645.4],
      ],
      [
        [372, 645.4],
        [361, 644.4],
        [356, 641.6],
        [368, 640.2],
      ],
    ],
    2.1,
    0.05,
    0.4
  );

  const cremaSwirlSecondary = buildVaporPlume(
    [
      [
        [342, 643.6],
        [352, 646.8],
        [374, 648.2],
        [394, 647.4],
      ],
    ],
    1.55,
    0.0,
    1.2
  );

  // Luminous capillary meniscus where hot espresso curves upward against the warm glazed ceramic
  const meniscusBackLit = smoothOpen(
    Array.from({ length: 15 }, (_, i) => {
      const th = -Math.PI * 0.72 + (Math.PI * 0.78 * i) / 14;
      return liqPt(th, 0.99);
    })
  );
  const meniscusFrontSoft = smoothOpen(
    Array.from({ length: 15 }, (_, i) => {
      const th = Math.PI * 0.08 + (Math.PI * 0.82 * i) / 14;
      return liqPt(th, 0.975);
    })
  );

  // --- 4. Overhead brass lamp mirror reflection & cool twilight sky shimmer ---
  const lampReflectionHalo = smoothClosed([
    [340, 641.2],
    [356, 637.6],
    [378, 637.5],
    [388, 640.5],
    [373, 643.8],
    [348, 643.9],
  ]);

  // Curved liquid-meniscus catchlight crescent (soft silky reflection, never a sharp oval sticker)
  const lampReflectionCore = buildVaporPlume(
    [
      [
        [347, 641.6],
        [356, 639.2],
        [368, 638.9],
        [377, 640.0],
      ],
    ],
    1.55,
    0.0,
    0.3
  );

  const skyReflection = smoothClosed([
    [392, 638.5],
    [408, 639.4],
    [418, 641.8],
    [409, 643.6],
    [394, 642.2],
  ]);

  // Subtle concentric thermal convection ripples
  const rippleOuter = smoothOpen([
    [357, 643.8],
    [371, 645.2],
    [388, 645.1],
    [401, 643.7],
  ]);
  const rippleInner = smoothOpen([
    [365, 641.7],
    [376, 641.0],
    [389, 641.4],
  ]);

  // Subtle artisan micro-crema bubbles nestled near the perimeter
  const microBubbles: MicroBubble[] = [
    { cx: 416.5, cy: 641.2, rx: 2.1, ry: 0.65, opacity: 0.56, fill: '#f0a775' },
    { cx: 411.0, cy: 639.6, rx: 1.5, ry: 0.5, opacity: 0.48, fill: '#ffcb96' },
    { cx: 405.5, cy: 645.5, rx: 1.8, ry: 0.55, opacity: 0.44, fill: '#d98357' },
    { cx: 344.8, cy: 644.1, rx: 1.7, ry: 0.52, opacity: 0.42, fill: '#e08d5e' },
    { cx: 350.2, cy: 645.4, rx: 1.2, ry: 0.42, opacity: 0.36, fill: '#f2b17e' },
    { cx: 398.5, cy: 638.5, rx: 1.4, ry: 0.45, opacity: 0.44, fill: '#f5b884' },
  ];

  // Glazed ceramic lip specular catchlights
  const rimCatchlightLeft = smoothOpen([
    [329.5, 636.6],
    [344.0, 631.6],
    [366.0, 628.6],
    [390.0, 628.2],
  ]);
  const rimCatchlightBackRight = smoothOpen([
    [404.0, 629.5],
    [420.5, 632.5],
    [431.0, 636.8],
  ]);
  const rimFrontInnerEdge = smoothOpen([
    [331.0, 642.2],
    [354.0, 647.5],
    [380.0, 649.1],
    [406.0, 647.5],
    [428.5, 642.2],
  ]);

  // --- 5. Multi-Layered Tapered Volumetric Steam Plumes ---
  // All paths start deep inside the hot coffee zone (y=646..642) and curl organically up to y=455..510.
  // The outer <g> uses a fixed userSpaceOnUse vertical fade mask (y=644 -> y=448), so plumes
  // emerge invisibly off the espresso, billow in the golden lamp beam, and dissolve cleanly into air.
  const mistPlumes: SteamPlume[] = [
    {
      id: 'mist-a',
      path: buildVaporPlume(
        [
          [
            [367, 646],
            [356, 616],
            [390, 586],
            [373, 550],
          ],
          [
            [373, 550],
            [358, 518],
            [392, 490],
            [384, 462],
          ],
        ],
        11.2,
        0.92,
        0.2
      ),
      className: 'steam-plume steam-mist-a',
      duration: '8.8s',
      delay: '-1.4s',
      staticOpacity: 0.13,
    },
    {
      id: 'mist-b',
      path: buildVaporPlume(
        [
          [
            [391, 646],
            [404, 618],
            [374, 590],
            [396, 558],
          ],
          [
            [396, 558],
            [412, 528],
            [386, 500],
            [401, 472],
          ],
        ],
        9.8,
        0.88,
        1.7
      ),
      className: 'steam-plume steam-mist-b',
      duration: '10.3s',
      delay: '-5.8s',
      staticOpacity: 0.11,
    },
  ];

  const wispPlumes: SteamPlume[] = [
    {
      id: 'wisp-left',
      path: buildVaporPlume(
        [
          [
            [359, 645],
            [344, 620],
            [380, 595],
            [363, 564],
          ],
          [
            [363, 564],
            [348, 536],
            [382, 510],
            [372, 478],
          ],
        ],
        4.8,
        0.65,
        0.5
      ),
      className: 'steam-plume steam-wisp-a',
      duration: '6.4s',
      delay: '-0.8s',
      staticOpacity: 0.24,
    },
    {
      id: 'wisp-center',
      path: buildVaporPlume(
        [
          [
            [379, 646],
            [399, 622],
            [361, 593],
            [386, 560],
          ],
          [
            [386, 560],
            [405, 530],
            [372, 498],
            [395, 464],
          ],
        ],
        5.5,
        0.72,
        1.4
      ),
      className: 'steam-plume steam-wisp-b',
      duration: '7.5s',
      delay: '-3.1s',
      staticOpacity: 0.27,
    },
    {
      id: 'wisp-right',
      path: buildVaporPlume(
        [
          [
            [397, 645],
            [411, 623],
            [382, 600],
            [401, 572],
          ],
          [
            [401, 572],
            [416, 546],
            [390, 518],
            [408, 490],
          ],
        ],
        4.1,
        0.62,
        2.3
      ),
      className: 'steam-plume steam-wisp-c',
      duration: '5.7s',
      delay: '-4.2s',
      staticOpacity: 0.21,
    },
    {
      id: 'wisp-fine',
      path: buildVaporPlume(
        [
          [
            [371, 645],
            [362, 624],
            [391, 604],
            [376, 579],
          ],
          [
            [376, 579],
            [363, 557],
            [390, 534],
            [382, 510],
          ],
        ],
        3.2,
        0.52,
        0.9
      ),
      className: 'steam-plume steam-wisp-d',
      duration: '5.1s',
      delay: '-2.2s',
      staticOpacity: 0.19,
    },
  ];

  // Fine bright lamp-caught inner vapor ribbons right above the hot coffee surface
  const corePlumes: SteamPlume[] = [
    {
      id: 'core-a',
      path: buildVaporPlume(
        [
          [
            [376, 644],
            [390, 624],
            [366, 602],
            [384, 576],
          ],
          [
            [384, 576],
            [396, 556],
            [375, 536],
            [388, 514],
          ],
        ],
        2.0,
        0.36,
        0.3
      ),
      className: 'steam-plume steam-core-a',
      duration: '6.9s',
      delay: '-2.6s',
      staticOpacity: 0.22,
    },
    {
      id: 'core-b',
      path: buildVaporPlume(
        [
          [
            [365, 644],
            [354, 625],
            [377, 605],
            [365, 582],
          ],
          [
            [365, 582],
            [356, 564],
            [378, 546],
            [370, 526],
          ],
        ],
        1.7,
        0.34,
        1.8
      ),
      className: 'steam-plume steam-core-b',
      duration: '5.9s',
      delay: '-4.7s',
      staticOpacity: 0.18,
    },
  ];

  return {
    openingClip: { cx: CX, cy: TOP_Y, rx: 51.4, ry: 9.3 },
    liquidEllipse: { cx: CX, cy: LIQ_Y, rx: LIQ_RX, ry: LIQ_RY },
    waterlineAo,
    subsurfacePool,
    cremaOuterRing,
    cremaSwirlPrimary,
    cremaSwirlSecondary,
    meniscusBackLit,
    meniscusFrontSoft,
    lampReflectionHalo,
    lampReflectionCore,
    skyReflection,
    rippleOuter,
    rippleInner,
    microBubbles,
    rimCatchlightLeft,
    rimCatchlightBackRight,
    rimFrontInnerEdge,
    mistPlumes,
    wispPlumes,
    corePlumes,
  };
}

export const coffee = buildCoffeeGeometry();
