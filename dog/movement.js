// Copyright (c) 2026 Amar Pathak. All rights reserved. See art/LICENSE.md.
// How the dogs move. Takes my drawings and moves between them. No screen code in here.
import * as doberman from '../art/dogs/doberman/poses.js';
import * as shihTzu from '../art/dogs/shih-tzu/poses.js';
import { watching } from '../art/dogs/watching.js';
import { SCENES } from '../art/dogs/playing.js';

const named = (list) => Object.fromEntries(list.flatMap((g) => g[1]).map((p) => [p[0], p.at(-1)]));
const TAU = Math.PI * 2,
  sin = Math.sin,
  clamp = (v) => Math.max(0, Math.min(1, v)),
  ease = (v) => {
    v = clamp(v);
    return v * v * (3 - 2 * v);
  };
const mix = (a, b, k) => a + (b - a) * k;

// A leg over one full step: [time, x from its joint, y, angle, paw angle, on the ground until the next one]
// size: his own drawing next to the Doberman's. scale: makes his height true to life, a Shih Tzu's shoulder is at 36% of a Doberman's.
// kg and courage: who is afraid of whom, see instincts.js.
// world: both together, for distances on the floor. pace: how fast he covers it.
export const KINDS = {
  D: {
    name: 'Doberman',
    kg: 40,
    courage: 0.8,
    parts: doberman.parts,
    P: named(doberman.POSES),
    size: 1,
    scale: 1,
    world: 1,
    pace: 1,
    middle: 450,
    flip: 845,
    hind: 290,
    front: 640,
    farHind: 10,
    farFront: -20,
    legs: { hf: [0, 0, 5, 0], hn: [0, 0, 5, 0], ff: [0, 0, 0, 0, 1], fn: [0, 0, 0, 0, 1] },
    walk: {
      step: 450,
      rate: 1.05,
      bob: 5,
      hind: [
        [0, 85, 635, 40, 0, 1],
        [0.3, -50, 635, 12, 0, 1],
        [0.6, -185, 632, -16, 20],
        [0.8, -20, 602, 38, 24],
      ],
      front: [
        [0, 135, 635, 44, 0, 1],
        [0.3, 0, 635, 6, 0, 1],
        [0.6, -135, 632, -6, 10],
        [0.8, -20, 594, -50, 50],
      ],
    },
    run: {
      step: 1170,
      speed: 1850,
      hind: [
        [0, -310, 520, -46, 94],
        [0.25, -60, 556, 40, 40],
        [0.5, 185, 612, 62, 4],
        [0.6, 160, 635, 54, 0, 1],
        [0.9, -190, 633, -20, 30],
      ],
      front: [
        [0, 255, 510, 60, -4],
        [0.12, 200, 635, 46, 0, 1],
        [0.4, -128, 633, -10, 14],
        [0.52, -140, 575, -75, 70],
        [0.75, 50, 525, -66, 50],
      ],
    },
  },
  S: {
    name: 'Shih Tzu',
    kg: 6,
    courage: 0.5,
    parts: shihTzu.parts,
    P: named(shihTzu.POSES),
    size: 0.62,
    scale: 0.64,
    world: 0.4,
    pace: 0.8,
    middle: 320,
    flip: 1015,
    hind: 205,
    front: 430,
    farHind: 26,
    farFront: -24,
    legs: { hf: [0, 0, 0, 0], hn: [0, 0, 0, 0], ff: [0, 0, 0, 0], fn: [0, 0, 0, 0] },
    walk: {
      step: 160,
      rate: 1.9,
      bob: 4,
      hind: [
        [0, 34, 635, 0, 0, 1],
        [0.3, -14, 635, 0, 0, 1],
        [0.6, -62, 632, 16, 0],
        [0.8, -8, 610, 10, 0],
      ],
      front: [
        [0, 52, 635, -8, 0, 1],
        [0.3, 4, 635, 0, 0, 1],
        [0.6, -44, 632, 8, 0],
        [0.8, 6, 606, 22, 0],
      ],
    },
    run: {
      step: 600,
      speed: 1250,
      hind: [
        [0, -129, 574, 84, 0],
        [0.25, -10, 580, 36, 0],
        [0.5, 107, 618, 8, 0],
        [0.6, 100, 635, 0, 0, 1],
        [0.9, -80, 633, 26, 0],
      ],
      front: [
        [0, 136, 566, -14, 0],
        [0.12, 110, 635, 0, 0, 1],
        [0.4, -58, 633, 14, 0],
        [0.52, -84, 580, 54, 0],
        [0.75, 30, 560, 30, 0],
      ],
    },
  },
};

