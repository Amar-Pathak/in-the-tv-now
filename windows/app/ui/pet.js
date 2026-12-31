// One dog on this monitor: what he does by himself, and how he answers you.
import { Dog } from '/dog/movement.js';
import { dayAt, hourOf, howls } from '/dog/day.js';
import { life } from '/dog/life.js';
import { look } from '/dog/instincts.js';
import { View } from '/dog/view.js';
import { unpack } from '/art/dogs/looks.js';

const between = (a, b) => a + (b - a) * Math.random();
const howled = new Set(); // every moment counts once
const GRAVITY = 5200;
const SEATS = [-0.3, 0.3, -0.41, 0.41, -0.19, 0.19, -0.08, 0.08]; // in front of a film, the middle fills up last

export class Pet {
  /** stage: { layer, W (width in his units), next, others(), toys } */
  constructor(stage, news) {
    const look = unpack(news.look);
    Object.assign(this, {
      stage,
      home: news.home,
      trip: news.trip,
      lookText: news.look,
      look,
      busy: null,
      carrying: null,
    });
    this.d = new Dog(look.kind, 0);
    this.view = new View(stage.layer, look);
    this.reach = look.kind === 'D' ? 540 : 215; // from his middle to the tip of his nose, running
    const e = news.enter,
      side = e?.side ?? (news.side && !stage.next[news.side] ? news.side : this.outerSide()); // out on the right of one screen, in on the left of the next
    this.side = side;
    this.came = e?.stride?.at; // which crossing brought him here
    this.d.x = this.outside(side);
    this.d.dir = this.d.shown = side === 'left' ? 1 : -1;
    if (e?.stride && Date.now() - e.stride.at < 1000) this.carryOn(e.stride, side);
    if (e?.toy && !e.carry) this.play(this.fetchHere(e.toy, side, e.speed), 'fetch');
    else if (e?.carry) {
      this.carrying = e.carry;
      this.play(this.bringBack(0), 'fetch');
    } else if (!e && news.stage === 'seek') this.play(this.seek(news.toy, side), 'fetch');
    else if (!e && news.stage === 'back') {
      // only when he comes home with it, not on every walk to the other monitor after that
      this.carrying = news.toy;
      this.play(this.bringBack(0), 'fetch');
    } else if (stage.film) this.play(this.watch(), 'film');
    else this.play(this.comeIn(), 'arrive');
  }
  /** His stride as he reaches the join between two monitors: the next one goes on from exactly here. */
  stride(side) {
    const { act, t, age, phase, energy, off, speed, x } = this.d,
      left = this.stage.W / 2 - (side === 'left' ? -x : x);
    return { at: Date.now(), left, dog: { act, t, age, phase, energy, off, speed } };
  }
  /** He was already on his way on the monitor beside this one, so he comes in with the same steps, at the same pace. */
  carryOn({ at, left, dog }, side) {
    Object.assign(this.d, dog, { x: (side === 'left' ? -1 : 1) * (this.stage.W / 2 + left) });
    this.d.go(0, dog.act, dog.speed).step((Date.now() - at) / 1000);
    this.walksIn = dog.act === 'walk';
  }
  /** How he feels right now: the time of day, whether you work, and whether anybody touched him today. */
  get hour() {
    return this.stage.hour ?? hourOf(new Date());
  }
  mood() {
    return { ...dayAt(this.hour), quiet: this.stage.quiet, lonely: !!this.lonely, howl: !!this.howlTime() };
  }
  /** One of his one or two howls today, if this is the moment for it. */
  howlTime() {
    const day = new Date(),
      now = this.hour;
    return howls(day, this.lookText)
      .map((at) => [at, `${day.toDateString()} ${this.lookText} ${at}`])
      .find(([at, key]) => now >= at && now < at + 0.05 && !howled.has(key))?.[1];
  }
  get size() {
    return this.d.K.world;
  }
  outside(side) {
    return (side === 'left' ? -1 : 1) * (this.stage.W / 2 + this.reach);
  }
  outerSide() {
    const outer = ['left', 'right'].filter((s) => !this.stage.next[s]),
      from = outer.length ? outer : ['left', 'right'];
    return from[Math.floor(Math.random() * from.length)];
  }

  /** The way out that is closest to him. */
  nearSide() {
    const near = this.d.x < 0 ? 'left' : 'right',
      far = near === 'left' ? 'right' : 'left',
      { next } = this.stage;
    return next[near] && !next[far] ? far : near;
  }

