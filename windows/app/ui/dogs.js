// The see-through window over one monitor: draws the dogs and reads the mouse.
import { el } from '/dog/view.js';
import { KINDS, PLAYS } from '/dog/movement.js';
import { meet } from '/dog/instincts.js';
import { Pet } from './pet.js';
import { voice } from './voice.js';
import { Toys } from './toys.js';
import { Hints } from './hints.js';
import { showDoor } from './door.js';
import { Bubble, homeOf } from './bubble.js';

const TALL = 620,
  FLOOR = 655,
  PART = 0.252; // the Doberman's height in his own units, his floor, and how much of the screen he fills
// The page is as big as the whole monitor or screen, also when a phone only shows the part around him.
const room = pc.room ?? {
  get w() {
    return innerWidth;
  },
  get h() {
    return innerHeight;
  },
};
const svg = document.getElementById('stage'),
  layer = el('g'),
  toyLayer = el('g');
svg.append(layer, toyLayer);
let scale = 1,
  dark = false,
  door = null,
  joint = null,
  nextPlay = 0;
const pets = new Map(),
  finished = new Set();
const stage = {
  layer,
  W: 0,
  next: { left: false, right: false },
  pc: window.pc,
  pets: () => [...pets.values()],
  film: false,
  filmSide: null,
  quiet: false,
  shut: false,
  hour: null,
  did: (hint) => {
    if (!((hints.done >> hint) & 1)) pc.did(hint);
  },
};
let loud = false,
  friends = new Set();
let away = false,
  mine = null,
  version = null,
  tellAt = 0;
const hints = new Hints(svg),
  bubble = new Bubble(svg);
stage.toys = new Toys(stage, toyLayer);
function fit() {
  scale = (pc.tall?.() ?? room.h * PART) / TALL;
  stage.W = room.w / scale;
  for (const g of [layer, toyLayer])
    g.setAttribute('transform', `translate(${room.w / 2} ${room.h - 6 - (FLOOR + 6) * scale}) scale(${scale})`);
}
addEventListener('resize', () => {
  fit();
  wake();
});
fit();
const place = (e) => ({ x: (e.clientX - room.w / 2) / scale, up: (room.h - 6 - e.clientY) / scale - 6 });

