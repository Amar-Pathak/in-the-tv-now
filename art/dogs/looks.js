// Copyright (c) 2026 Amar Pathak. All rights reserved. See art/LICENSE.md.
// Everything you can choose for a dog. A look travels between devices as a short text like D.0.1.2.0.B
const shade = (hex, k) =>
  '#' +
  [1, 3, 5]
    .map((i) =>
      Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
const doberman = (name, coat, marks) => ({
  name,
  swatch: coat,
  change: {
    '#2B2624': coat,
    '#1D1917': shade(coat, 0.68),
    '#453D39': shade(coat, 1.35),
    '#3B3431': shade(coat, 1.2),
    '#564C48': shade(coat, 1.5),
    '#4A413D': shade(coat, 0.88),
    '#776B65': shade(coat, 1.2),
    '#6E625B': shade(coat, name === 'Fawn' ? 0.7 : 1.6),
    '#A3948A': shade(coat, name === 'Fawn' ? 0.42 : 2.1),
    '#B5651D': marks,
    '#8A4A12': shade(marks, 0.76),
    '#9C5517': shade(marks, 0.86),
    '#A75C1A': shade(marks, 0.92),
  },
});
const shihTzu = (name, patch, ear) => ({ name, swatch: patch, change: { '#A8623A': patch, '#5E3A26': ear } });

export const COATS = {
  D: [
    { name: 'Black', swatch: '#2B2624', change: {} },
    doberman('Red', '#5B2C1E', '#C07A3A'),
    doberman('Blue', '#5F6872', '#B98550'),
    doberman('Fawn', '#B08F6C', '#D9B384'),
  ],
  S: [
    { name: 'Brown', swatch: '#A8623A', change: {} },
    shihTzu('Grey', '#8C8079', '#5A514C'),
    shihTzu('Black', '#4A423E', '#2E2826'),
    shihTzu('Gold', '#D3A05C', '#A9763A'),
  ],
};
// name, leather, letters, stitches
export const LEATHERS = [
  ['Red', '#B3242B', '#3A0B08', '#E9B0A6'],
  ['Tan', '#B9783F', '#33180A', '#F0DDBF'],
  ['Chestnut', '#7E4224', '#220D05', '#E0BC95'],
  ['Brown', '#4B2C1D', '#FFFFFF', '#C9A888'],
  ['Black', '#2E2A28', '#FFFFFF', '#A39B94'],
  ['Navy', '#2C4163', '#FFFFFF', '#C5D0E2'],
];
export const METALS = [
  ['Gold', '#D9A93A'],
  ['Silver', '#B9BEC4'],
  ['Copper', '#C77B4E'],
  ['Green', '#7FB08A'],
];
// drawn on a 120 x 130 box: name, height of the ring, shape, and where the letter goes with its size
export const PENDANTS = [
  ['Round', 14, 'M10 74 A50 50 0 1 1 110 74 A50 50 0 1 1 10 74 Z', 74, 56],
  [
    'Bone',
    26,
    'M22 38 L98 38 L98 86 L22 86 Z M1 42 A20 20 0 1 1 41 42 A20 20 0 1 1 1 42 Z M1 82 A20 20 0 1 1 41 82 A20 20 0 1 1 1 82 Z M79 42 A20 20 0 1 1 119 42 A20 20 0 1 1 79 42 Z M79 82 A20 20 0 1 1 119 82 A20 20 0 1 1 79 82 Z',
    62,
    36,
  ],
  [
    'Heart',
    28,
    'M60 126 C20 98 8 78 8 56 C8 36 22 25 37 25 C48 25 56 31 60 39 C64 31 72 25 83 25 C98 25 112 36 112 56 C112 78 100 98 60 126 Z',
    72,
    42,
  ],
  [
    'Shield',
    14,
    'M14 34 C32 34 48 30 60 24 C72 30 88 34 106 34 L106 74 C106 100 84 118 60 127 C36 118 14 100 14 74 Z',
    73,
    48,
  ],
];
export const TOYS = {
  ball: {
    width: 120,
    height: 120,
    shapes: [
      ['#D6DB45', 'M4 60 A56 56 0 1 1 116 60 A56 56 0 1 1 4 60 Z'],
      ['line', 'M22 20 C52 40 52 80 22 100'],
      ['line', 'M98 20 C68 40 68 80 98 100'],
    ],
    line: ['#F7F5F2', 8],
  },
  frisbee: {
    width: 160,
    height: 60,
    shapes: [
      ['#2F6DB5', 'M4 34 C4 14 38 6 80 6 C122 6 156 14 156 34 C156 48 122 54 80 54 C38 54 4 48 4 34 Z'],
      ['line', 'M30 24 C44 16 116 16 130 24'],
    ],
    line: ['#8DB6E3', 7],
  },
};
/** Both dogs are drawn in black or brown fur with a red collar. This says which colours change for another look. */
export const recolour = (look) => {
  const other = LEATHERS[look.leather];
  return {
    ...COATS[look.kind][look.coat].change,
    ...Object.fromEntries(LEATHERS[0].slice(1).map((c, i) => [c, other[i + 1]])),
  };
};

export const firstLetter = (name) => ([...String(name ?? '').trim()][0] ?? '').toUpperCase().slice(0, 2);
export const pack = (l) => [l.kind, l.coat, l.leather, l.pendant, l.metal, firstLetter(l.name)].join('.');
export function unpack(text) {
  const m = /^([DS])\.([0-3])\.([0-5])\.([0-3])\.([0-3])\.(.{0,2})$/u.exec(text ?? '') ?? ['', 'D', 0, 0, 0, 0, ''];
  return { kind: m[1], coat: +m[2], leather: +m[3], pendant: +m[4], metal: +m[5], letter: m[6] };
}