  play(what, busy) {
    const d = this.d;
    if (this.busy === 'toys' && busy !== 'toys') this.stage.toys.away(this);
    if (['you', 'stroke', 'held', 'toys', 'fetch'].includes(busy)) d.energy = Math.max(d.energy ?? 1, 0.75); // company wakes him up properly
    d.slide = d.air = null;
    d.goal = null;
    if (busy !== 'held') d.lift = 0;
    this.run = what;
    this.wait = 0;
    this.busy = busy ?? null;
    d.doing = '';
  }
  /** Back to his own life. With more dogs around, each keeps to his own part of the floor. */
  rest(bed = false) {
    if (this.stage.film && !this.leaving) return this.play(this.watch(), 'film');
    if (this.stage.filmSide && !this.leaving && !bed && this.mood().sleepy <= 0.7)
      return this.toFilm(this.stage.filmSide);
    const all = this.stage
        .pets()
        .filter((p) => !p.leaving)
        .sort((a, b) => a.d.x - b.d.x),
      n = Math.max(1, all.length),
      i = Math.max(0, all.indexOf(this));
    const W = this.stage.W,
      edge = Math.min(this.reach * 0.75, W * 0.3),
      room = (W - 2 * edge) / n,
      lo = -W / 2 + edge + room * i,
      gap = n > 1 ? Math.min(room * 0.2, 120) : 0;
    this.play(this.live(lo + gap, lo + room - gap, bed), null);
    this.zone = n;
  }
  *live(lo, hi, bed) {
    const d = this.d;
    if (d.act !== 'stand') {
      d.do('stand', 0.4);
      yield 0.5;
    }
    if (d.x < lo - 40 || d.x > hi + 40) {
      d.go(between(lo, hi));
      yield () => d.there;
      d.do('stand');
      yield 0.5;
    }
    const own = life(d, this.stage.W, { lo, hi, bed, mood: () => this.mood() }),
      m = this.mood();
    for (
      let left = between(40, 120) * (this.stage.filmSide ? 0.2 : 1.6 - 0.6 * m.play + 2 * m.sleepy), from = d.age;
      ;
    ) {
      const { value } = own.next();
      if (value === 'free') {
        this.free = true;
        if (d.age - from > left) {
          const sides = this.stage.filmSide
            ? [this.stage.filmSide]
            : ['left', 'right'].filter((s) => this.stage.next[s]); // a film next door is worth a look
          if (!sides.length && this.stage.shut && this.mood().sleepy < 0.5) {
            this.play(this.atTheDoor(), 'door');
            return;
          }
          if (sides.length) {
            this.cross(sides[Math.floor(Math.random() * sides.length)], { how: 'walk' });
            return;
          }
          from = d.age;
        }
      } else {
        yield value;
        this.free = false;
      }
    }
  }
  /** The door is closed and he feels like going out. */
  *atTheDoor() {
    const d = this.d,
      s = Math.random() < 0.5 ? -1 : 1;
    d.go(s * (this.stage.W / 2 - this.reach * 0.8));
    yield () => d.there;
    d.dir = s;
    d.do('door', 0.5);
    yield between(5, 9);
    d.do('stand', 0.4);
    yield 0.6;
  }
  *comeIn() {
    const d = this.d,
      x = this.d.x > 0 ? between(0.05, 0.3) * this.stage.W : -between(0.05, 0.3) * this.stage.W;
    yield* this.dash(x);
    d.do('stand', 0.35);
    yield 0.5;
    if (this.stage.pets().length > 1) {
      d.do('happy', 0.3);
      yield 1.6;
    } else if (Math.random() < 0.5) {
      d.do('sniff', 0.5);
      yield 2.4;
    }
  }
  /** He runs to x and brakes. If he walked in from the monitor beside this one, he keeps walking. */
  *dash(x) {
    const d = this.d,
      walks = this.walksIn,
      far = Math.abs(x - d.x),
      slip = Math.min(330 * this.size, far / 2) * Math.sign(x - d.x);
    this.walksIn = false;
    if (far < 20) return;
    if (walks || far < 260 * this.size) {
      d.go(x);
      yield () => d.there;
      return;
    }
    d.go(x - slip, 'run');
    yield () => d.there;
    d.do('brake', 0.14);
    d.move(slip, 0, 0.5);
    d.slide.out = true;
    yield 0.55;
  }

