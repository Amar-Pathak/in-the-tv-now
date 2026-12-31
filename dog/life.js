// Copyright (c) 2026 Amar Pathak. All rights reserved. See art/LICENSE.md.
// What he does when nobody tells him anything. Picked at random, but how tired he is changes the odds.
// How sleepy and playful he is comes from the time of day (day.js). At night he mostly sleeps, on whatever screen he is.
// Not in here on purpose, because each one tells you something happened: give a paw, look up, alert, scared,
// brings the update, waits at a closed door, runs home.
import { PLAYS, HOWL } from './movement.js';

const AWAKE = { sleepy: 0, play: 1, morning: false, quiet: false, lonely: false, howl: false };
/** mood(): how the day makes him feel. quiet: you are working. howl: now is one of his moments. lonely: nobody has touched him all day. bed: he goes straight back to sleep. */
export function* life(
  d,
  W,
  { pace = 1, rnd = Math.random, lo = -W * 0.4, hi = W * 0.4, naps = true, mood = () => AWAKE, bed = false } = {},
) {
  const between = (a, b) => a + (b - a) * rnd(),
    wait = (a, b) => between(a, b) * (rnd() < 0.15 ? 2 : 1) * pace; // now and then he lingers
  const small = d.kind === 'S',
    calm = () => (mood().quiet ? 0.25 : 1); // the Shih Tzu naps and sits more, the Doberman runs and keeps watch
  const last = {};
  d.energy ??= between(0.6, 1);
  d.did ??= '';
  const say = (s) => {
    d.doing = s;
  };
  const tire = (v) => {
    d.energy = Math.max(0, Math.min(1, d.energy - v));
  };
  function* be(act, secs, label, into = 0.4) {
    say(label);
    d.do(act, into);
    yield secs;
  }
  const stand = () => be('stand', 0.4, 'Stands', 0.4);
  function* walk(x) {
    say('Walks');
    d.go(x, 'walk', d.K.walk.step * d.K.walk.rate * d.K.pace * between(0.8, 1.15) * (1 - 0.4 * mood().sleepy));
    yield () => d.there;
    tire(0.03);
    yield* stand();
  }
  const somewhere = () => {
    let x;
    do x = between(lo, hi);
    while (Math.abs(x - d.x) < (hi - lo) * 0.15);
    return x;
  };
  function* rise(long) {
    if (long && mood().sleepy < 0.5) {
      yield* be('stretch', 2.6, 'Stretches', 0.7);
      yield* be('shake', 2, 'Shakes off', 0.25);
      yield* stand();
      yield* walk(somewhere());
      yield* be('sniff', 3, 'Sniffs the ground', 0.5);
      yield* stand();
      return;
    }
    if (rnd() < 0.6) yield* be('stretch', 2.4, 'Stretches', 0.7);
    else yield* be('stand', 0.8, 'Gets up', 0.6);
    if (rnd() < 0.4) yield* be('shake', 2, 'Shakes off', 0.25);
    yield* stand();
  }
  const DO = {
    // how likely, how long before he may do it again, what happens
    wander: [
      (e, m) => (3 + 6 * e) * (0.4 + 0.6 * m.play) * (1 - 0.85 * m.sleepy),
      0,
      function* () {
        for (let n = rnd() < 0.35 ? 2 : 1; n--;) {
          yield* walk(somewhere());
          if (n) yield between(0.4, 1.6);
        }
      },
    ],
    pause: [
      () => 3,
      4,
      function* () {
        yield* be('stand', wait(3, 9), 'Looks around');
      },
    ],
    sniff: [
      (e, m) => 3.5 * (1 - 0.7 * m.sleepy),
      12,
      function* () {
        if (rnd() < 0.6) yield* walk(somewhere());
        yield* be('sniff', between(1.6, 3.6), 'Sniffs the ground', 0.5);
        if (rnd() < 0.4) {
          yield* stand();
          yield* walk(Math.max(lo, Math.min(hi, d.x + d.dir * 160 * d.K.world)));
          yield* be('sniff', between(1, 2.4), 'Sniffs the ground', 0.45);
        }
        yield* stand();
      },
    ],
    sit: [
      (e, m) => (4 - e) * (1.6 - 0.6 * m.play) * (small ? 1.4 : 1),
      15,
      function* () {
        yield* be('sit', wait(5, 16), 'Sits', 0.5);
        if (rnd() < 0.35) {
          yield* be('scratch', between(2, 4), 'Scratches', 0.35);
          yield* be('sit', wait(1, 4), 'Sits', 0.35);
        }
        if ((d.energy < 0.5 || mood().sleepy > 0.25) && rnd() < 0.5) {
          yield* be('yawn', 2.6, 'Yawns', 0.3);
          tire(0.05);
        }
        yield* stand();
      },
    ],
    lie: [
      (e, m) => 5 * (1 - e) * (1.2 - 0.8 * m.play) + 2 * (1 - m.play) + 4 * m.sleepy,
      30,
      function* () {
        yield* be('lie', wait(8, 25), 'Lies down', 0.7);
        if (rnd() < 0.5) yield* be('rest', wait(8, 20), 'Puts his head down', 0.8);
        tire(-0.2);
        yield* be('lie', 0.8, 'Lifts his head', 0.5);
        yield* rise();
      },
    ],
    nap: [
      (e, m) =>
        !naps
          ? 0
          : ((e < 0.3 ? 14 * (1.2 - 0.6 * m.play) : 0) +
              40 * m.sleepy ** 2 +
              (m.play < 0.5 ? 1 : 0) +
              (m.lonely ? 3 : 0)) *
            (small ? 1.4 : 1),
      60,
      function* () {
        const s = mood().sleepy,
          long = s > 0.75;
        if (rnd() < 0.6) {
          yield* be('sit', 0.9, 'Sits', 0.5);
          yield* be('yawn', 2.6, 'Yawns', 0.3);
        }
        yield* be('lie', wait(3, 8), 'Lies down', 0.7);
        yield* be('rest', wait(4, 10), 'Puts his head down', 0.8);
        yield* be(
          'sleep',
          long ? between(1200, 3000) : wait(60, 180) * (1.2 - 0.7 * mood().play + 4 * s),
          'Asleep',
          0.01,
        );
        tire(-0.8);
        yield* be('lie', wait(2, 5), 'Wakes up', 0.5);
        yield* rise(long);
      },
    ],
    run: [
      (e, m) => (e > 0.4 ? 2.5 * e * m.play * calm() * (small ? 0.7 : 1.2) : 0),
      40,
      function* () {
        say('Runs about');
        for (let n = 1 + Math.floor(rnd() * (small ? 5 : 3)), side = d.x > (lo + hi) / 2 ? -1 : 1; n--; side *= -1) {
          const x = side > 0 ? hi : lo,
            slip = Math.min(330 * d.K.world, Math.abs(x - d.x) / 2) * side;
          if (Math.abs(x - d.x) < 60) continue;
          d.go(x - slip, 'run');
          yield () => d.there;
          d.do('brake', 0.14);
          d.move(slip, 0, 0.55);
          d.slide.out = true;
          yield 0.65;
        }
        tire(0.22);
        yield* be('stand', 0.3, 'Stands', 0.3);
        yield* be('pant', wait(3, 8), 'Pants', 0.3);
        yield* stand();
      },
    ],
    jump: [
      (e, m) => (e > 0.5 ? 1.2 * m.play * calm() * (small ? 0.7 : 1.3) : 0),
      45,
      function* () {
        const by = 420 * d.K.world;
        if (d.x + d.dir * by > hi || d.x + d.dir * by < lo) {
          d.dir *= -1;
          yield 0.35;
        }
        say('Jumps');
        d.do('jump', 0.15);
        d.move(d.dir * by, 0.16, 0.5);
        d.hop(100 * d.K.world, 0.18, 0.52);
        yield 1.3;
        tire(0.06);
        yield* stand();
      },
    ],
    happy: [
      (e, m) => (m.lonely ? 0 : e * (1 - m.sleepy)),
      40,
      function* () {
        yield* be('happy', between(2, 4), 'Happy');
        yield* stand();
      },
    ],
    dig: [
      (e, m) => 0.8 * e * m.play * calm(),
      90,
      function* () {
        yield* be('sniff', 1.2, 'Sniffs the ground', 0.5);
        yield* be('dig', between(2, 4), 'Digs', 0.3);
        tire(0.08);
        yield* be('sniff', 1.4, 'Checks the hole', 0.35);
        yield* stand();
      },
    ],
    edge: [
      (e, m) => (small ? 0.4 : 2) * (1 - m.sleepy),
      60,
      function* () {
        const right = rnd() < 0.5;
        yield* walk(right ? hi : lo);
        d.dir = right ? 1 : -1;
        yield 0.2;
        yield* be('edge', wait(2.5, 5), 'Looks past the side', 0.45);
        yield* stand();
      },
    ],
    ask: [
      (e, m) => (m.play > 0.7 && !m.quiet && e > 0.4 ? 2.5 : 0),
      3600,
      function* () {
        yield* be('bow', between(4, 6), 'Asks to play', 0.4);
        yield* be('sit', 3, 'Sits', 0.5);
        yield* stand();
      },
    ],
    mope: [
      (e, m) => (m.lonely ? 5 : 0),
      60,
      function* () {
        yield* be('sad', between(4, 8), 'Misses you', 0.8);
        yield* be('lie', wait(8, 20), 'Lies down', 0.7);
        yield* stand();
      },
    ],
    bark: [
      (e, m) => 1.1 * e * (0.4 + 0.6 * m.play) * (1 - m.sleepy) * calm(),
      240,
      function* () {
        yield* be('bark', 1.5 * (1 + Math.floor(rnd() * 3)) - 0.35, 'Barks', 0.25);
        yield* be('stand', wait(1, 4), 'Looks around', 0.3);
      },
    ],
    howl: [
      (_e, m) => (m.howl ? 1000 : 0),
      600,
      function* () {
        yield* be('sit', 0.8, 'Sits', 0.4);
        yield* be('howl', HOWL, 'Howls', 0.4);
        yield* be('sit', wait(2, 5), 'Sits', 0.4);
        yield* stand();
      },
    ],
  };
  if (bed) {
    yield* be('lie', 1.5, 'Lies down', 0.7);
    yield* be('rest', 2, 'Puts his head down', 0.8);
    yield* be('sleep', between(900, 2400), 'Asleep', 0.01);
    yield* rise();
  }
  for (;;) {
    const m = mood(),
      list = Object.entries(DO).map(([n, [odds, rest]]) => [
        n,
        n === d.did ? 0 : d.age - (last[n] ?? -1e9) < rest * pace ? 0 : odds(d.energy, m),
      ]);
    let r = rnd() * list.reduce((s, [, v]) => s + v, 0),
      name = 'wander';
    for (const [n, v] of list) {
      r -= v;
      if (v && r <= 0) {
        name = n;
        break;
      }
    }
    yield* DO[name][2]();
    d.did = name;
    last[name] = d.age;
    tire(0.012);
    say('Stands');
    yield 'free';
    yield wait(0.6, 4.5);
  }
}