pc.onDogs((news) => {
  stage.next = news.next;
  dark = news.dark;
  stage.quiet = news.quiet;
  stage.hour = news.hour;
  stage.shut = news.open === false;
  loud = news.loud === true;
  friends = new Set(news.friends);
  if (news.update && !version) tellAt = performance.now() + 4000;
  version = news.update ?? null;
  hints.learned(news.hints);
  mine = news.dogs.find((n) => n.mine)?.home ?? null;
  const count = pets.size,
    before = stage.film,
    beside = stage.filmSide;
  stage.film = news.film;
  stage.filmSide = news.filmSide;
  if (news.away) {
    // your game or your call: everybody runs off until you are done
    if (news.hidden) for (const p of [...pets.values()]) drop(p);
    if (news.inside)
      for (const p of [...pets.values()]) {
        p.leaving = false;
        drop(p);
      } // he is in the app now
    if (!away) {
      away = true;
      endJoint();
      if (press) letGo({ type: 'pointercancel' });
      for (const p of pets.values()) {
        p.leave(p.nearSide(), false);
        p.away = true;
      }
    }
    return wake();
  }
  away = false;
  for (const p of [...pets.values()])
    if (p.away) {
      const n = news.dogs.find((n) => n.home === p.home && n.trip === p.trip);
      if (!n) drop(p);
      else if (n.leaving)
        p.away = false; // he was leaving anyway, so he just runs on
      else p.turnBack();
    }
  const at = [...pets.values()],
    came = [];
  for (const n of news.dogs) {
    if (finished.has(n.home + n.trip) && !n.enter) continue;
    let p = pets.get(n.home);
    if (p?.told && p.trip === n.trip) {
      if (n.turn === p.told) p.turnBack();
      else if (n.enter?.stride?.at === p.came) continue; // sent before he crossed
    }
    if (p && (p.trip !== n.trip || p.told)) {
      drop(p);
      p = null;
    }
    if (!p) {
      p = new Pet(stage, n);
      last = performance.now(); // he starts now, not at the last picture of the others
      pets.set(n.home, p);
      if (!n.enter && !n.stage && !n.leaving) came.push(p);
    }
    if (n.look && n.look !== p.lookText && n.look[0] === p.look.kind) {
      p.redress(n.look);
    } else if (n.look && n.look !== p.lookText) {
      drop(p);
      p = new Pet(stage, n);
      pets.set(n.home, p);
    }
    if (n.leaving && !p.leaving) {
      endJoint();
      p.leave(p.out);
    }
  }
  for (const p of [...pets.values()]) if (!p.told && !news.dogs.some((n) => n.home === p.home)) drop(p);
  for (const n of news.dogs) {
    const p = pets.get(n.home);
    if (p) Object.assign(p, { lonely: n.lonely, name: n.name, lives: homeOf(n) });
  }
  if (stage.film !== before) {
    if (stage.film) endJoint();
    for (const p of pets.values()) if (!p.busy || p.busy === 'film') p.rest();
  }
  if (stage.filmSide && stage.filmSide !== beside)
    for (const p of pets.values()) if (!p.busy && !(p.d.last.curl && p.mood().sleepy > 0.7)) p.toFilm(stage.filmSide);
  wake();
  if (pets.size !== count) {
    endJoint();
    nextPlay = performance.now() + 9000;
  }
  if (!stage.film)
    for (const v of came)
      welcome(
        v,
        at.filter((p) => pets.get(p.home) === p && !p.leaving && !p.crossing),
      );
});
/** Who has met whom, by name and look. Only this device remembers it. */
const pair = (a, b) =>
  [a, b]
    .map((p) => `${p.lookText} ${p.name ?? ''}`)
    .sort()
    .join(' + ');
/** A dog comes in. The nearest one who has nothing else to do goes to meet him, the others only look up. */
function welcome(v, here) {
  const side = v.d.x,
    awake = here
      .filter((p) => !p.busy && !(p.d.last.curl && p.mood().sleepy > 0.7))
      .sort((a, b) => Math.abs(a.d.x - side) - Math.abs(b.d.x - side)),
    h = awake[0];
  if (h && !joint && v.busy === 'arrive') {
    const key = pair(v, h),
      known = friends.has(key);
    if (!known) {
      friends.add(key);
      pc.met(key);
    }
    v.met = h.home;
    h.met = v.home;
    share(v, h, meet(v.d, h.d, stage.W, { known }));
  }
  for (const p of here) if (p !== h) p.notice(v.d);
}
function share(a, b, run) {
  for (const p of [a, b])
    p.play(
      (function* () {
        yield 1e9;
      })(),
      'together',
    );
  joint = { both: [a, b], run, wait: 0, dt: 0 };
}
function drop(p) {
  if (bubble.pet === p) bubble.hide();
  p.remove();
  pets.delete(p.home);
  for (const o of pets.values())
    if (!o.busy && p.leaving) {
      o.play(
        (function* () {
          o.d.do('sad', 0.7);
          yield 3;
          o.rest();
          yield 0;
        })(),
        'sad',
      );
    }
}