  /** He leaves for another device. */
  leave(side, slow = this.busy !== 'fetch') {
    if (this.leaving || this.told) return;
    this.leaving = true;
    this.crossing = false;
    this.out = side ?? this.out ?? this.nearSide();
    const self = this;
    this.play(
      (function* () {
        const d = self.d;
        if (d.last.curl) {
          d.do('lie', 0.4);
          yield 0.5;
        }
        if (slow) {
          d.do('alert', 0.15);
          yield 0.6;
        }
        d.go(self.outside(self.out), 'run');
        yield () => d.there;
        self.gone = true;
        yield 1e9;
      })(),
      'leave',
    );
  }
  /** He goes to the monitor beside this one. That window draws him from the moment his nose touches the join. */
  cross(side, news) {
    if (this.leaving) return;
    const self = this,
      d = this.d,
      s = side === 'left' ? -1 : 1,
      edge = s * (this.stage.W / 2 - this.reach),
      how = news.how ?? 'run',
      speed = news.carry ? this.trot : undefined;
    this.crossing = true;
    this.play(
      (function* () {
        if ((edge - d.x) * s > 0) {
          d.go(edge, how, speed);
          yield () => d.there;
        }
        d.go(self.outside(side), how, speed);
        const stride = self.stride(side);
        self.told = stride.at;
        self.stage.pc.cross(self.home, self.trip, side, { ...news, stride });
        yield () => d.there;
        self.gone = true;
        yield 1e9;
      })(),
      'leave',
    );
  }

  /** The monitor he was going to was just taken, or your game is over before he had run off: he stays here. */
  turnBack() {
    this.told = this.crossing = this.leaving = this.away = false;
    if (this.carrying) this.play(this.bringBack(0), 'fetch');
    else this.rest();
  }

  /** A film is on. He runs to a free spot, sits down with his back to you and watches along. Late at night he falls asleep. */
  *watch() {
    const d = this.d,
      taken = this.stage
        .pets()
        .filter((p) => p !== this && !p.leaving && !p.crossing && p.busy === 'film')
        .map((p) => p.seat);
    if (this.busy !== 'film' || this.seat === undefined || taken.includes(this.seat))
      this.seat = Math.max(
        0,
        SEATS.findIndex((_, i) => !taken.includes(i)),
      );
    const spot = SEATS[this.seat] * this.stage.W;
    if (d.last.curl || d.act === 'rest' || d.act === 'sleep') {
      d.do('lie', 0.7);
      yield 1.4;
      d.do('yawn', 0.5);
      yield 2;
    }
    if (Math.abs(d.x - spot) > 60) yield* this.dash(spot);
    Object.assign(d.film, { tiltTo: 0, up: 0, look: 0 });
    d.do('sit', 0.5);
    yield 1.2;
    d.do('watch');
    yield between(4, 9);
    for (let from = d.age, tired = between(300, 1200); ;) {
      const m = this.mood(),
        n = Math.random();
      if (m.sleepy > 0.3 && (d.age - from) * (0.5 + m.sleepy) > tired) {
        d.do('sit');
        yield 0.9;
        d.do('yawn', 0.5);
        yield 2.4;
        d.do('lie', 0.7);
        yield 5;
        d.do('rest', 0.8);
        yield 8;
        d.do('sleep', 0.01);
        yield 1e9;
      }
      if (n < 0.4) {
        d.film.tiltTo = (Math.random() < 0.5 ? -1 : 1) * between(8, 14);
        yield between(1.6, 3.5);
        d.film.tiltTo = 0;
      } else if (n < 0.75) {
        d.film.up = 1;
        yield between(1.2, 3);
        d.film.up = 0;
      } else {
        d.film.look = Math.random() < 0.5 ? 1 : -1;
        yield between(1.2, 2.4);
        d.film.look = 0;
      }
      yield between(5, 18);
    }
  }
  /** A film starts on the monitor beside this one: he goes over to watch. */
  toFilm(side) {
    const d = this.d,
      self = this;
    this.play(
      (function* () {
        yield between(0.5, 2.5);
        if (d.last.curl || d.act === 'rest') {
          d.do('lie', 0.6);
          yield 1;
        }
        d.do('alert', 0.3);
        yield 1.2;
        self.cross(side, { how: 'walk' });
        yield 0;
      })(),
      'tofilm',
    );
  }
  /** You come back after hours: he runs to you. */
  greet() {
    if (this.leaving || this.crossing || (this.busy && this.busy !== 'film')) return;
    const d = this.d,
      self = this,
      late = this.mood().sleepy > 0.7;
    this.play(
      (function* () {
        if (d.last.curl || d.act === 'rest' || d.act === 'lie') {
          d.do('lie', 0.6);
          yield 1;
        }
        if (late) {
          d.do('sit', 0.5);
          yield 1;
          d.do('up', 0.4);
          yield 2.5;
          self.rest(true);
          yield 0;
          return;
        }
        yield* self.dash(d.x > 0 ? -self.stage.W * 0.06 : self.stage.W * 0.06);
        d.do('happy', 0.3);
        yield 4;
        d.do('up', 0.4);
        yield 2.5;
        d.do('sit', 0.5);
        yield 3;
        self.rest();
        yield 0;
      })(),
      'greet',
    );
  }

