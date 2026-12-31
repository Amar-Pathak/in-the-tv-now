// Copyright (c) 2026 Amar Pathak. All rights reserved. See art/LICENSE.md.
// Both dogs from behind, sitting and watching the screen. Middle of the back is x 0, the floor is y 655.
// tail: -1 to 1, where it sweeps on the floor. tilt: head to one side. up: ears raised. eyes on something at the side: look 1 or -1. low: he sinks as he gets sleepy.
import * as doberman from './doberman/poses.js';
import * as shihTzu from './shih-tzu/poses.js';
import { leather } from './shapes.js';
const rad = Math.PI / 180,
  f = (n) => +n.toFixed(1);
const move = (d, fn) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => fn(+x, +y).map(f).join(' '));
const flip = (d) => move(d, (x, y) => [-x, y]);
const turn = (d, a, cx, cy, dx = 0, dy = 0) =>
  move(d, (x, y) => {
    const X = x - cx,
      Y = y - cy,
      c = Math.cos(a * rad),
      s = Math.sin(a * rad);
    return [cx + X * c - Y * s + dx, cy + X * s + Y * c + dy];
  });
const both = (name, colour, d, fn = (q) => q) => [
  [name + ' left', colour, fn(d)],
  [name + ' right', colour, fn(flip(d))],
];
/** A soft tapered tail along a bent line, round at the end. */
function plume(p, w0, w1, from = 0) {
  const at = (t) => {
    const u = 1 - t;
    return [0, 1].map(
      (i) => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i],
    );
  };
  const l = [],
    r = [],
    n = 14;
  for (let i = 0; i <= n; i++) {
    const t = from + ((1 - from) * i) / n,
      a = at(Math.max(0, t - 0.01)),
      b = at(Math.min(1, t + 0.01)),
      h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      w = w0 + (w1 - w0) * t,
      q = at(t),
      v = [(-(b[1] - a[1]) / h) * w, ((b[0] - a[0]) / h) * w];
    l.push([q[0] + v[0], q[1] + v[1]]);
    r.unshift([q[0] - v[0], q[1] - v[1]]);
  }
  const s = (k) => k.map((q) => q.map(f).join(' ')).join(' L');
  return `M${s(l)} A${w1} ${w1} 0 0 0 ${r[0].map(f).join(' ')} L${s(r)} A${f(w0 + (w1 - w0) * from)} ${f(w0 + (w1 - w0) * from)} 0 0 0 ${l[0].map(f).join(' ')} Z`;
}
const headOf = (dog, from, to, k = 1) =>
  dog
    .parts({ ...pose(dog, 'Stand') })
    .filter(([n]) => !/^(back|front|body|neck|nape|rump|tail|collar)/.test(n))
    .map(([n, c, d]) => [n, c, move(d, (x, y) => [(x - from[0]) * k + to[0], (y - from[1]) * k + to[1]])]);
const pose = (dog, name) =>
  dog.POSES.flatMap((g) => g[1])
    .find((p) => p[0] === name)
    .at(-1);

const curl = (s, far) => [
  [0, 622],
  [s * -62, 596],
  [s * -44, 526 + 6 * far],
  [s * (30 + 26 * far), 556],
];