const legAt = (keys, t) => {
  t = ((t % 1) + 1) % 1;
  const n = keys.length;
  let i = n - 1;
  for (let j = 0; j < n; j++) if (keys[j][0] <= t) i = j;
  const at = (j) => {
    const w = Math.floor(j / n),
      k = keys[((j % n) + n) % n];
    return [k[0] + w, ...k.slice(1)];
  };
  const a = at(i - 1),
    b = at(i),
    c = at(i + 1),
    d = at(i + 2),
    h = c[0] - b[0],
    u = (t - b[0]) / h;
  return [1, 2, 3, 4].map((q) => {
    if (b[5]) return mix(b[q], c[q], u);
    const m0 = ((c[q] - a[q]) / (c[0] - a[0])) * h,
      m1 = ((d[q] - b[q]) / (d[0] - b[0])) * h,
      u2 = u * u,
      u3 = u2 * u;
    const v = (2 * u3 - 3 * u2 + 1) * b[q] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[q] + (u3 - u2) * m1;
    return q === 2 ? Math.min(635, v) : v;
  });
};
const legsAt = (K, g, ph, lag) => {
  const leg = (keys, base, t) => {
    const [x, y, a, b] = legAt(keys, t);
    return [base + x, y, a, b];
  };
  return {
    hn: leg(g.hind, K.hind, ph),
    fn: leg(g.front, K.front, ph + lag[0]),
    hf: leg(g.hind, K.hind + K.farHind, ph + lag[1]),
    ff: leg(g.front, K.front + K.farFront, ph + lag[2]),
  };
};

// mixing two drawings
const NUM = { x: 0, y: 0, sit: 0, pitch: 0, bend: 0, neck: 0, head: 0, ear: 0, jaw: 0, reach: 1, over: 0, eye: 1 };
const full = (K, o) => {
  const r = { ...NUM, col: K === KINDS.D ? [0.5, 0, 16] : [0, 0, 24], tail: K === KINDS.D ? [150, 200, 245] : 0, ...o };
  if (o.back) r.over = 1;
  for (const l in K.legs) r[l] = K.legs[l].map((v, i) => o[l]?.[i] ?? v);
  return r;
};
function blend(K, a, b, k) {
  if (k >= 1) return b;
  if (k <= 0) return a;
  if (a.curl || b.curl || a.watch || b.watch) return k < 0.5 ? a : b;
  const r = { ...(k > 0.45 ? b : a) };
  for (const n in NUM) r[n] = mix(a[n], b[n], k);
  r.tail = Array.isArray(a.tail) ? a.tail.map((v, i) => mix(v, b.tail[i], k)) : mix(a.tail, b.tail, k);
  r.col = a.col.map((v, i) => mix(v, b.col[i], k));
  for (const l in K.legs) {
    r[l] = a[l].map((v, i) => mix(v, b[l][i], k));
    const far = Math.abs(a[l][0] - b[l][0]);
    if (far > 25 * K.size) r[l][1] -= sin(Math.PI * k) * Math.min(34 * K.size, far * 0.3); // he picks the foot up, it does not slide
  }
  if (r.jaw < 1.5) r.jaw = 0;
  r.tongue = (a.tongue || b.tongue) && r.jaw > 8 ? 1 : 0;
  if (k < 0.8) {
    r.prop = a.prop === b.prop ? b.prop : undefined;
    r.board = a.board && b.board;
    r.barking = r.yawn = r.shiver = 0;
    r.words = undefined;
  }
  return r;
}
// sway(lag) goes from -1 to 1. It runs down the tail like a wave: the root leads, the middle and the tip follow a little later.
// joy is how happy the wag is: a small one stays low, a big one goes up high.
const LAG = [0, 0.1, 0.2];
const swing =
  (t, hz) =>
  (lag = 0) =>
    sin((t * hz - lag) * TAU);
const wag = (o, sway, joy) => {
  if (!Array.isArray(o.tail)) o.tail += sway(LAG[0]) * joy * 0.55;
  else if (o.wags) {
    const top = Math.min(4, joy / 7.5),
      low = Math.max(0, top - 2.4);
    o.tail = o.tail.map((_, q) => {
      const at = mix(low, top, (1 + sway(LAG[q])) / 2),
        i = Math.min(3, Math.floor(at));
      return mix(o.wags[i][q], o.wags[i + 1][q], at - i);
    });
  } else o.tail = o.tail.map((v, q) => v + sway(LAG[q]) * joy * [0.2, 0.45, 0.75][q]);
  return o;
};
const more = (o, d) => {
  const r = { ...o };
  for (const n in d) r[n] = Array.isArray(d[n]) ? r[n].map((v, i) => v + (d[n][i] ?? 0)) : r[n] + d[n];
  return r;
};

// what each movement looks like t seconds after it starts
const line = (list) => (t, d) => {
  // list: [drawing, seconds to get there, seconds to stay]
  let prev = null;
  for (const [name, go, stay, extra] of list) {
    const o = extra ? more(d.pose(name), extra) : d.pose(name);
    if (t < go) return prev ? blend(d.K, prev, o, ease(t / go)) : o;
    t -= go;
    if (t < stay) return o;
    t -= stay;
    prev = o;
  }
  return prev;
};
const still = (name, fn) => (t, d) => {
  const o = { ...d.pose(name) };
  return fn ? fn(o, t, d.K.size, d) : o;
};
const wave = (t, hz) => sin(t * TAU * hz);
const gait = (d, o, legs, d2) => full(d.K, { ...o, ...legs, ...d2 });
const barkOnce = (t) => t % 1.5; // two barks, then a breath