  /** You shake the phone. */
  scare() {
    if (this.leaving || this.crossing || ['held', 'land', 'fetch', 'film', 'arrive'].includes(this.busy)) return;
    const d = this.d,
      self = this,
      low = d.last.curl || d.act === 'rest';
    this.play(
      (function* () {
        if (low) {
          d.do('lie', 0.15);
          yield 0.25;
        }
        d.do('scared', 0.12);
        yield 2.6;
        d.do('shake', 0.25);
        yield 1.9;
        d.do('up', 0.4);
        yield 1.6;
        self.rest();
        yield 0;
      })(),
      'scared',
    );
  }
  /** Another screen turned on nearby, or a dog came in whom somebody else is greeting. */
  notice(other) {
    if (this.busy || this.leaving || this.crossing) return;
    const d = this.d,
      self = this,
      night = this.mood().sleepy > 0.7,
      low = d.last.curl || d.act === 'rest';
    this.play(
      (function* () {
        if (low) {
          d.do('lie', 0.6);
          yield night ? 3 : 0.8;
          if (night) {
            self.rest(true);
            yield 0;
            return;
          }
        }
        if (other) yield* look(d, other);
        else {
          d.do('alert', 0.15);
          yield 2.4;
        }
        self.rest();
        yield 0;
      })(),
      'alert',
    );
  }

  /** There is a new version. He sits down with the news in his mouth, and say() puts words to it. */
  bring(say) {
    const d = this.d,
      self = this;
    this.play(
      (function* () {
        yield* self.dash(between(-0.12, 0.12) * self.stage.W);
        d.do('board', 0.5);
        yield 0.6;
        say();
        yield 28;
        d.do('sit', 0.4);
        yield 3;
        self.rest();
        yield 0;
      })(),
      'board',
    );
  }