// Two dogs: each lives on his own side for a while, then they play, then rest again.
export function* together(a, b, W, { pace = 1, rnd = Math.random } = {}) {
  const between = (x, y) => x + (y - x) * rnd(),
    room = W * 0.2;
  let last = 'Nose to nose',
    first = true;
  const play = function* (name) {
    const p = PLAYS.find((q) => q[0] === name);
    a.doing = b.doing = name;
    yield* p[2](a, b, W);
    for (const d of [a, b]) {
      d.energy = Math.max(0, (d.energy ?? 0.9) - 0.13);
      d.doing = 'Stands';
    }
  };
  for (;;) {
    if (first || rnd() < 0.4) yield* play('Nose to nose');
    first = false;
    for (let n = 1 + Math.floor(rnd() * 2); n--;) {
      const l = PLAYS.map((p) => p[0]).filter((q) => q !== last && q !== 'Nose to nose');
      last = l[Math.floor(rnd() * l.length)];
      yield* play(last);
      yield between(0.3, 1.5);
    }
    const until = a.age + between(12, 45) * pace,
      o = { pace, rnd, naps: false };
    const own = [
      [a, life(a, W, { ...o, lo: -W * 0.4, hi: -room })],
      [b, life(b, W, { ...o, lo: room, hi: W * 0.4 })],
    ].map(([d, g]) => ({ d, g, wait: 0, at: d.age, done: false }));
    yield () => {
      for (const s of own) {
        if (s.done) continue;
        if (typeof s.wait === 'number') s.wait -= s.d.age - s.at;
        s.at = s.d.age;
        while (typeof s.wait === 'function' ? s.wait() : s.wait <= 0) {
          const v = s.g.next().value;
          if (v === 'free') {
            if (a.age > until) {
              s.done = true;
              break;
            }
            s.wait = 0;
          } else s.wait = v;
        }
      }
      return own.every((s) => s.done);
    };
  }
}