// two dogs play together now and then
function endJoint() {
  if (!joint) return;
  const both = joint.both;
  joint = null;
  for (const p of both) if (p.busy === 'together') p.rest();
}
function playTogether(now) {
  if (joint) {
    const { both } = joint;
    if (both.some((p) => p.busy !== 'together')) return endJoint();
    if (typeof joint.wait === 'number') joint.wait -= joint.dt;
    while (typeof joint.wait === 'function' ? joint.wait() : joint.wait <= 0) {
      const { value, done } = joint.run.next();
      if (done) {
        nextPlay = now + 25000 + Math.random() * 50000;
        return endJoint();
      }
      joint.wait = value;
    }
    return;
  }
  if (now < nextPlay) return;
  const all = [...pets.values()]
    .filter((p) => !p.busy && p.d.act !== 'sleep' && p.d.act !== 'rest')
    .sort((p, q) => p.d.x - q.d.x);
  if (all.length < 2) return; // with more dogs, two neighbours play and the others do what they like
  const i = Math.floor(Math.random() * (all.length - 1)),
    [a, b] = [all[i], all[i + 1]],
    met = a.met === b.home,
    list = PLAYS.filter(
      (q) =>
        (q[0] === 'Nose to nose') !== met &&
        (q[0] !== 'Chase' || (pets.size === 2 && !stage.next.left && !stage.next.right)),
    );
  const order = a.look.kind === 'S' && b.look.kind === 'D' ? [b, a] : [a, b];
  a.met = b.home;
  b.met = a.home;
  share(...order, list[Math.floor(Math.random() * list.length)][2](order[0].d, order[1].d, stage.W));
}

// the mouse
let mouse = null,
  over = false,
  press = null,
  rub = null,
  lastTap = null;