/** How long one howl takes. */
export const HOWL = 2.4;
const HOWLS = 'hooowl';
export const ACTS = {
  walk: (t, d) => {
    const g = d.K.walk,
      p = d.phase * TAU,
      s = d.K.size;
    return wag(
      gait(d, d.pose('Stand'), legsAt(d.K, g, d.phase, [0.32, 0.5, 0.82]), {
        y: d.pose('Stand').y * 0.5 + sin(p * 2) * g.bob,
        pitch: sin(p * 2 + 1) * 0.7,
        neck: 3 + sin(p * 2 + 0.6) * 2.2,
        head: -2 + sin(p * 2) * 1.5,
        ear: sin(p * 2 - 0.8) * 5,
      }),
      swing(d.phase, 1),
      (9 * (1 + s)) / 2,
    );
  },
  run: (t, d) => {
    const a = d.pose('Run 2, stretch'),
      b = d.pose('Run 1, gather'),
      k = (1 - Math.cos(d.phase * TAU)) / 2,
      r = { ...a };
    for (const n in NUM) r[n] = mix(a[n], b[n], k);
    r.tail = Array.isArray(a.tail) ? a.tail.map((v, i) => mix(v, b.tail[i], k)) : mix(a.tail, b.tail, k);
    r.y -= sin(d.phase * TAU * 2) * 8 * d.K.size;
    r.ear += sin(d.phase * TAU - 1) * 10;
    return full(d.K, { ...r, ...legsAt(d.K, d.K.run, d.phase, [-0.05, 0.07, 0.02]) });
  },
  brake: line([['Brake', 0.01, 2]]),
  stand: still('Stand', (o, t) => {
    o.neck += wave(t, 0.16) * 3;
    o.head += wave(t, 0.11) * 3;
    return wag(o, swing(t, 0.5), 7);
  }),
  jump: line([
    ['Brake', 0.01, 0.16, { y: 14 }],
    ['Jump', 0.16, 0.24],
    ['Brake', 0.2, 0.08],
    ['Stand', 0.26, 9],
  ]),
  edge: still('Paws on the edge', (o, t) => {
    o.neck += wave(t, 0.35) * 7;
    o.head += wave(t, 0.27) * 7;
    return wag(o, swing(t, 1.6), 14);
  }),
  sit: still('Sit', (o, t) => {
    o.head += wave(t, 0.18) * 5;
    o.neck += wave(t, 0.13) * 4;
    return wag(o, swing(t, 0.9), 9);
  }),
  yawn: line([
    ['Sit', 0.01, 0.5],
    ['Yawn', 0.55, 1.1],
    ['Sit', 0.4, 9],
  ]),
  lie: still('Lie down', (o, t) => {
    o.neck += wave(t, 0.14) * 4;
    o.head += wave(t, 0.1) * 4;
    return wag(o, swing(t, 0.3), 5);
  }),
  rest: still('Head down', (o, t) => {
    o.ear += Math.max(0, wave(t, 0.35) - 0.93) * 220;
    return o;
  }),
  sleep: line([
    ['Lie down', 0.01, 0.7],
    ['Head down', 0.8, 1.2],
    ['Asleep, curled', 0.4, 99],
  ]),
  stretch: line([
    ['Stand', 0.01, 0.1],
    ['Stretch', 0.7, 1.2],
    ['Stand', 0.5, 9],
  ]),
  sniff: still('Sniff the ground', (o, t, s) => {
    o.neck += wave(t, 2.6) * 3.5;
    o.head += wave(t, 2.6) * 3 + wave(t, 0.4) * 5;
    return wag(o, swing(t, 1.3), 10);
  }),
  up: still('Look up', (o, t) => {
    o.head += wave(t, 0.3) * 9;
    o.neck += wave(t, 0.3) * 4;
    return wag(o, swing(t, 1), 8);
  }),
  pant: still('Pant', (o, t, s) => {
    o.jaw += wave(t, 3.2) * 4;
    o.y += wave(t, 3.2) * 2.5 * s;
    o.head += wave(t, 3.2) * 1;
    return wag(o, swing(t, 1.2), 10);
  }),
  bark: (t, d) => {
    t = barkOnce(t);
    const a = d.pose('Barking 1, head back'),
      b = d.pose('Barking 2, head forward'),
      n = t < 0.45 ? t : t - 0.45;
    if (t > 0.9) return blend(d.K, b, a, ease((t - 0.9) / 0.3));
    return n < 0.2
      ? blend(d.K, t < 0.45 ? a : b, a, ease(n / 0.16))
      : { ...blend(d.K, a, b, ease((n - 0.2) / 0.08)), word: t < 0.45 ? 1 : 2 };
  },
  howl: still('Howl', (o, t, s, d) => {
    const k = ease(t / 0.9);
    o.head += (1 - k) * 40 + wave(t, 0.9) * 3;
    o.neck += (1 - k) * 10;
    o.jaw *= 0.7 + 0.3 * wave(t, 1.8);
    if (t > 0.5 && t < HOWL - 0.2) {
      o.words = [
        [HOWLS.slice(0, 1 + Math.floor((t - 0.5) * 7)), ...(d.kind === 'D' ? [640, -24, -14] : [404, 118, -14])],
      ];
      o.word = 1;
    }
    return o;
  }),
  shake: still('Shake off', (o, t, s) => {
    const k = ease(t / 0.3) * (1 - ease((t - 1.5) / 0.4)),
      w = wave(t, 5.5) * k;
    o.ear += 75 + w * 75 - (1 - k) * 40;
    o.head += w * 13 - (1 - k) * 12;
    o.neck -= (1 - k) * 24;
    o.x += w * 7 * s;
    o.pitch += w * 1.6;
    return wag(o, (lag) => wave(t - lag / 5.5, 5.5) * k, 38);
  }),
  scratch: still('Scratch', (o, t, s) => {
    const w = wave(t, 6),
      on = t % 2.4 < 1.7 ? 1 : 0;
    o.hn = more(o, { hn: [w * 16 * s * on, w * 26 * s * on] }).hn;
    o.head += w * 2 * on;
    o.neck += w * 1.5 * on;
    return o;
  }),
  dig: still('Dig', (o, t, s) => {
    const up = o.fn,
      dn = o.ff,
      m = (k) => up.map((v, i) => (i === 4 ? v : mix(dn[i], v, k))),
      w = (1 + wave(t, 3.4)) / 2;
    o.fn = m(w);
    o.ff = m(1 - w);
    o.ff[0] -= 20 * s;
    o.pitch += wave(t, 3.4) * 1.2;
    o.head += wave(t, 6.8) * 2;
    return wag(o, swing(t, 2.2), 14);
  }),
  bow: still('Play bow', (o, t, s) => {
    const h = Math.max(0, wave(t, 0.9));
    o.pitch -= h * 5;
    o.y -= h * 14 * s;
    o.jaw += wave(t, 2.8) * 3;
    return wag(o, swing(t, 3), 26);
  }),
  paw: (t, d) => {
    const a = d.pose('Sit'),
      b = { ...d.pose('Give a paw') };
    const k = ease((t - 0.35) / 0.35);
    b.fn = more(b, { fn: [0, wave(t, 0.8) * 10 * d.K.size] }).fn;
    const o = blend(d.K, a, b, k);
    return wag(o, swing(t, 1.8), 12);
  },
  happy: still('Happy', (o, t, s) => {
    o.jaw += wave(t, 3) * 3;
    o.y -= Math.abs(wave(t, 1.4)) * 7 * s;
    o.head += wave(t, 0.7) * 4;
    return wag(o, swing(t, 3.2), 30);
  }),
  alert: still('Alert', (o, t) => {
    o.head += (t % 2.2 > 1.1 ? 1 : -1) * 4 * ease((t % 1.1) / 0.15);
    return o;
  }),
  sad: still('Sad', (o, t, s) => {
    o.y += wave(t, 0.22) * 4 * s;
    o.neck += wave(t, 0.22) * 3;
    return wag(o, swing(t, 0.25), 5);
  }),
  scared: still('Scared', (o, t, s) => {
    o.x += wave(t, 11) * 5 * s;
    o.head += wave(t, 9) * 1.2;
    return o;
  }),
  board: still('Brings the update', (o, t) => {
    o.head += wave(t, 0.4) * 4;
    return wag(o, swing(t, 2), 16);
  }),
  door: still('Waits at a closed door', (o, t) => {
    o.head += wave(t, 0.25) * 8;
    return wag(o, swing(t, 0.7), 10);
  }),
  // a film is on: he sits with his back to you
  watch: (t, d) => ({ watch: 1, tail: wave(t, 0.11) * 0.85, tilt: d.film.tilt, up: d.film.up, look: d.film.look }),
  // you hold him, or he picks up a toy
  held: still('Picked up', (o, t, s, d) => {
    const w = wave(t, 0.75) * 5 + clamp((d.sway || 0) / 24 + 0.5) * 24 - 12;
    o.pitch += w;
    for (const [l, k] of [
      ['hf', 1],
      ['hn', 0.8],
      ['ff', 0.7],
      ['fn', 0.9],
    ])
      o[l] = more(o, { [l]: [(-w * 3 + wave(t + k, 1.3) * 10) * s, wave(t + k, 1.7) * 7 * s] })[l];
    o.head -= w * 0.6;
    return wag(o, swing(t, 1.1), 12);
  }),
  grab: still('Leans down', (o, t) => wag(o, swing(t, 2), 12)),
  // playing
  back: still('On his back', (o, t, s) => {
    const w = wave(t, 1.5),
      v = wave(t, 1.5 + 0.4);
    for (const [l, k] of [
      ['hf', w],
      ['hn', v],
      ['ff', -v],
      ['fn', -w],
    ])
      o[l] = more(o, { [l]: [k * 18 * s, k * 16 * s] })[l];
    o.head += w * 6;
    o.pitch += v * 2.5;
    return wag(o, swing(t, 1.5), 14);
  }),
  greet: (t, d) => {
    const o = { ...d.pose(d.greet || 'Stand') };
    o.neck += wave(t + d.off, 0.9) * 3;
    o.head += wave(t + d.off, 1.3) * 4;
    return wag(o, swing(t + d.off, 2.6), 22);
  },
  push: still('Paws on the edge', (o, t, s, d) => {
    const p = wave(t, 0.8) * 26 * s * d.dir,
      y = wave(t, 1.6) * 10 * s;
    o.prop = undefined;
    o.x += p;
    o.neck += wave(t + d.off, 1.1) * 6;
    for (const l of ['ff', 'fn']) o[l] = more(o, { [l]: [p, y * (l === 'ff' ? 1 : -1)] })[l];
    return wag(o, swing(t, 2.4), 18);
  }),
};