  // your side of it
  tap() {
    if (this.busy === 'held' || this.leaving || this.crossing) return;
    this.stage.did(0);
    this.lonely = false;
    const d = this.d,
      self = this,
      late = this.mood().sleepy > 0.7,
      sat = d.act === 'sit' || d.act === 'paw',
      asleep = d.act === 'sleep' || d.act === 'rest';
    this.play(
      (function* () {
        if (asleep) {
          d.do('lie', 0.7);
          yield 1.4;
          if (late) {
            d.do('sit', 0.6);
            yield 0.8;
            d.do('yawn', 0.5);
            yield 2.4;
            d.do('up', 0.4);
            yield 2;
            self.rest(true);
            yield 0;
            return;
          }
          d.do('stretch', 0.7);
          yield 2.4;
        }
        if (sat) {
          d.do('paw', 0.3);
          yield 3;
        } else {
          d.do('up', 0.3);
          yield 1.8;
        }
        d.do('sit', 0.5);
        yield 3.5;
        self.rest();
        yield 0;
      })(),
      'you',
    );
  }
  /** Your hand is on him: he stops walking and waits for what you do. */
  stay() {
    const d = this.d;
    if (
      this.leaving ||
      this.crossing ||
      (this.busy && !['arrive', 'tofilm'].includes(this.busy)) ||
      !d.last ||
      (d.act !== 'walk' && d.act !== 'run')
    )
      return;
    const self = this;
    this.play(
      (function* () {
        d.do('stand', 0.25);
        yield 4;
        self.rest();
        yield 0;
      })(),
      'you',
    );
  }
  stroke() {
    if (this.busy === 'held' || this.leaving || this.crossing || this.busy === 'fetch') return;
    this.stage.did(1);
    this.lonely = false;
    this.strokedAt = this.d.age;
    if (this.busy === 'stroke') return;
    const d = this.d,
      self = this,
      low = d.act === 'lie' || d.act === 'rest' || d.act === 'sleep';
    this.play(
      (function* () {
        d.do(low ? 'lie' : 'happy', 0.3);
        if (low) {
          yield 1;
          d.do('happy', 0.6);
        }
        yield () => d.age - self.strokedAt > 1.3;
        d.do('sit', 0.5);
        yield 2.5;
        self.rest();
        yield 0;
      })(),
      'stroke',
    );
  }
  grab() {
    if (this.leaving || this.crossing) return false;
    this.stage.did(2);
    this.lonely = false;
    this.drop();
    this.play(
      (function* () {
        yield 1e9;
      })(),
      'held',
    );
    this.d.do('held', 0.22);
    this.speed = 0;
    this.view.all.classList.add('held');
    return true;
  }
  /** Your hand is at x and height up, in his units. It holds him by the back of the neck. */
  hold(x, up, dt) {
    const d = this.d,
      was = d.x,
      grip = this.look.kind === 'D' ? 395 : 138;
    d.x += (x - d.x) * Math.min(1, dt * 22);
    d.lift += (Math.max(0, up - grip) - d.lift) * Math.min(1, dt * 22);
    const v = dt ? (d.x - was) / dt : 0;
    d.sway = (d.sway ?? 0) + (Math.max(-24, Math.min(24, (-v * d.dir) / 60)) - (d.sway ?? 0)) * Math.min(1, dt * 7);
  }
  letGo() {
    if (this.busy !== 'held') return;
    const d = this.d,
      self = this,
      high = d.lift,
      W = this.stage.W / 2 - this.reach * 0.6;
    this.view.all.classList.remove('held');
    d.sway = 0;
    const lift = d.lift;
    this.play(
      (function* () {
        d.lift = lift;
        let v = 0,
          last = d.age;
        d.do('jump', 0.15);
        d.t = 0.2;
        while (d.lift > 0) {
          yield 0.001;
          const dt = d.age - last;
          last = d.age;
          v += GRAVITY * dt;
          d.lift = Math.max(0, d.lift - v * dt);
          d.t = Math.min(d.t, 0.35);
          d.x += (Math.max(-W, Math.min(W, d.x)) - d.x) * Math.min(1, dt * 10);
        }
        d.do('brake', 0.1);
        yield 0.3;
        if (high > 60) {
          d.do('shake', 0.25);
          yield 1.9;
        }
        d.do('stand', 0.35);
        yield 0.6;
        self.rest();
        yield 0;
      })(),
      'land',
    );
  }
  /** He waits for you to throw one of the toys. */
  wantToy() {
    if (this.leaving || this.crossing) return false;
    const d = this.d,
      self = this;
    this.drop();
    this.stage.did(3);
    this.lonely = false;
    this.play(
      (function* () {
        d.do('happy', 0.3);
        yield 3;
        d.do('bow', 0.35);
        yield 5;
        self.stage.toys.away(self);
        d.do('sit', 0.5);
        yield 2;
        self.rest();
        yield 0;
      })(),
      'toys',
    );
    return true;
  }
  drop() {
    this.carrying = null;
  }