const under = (e) => {
  const n = document.elementFromPoint(e.clientX, e.clientY),
    t = n?.closest('.toy')?.toy,
    g = n?.closest('.dog'),
    pet = g && [...pets.values()].find((p) => p.view.all === g);
  return t || pet || !pc.finger ? { toy: t, pet } : near(e);
};
/** A finger is not as exact as a mouse, so close to him or to a toy is good enough. */
function near(e) {
  const at = place(e),
    toy = [...stage.toys.list].find((t) => Math.hypot(t.x - at.x, t.up - at.up) * scale < 30);
  const x = e.clientX,
    y = e.clientY,
    pet = [...pets.values()].find((p) => {
      const b = p.view.all.getBoundingClientRect();
      return x > b.left - 8 && x < b.right + 8 && y > b.top - 10 && y < b.bottom + 8;
    });
  return { toy, pet: toy ? undefined : pet };
}
addEventListener('pointermove', (e) => {
  mouse = e;
  const at = place(e);
  if (press) {
    if (press.toy) {
      press.trail.push([performance.now(), at.x, at.up]);
      if (press.trail.length > 12) press.trail.shift();
      press.toy.x = at.x;
      press.toy.up = Math.max(press.toy.low, at.up);
    } else if (!press.held) petOrLift(e);
    return;
  }
  const { pet } = under(e);
  if (!pet) return;
  const now = performance.now();
  if (!rub || rub.pet !== pet || now - rub.at > 700)
    rub = { pet, at: now, turns: [], ways: ['clientX', 'clientY'].map((of) => ({ of, at: e[of], dir: 0, far: 0 })) };
  rub.at = now;
  for (const w of rub.ways) {
    const by = e[w.of] - w.at;
    w.at = e[w.of];
    if (by) {
      const dir = Math.sign(by);
      if (dir === w.dir) w.far += Math.abs(by);
      else {
        if (w.far > 12) rub.turns.push(now);
        w.dir = dir;
        w.far = Math.abs(by);
      }
    }
  }
  rub.turns = rub.turns.filter((t) => now - t < 1800);
  if (rub.turns.length >= (pet.busy === 'stroke' ? 1 : 2)) pet.stroke();
});
/** Button down on him: along his back is a pat, pulling up or away from him picks him up. */
function petOrLift(e) {
  const { pet } = press,
    dx = e.clientX - press.e.clientX,
    up = press.e.clientY - e.clientY,
    b = pet.view.all.getBoundingClientRect(),
    far = Math.hypot(dx, up);
  const off = Math.max(b.left - e.clientX, e.clientX - b.right, b.top - e.clientY),
    pull = press.patted ? 90 : 35;
  if ((up > pull && up > Math.abs(dx)) || (far > 40 && off > 30)) return lift();
  press.way += Math.abs(e.clientX - press.x);
  press.x = e.clientX;
  if (press.way > 25) {
    press.patted = true;
    pet.stroke();
  }
}
/** You hold still on him: he says who he is. Moving after that still picks him up or strokes him. */
function sayName() {
  const e = mouse ?? press.e;
  if (
    press.held ||
    press.patted ||
    Math.hypot(e.clientX - press.e.clientX, e.clientY - press.e.clientY) > 12 ||
    pets.get(press.pet.home) !== press.pet
  )
    return;
  press.named = true;
  bubble.show(press.pet, performance.now());
  wake();
}
function lift() {
  if (press?.pet && pets.get(press.pet.home) === press.pet && press.pet.grab()) press.held = true;
}
addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  let { toy, pet } = under(e);
  if (!toy && !pet && secondClick(e)) pet = lastTap.pet;
  if (toy) {
    const owner = toy.pet ?? [...pets.values()].find((p) => !p.leaving && !p.crossing);
    if (!owner || (toy.taken && !toy.resting)) return;
    stage.toys.away(owner, toy);
    toy.menu = null;
    toy.inHand = true;
    toy.resting = false;
    toy.fade = 1;
    toy.turn = 0;
    toy.pet = owner;
    if (owner.busy !== 'fetch')
      owner.play(
        (function* () {
          owner.d.do('bow', 0.3);
          yield 20;
          owner.rest();
          yield 0;
        })(),
        'toys',
      );
    press = { toy, e, trail: [], owner, from: owner.d.x };
  } else if (pet) {
    press = { pet, e, x: e.clientX, way: 0 };
    pet.stay();
    const mine = press;
    setTimeout(() => {
      if (press === mine) sayName();
    }, HOLD);
  }
  if (press && e.isTrusted) svg.setPointerCapture(e.pointerId); // a phone sends its own touches
  if (!press) pc.missed?.();
});
async function letGo(e) {
  const p = press;
  press = null;
  if (!p) return;
  if (p.toy) return throwIt(p);
  if (p.held) return p.pet.letGo();
  if (e.type !== 'pointerup' || p.patted || p.named) return;
  if (p.pet.busy === 'board') {
    p.pet.rest();
    return pc.seeUpdate();
  }
  const now = performance.now();
  if (lastTap && lastTap.pet === p.pet && now - lastTap.at < DOUBLE) {
    lastTap = null;
    if (p.pet.wantToy()) stage.toys.pop(p.pet);
  } else {
    lastTap = { pet: p.pet, at: now, x: e.clientX, y: e.clientY };
    setTimeout(wake, DOUBLE + 20);
    p.pet.tap();
  }
}
addEventListener('pointerup', letGo);
addEventListener('pointercancel', letGo);
async function throwIt({ toy, trail, owner, from }) {
  const now = performance.now(),
    recent = trail.filter((t) => now - t[0] < 110),
    a = recent[0],
    b = recent.at(-1),
    time = a && b ? (b[0] - a[0]) / 1000 : 0;
  let vx = time > 0.01 ? (b[1] - a[1]) / time : 0,
    vy = time > 0.01 ? (b[2] - a[2]) / time : 0;
  if (trail.length < 3) {
    vx = owner.d.dir * 1700;
    vy = 1300;
  } // just a click: thrown the way he looks
  const most = Math.hypot(vx, vy) / 4200;
  if (most > 1) {
    vx /= most;
    vy /= most;
  }
  toy.inHand = false;
  Object.assign(toy, { vx, vy });
  stage.did(4);
  if (owner.leaving || pets.get(owner.home) !== owner) return;
  const side = vx < 0 ? 'left' : 'right';
  if (stage.next[side]) toy.leave = (s, speed) => owner.cross(s, { toy: toy.kind, speed });
  owner.chase(toy, from);
  const hard = Math.abs(vx) * scale > 350; // a flick, not just letting go of it
  if (toy.leave && hard) stage.toys.makeIt(toy);
  if (!toy.leave && (await pc.canFetch(owner.home))) {
    toy.leave = (s) => {
      if (owner.leaving || owner.busy !== 'fetch') return;
      owner.goAfter(toy.kind, s);
      pc.thrown(owner.home, owner.trip, toy.kind);
    };
    if (hard) stage.toys.makeIt(toy);
  }
}
addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (under(e).pet) {
    stage.did(5);
    pc.menu();
  }
});
/** Something happened around him: you came back after hours, another screen turned on, or you shook the phone. */
pc.onFeel((what) => {
  if (what === 'greet') {
    endJoint();
    for (const p of pets.values()) p.greet();
  }
  if (what === 'near') for (const p of pets.values()) p.notice();
  if (what === 'shake' && !stage.film) {
    endJoint();
    for (const p of pets.values()) p.scare();
  }
  wake();
});
document.addEventListener('mouseleave', () => {
  if (!press) mouse = null;
});

