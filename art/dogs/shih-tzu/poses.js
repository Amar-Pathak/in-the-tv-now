// Copyright (c) 2026 Amar Pathak. All rights reserved. See art/LICENSE.md.
// The jointed Shih Tzu and his poses. Same shapes as his board in Figma.
import { strap, leather, eye, move, at as pt } from '../shapes.js';
const rad = Math.PI / 180,
  rot = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)],
  add = (a, b) => [a[0] + b[0], a[1] + b[1]],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const limb = (a, ra, b, rb) => {
  const v = sub(b, a),
    L = Math.hypot(...v) || 1,
    t = Math.atan2(v[1], v[0]),
    o = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / L)));
  const e = (c, r, g) => [c[0] + r * Math.cos(g), c[1] + r * Math.sin(g)];
  return `M${pt(e(a, ra, t + o))} A${ra} ${ra} 0 ${o < Math.PI / 2 ? 1 : 0} 1 ${pt(e(a, ra, t - o))} L${pt(e(b, rb, t - o))} A${rb} ${rb} 0 ${o > Math.PI / 2 ? 1 : 0} 1 ${pt(e(b, rb, t + o))} Z`;
};
const ik = (a, b, l1, l2, s) => {
  const v = sub(b, a);
  let d = Math.hypot(...v) || 1;
  const r = Math.max(Math.abs(l1 - l2) + 2, Math.min(l1 + l2 - 1, d)),
    t = Math.atan2(v[1], v[0]),
    g = Math.acos((l1 * l1 + r * r - l2 * l2) / (2 * l1 * r));
  return [
    [a[0] + l1 * Math.cos(t + s * g), a[1] + l1 * Math.sin(t + s * g)],
    [a[0] + r * Math.cos(t), a[1] + r * Math.sin(t)],
  ];
};
const SZ = (() => {
  const W = '#F1E8DC',
    WF = '#D3C3B0',
    B = '#A8623A',
    D = '#5E3A26',
    N = '#2B2624',
    P = '#D9777C';
  const TAIL =
      'M184 452 C130 436 98 384 116 332 C132 290 180 276 214 294 C234 306 238 330 222 348 C212 338 198 334 188 346 C176 366 188 396 214 418 Z',
    TAILB =
      'M176 283 C192 282 204 288 214 294 C234 306 238 330 222 348 C212 338 198 334 188 346 C176 330 170 306 176 283 Z';
  const BODY =
      'M168 446 C180 408 220 396 270 398 C330 400 370 394 410 378 L474 420 C490 460 484 520 458 554 C436 578 400 574 370 570 C310 584 240 584 196 566 C160 540 156 486 168 446 Z',
    PATCH = 'M208 404 C240 394 300 400 350 396 C356 430 342 470 302 482 C260 492 222 468 208 404 Z';
  const HEAD =
    'M400 344 C400 290 440 260 486 262 C520 264 542 284 546 312 C560 340 554 398 516 416 C478 428 410 410 400 344 Z';
  const FACE =
    'M478 262 C518 258 546 284 548 314 C562 318 573 336 572 358 C570 394 540 420 506 420 C474 416 466 384 484 356 C494 340 512 332 520 322 C516 296 500 274 478 262 Z';
  const FACEO =
    'M478 262 C518 258 546 284 548 314 C562 318 573 336 572 358 C572 380 566 392 554 396 C536 402 512 402 498 398 C472 392 470 376 484 356 C494 340 512 332 520 322 C516 296 500 274 478 262 Z';
  const JAW = 'M490 388 C512 398 540 402 560 394 C560 414 540 428 516 425 C498 421 486 408 490 388 Z',
    TONGUE_IN = 'M498 392 C520 390 545 390 558 395 L556 408 L516 408 Z',
    TONGUE =
      'M526 396 C534 392 548 392 556 396 C560 408 560 426 556 438 C552 448 538 448 534 438 C530 426 532 410 526 396 Z',
    TONGUE_LINE = 'M544 402 C548 412 548 422 546 430 L543.4 429 C545 420 545 412 542 403 Z',
    TONGUE_UP =
      'M524 396 C532 401 546 401 554 395 C560 384 560 366 556 354 C551 346 539 346 535 354 C531 368 533 384 524 396 Z';
  const EYE = [517, 320, 11, 12, 1],
    EYES = { iris: '#2A1712', pupil: '#0E0807', lid: '#4A2A1A', line: 3, size: 0.8 };
  const NOSE = 'M555 319 C568 314 580 322 580 334 C579 345 566 348 557 342 C550 336 548 323 555 319 Z';
  const EAR =
      'M430 288 C404 304 384 350 384 394 C386 422 408 436 432 430 C454 424 466 404 466 370 C466 332 456 294 430 288 Z',
    EARUP = 'M420 318 C398 286 400 238 424 208 C454 224 476 264 470 306 C458 326 434 330 420 318 Z';
  const PAW = 'M-27 -8 C-34 2 -34 20 -18 20 L22 20 C38 19 38 1 22 -6 L10 -16 L-24 -16 Z';
  const C0 = [320, 480],
    N0 = [412, 440],
    H0 = [452, 388],
    HIP = [205, 500],
    SH = [430, 505],
    T0 = [200, 436];
  const OUTLINE = new Set(['head', 'face', 'nose']);
  function dog(o) {
    o = {
      x: 0,
      y: 0,
      pitch: 0,
      bend: 0,
      neck: 0,
      head: 0,
      ear: 0,
      jaw: 0,
      eye: 1,
      col: [0, 0, 24],
      tail: 0,
      reach: 1,
      ...o,
    };
    const pa = o.pitch * rad,
      body = (p) => {
        const q = sub(p, C0),
          b = (o.bend * rad * q[0]) / 150;
        const r = o.bend
          ? add([(150 / (o.bend * rad)) * Math.sin(b), (150 / (o.bend * rad)) * (1 - Math.cos(b))], rot([0, q[1]], b))
          : q;
        return add(add(C0, [o.x, o.y]), rot(r, pa));
      };
    const out = [],
      put = (n, c, d) => out.push([n, c, d]);
    const leg = (kind, l, far) => {
      const n = kind + ' leg ' + (far ? 'far' : 'near'),
        c = far || l[3] ? WF : W,
        hind = kind === 'back',
        a = body(add(hind ? HIP : SH, far ? [hind ? 30 : -28, 0] : [0, 0])),
        [px, py, pw = 0] = l,
        p = [px, py];
      const [k, e] = ik(a, p, 72, 72, hind ? -1 : 1);
      k[1] = Math.min(k[1], 621);
      put(n + ' upper', c, limb(a, hind ? 48 : 40, k, 34));
      put(n + ' lower', c, limb(k, 34, e, 27));
      put(
        n + ' paw',
        c,
        move(PAW, (q) => add(e, rot(q, pw * rad))),
      );
    };
    leg('back', o.hf, 1);
    leg('front', o.ff, 1);
    const tb = body(T0),
      ta = o.tail * rad + pa * 0.5,
      tl = (q) => add(tb, rot(sub(q, T0), ta));
    put('tail', W, move(TAIL, tl));
    put('tail patch', B, move(TAILB, tl));
    const NN = body(N0),
      na = o.neck * rad,
      H = add(
        NN,
        rot(sub(H0, N0), na).map((v) => v * o.reach),
      ),
      ha = o.head * rad,
      on = (q) => add(H, rot(sub(q, H0), ha));
    // his face never bends, so on screen it is one piece that turns with the head. Only its outline is worked out point by point
    const at0 = on([0, 0]),
      turn = `matrix(${[Math.cos(ha), Math.sin(ha), -Math.sin(ha), Math.cos(ha), ...at0].map((v) => v.toFixed(5)).join(' ')})`,
      face = (n, c, d) => out.push([n, c, !o.live || OUTLINE.has(n) ? move(d, on) : '', d, turn]);
    const trunk = move(BODY, body);
    put('neck', W, limb(NN, 58, H, 50));
    put('body', W, trunk);
    leg('back', o.hn);
    put('back patch', B, move(PATCH, body));
    leg('front', o.fn);
    out.push(...leather(strap(o.col, NN, 58, H, 50, trunk, 11), o.over > 0.2 || o.back ? 0 : o.left ? -1 : 1, o.live));
    face('head', B, HEAD);
    if (o.jaw) {
      const J = [496, 392],
        ja = (q) => add(J, rot(sub(q, J), o.jaw * rad));
      put('mouth', '#5A2326', `M${pt(on(J))} L${pt(on([560, 392]))} L${pt(on(ja([554, 398])))} Z`);
      if (o.tongue)
        put(
          'tongue in',
          P,
          move(TONGUE_IN, (q) => on(ja(q))),
        );
      put(
        'jaw',
        '#E2D3C0',
        move(JAW, (q) => on(ja(q))),
      );
      if (o.tongue && !o.back) {
        put(
          'tongue',
          P,
          move(TONGUE, (q) => on(ja(q))),
        );
        put(
          'tongue line',
          '#B85F66',
          move(TONGUE_LINE, (q) => on(ja(q))),
        );
      }
    }
    face('face', W, o.jaw ? FACEO : FACE);
    face('nose', N, NOSE);
    if (o.tongue && o.back) put('tongue', P, move(TONGUE_UP, on));
    eye(EYE, o.eye, null, EYES).forEach((e) => face(...e));
    const e0 = [432, 300],
      ea = (o.ear - o.head * 0.6) * rad;
    put('ear', D, o.earUp ? move(EARUP, on) : move(EAR, (q) => add(on(e0), rot(sub(q, e0), ha + ea))));
    const st = (...p) =>
      p
        .slice(1)
        .map((q, i) => limb(p[i], 3.2, q, 3.21))
        .join(' ');
    if (o.yawn || o.barking)
      [2, 24, 46].forEach((a, i) => {
        const at = (d) => on([496 + d * Math.cos(a * rad), 385 + d * Math.sin(a * rad)]);
        put((o.yawn ? 'yawn' : 'bark') + ' line ' + (i + 1), N, st(at(94), at(i === 1 ? 132 : 124)));
      });
    if (o.shiver) {
      [
        [210, 404, 200, 374],
        [270, 396, 267, 364],
        [330, 392, 336, 360],
      ]
        .concat([
          [410, 262, 398, 234],
          [482, 238, 488, 208],
          [548, 264, 570, 240],
        ])
        .forEach(([a, b, c, d], i) => put('fear line ' + (i + 1), N, st([a, b], [c, d])));
      [
        [116, 450, -1],
        [94, 464, -1],
        [546, 498, 1],
        [568, 512, 1],
      ].forEach(([x, y, k], i) =>
        put(
          'shiver line ' + (i + 1),
          N,
          st([x, y], [x + 9 * k, y + 15], [x - 3 * k, y + 30], [x + 9 * k, y + 45], [x, y + 60]),
        ),
      );
    }
    if (o.board) {
      const b = on([566, 392]),
        q = (x, y) => pt(add(b, [x, y]));
      put(
        'board string',
        '#8A837C',
        `M${q(-4, 0)} L${q(4, 0)} L${q(40, 46)} L${q(33, 49)} L${q(0, 8)} L${q(-33, 49)} L${q(-40, 46)} Z`,
      );
      put('board', '#F2E3C4', `M${q(-56, 44)} L${q(56, 44)} L${q(56, 112)} L${q(-56, 112)} Z`);
      put('board edge', '#8A837C', `M${q(-56, 108)} L${q(56, 108)} L${q(56, 112)} L${q(-56, 112)} Z`);
    }
    if (o.prop === 'edge') put('edge', '#8A837C', 'M540 372 L665 372 L665 385 L540 385 Z');
    if (o.prop === 'door') put('closed door', '#8A837C', 'M612 380 L626 380 L626 655 L612 655 Z');
    return out;
  }
  const G = 635,
    ST = { hf: [222, G], hn: [182, G], ff: [404, G], fn: [438, G] };
  const SIT = {
    y: 36,
    pitch: -30,
    neck: 22,
    head: 2,
    tail: -84,
    hf: [330, G],
    hn: [296, G],
    ff: [398, G],
    fn: [432, G],
  };
  const LIE = { y: 80, neck: 0, head: 2, tail: -40, hf: [312, G], hn: [284, G], ff: [498, G], fn: [522, G] };
  const R2 = {
    col: [0.7, 0, 24],
    y: -26,
    neck: 12,
    head: -8,
    ear: 42,
    tail: -48,
    hf: [108, 560, 80],
    hn: [76, 574, 84],
    ff: [540, 548, -20],
    fn: [566, 568, -14],
  };
  const BOW = { y: 36, pitch: 20, hf: [220, G], hn: [182, G], ff: [520, G], fn: [546, G] };
  const POSES = [
    [
      'Getting around',
      [
        ['Stand', 'A short pause between other things', { ...ST, col: [0.4, -8, 34] }],
        [
          'Walk 1',
          'Wandering around your screen',
          { hf: [234, G], hn: [150, 630, 18], ff: [396, G], fn: [480, 632, -12], col: [0.4, -8, 34] },
        ],
        [
          'Walk 2',
          'The other half of the step',
          {
            y: -4,
            neck: 3,
            hf: [168, 628, 16],
            hn: [222, 612, 10],
            ff: [452, G],
            fn: [412, 604, 24],
            col: [0.4, -8, 34],
          },
        ],
        [
          'Run 1, gather',
          'Coming in or going to another screen',
          {
            y: -8,
            bend: 14,
            neck: 10,
            head: -6,
            ear: 26,
            tail: -40,
            hf: [344, 606, 8],
            hn: [312, 618, 8],
            ff: [318, 592, 50],
            fn: [346, 580, 54],
            col: [0.9, 0, 24],
          },
        ],
        ['Run 2, stretch', 'The other half of the run', R2],
        [
          'Jump',
          'Now and then, for fun',
          {
            y: -84,
            pitch: -22,
            neck: 14,
            head: 2,
            ear: -24,
            tail: -30,
            hf: [132, 578, 56],
            hn: [104, 592, 58],
            ff: [546, 372, 14],
            fn: [566, 408, 18],
            col: [0.7, -8, 24],
          },
        ],
        [
          'Brake',
          'At the end of a run',
          {
            y: 26,
            x: -14,
            pitch: -10,
            neck: -4,
            head: 4,
            ear: -24,
            tail: -10,
            hf: [300, G],
            hn: [262, G],
            ff: [474, G],
            fn: [504, G],
            col: [0.7, 0, 24],
          },
        ],
        [
          'Paws on the edge',
          'Looks past the side of the screen',
          {
            x: 20,
            y: -26,
            pitch: -58,
            neck: 26,
            head: -4,
            tail: -40,
            hf: [322, G],
            hn: [284, G],
            ff: [582, 350],
            fn: [562, 350],
            prop: 'edge',
            col: [-0.5, -32, 24],
          },
        ],
      ],
    ],
    [
      'Resting',
      [
        ['Sit', 'You tap him', { ...SIT, col: [0.4, -40, 34] }],
        ['Yawn', 'Before he lies down', { ...SIT, eye: 0, neck: 8, head: -24, jaw: 36, yawn: 1, col: [0.1, -32, 34] }],
        ['Lie down', 'Nothing has happened for a while', { ...LIE, col: [0.4, -8, 34] }],
        [
          'Head down',
          'Still nothing. Getting sleepy',
          { ...LIE, eye: 0.55, neck: 62, head: 4, reach: 1.1, tail: -52, col: [0.3, -40, 34] },
        ],
        ['Asleep, curled', 'At night, or after a long quiet time', { curl: 1 }],
        ['Stretch', 'When he wakes up', { ...BOW, neck: -6, head: -6, tail: 8, col: [0.4, 0, 34] }],
      ],
    ],
    [
      'Being a dog',
      [
        [
          'Sniff the ground',
          'First thing on a new screen',
          {
            y: 20,
            pitch: 10,
            neck: 92,
            head: 32,
            reach: 1.5,
            tail: -6,
            hf: [216, G],
            hn: [176, G],
            ff: [410, G],
            fn: [446, G],
            col: [0.7, -32, 24],
          },
        ],
        ['Look up', 'The mouse moves above him', { ...ST, neck: -12, head: -30, col: [0, 8, 34] }],
        ['Pant', 'After a run', { ...ST, head: -2, jaw: 20, tongue: 1, col: [0.4, -8, 34] }],
        [
          'Bark',
          'Another dog comes in. No sound',
          { ...ST, neck: 4, head: -14, jaw: 30, ear: -16, tail: 8, col: [0.4, -8, 24] },
        ],
        [
          'Barking 1, head back',
          'He pulls his head back first',
          {
            ...ST,
            x: -22,
            pitch: -4,
            neck: -24,
            head: -14,
            jaw: 7,
            ear: 8,
            tail: 4,
            hf: [200, G],
            hn: [160, G],
            ff: [380, G],
            fn: [414, G],
            col: [0.3, 0, 24],
          },
        ],
        [
          'Barking 2, head forward',
          'Then throws it forward. Repeats twice',
          {
            x: -14,
            y: 4,
            pitch: 3,
            neck: 26,
            reach: 1.2,
            head: -18,
            jaw: 36,
            ear: -36,
            tail: 14,
            barking: 1,
            words: [
              ['bark', 452, 232, -10],
              ['bark', 548, 276, 8],
            ],
            hf: [200, G],
            hn: [160, G],
            ff: [380, G],
            fn: [420, G],
            col: [0.6, -16, 24],
          },
        ],
        [
          'Howl',
          'Rarely, late at night. No sound',
          { ...SIT, eye: 0, neck: -6, head: -56, jaw: 22, ear: 8, col: [0.7, -16, 24] },
        ],
        [
          'Shake off',
          'After a sleep and a stretch',
          {
            eye: 0,
            y: 6,
            neck: 24,
            head: 16,
            ear: -52,
            tail: -34,
            hf: [214, G],
            hn: [168, G],
            ff: [416, G],
            fn: [458, G],
            col: [0.7, -8, 24],
          },
        ],
        [
          'Scratch',
          'Sometimes, while he sits',
          { ...SIT, eye: 0, neck: 36, head: 14, hn: [372, 506, -70, 1], col: [0.4, -48, 34] },
        ],
        [
          'Dig',
          'Rarely, when he is bored',
          {
            y: 20,
            pitch: 14,
            neck: 56,
            head: 28,
            tail: 14,
            hf: [216, G],
            hn: [176, G],
            ff: [414, G],
            fn: [504, 586, 20],
            col: [0.7, -16, 34],
          },
        ],
        [
          'Play bow',
          'Asks a visiting dog to play',
          { ...BOW, neck: -30, head: -6, jaw: 20, tongue: 1, ear: -14, tail: 20, col: [0.4, 24, 24] },
        ],
        ['Give a paw', 'You tap him again while he sits', { ...SIT, fn: [552, 508, -10], col: [0.4, -40, 34] }],
      ],
    ],
    [
      'How he feels',
      [
        [
          'Happy',
          'You turn the screen on, or stroke him',
          { ...ST, neck: -6, head: -8, jaw: 20, tongue: 1, ear: -12, tail: 18, col: [0.4, 0, 24] },
        ],
        [
          'Alert',
          'Another screen turns on nearby',
          { ...ST, y: -4, neck: -14, head: 2, earUp: 1, tail: 6, fn: [492, 574, 20], col: [0.6, 0, 24] },
        ],
        [
          'Sad',
          'A visiting dog leaves',
          { ...ST, eye: 0.68, y: 10, neck: 48, head: 16, tail: -138, col: [0.6, -24, 34] },
        ],
        [
          'Scared',
          'You shake the phone',
          {
            y: 34,
            pitch: 3,
            neck: 32,
            head: -2,
            ear: 28,
            tail: -150,
            shiver: 1,
            hf: [276, G],
            hn: [236, G],
            ff: [404, G],
            fn: [440, G],
            col: [0.9, 0, 24],
          },
        ],
      ],
    ],
    [
      'Jobs in the app',
      [
        ['Brings the update', 'A new version is ready', { ...SIT, neck: 18, head: 0, board: 1, col: [0.4, -40, 34] }],
        [
          'Waits at a closed door',
          'He wants to go out, but the door is closed',
          { ...SIT, neck: 12, head: -16, prop: 'door', col: [0.3, -32, 34] },
        ],
        [
          'Runs home',
          'You close the door on his home screen',
          {
            ...R2,
            y: -14,
            bend: 4,
            hf: [280, 600, 10],
            hn: [116, 574, 54],
            ff: [352, 590, 40],
            fn: [540, 574, -8],
            col: [0.7, 0, 24],
          },
        ],
      ],
    ],
    [
      'For playing',
      [
        [
          'On his back',
          'Another dog rolls him over',
          {
            back: 1,
            flip: 1015,
            pitch: 14,
            neck: 75,
            head: -14,
            jaw: 18,
            tongue: 1,
            tail: -100,
            hf: [290, 566, 30],
            hn: [236, 584, 30],
            ff: [440, 650, 40],
            fn: [482, 628, 40],
            col: [-0.5, -8, 24],
          },
        ],
        [
          'Picked up',
          'You hold him and lift',
          {
            pitch: -60,
            neck: 42,
            head: 2,
            ear: -4,
            tail: -120,
            hf: [336, 704, 40],
            hn: [306, 716, 40],
            ff: [486, 470, 50],
            fn: [464, 496, 50],
            col: [-0.5, -48, 24],
          },
        ],
      ],
    ],
  ];
  function parts(o) {
    if (!o.curl) return dog(o);
    const H = [430, 582],
      m = (q) =>
        add(
          H,
          rot([-(q[0] - H0[0]), q[1] - H0[1]], -6 * rad).map((v) => v * 0.92),
        );
    return [
      [
        'back',
        W,
        'M130 590 C130 490 220 448 330 450 C450 452 536 500 538 586 C538 636 500 655 440 655 L210 655 C156 655 130 634 130 590 Z',
      ],
      ['back patch', B, 'M206 474 C250 448 330 444 392 456 C392 500 350 530 300 528 C254 526 216 508 206 474 Z'],
      [
        'back paw',
        WF,
        'M250 626 C262 616 330 618 346 626 C358 634 356 655 342 655 L262 655 C242 655 240 638 250 626 Z',
      ],
      ...leather('M462 466 C506 494 530 556 510 634 L490 645 C510 568 488 508 443 459 Z'),
      ['head', B, move(HEAD, m)],
      ['face', W, move(FACE, m)],
      ['nose', N, move(NOSE, m)],
      ...eye(EYE, 0, m, EYES),
      ['ear', D, move(EAR, m)],
      [
        'tail',
        WF,
        'M150 560 C112 600 128 655 190 662 C240 668 300 664 326 654 C334 644 322 634 308 636 C262 642 220 640 200 620 C186 604 180 580 176 566 Z',
      ],
      ['tail patch', B, 'M262 640 C284 640 298 638 308 636 C322 634 334 644 326 654 C308 661 286 664 262 665 Z'],
    ];
  }
  return { parts, POSES };
})();
export const { parts, POSES } = SZ;