const BLINK = 0.2;
export class Dog {
  constructor(kind, x = 0, dir = 1) {
    Object.assign(this, {
      kind,
      K: KINDS[kind],
      x,
      dir,
      shown: dir,
      act: 'stand',
      t: 0,
      age: 0,
      phase: 0,
      goal: null,
      off: Math.random() * 0.4 + 0.3,
      slide: null,
      blinkIn: 2,
      sleepy: 0,
      film: { tilt: 0, tiltTo: 0, up: 0, look: 0 },
      lift: 0,
      fade: 1,
      from: null,
    });
    this.last = this.pose('Stand');
    this.cache = {};
  }
  pose(name) {
    this.cache ??= {};
    const c = (this.cache[name] ??= full(this.K, this.K.P[name] ?? this.K.P['Sniff the ground']));
    return { ...c };
  }
  do(act, blendFor = 0.32) {
    this.round = (act === 'watch') !== (this.act === 'watch');
    if (this.round) blendFor = 0.4;
    this.from = this.last;
    this.blendFor = blendFor;
    this.act = act;
    this.t = 0;
    this.goal = null;
    return this;
  }
  go(x, how = 'walk', speed) {
    if (this.act !== how) this.do(how, how === 'run' ? 0.22 : 0.3);
    this.goal = x;
    this.speed = speed ?? (how === 'run' ? this.K.run.speed : this.K.walk.step * this.K.walk.rate) * this.K.pace;
    this.dir = x < this.x ? -1 : 1;
    return this;
  }
  move(by, after, over) {
    this.slide = { from: this.x, by, after, over, t: 0 };
  }
  hop(high, after, over) {
    this.air = { high, after, over, t: 0 };
  }
  /** How far open his eyes are: a blink takes a fifth of a second, and they get heavy at night. */
  get blinking() {
    return this.blinkIn < 0;
  }
  get lids() {
    const t = -this.blinkIn / BLINK,
      shut = t <= 0 ? 0 : Math.min(1, 2.4 * (t < 0.5 ? t : 1 - t));
    return (1 - shut) * (1 - 0.35 * this.sleepy);
  }
  get there() {
    return this.goal === null;
  }
  step(dt) {
    this.t += dt;
    this.age += dt;
    this.film.tilt += (this.film.tiltTo - this.film.tilt) * Math.min(1, dt * 7);
    this.blinkIn -= dt;
    if (this.blinkIn < -BLINK) this.blinkIn = Math.random() < 0.15 ? 0.12 : 2.2 + Math.random() * 4.2; // now and then he blinks twice
    const turn = (dt / 0.16) * 2;
    this.shown = this.shown < this.dir ? Math.min(this.dir, this.shown + turn) : Math.max(this.dir, this.shown - turn);
    if (this.goal !== null) {
      const v = this.speed * ease(this.t / 0.35 + 0.1),
        left = Math.abs(this.goal - this.x),
        d = Math.min(left, v * dt);
      this.x += d * this.dir;
      this.phase += d / (this.K[this.act].step * this.K.scale);
      if (left - d < 0.01) this.goal = null;
    }
    if (this.slide) {
      const s = this.slide;
      s.t += dt;
      const k = clamp((s.t - s.after) / s.over);
      this.x = s.from + s.by * (s.out ? 1 - (1 - k) ** 2 : ease(k));
      if (k >= 1) this.slide = null;
    }
    if (this.air) {
      const s = this.air;
      s.t += dt;
      const k = clamp((s.t - s.after) / s.over);
      this.lift = 4 * k * (1 - k) * s.high;
      if (k >= 1) {
        this.air = null;
        this.lift = 0;
      }
    }
    let o = ACTS[this.act](this.t, this);
    if (!o.curl && !o.watch) o = more(o, { y: wave(this.age, 0.38) * 2 * this.K.size }); // breathing
    if (this.from) {
      const k = this.t / this.blendFor;
      if (k >= 1) this.from = null;
      else o = blend(this.K, this.from, o, ease(k));
    }
    if (!!o.watch !== !!this.last.watch) this.under = null;
    const s = this.shadow(o);
    this.under = this.under ? this.under.map((v, i) => mix(v, s[i], Math.min(1, dt * 14))) : s; // it slides along, it never jumps
    this.last = o;
    return this;
  }
  // where the floor is dark under him: middle, width, strength. Smaller and fainter the higher he is.
  shadow(o) {
    const D = this.kind === 'D';
    if (o.curl) return D ? [446, 660, 1] : [334, 420, 1];
    if (o.watch) return [0, D ? 410 : 360, 1];
    if (o.over > 0.5) return D ? [470, 620, 1] : [320, 400, 1];
    const feet = [o.hf, o.hn, o.ff, o.fn],
      x = feet.map((f) => f[0]),
      up = Math.max(0, 635 - Math.max(...feet.map((f) => f[1]))) + this.lift;
    const sits = ['sit', 'yawn', 'paw', 'howl', 'scratch', 'board', 'door'].includes(this.act),
      l = (sits ? Math.min(o.hf[0], D ? 340 : 215) - (D ? 95 : 60) : Math.min(...x)) - (D ? 40 : 45),
      r = Math.max(...x) + (D ? 65 : 50),
      k = 1 - 0.55 * clamp(up / 320);
    return [(l + r) / 2, (r - l) * k, k * k];
  }
  // [[name, colour, shape, the same shape before his head turned, that turn]], and where to put him: x, lift, sideways turn (-1..1), roll (1 on his feet, -1 on his back)
  draw() {
    const o = this.last.curl || this.last.watch ? this.last : { ...this.last, eye: this.last.eye * this.lids },
      behind = !!o.watch,
      thin = (v, m) => (Math.abs(v) < m ? (v < 0 ? -m : m) : v);
    const spin = this.round && this.from ? Math.max(0.22, Math.abs(1 - (2 * this.t) / this.blendFor)) : 1; // he turns round
    return {
      parts: behind ? watching(this.kind, o) : this.K.parts({ ...o, live: true, left: this.shown < 0 }),
      behind,
      words: o.words?.slice(0, o.word),
      x: this.x,
      lift: this.lift,
      turn: (behind ? 1 : thin(this.shown, 0.3)) * spin,
      roll: thin(1 - 2 * (o.over || 0), 0.35),
      middle: behind ? 0 : this.K.middle,
      flip: this.K.flip,
      asleep: !!o.curl,
      scale: this.K.scale,
      kind: this.kind,
      act: this.from && this.t < 0.12 ? '' : this.act,
      t: this.t,
      shadow: this.under ?? this.shadow(o),
    };
  }
}