pc.onAwake(() => {
  // the PC slept or was locked: nothing can still be held
  if (press) {
    if (press.held) press.pet.letGo();
    if (press.toy) press.toy.inHand = false;
  }
  press = rub = lastTap = mouse = null;
  over = false;
  wake();
});
pc.onDoor((n) => {
  const tall = scale * TALL * 1.25 * (n.kind === 'S' ? ((FLOOR - 262) * KINDS.S.scale) / TALL : 1); // a quarter taller than he is
  door?.(Infinity);
  door = showDoor(svg, {
    open: n.open,
    sides: ['left', 'right'].filter((s) => n[s]),
    tall,
    floor: room.h - 6 - 6 * scale,
    width: room.w,
    dark,
  });
  wake();
});

// A resting dog needs few pictures a second, a sleeping one almost none, and an empty monitor none at all.
const CALM = ['stand', 'sit', 'lie', 'rest', 'up', 'sad'],
  FAST = ['run', 'jump', 'brake', 'shake', 'scratch', 'held', 'bark'];
const DOUBLE = 550,
  HOLD = 600;
/** He moves when you click him, so the second click may just miss him. It still counts. */
const secondClick = (e) =>
  !!lastTap &&
  performance.now() - lastTap.at < DOUBLE &&
  pets.get(lastTap.pet.home) === lastTap.pet &&
  Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 25;
function touch() {
  // only the dogs and toys catch the mouse
  const u = mouse && !press ? under(mouse) : null,
    hit = !!press || !!(u && (u.toy || u.pet || secondClick(mouse)));
  if (hit !== over) {
    over = hit;
    pc.over(over);
  }
}
const MOST = () => (pc.fixed ? 30 : 60); // a TV keeps up with 30, and an even 30 looks calmer than an uneven 45
function pictures() {
  if (press || door || bubble.pet || stage.toys.list.size) return MOST();
  let most = teaching ? 30 : 0;
  for (const p of pets.values())
    most = Math.max(
      most,
      FAST.includes(p.d.act)
        ? 60
        : p.d.from || (p.d.blinking && !p.d.last.curl) || p.busy === 'together'
          ? 30
          : p.d.last.curl
            ? 4
            : p.d.act === 'watch'
              ? 20
              : CALM.includes(p.d.act)
                ? 15
                : 30,
    );
  return Math.min(most, MOST());
}
let teaching = false;
const YOU = ['you', 'stroke', 'held', 'toys', 'fetch', 'land'];
function teach(now) {
  const p = stage.film || away ? null : pets.get(mine),
    ok = p && p.busy !== 'board' && !p.leaving && !p.crossing && p.busy !== 'arrive';
  const middle = p?.look.kind === 'S' ? 105 : 330,
    toy = [...stage.toys.list].find((t) => t.menu),
    px = (x, up) => ({ x: room.w / 2 + x * scale, y: room.h - 6 - (up + 6) * scale });
  teaching = hints.draw(
    now,
    room.w,
    ok ? { ...px(p.d.x, middle), size: (p.look.kind === 'S' ? 330 : 620) * scale, dark: p.look.kind === 'D' } : null,
    toy && px(toy.x, toy.up),
    !!press || (!!mouse && !!under(mouse).pet) || (!!p && ['held', 'fetch', 'land', 'stroke'].includes(p.busy)),
  );
}
/** Your own dog tells you about a new version, when he has nothing else to do. Now and then, until you have looked. */
function tellNews(now) {
  const p = pets.get(mine);
  if (!p) return;
  if (!version) {
    if (p.busy === 'board') p.rest();
    return;
  }
  if (now < tellAt || away || stage.film || press || p.busy || p.leaving || ['sleep', 'rest'].includes(p.d.act)) return;
  tellAt = now + 30 * 60000;
  p.bring(() => {
    bubble.show(p, performance.now(), [
      `Version ${version} is here`,
      pc.finger ? 'Tap me to see it' : 'Click me to see it',
    ]);
  });
}
const headOf = (p) => ({
  x: room.w / 2 + (p.d.x + p.d.dir * (p.look.kind === 'D' ? 190 : 70)) * scale,
  top: p.view.all.getBoundingClientRect().top,
});
let last = performance.now(),
  waiting = 0,
  asked = 0;
