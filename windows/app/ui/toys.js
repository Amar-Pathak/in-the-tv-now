// The ball and the frisbee: they pop out above him, you throw one, it flies and bounces.
import { el, toyPicture, toyScale } from '/dog/view.js';
import { TOYS } from '/art/dogs/looks.js';
const FLOOR = 655,
  HEAVY = { ball: 3600, frisbee: 1100 },
  SPRING = { ball: 0.62, frisbee: 0.2 };

class Toy {
  constructor(all, kind, x, up, pet) {
    Object.assign(this, { all, kind, x, up, vx: 0, vy: 0, turn: 0, alive: true, resting: false, age: 0 });
    this.pet = pet;
    this.k = toyScale(pet?.look.kind);
    this.low = (TOYS[kind].height / 2) * 0.8 * this.k;
    this.g = el('g', { class: 'toy' });
    this.g.toy = this;
    this.disc = el('circle', { r: 92 * this.k, fill: '#fff', opacity: 0 });
    this.pic = toyPicture(kind);
    this.pic.classList.add('pic');
    this.g.append(this.disc, this.pic);
    all.layer.append(this.g);
    all.list.add(this);
  }
  remove() {
    this.alive = false;
    this.g.remove();
    this.all.list.delete(this);
  }
  step(dt) {
    this.age += dt;
    if (this.menu) {
      const p = this.menu.pet.d,
        k = Math.min(1, this.age / 0.22),
        e = 1 - (1 - k) ** 3;
      this.x = p.x + this.menu.side * 108 * this.k;
      this.up = this.menu.up - 90 * (1 - e);
      this.show = e;
      return;
    }
    if (this.inHand) return;
    if (!this.resting) {
      const rolls = this.up <= this.low && !this.vy;
      if (!rolls) this.vy -= HEAVY[this.kind] * dt;
      this.x += this.vx * dt;
      this.up += this.vy * dt;
      this.turn += this.vx * dt * (this.kind === 'ball' ? 0.8 : 0.02);
      if (!rolls && this.up <= this.low) {
        this.up = this.low;
        this.vy = Math.abs(this.vy) * SPRING[this.kind];
        this.vx *= this.kind === 'ball' ? 0.86 : 0.6;
        if (this.vy < 160) this.vy = 0;
      }
      if (rolls) {
        this.vx *= Math.exp(-dt * 2.2);
        if (Math.abs(this.vx) < 60) {
          this.vx = 0;
          this.resting = true;
          this.restAt = this.age;
          if (this.kind === 'frisbee') this.turn = 0;
        }
      }
      const W = this.all.stage.W / 2 - 60,
        s = Math.sign(this.vx);
      if (this.x * s > W) {
        if (this.leave && !this.bounce) {
          if (this.x * s > W + 160) {
            const f = this.leave;
            this.remove();
            f(s < 0 ? 'left' : 'right', Math.abs(this.vx));
          }
        } else {
          this.x = s * W;
          this.vx *= -0.55;
        }
      }
    } else if (!(this.taken && this.pet?.busy === 'fetch') && this.age - this.restAt > 9) {
      this.fade = (this.fade ?? 1) - dt * 2;
      if (this.fade <= 0) this.remove();
    }
  }
  draw() {
    const m = this.menu || this.inHand === 'menu',
      k = (m ? 0.82 * (this.show ?? 1) : 1) * this.k;
    this.disc.setAttribute('opacity', this.menu ? 0.96 * (this.show ?? 1) : 0);
    this.g.setAttribute('opacity', Math.max(0, this.fade ?? 1));
    this.g.setAttribute('transform', `translate(${this.x.toFixed(1)} ${(FLOOR - this.up).toFixed(1)})`);
    this.pic.setAttribute('transform', `scale(${k}) rotate(${this.turn.toFixed(1)})`);
  }
}

/** How far to the side it gets before it stops, if nothing is in the way. */
function reach(kind, up, low, vx, vy) {
  let x = 0;
  for (let i = 0; i < 1200; i++) {
    const dt = 1 / 60;
    vy -= HEAVY[kind] * dt;
    x += vx * dt;
    up += vy * dt;
    if (up <= low) {
      up = low;
      vy = Math.abs(vy) * SPRING[kind];
      vx *= kind === 'ball' ? 0.86 : 0.6;
      if (vy < 160) return x + Math.max(0, vx - 60) / 2.2;
    }
  }
  return x;
}
export class Toys {
  constructor(stage, layer) {
    this.stage = stage;
    this.layer = layer;
    this.list = new Set();
  }
  pop(pet) {
    this.away(pet);
    const up = pet.look.kind === 'D' ? 860 : 440;
    for (const [kind, side] of [
      ['ball', -1],
      ['frisbee', 1],
    ]) {
      const t = new Toy(this, kind, pet.d.x, up, pet);
      t.menu = { pet, side, up };
    }
  }
  /** Puts away the toys that are still hanging above him. */
  away(pet, but) {
    for (const t of [...this.list]) if (t !== but && t.menu?.pet === pet) t.remove();
  }
  fly(kind, x, up, vx, vy, leave, pet) {
    const t = new Toy(this, kind, x, up, pet);
    Object.assign(t, { vx, vy, leave });
    return t;
  }
  /** A good throw towards another screen always gets there, however small he is and however wide the screen. */
  makeIt(t) {
    const s = Math.sign(t.vx) || 1,
      far = this.stage.W / 2 + 160 - t.x * s;
    for (let i = 0; i < 30 && reach(t.kind, t.up, t.low, Math.abs(t.vx), t.vy) < far; i++) {
      t.vx *= 1.12;
      if (t.vy < 1500) t.vy += 60;
    }
  }
  lay(kind, x, pet) {
    const t = new Toy(this, kind, x, 0, pet);
    t.up = t.low;
    t.resting = true;
    t.restAt = 0;
    return t;
  }
  step(dt) {
    for (const t of [...this.list]) t.step(dt);
  }
  draw() {
    for (const t of this.list) t.draw();
  }
}
