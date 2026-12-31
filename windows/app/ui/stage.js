// The room in the app. The actual dogs of this screen are in it, at the size they walk around with: they come in when they arrive and are gone when they leave.
import { Dog, runThenBrake } from '/dog/movement.js';
import { life } from '/dog/life.js';
import { View, el } from '/dog/view.js';
import { dayAt, hourOf } from '/dog/day.js';
import { unpack } from '/art/dogs/looks.js';
import { bed } from './bed.js';

const FLOOR = 655,
  REACH = { D: 540, S: 215 },
  BED = 867,
  PLAIN = { kind: 'D', coat: 0, leather: 0, pendant: 0, metal: 0, letter: '' };
const lookOf = (text) => (text && unpack(text)) || PLAIN;

class Stage {
  constructor() {
    this.svg = el('svg', { class: 'live', 'aria-hidden': 'true' });
    this.under = el('g');
    this.layer = el('g');
    this.svg.append(this.under, this.layer);
    this.dogs = new Map();
    this.mine = undefined;
  }
  /** Moves into this box. floor: how far down his feet are, scale: his real size on this device. */
  into(box, { floor, scale }) {
    if (this.svg.parentElement !== box) box.prepend(this.svg);
    const w = box.clientWidth,
      h = box.clientHeight,
      key = [w, h, floor, scale].join();
    if (key === this.key || !w) return this;
    this.key = key;
    this.W = w / scale;
    this.svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    this.layer.setAttribute('transform', `translate(${w / 2} ${floor - FLOOR * scale}) scale(${scale})`);
    const wide = Math.min(BED * scale, 299);
    this.under.setAttribute('transform', `translate(${(w - wide) / 2} ${floor + 6 - wide * 0.44})`);
    this.wide = wide;
    return this;
  }
  out(kind, side = -1) {
    return side * (this.W / 2 + REACH[kind]);
  }
  /** list: [{ home, look, mine, brings }]. letter: the one on the tag of his bed, when this device has a dog of its own. there: they are already in the room. */
  show(list, { letter, there = false } = {}) {
    list = list.slice(0, 3);
    for (const [home, p] of this.dogs)
      if (!list.some((n) => n.home === home && lookOf(n.look).kind === p.look.kind)) this.leave(p, there);
    for (const n of list) {
      let p = this.dogs.get(n.home);
      if (p && !p.going) {
        if (p.text !== n.look) {
          p.text = n.look;
          p.look = lookOf(n.look);
          p.view.dress(p.look);
        }
        if (p.brings !== !!n.brings) {
          p.brings = !!n.brings;
          p.free = false;
          this.play(p, this.live(p));
        }
        continue;
      }
      if (p) this.remove(p);
      const look = lookOf(n.look),
        d = new Dog(look.kind, 0);
      p = {
        home: n.home,
        text: n.look,
        look,
        d,
        mine: n.mine,
        brings: !!n.brings,
        view: new View(this.layer, look),
        wait: 0,
      };
      this.dogs.set(n.home, p);
      d.x = this.out(look.kind);
      p.here = there;
      this.play(p, this.live(p));
    }
    const staying = [...this.dogs.values()].filter((p) => !p.going);
    staying.forEach((p, i) => {
      p.i = i;
      p.n = staying.length;
      if (there && !p.placed) p.d.x = this.spot(p);
      p.placed = true;
    });
    this.letter = letter;
    this.makeBed();
  }
  spot(p) {
    const edge = Math.max(0, this.W / 2 - REACH[p.look.kind] * 0.95);
    return p.n < 2 ? 0 : -edge + (2 * edge * p.i) / (p.n - 1);
  }
  makeBed() {
    const key = this.letter === undefined || [...this.dogs.values()].some((p) => p.mine) ? null : this.letter;
    if (key === this.bedFor && this.bedWide === this.wide) return;
    this.bedFor = key;
    this.bedWide = this.wide;
    if (key === null) return this.under.replaceChildren();
    const b = bed(key);
    b.setAttribute('width', this.wide);
    b.setAttribute('height', this.wide * 0.44);
    this.under.replaceChildren(b);
  }
  play(p, run) {
    p.run = run;
    p.wait = 0;
  }
  leave(p, now) {
    if (now) return this.remove(p);
    if (p.going) return;
    p.going = true;
    const d = p.d,
      self = this;
    d.slide = d.air = null;
    d.lift = 0;
    this.play(
      p,
      (function* () {
        d.do('alert', 0.15);
        yield 0.4;
        d.go(self.out(p.look.kind), 'run');
        yield () => d.there;
        self.remove(p);
        yield 1e9;
      })(),
    );
  }
  remove(p) {
    p.view.remove();
    if (this.dogs.get(p.home) === p) this.dogs.delete(p.home);
    this.makeBed();
  }
  *live(p) {
    const d = p.d;
    yield 0.01;
    const x = this.spot(p);
    if (!p.here) {
      yield* runThenBrake(d, x);
      p.here = true;
    } else if (Math.abs(d.x - x) > 60) {
      d.go(x);
      yield () => d.there;
      d.do('stand');
      yield 0.4;
    }
    if (p.brings) {
      d.do('board', 0.5);
      yield 1e9;
    }
    const near = p.n < 2 ? Math.max(0, this.W / 2 - REACH[p.look.kind] * 0.95) : 30,
      own = life(d, this.W, {
        lo: x - near,
        hi: x + near,
        naps: false,
        mood: () => ({ ...dayAt(hourOf(new Date())), quiet: true, lonely: false }),
      });
    d.do('stand', 0.4);
    yield 1.5;
    if (near < 120)
      for (;;) {
        for (const [act, secs] of [
          ['stand', 9],
          ['up', 3],
          ['stand', 6],
          ['sit', 12],
          ['stand', 5],
          ['happy', 3],
        ]) {
          d.do(act, 0.5);
          yield secs + Math.random() * 3;
        }
      }
    for (;;) {
      const { value } = own.next();
      yield value === 'free' ? 0 : value;
    }
  }
  step(dt) {
    if (!this.svg.isConnected || !this.svg.getClientRects().length) return;
    for (const p of [...this.dogs.values()]) {
      if (typeof p.wait === 'number') p.wait -= dt;
      for (let i = 0; i < 50 && (typeof p.wait === 'function' ? p.wait() : p.wait <= 0); i++) {
        const run = p.run,
          { value } = run.next();
        if (p.run === run) p.wait = value;
      }
      if (this.dogs.get(p.home) !== p) continue;
      p.d.step(dt);
      p.view.draw(p.d.draw());
    }
  }
}
export const room = new Stage();
