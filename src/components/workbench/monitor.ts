import { PAD_YAW, frame, proj, r1 } from './projection';

// The screen swivels independently. Its centerline passes through the stand pivot.
const [x, y, z] = frame(602, 1282, 21).toWorld(0, 246, 16);
const [left, top] = proj(x - 240, y + 146, z);
const [right, bottom] = proj(x + 240, y - 146, z);
const center = (left + right) / 2;
const halfPost = 23;
const depth = 1286;
const stand = frame(x * depth / z, depth, PAD_YAW);

export const monitor = {
  standOrigin: `translate(${r1(center)} ${r1(bottom)})`,
  projectStand(u: number, h: number, v: number): [number, number] {
    const [px, py] = proj(...stand.toWorld(u, h, v));
    return [px - center, py - bottom];
  },
  halfPost,
  anchors: {
    neckLeftAtCableY: r1(center - halfPost),
    neckRightAtCableY: r1(center + halfPost),
    chinYAtDpCable: r1(bottom),
    chinYAtPowerCable: r1(bottom),
  },
  css: {
    widthPct: (right - left) / 16 + '%',
    heightPct: (bottom - top) / 10.8 + '%',
    leftPct: left / 16 + '%',
    topPct: (top - 660) / 10.8 + '%',
  },
};