export function watching(kind, { tail = 0.8, tilt = 0, up = 0, look = 0, low = 0 } = {}) {
  const s = Math.max(-1, Math.min(1, tail * 3)),
    far = Math.abs(tail);
  if (kind === 'D') {
    const K = '#2B2624',
      KF = '#1D1917',
      E = '#453D39',
      SK = '#3B3431',
      T = '#B5651D',
      on = (d) => turn(d, tilt, 0, 250, 0, low);
    const out = [
      ...both(
        'back foot',
        T,
        'M-96 622 C-128 616 -164 626 -168 642 C-170 653 -160 655 -148 655 L-84 655 C-72 650 -76 628 -96 622 Z',
      ),
      [
        'tail',
        K,
        plume(
          [
            [s * 20, 628],
            [s * 110, 640],
            [s * (120 + 90 * far), 646 - 6 * far],
            [s * (150 + 130 * far), 634 - 26 * far],
          ],
          25,
          10,
        ),
      ],
      [
        'neck',
        K,
        move('M-40 200 C-50 250 -62 312 -98 344 L98 344 C62 312 50 250 40 200 Z', (x, y) => [
          x,
          y + (low * (344 - y)) / 144,
        ]),
      ],
      [
        'body',
        K,
        'M-60 312 C-92 324 -110 350 -110 388 C-110 424 -100 446 -108 478 C-140 514 -156 556 -150 600 C-146 640 -118 655 -74 655 L74 655 C118 655 146 640 150 600 C156 556 140 514 108 478 C100 446 110 424 110 388 C110 350 92 324 60 312 Z',
      ],
      ...both(
        'thigh',
        KF,
        'M-112 504 C-74 512 -48 556 -50 606 C-51 636 -66 655 -88 655 L-74 655 C-56 655 -38 636 -37 606 C-36 552 -66 504 -106 492 Z',
      ),
      ['back line', SK, 'M-3 350 C-6 410 -6 480 -3 548 C-2 554 2 554 3 548 C6 480 6 410 3 350 C2 345 -2 345 -3 350 Z'],
      ...both(
        'shoulder',
        SK,
        'M-70 352 C-52 366 -42 392 -42 420 C-42 426 -48 427 -49 421 C-52 396 -60 374 -75 360 C-79 355 -75 349 -70 352 Z',
      ),
      ...leather(
        move('M-54 270 C-28 285 28 285 54 270 L62 293 C32 309 -32 309 -62 293 Z', (x, y) => [x, y + low * 0.7]),
      ),
    ];
    if (look)
      return [
        ...out,
        ...headOf(doberman, [716, 150], [0, 205 + low]).map(([n, c, d]) => [n, c, look < 0 ? flip(d) : d]),
      ];
    out.push(
      ...both('cheek', T, 'M-52 186 C-62 196 -64 214 -56 228 C-50 238 -38 240 -34 234 Z', on),
      [
        'head',
        K,
        on(
          'M-60 184 C-62 146 -36 124 0 124 C36 124 62 146 60 184 C60 222 48 244 40 262 L-40 262 C-48 244 -60 222 -60 184 Z',
        ),
      ],
      ['back of the head', SK, on('M-22 146 C-10 138 10 138 22 146 C14 150 8 158 0 176 C-8 158 -14 150 -22 146 Z')],
      ...both(
        'ear',
        E,
        up
          ? 'M-60 166 C-70 126 -62 78 -44 52 C-24 74 -10 104 -14 134 C-26 142 -44 152 -60 166 Z'
          : 'M-34 134 C-60 124 -84 146 -92 190 C-97 220 -92 240 -80 240 C-66 238 -58 208 -46 184 C-38 166 -30 150 -34 134 Z',
        on,
      ),
    );
    return out;
  }
  const W = '#F1E8DC',
    WF = '#D3C3B0',
    B = '#A8623A',
    D = '#5E3A26',
    on = (d) => turn(d, tilt, 0, 420, 0, low);
  const out = [
    ...both(
      'back foot',
      WF,
      'M-88 624 C-112 618 -140 626 -142 642 C-143 653 -134 655 -124 655 L-72 655 C-60 650 -66 630 -88 624 Z',
    ),
    [
      'body',
      W,
      'M-66 416 C-104 428 -116 462 -118 498 C-132 520 -146 556 -142 592 C-146 606 -140 626 -124 630 C-122 648 -104 655 -84 652 C-70 660 -50 658 -42 652 C-26 660 -8 660 0 654 C8 660 26 660 42 652 C50 658 70 660 84 652 C104 655 122 648 124 630 C140 626 146 606 142 592 C146 556 132 520 118 498 C116 462 104 428 66 416 Z',
    ],
    [
      'back patch',
      B,
      'M-78 446 C-40 436 40 436 78 446 C88 466 80 486 58 493 C22 502 -22 502 -58 493 C-80 486 -88 466 -78 446 Z',
    ],
    ['tail', WF, plume(curl(s, far), 27, 25)],
    ['tail patch', B, plume(curl(s, far), 27.6, 25.6, 0.62)],
    ...leather(move('M-62 412 C-30 428 30 428 62 412 L66 434 C32 451 -32 451 -66 434 Z', (x, y) => [x, y + low * 0.6])),
  ];
  if (look)
    return [...out, ...headOf(shihTzu, [474, 344], [0, 350 + low]).map(([n, c, d]) => [n, c, look < 0 ? flip(d) : d])];
  out.push(
    [
      'head',
      B,
      on('M-82 344 C-84 296 -48 264 0 264 C48 264 84 296 82 344 C84 392 52 428 0 428 C-52 428 -84 392 -82 344 Z'),
    ],
    ['white stripe', W, on('M-13 266 C-20 300 -16 338 0 366 C16 338 20 300 13 266 C4 263 -4 263 -13 266 Z')],
    ...both(
      'ear',
      D,
      up
        ? 'M-66 316 C-92 296 -104 254 -92 222 C-64 230 -36 256 -30 290 C-40 304 -54 312 -66 316 Z'
        : 'M-52 288 C-82 284 -108 326 -112 372 C-114 406 -98 424 -78 418 C-58 410 -50 380 -46 346 C-42 318 -38 296 -52 288 Z',
      on,
    ),
  );
  return out;
}
