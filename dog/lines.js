// Copyright (c) 2026 Amar Pathak. All rights reserved. See art/LICENSE.md.
// The little lines around him when he moves. The numbers are read straight off my Figma boards, where he stands on a 468 x 387 card.
const card = { D: [0.45, 31.5, 81.25], S: [0.74, -21, -104] };
const held = {
  D: [
    [138, 168, 128, 190, 124, 214],
    [118, 162, 108, 186, 104, 210],
    [324, 186, 331, 204, 326, 222],
    [342, 182, 350, 203, 344, 224],
    [238, 318, 245, 336, 242, 354],
    [256, 314, 264, 335, 260, 356],
  ],
  S: [
    [126, 150, 112, 172, 106, 194],
    [104, 142, 88, 166, 82, 190],
    [370, 158, 380, 180, 376, 202],
    [390, 152, 401, 178, 397, 206],
    [252, 328, 262, 346, 260, 362],
    [272, 322, 284, 342, 282, 360],
  ],
};
const LINES = {
  D: {
    run: [
      [60, 118, 120, 118],
      [110, 94, 170, 94],
      [20, 206, 80, 206],
      [160, 332, 236, 332],
    ],
    jump: [
      [14, 310, 44, 285],
      [120, 372, 150, 347],
      [160, 345, 186, 323],
    ],
    brake: [
      [415, 308, 438, 290],
      [425, 331, 453, 321],
      [428, 354, 458, 351],
    ],
    shake: [
      [140, 172, 132, 144],
      [190, 168, 188, 140],
      [240, 168, 246, 140],
      [340, 118, 334, 92],
      [385, 116, 392, 90],
      [420, 135, 440, 114],
    ],
    scratch: [
      [345, 262, 372, 252],
      [347, 281, 376, 282],
      [344, 300, 370, 310],
    ],
    dig: [
      [405, 314, 430, 305],
      [408, 332, 437, 333],
      [400, 350, 424, 361],
    ],
    happy: [
      [74, 70, 72, 96, 82, 122],
      [118, 66, 130, 90, 142, 112],
    ],
    bow: [
      [96, 74, 94, 104, 102, 132],
      [136, 72, 142, 98, 152, 124],
    ],
    held: held.D,
  },
  S: {
    run: [
      [40, 78, 96, 78],
      [80, 54, 136, 54],
      [8, 240, 56, 240],
      [160, 346, 236, 346],
    ],
    jump: [
      [14, 262, 42, 238],
      [112, 350, 144, 326],
      [152, 332, 180, 310],
    ],
    brake: [
      [392, 308, 416, 290],
      [402, 331, 430, 320],
      [406, 354, 436, 350],
    ],
    shake: [
      [150, 172, 142, 146],
      [200, 168, 199, 141],
      [250, 166, 256, 140],
      [345, 98, 342, 72],
      [392, 102, 402, 77],
      [430, 126, 450, 108],
    ],
    scratch: [
      [350, 250, 376, 240],
      [353, 270, 382, 271],
      [348, 290, 374, 300],
    ],
    dig: [
      [404, 336, 430, 327],
      [409, 354, 438, 355],
      [402, 371, 426, 380],
    ],
    happy: [
      [72, 96, 59, 121, 58, 146],
      [200, 104, 208, 126, 206, 148],
    ],
    bow: [
      [92, 100, 81, 125, 82, 150],
      [218, 108, 226, 130, 222, 152],
    ],
    held: held.S,
  },
};
const shapes = {};
for (const kind of ['D', 'S']) {
  const [k, ox, oy] = card[kind],
    at = (x, y) => [(x - ox) / k, (y - oy) / k];
  shapes[kind] = {};
  for (const act in LINES[kind])
    shapes[kind][act] = LINES[kind][act].map((l) => {
      const a = at(l[0], l[1]),
        b = at(l[2], l[3]);
      if (l.length === 4) return `M${a} L${b}`;
      const c = at(l[4], l[5]);
      return `M${a} Q${2 * b[0] - (a[0] + c[0]) / 2},${2 * b[1] - (a[1] + c[1]) / 2} ${c}`;
    });
}
/** The lines to draw right now, each with how strong it is and how far it has slid back. */
export function motionLines(kind, act, t) {
  const list = shapes[kind][act];
  if (!list) return [];
  if (act === 'run')
    return list.map((d, i) => {
      const k = (t * 3.2 + i * 0.37) % 1;
      return [d, Math.sin(k * Math.PI), -90 * k];
    });
  if (act === 'jump') return list.map((d) => [d, t > 0.18 && t < 0.6 ? 1 - (t - 0.18) / 0.42 : 0, 0]);
  if (act === 'brake') return list.map((d) => [d, Math.max(0, 1 - t / 0.55), 0]);
  if (act === 'shake' && (t < 0.25 || t > 1.7)) return [];
  if (act === 'scratch' && t % 2.4 > 1.7) return [];
  if (act === 'happy' || act === 'bow') return list.map((d, i) => [d, Math.sin(t * 20 + i * Math.PI) > 0 ? 1 : 0, 0]);
  return list.map((d, i) => [d, Math.sin(t * 26 + (i % 2) * Math.PI) > -0.2 ? 1 : 0, 0]);
}