// one dog
const settle = (d) =>
  function* () {
    d.do('stand');
    yield 0.4;
  };
const hold = (act, secs, into = 0.4, after) =>
  function* (d) {
    d.do(act, into);
    yield secs;
    if (after !== 0) {
      d.do('stand', 0.4);
      yield 0.5;
    }
  };
export function* runThenBrake(d, x) {
  const slip = 330 * d.K.world * Math.sign(x - d.x);
  d.go(x - slip, 'run');
  yield () => d.there;
  d.do('brake', 0.14);
  d.move(slip, 0, 0.55);
  d.slide.out = true;
  yield 0.6;
  d.do('stand', 0.35);
  yield 0.5;
}
export const MOVES = [
  [
    'Getting around',
    [
      [
        'Walk',
        'Wandering around your screen',
        function* (d, W) {
          d.go(W * 0.3);
          yield () => d.there;
          d.do('stand');
          yield 0.7;
          d.go(-W * 0.3);
          yield () => d.there;
          d.do('stand');
          yield 0.7;
        },
      ],
      [
        'Run',
        'Coming in or going to another screen',
        function* (d, W) {
          const out = W / 2 + 540 * d.K.world;
          for (const s of [1, -1]) {
            d.go(s * out, 'run');
            yield () => d.there;
            yield 0.1;
          }
          d.go(0, 'run');
          yield* runThenBrake(d, 0);
        },
      ],
      [
        'Jump',
        'Now and then, for fun',
        function* (d) {
          for (let i = 0; i < 2; i++) {
            d.do('jump', 0.15);
            d.move(d.dir * 420 * d.K.world, 0.16, 0.5);
            d.hop(100 * d.K.world, 0.18, 0.52);
            yield 1.4;
            d.dir *= -1;
            yield 0.5;
          }
        },
      ],
      [
        'Brake',
        'At the end of a run',
        function* (d, W) {
          yield* runThenBrake(d, W * 0.24 * (d.x > 0 ? -1 : 1));
          yield 0.4;
        },
      ],
      ['Paws on the edge', 'Looks past the side of the screen', hold('edge', 3.2, 0.45)],
    ],
  ],
  [
    'Resting',
    [
      ['Sit', 'You tap him', hold('sit', 3, 0.5)],
      ['Yawn', 'Before he lies down', hold('yawn', 2.8, 0.5)],
      ['Lie down', 'Nothing has happened for a while', hold('lie', 3, 0.7)],
      [
        'Head down',
        'Still nothing. Getting sleepy',
        function* (d) {
          d.do('lie', 0.7);
          yield 1;
          d.do('rest', 0.8);
          yield 3;
          d.do('stand', 0.6);
          yield 0.6;
        },
      ],
      [
        'Asleep',
        'At night, or after a long quiet time',
        function* (d) {
          d.do('sleep', 0.7);
          yield 6.5;
          d.do('lie', 0.5);
          yield 0.7;
          d.do('stand', 0.6);
          yield 0.6;
        },
      ],
      ['Stretch', 'When he wakes up', hold('stretch', 2.6)],
    ],
  ],
  [
    'Being a dog',
    [
      ['Sniff the ground', 'First thing on a new screen', hold('sniff', 3.2, 0.5)],
      ['Look up', 'The mouse moves above him', hold('up', 2.8)],
      ['Pant', 'After a run', hold('pant', 3)],
      ['Bark', 'A dog he does not know comes in, or just because', hold('bark', 3, 0.2)],
      ['Howl', 'Once or twice in an evening', hold('howl', HOWL, 0.4)],
      ['Shake off', 'After a sleep and a stretch', hold('shake', 2, 0.2)],
      [
        'Scratch',
        'Sometimes, while he sits',
        function* (d) {
          d.do('sit', 0.5);
          yield 0.7;
          d.do('scratch', 0.35);
          yield 4.1;
          d.do('sit', 0.35);
          yield 0.6;
          d.do('stand', 0.5);
          yield 0.5;
        },
      ],
      ['Dig', 'Rarely, when he is bored', hold('dig', 3)],
      ['Play bow', 'Asks a visiting dog to play', hold('bow', 3, 0.4)],
      ['Give a paw', 'You tap him again while he sits', hold('paw', 3, 0.5)],
      [
        'Picked up',
        'You hold him and lift',
        function* (d) {
          d.do('held', 0.25);
          for (let i = 0; i < 40; i++) {
            d.lift = 260 * Math.min(1, i / 8);
            yield 0.07;
          }
          d.lift = 0;
          d.do('brake', 0.15);
          yield 0.3;
          d.do('shake', 0.25);
          yield 2;
          d.do('stand', 0.4);
          yield 0.5;
        },
      ],
    ],
  ],
  [
    'How he feels',
    [
      ['Happy', 'You turn the screen on, or stroke him', hold('happy', 3)],
      ['Alert', 'A dog comes in, or another screen turns on nearby', hold('alert', 2.8, 0.15)],
      ['Sad', 'A visiting dog leaves', hold('sad', 3.2, 0.7)],
      ['Scared', 'A much heavier dog comes in, or you shake the phone', hold('scared', 2.8, 0.15)],
    ],
  ],
  [
    'Jobs in the app',
    [
      ['Brings the update', 'A new version is ready', hold('board', 3.2, 0.5)],
      ['Waits at a closed door', 'He wants to go out, but the door is closed', hold('door', 3.4, 0.5)],
      [
        'Runs home',
        'You close the door on his home screen',
        function* (d, W) {
          const out = W / 2 + 540 * d.K.world;
          d.do('alert', 0.15);
          yield 0.7;
          d.go(out * d.dir, 'run');
          yield () => d.there;
          yield 0.8;
          d.x = -out * d.dir;
          yield* runThenBrake(d, 0);
        },
      ],
    ],
  ],
];

