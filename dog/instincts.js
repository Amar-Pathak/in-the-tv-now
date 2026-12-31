// Copyright (c) 2026 Amar Pathak. All rights reserved. See art/LICENSE.md.
// What every dog feels when another one comes in. Nothing in here knows a breed: it goes by weight and courage (KINDS in movement.js),
// so a new breed has all of this from its first day.
import { nose, runThenBrake } from './movement.js';

/** How likely a is to be afraid of b, from 0 to 1. The same weight is never scary, and even a brave dog minds one that is much heavier. */
export const fear = (a, b) => Math.max(0, Math.min(0.95, (b.kg / a.kg - 1) * 2 * (1.5 - a.courage)));

/** v comes running in from outside, h is at home. known: they have met before. */
export function* meet(v, h, W, { known = false, rnd = Math.random } = {}) {
  const s = v.x < h.x ? -1 : 1,
    size = (v.K.world + h.K.world) / 2,
    edge = W / 2 - 300 * Math.max(v.K.world, h.K.world),
    inside = (x) => Math.max(-edge, Math.min(edge, x));
  const vFear = !known && rnd() < fear(v.K, h.K),
    hFear = !known && rnd() < fear(h.K, v.K);
  if (h.last.curl || h.act === 'rest' || h.act === 'lie') {
    h.do('lie', 0.4);
    yield 0.6;
  }
  h.dir = s;
  h.do('alert', 0.15);
  yield 0.7;
  const apart = Math.min((known ? 900 : 1150) * size, W * 0.45);
  if (edge - h.x * s < apart) {
    h.go(inside(-s * (apart / 2 - 40)), 'walk');
    yield () => h.there;
    h.dir = s;
    h.do('alert', 0.2);
  } // he makes room
  yield* runThenBrake(v, h.x + s * Math.min(apart, edge - h.x * s));
  v.dir = -s;
  h.dir = s;
  if (known) {
    h.do('happy', 0.3);
    v.do('happy', 0.3);
    yield 2.2;
    return;
  }
  v.do('alert', 0.2);
  h.do('bark', 0.2);
  yield 1.35;
  h.do('alert', 0.25);
  yield 0.6;
  const scared = vFear ? v : hFear ? h : null,
    other = scared === v ? h : v;
  if (scared) {
    const away = Math.sign(scared.x - other.x) || s,
      to = inside(scared.x + away * 420 * scared.K.world);
    if (Math.abs(to - scared.x) > 60) {
      scared.go(to, 'run');
      yield () => scared.there;
    }
    scared.dir = -away;
    scared.do('scared', 0.2);
    yield 1.1;
    other.do('sit', 0.5);
    yield 1.9; // the calm one sits down, and the scared one comes closer bit by bit
    scared.do('stand', 0.5);
    yield 0.9;
    scared.go(scared.x + (other.x - scared.x) * 0.3, 'walk', scared.K.walk.step * scared.K.pace * 0.8);
    yield () => scared.there;
    scared.do('sniff', 0.45);
    yield 1.4;
    other.do('stand', 0.4);
    scared.do('stand', 0.4);
    yield 0.5;
  }
  const [a, b] = v.K.kg >= h.K.kg ? [v, h] : [h, v];
  yield* nose(a, b, W, inside((a.x + b.x) / 2));
  a.do('happy', 0.3);
  b.do('happy', 0.3);
  yield 2;
}
/** He knows him already, or something else is going on: he only looks. */
export function* look(d, other) {
  d.dir = other.x < d.x ? -1 : 1;
  d.do('alert', 0.15);
  yield 1.6;
}