function wake() {
  clearTimeout(waiting);
  waiting = 0;
  if (!asked) asked = requestAnimationFrame(frame);
}
function frame(now) {
  asked = 0;
  const dt = Math.min(0.3, Math.max(0, now - last) / 1000);
  last = now;
  if (joint) joint.dt = dt;
  playTogether(now);
  for (const p of [...pets.values()]) {
    if (press?.held && press.pet === p && mouse) {
      const at = place(mouse);
      p.hold(at.x, at.up, dt);
    }
    p.step(dt);
    if (p.gone) {
      if (!p.crossing && !p.away) {
        finished.add(p.home + p.trip);
        if (finished.size > 50) finished.delete(finished.values().next().value);
        pc.ranOff(p.home, p.trip, p.out);
      }
      drop(p);
      continue;
    }
    p.draw(dark);
    voice(p.d, loud && p.hour >= 7 && p.hour < 23.1); // at night he makes no sound
    const you = YOU.includes(p.busy); // sleeping or watching, he stays where he is as well
    if (
      (you || p.busy === 'film' || p.busy === 'board' || (!p.busy && ['sleep', 'rest'].includes(p.d.act))) &&
      now - (p.said ?? 0) > 900
    ) {
      p.said = now;
      pc.playing(p.home, p.trip, you);
    }
  }
  stage.toys.step(dt);
  stage.toys.draw();
  if (door && !door(now)) door = null;
  touch();
  teach(now);
  tellNews(now);
  bubble.draw(now, room.w, bubble.pet && headOf(bubble.pet));
  pc.follow?.(
    [...pets.values()].map((p) => ({
      x: room.w / 2 + p.d.x * scale,
      reach: p.reach * scale,
      tall: (p.look.kind === 'D' ? 860 : 420) * scale + (bubble.pet === p ? bubble.tall : 0),
      named: bubble.pet === p,
      flying: p.d.lift > 0 || p.busy === 'held' || p.busy === 'land',
    })),
    !!press?.held || !!press?.toy || !!door || stage.toys.list.size > 0,
  );
  const n = pictures();
  if (n >= 60) wake();
  else if (n) waiting = setTimeout(wake, Math.max(0, 1000 / n - 8 - (performance.now() - now))); // the time this picture took is part of the wait
}
for (const what of ['pointermove', 'pointerdown', 'pointerup'])
  addEventListener(what, () => {
    if (what !== 'pointermove' || press) wake();
    else touch();
  });
wake();