// two dogs
const plan = (name, a, b) => {
  const s = SCENES.find((q) => q.name === name && q.dogs === a.kind + b.kind);
  let gap = s.secondFacesLeft ? s.secondX - b.K.middle - a.K.middle : s.secondX + b.K.middle - a.K.middle;
  if (a.kind + b.kind === 'SS') gap *= a.K.scale;
  else if (a.kind !== b.kind && s.dogs + name !== 'SDRolled over') gap -= Math.sign(gap) * 83; // the small one stands that much closer
  return { gap, s };
};
const both = (a, b) => () => a.there && b.there;
// a faces right at the left, b faces left at the right
function* takePlaces(a, b, gap, stand = 'stand', mid = 0) {
  const [l, r] = a.x <= b.x ? [a, b] : [b, a],
    at = gap / 2;
  for (const [d, x] of [
    [l, mid - at],
    [r, mid + at],
  ])
    if (Math.abs(d.x - x) > 12) d.go(x);
  yield () => l.there && r.there;
  l.dir = 1;
  r.dir = -1;
  for (const d of [l, r]) if (d.act !== stand) d.do(stand, 0.3);
  yield 0.35;
  return [l, r];
}
export function* nose(a, b, W, mid = 0) {
  a.greet = a.kind !== b.kind ? 'Leans down' : 'Stand';
  b.greet = a.kind !== b.kind ? 'Look up' : 'Stand';
  const { gap } = plan('Nose to nose', a, b);
  yield* takePlaces(a, b, gap, 'greet', mid);
  yield 2.6;
}
function* chase(a, b, W) {
  // b runs away, a goes after him, then the other way round
  const v = a.kind + b.kind === 'DD' ? 1500 : 1150,
    edge = W / 2 + 540,
    way = a.x <= b.x ? 1 : -1;
  for (const [hunter, prey, s] of [
    [a, b, way],
    [b, a, -way],
  ]) {
    const lead = Math.abs(plan('Chase', hunter, prey).gap) + 90;
    if (hunter === b) {
      // both are out of sight by now
      hunter.x = -s * (edge + lead);
      prey.x = -s * edge;
      for (const d of [hunter, prey]) d.shown = d.dir = s;
    }
    prey.go(s * (edge + lead), 'run', v);
    yield () => (prey.x - hunter.x) * s >= lead - 60 || prey.there;
    hunter.go(s * edge, 'run', v);
    yield both(a, b);
    yield 0.1;
  }
  a.x = -way * edge;
  b.x = way * edge;
}
function* bowJump(a, b) {
  for (const [low, high] of [
    [a, b],
    [b, a],
  ]) {
    const { gap } = plan('One down, one up', low, high),
      back = 330 * high.K.world,
      s = low.x <= high.x ? 1 : -1;
    low.go((-s * (gap + back)) / 2);
    high.go((s * (gap + back)) / 2);
    yield both(a, b);
    low.dir = s;
    high.dir = -s;
    low.do('bow', 0.35);
    high.do('stand', 0.3);
    yield 0.9;
    for (let i = 0; i < 2; i++) {
      high.do('jump', 0.14);
      high.move(-s * back, 0.16, 0.46);
      high.hop(60 * high.K.world, 0.18, 0.46);
      yield 1.15;
      high.do('jump', 0.14);
      high.move(s * back, 0.16, 0.4);
      high.hop(30 * high.K.world, 0.18, 0.4);
      yield 1;
    }
    low.do('stand', 0.35);
    yield 0.4;
  }
}
function* rolled(a, b) {
  for (const [under, over] of [
    [a, b],
    [b, a],
  ]) {
    const { gap, s: sc } = plan('Rolled over', under, over),
      s = under.x >= over.x ? 1 : -1; // gap is negative: he comes from behind
    const mid = (-s * gap) / 2;
    under.go(mid);
    over.go(mid + s * (gap - 420 * over.K.world));
    yield both(a, b);
    under.dir = over.dir = s;
    over.do('stand');
    under.do('lie', 0.5);
    yield 0.75;
    under.do('back', 0.55);
    yield 0.6;
    over.go(mid + s * gap);
    yield () => over.there;
    over.do('sniff', 0.4);
    yield 2.6;
    over.go(mid + s * (gap - 300 * over.K.world));
    yield 0.35;
    over.goal = null;
    over.dir = s;
    over.do('happy', 0.3);
    under.do('lie', 0.5);
    yield 0.7;
    under.do('shake', 0.4);
    yield 1.7;
    under.do('stand', 0.3);
    yield 0.4;
  }
}
function* pawsUp(a, b) {
  if (a.x > b.x && a.kind !== b.kind) {
    const s = plan('Paws up', a, b).gap;
    a.go(s / 2);
    b.go(-s / 2);
    yield both(a, b);
    a.dir = -1;
    b.dir = 1;
    a.do('stand');
    b.do('stand');
  } else yield* takePlaces(a, b, plan('Paws up', a, b).gap);
  a.off = b.off = 0;
  a.do(a.kind !== b.kind ? 'paw' : 'push', 0.45);
  b.do('push', 0.45);
  yield 3.6;
  a.off = 0.3;
  b.off = 0.6;
  a.do('stand', 0.45);
  b.do('stand', 0.45);
  yield 0.6;
}
export const PLAYS = [
  ['Nose to nose', 'How every visit starts', nose],
  ['One down, one up', 'One bows, the other jumps. Then they swap', bowJump],
  ['Chase', 'One runs after the other, then the other way round', chase],
  ['Rolled over', 'One lies on his back, the other sniffs him. Then they swap', rolled],
  ['Paws up', 'They stand up and push each other', pawsUp],
];