  // toys
  /** The toy lies or flies on this monitor: he gets it and brings it to x. */
  chase(toy, x) {
    const self = this,
      d = this.d;
    toy.taken = true;
    this.play(
      (function* () {
        yield 0.12;
        for (let tries = 0; tries < 40 && toy.alive; tries++) {
          const far = toy.x - d.x,
            s = Math.sign(far) || 1,
            spot = toy.x - s * self.toMouth();
          if (toy.resting && Math.abs(spot - d.x) < 90 * self.size) break;
          d.go(spot, self.howTo(toy, spot));
          const from = d.age;
          yield () => d.there || (d.age - from > 0.35 && !toy.resting);
        }
        yield* self.pickUp(toy);
        yield* self.bringBack(x);
      })(),
      'fetch',
    );
  }
  /** How fast he runs with a toy in his mouth. */
  get trot() {
    return this.d.K.run.speed * this.d.K.pace * 0.7;
  }
  /** He runs for a toy, and only walks the last bit to one that lies still. */
  howTo(toy, spot) {
    const { d } = this,
      far = Math.abs(spot - d.x) > 240 * this.size;
    return far || (d.act === 'run' && !toy.resting) ? 'run' : 'walk';
  }
  toMouth() {
    return this.look.kind === 'D' ? 330 : 122;
  }
  *pickUp(toy) {
    const d = this.d;
    d.goal = null;
    if (toy.alive) d.dir = toy.x < d.x ? -1 : 1;
    d.do('sniff', 0.3);
    yield 0.45;
    if (toy.alive) {
      this.carrying = toy.kind;
      toy.remove();
    }
    yield 0.15;
  }
  *bringBack(x) {
    const d = this.d,
      kind = this.carrying;
    this.stage.pc.back(this.home);
    if (Math.abs(x - d.x) > 60) {
      d.go(x, 'run', this.trot);
      yield () => d.there;
      d.do('brake', 0.14);
      yield 0.25;
    }
    d.do('sniff', 0.3);
    yield 0.4;
    this.drop();
    if (kind) this.stage.toys.lay(kind, d.x + d.dir * this.toMouth(), this);
    d.do('happy', 0.3);
    yield 2.6;
    d.do('sit', 0.5);
    yield 3;
    this.rest();
    yield 0;
  }
  /** It came flying in from the monitor beside this one, with him behind it. */
  *fetchHere(kind, side, speed) {
    const s = side === 'left' ? 1 : -1,
      toy = this.stage.toys.fly(
        kind,
        (-s * this.stage.W) / 2,
        500,
        s * Math.max(900, Math.min(2600, speed ?? 1500)),
        300,
        null,
        this,
      );
    yield* this.after(toy);
    this.cross(side, { carry: kind });
    yield 0;
  }
  /** It landed here from another device. He runs in, finds it and takes it back. */
  *seek(kind, side) {
    const s = side === 'left' ? 1 : -1,
      toy = this.stage.toys.fly(kind, -s * (this.stage.W / 2 + 60), 700, s * between(900, 1500), 200, null, this);
    yield 0.5;
    yield* this.after(toy);
    const d = this.d;
    d.go(this.outside(side), 'run', this.trot);
    this.out = side;
    this.busy = 'leave';
    yield () => d.there;
    this.gone = true;
    this.leaving = true;
    yield 1e9;
  }
  *after(toy) {
    const d = this.d;
    toy.taken = true;
    toy.bounce = true;
    for (let i = 0; i < 40 && toy.alive; i++) {
      const s = Math.sign(toy.x - d.x) || 1,
        spot = toy.x - s * this.toMouth();
      if (toy.resting && Math.abs(spot - d.x) < 90 * this.size) break;
      d.go(spot, this.howTo(toy, spot));
      const from = d.age;
      yield () => d.there || (d.age - from > 0.35 && !toy.resting);
    }
    yield* this.pickUp(toy);
  }
  /** You threw it off this screen and he goes after it. If nobody answers, it rolls back in. */
  goAfter(kind, side) {
    this.out = side;
    const self = this,
      d = this.d;
    this.play(
      (function* () {
        d.go((side === 'left' ? -1 : 1) * self.stage.W * 0.42, 'run');
        yield () => d.there;
        d.do('brake', 0.14);
        yield 0.3;
        d.do('alert', 0.2);
        yield 2.4;
        const s = side === 'left' ? 1 : -1,
          toy = self.stage.toys.fly(kind, (-s * self.stage.W) / 2, 300, s * 900, 100, null, self);
        yield* self.after(toy);
        yield* self.bringBack(0);
      })(),
      'fetch',
    );
  }

  step(dt) {
    this.d.sleepy = this.mood().sleepy;
    if (typeof this.wait === 'number') this.wait -= dt;
    for (let guard = 0; guard < 50 && (typeof this.wait === 'function' ? this.wait() : this.wait <= 0); guard++) {
      const run = this.run,
        { value, done } = run.next();
      if (this.run !== run) continue; // something else took over
      if (done) this.rest();
      else this.wait = value;
    }
    this.d.step(dt);
    if (this.d.act === 'howl') {
      const key = this.howlTime();
      if (key) howled.add(key);
    }
  }
  redress(text) {
    this.lookText = text;
    this.look = unpack(text);
    this.view.dress(this.look);
  }
  draw(dark) {
    this.view.light(dark || this.busy === 'film');
    this.view.draw(this.d.draw(), this.carrying);
  }
  remove() {
    this.stage.toys.away(this);
    this.view.remove();
  }
}
