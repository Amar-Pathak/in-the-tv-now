// The roaming rules, with no server. Each dog's home device alone decides where he is,
// so he can never be in two places. The phone and the TV follow the same rules in Roam.kt.
// leave: the most a dog gets to run off a screen. He says so himself when he is out, so this only counts when a screen stops answering
const TIMES = {
  gone: 8000,
  stay: 8000,
  leave: 20000,
  seek: 15000,
  gap: 500,
  lost: 4000,
  off: 5000,
  beacon: 1000,
  quick: 200,
};
const MAX_PEERS = 20,
  PER_ADDRESS = 3,
  MAX_DOGS = 3,
  MAX_BYTES = 1200,
  SEATS = 8; // SEATS: how many dogs fit in front of a film
const MINUTE = 60000,
  LONGEST = 30 * MINUTE,
  LONGEST_FILM = 180 * MINUTE,
  STAYS_HOME = 10 * MINUTE; // on one screen, in front of one film, and after you called him home
const SWAP = 400,
  CLOSING = 8000; // a visitor changes at most this often, and the door waits this long for him to come home
const isId = (v) => typeof v === 'string' && /^[a-z0-9]{16}$/.test(v);
const isTrip = (v) => Number.isSafeInteger(v) && v >= 0;
const isLook = (v) => typeof v === 'string' && /^[DS]\.[0-3]\.[0-5]\.[0-3]\.[0-3]\.[^\p{C}\p{Z}<>&]{0,2}$/u.test(v);
const isToy = (v) => v === 'ball' || v === 'frisbee';
const isStage = (v) => v === 'out' || v === 'seek' || v === 'back';

const isKind = (v) => v === 'pc' || v === 'phone' || v === 'tv';
const isVersion = (v) => typeof v === 'string' && /^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(v);
const newer = (a, b) => {
  const [p, q] = [a, b].map((v) => v.split('.').map(Number)),
    i = p.findIndex((n, k) => n !== q[k]);
  return i >= 0 && p[i] > q[i];
};
/** A name in at most 20 letters, on one line. */
const short = (v, most = 20) =>
  [
    ...v
      .replace(/\p{C}/gu, '')
      .replace(/(\p{M}{3})\p{M}+/gu, '$1')
      .trim(),
  ]
    .slice(0, most)
    .join('')
    .trim();
const cleanName = (v) => (typeof v === 'string' ? short(v.replace(/[<>&]/g, '')) : '');
const isSide = (v) => v === 'left' || v === 'right';
const across = (side) => (side === 'left' ? 'right' : side === 'right' ? 'left' : null); // out on the right, in on the left

/** Checks a message from the network. Anything unexpected gives null. */
function parse(bytes) {
  if (bytes.length > MAX_BYTES) return null;
  let m;
  try {
    m = JSON.parse(bytes.toString('utf8'));
  } catch {
    return null;
  }
  if (!m || m.v !== 1 || !isId(m.id) || !isTrip(m.n)) return null;
  const { dog, left, ask, keep, call } = m;
  return {
    id: m.id,
    n: m.n,
    open: m.open === true,
    active: m.active === true,
    bye: m.bye === true,
    film: m.film === true,
    kind: isKind(m.kind) ? m.kind : null,
    app: isVersion(m.app) ? m.app : null,
    hears: Array.isArray(m.hears) ? m.hears.filter(isId).slice(0, MAX_PEERS) : [],
    dog:
      dog && isId(dog.at) && isTrip(dog.trip)
        ? {
            at: dog.at,
            trip: dog.trip,
            leaving: dog.leaving === true,
            look: isLook(dog.look) ? dog.look : null,
            ...(cleanName(dog.name) && { name: cleanName(dog.name) }),
            ...(isSide(dog.side) && { side: dog.side }),
            ...(isToy(dog.toy) && isStage(dog.stage) && { toy: dog.toy, stage: dog.stage }),
          }
        : null,
    left:
      left && isId(left.home) && isTrip(left.trip)
        ? { home: left.home, trip: left.trip, side: isSide(left.side) ? left.side : null }
        : null,
    ask:
      ask && isId(ask.home) && isTrip(ask.trip) && isToy(ask.toy)
        ? { home: ask.home, trip: ask.trip, toy: ask.toy }
        : null,
    keep:
      keep && isId(keep.home) && isTrip(keep.trip)
        ? { home: keep.home, trip: keep.trip, touched: keep.touched === true }
        : null,
    call: call && isId(call.home) ? { home: call.home, here: call.here === true } : null,
  };
}

class Roam {
  /** send(message) reaches every device on the WiFi. show(dogs) lists the dogs that belong on this screen now. */
  constructor({
    id,
    hasDog,
    look = null,
    name = '',
    kind = 'pc',
    room = MAX_DOGS,
    open = true,
    send,
    show,
    random = Math.random,
    times = TIMES,
    touched = () => {},
  }) {
    Object.assign(this, { id, look, name, kind, room, open, send, show, random, times, touched });
    this.active = true;
    this.silent = !open; // the door is closed and everybody is home: nothing is sent or heard
    this.shutAt = null;
    this.homeUntil = -Infinity;
    this.film = false; // a film fills this screen
    this.called = false; // you called him, so a film elsewhere has to wait
    this.playedAt = -Infinity;
    this.peers = new Map();
    this.guests = new Map();
    this.count = 0; // every message has a number, so late copies can be ignored
    this.newest = new Map();
    this.dog = null;
    this.lastBeacon = -Infinity;
    this.quickUntil = -Infinity;
    this.shown = '';
    this.wantsDog = hasDog;
    this.app = null; // the newest version of the app this device knows, told to the others
  }

  /** Everybody fits in front of a film. */
  get places() {
    return this.film ? Math.max(SEATS, this.room) : this.room;
  }

  arrive(at, now) {
    const trip = this.dog ? this.dog.trip + 1 : Math.floor(now / 1000);
    let fetch = this.dog?.fetch ?? null;
    if (fetch) fetch = { ...fetch, stage: fetch.stage === 'out' && at === fetch.to ? 'seek' : 'back' };
    this.dog = {
      at,
      to: null,
      phase: 'here',
      trip,
      since: now,
      moveAt: now + this.times.stay * (1 + this.random()),
      fetch,
      side: across(this.dog?.out),
    };
  }

  tick(now) {
    const { times, id, peers } = this;
    for (const [k, p] of peers) if (now - p.seen > times.gone) this.forget(k);
    for (const [k, g] of this.guests)
      if ((g.lostAt || !peers.has(k)) && now - (g.lostAt ??= now) > times.leave) this.guests.delete(k);
    if (this.wantsDog && !this.dog) this.arrive(id, now);
    if (!this.wantsDog) this.dog = null;
    const before = JSON.stringify(this.dog);
    if (this.dog) this.moveMine(now);
    if (this.open) {
      this.silent = false;
      this.shutAt = null;
    } else if (!this.silent) this.shut(now);
    // WiFi loses messages, so news is repeated quickly for a moment.
    const changed = JSON.stringify(this.dog) !== before;
    if (changed) this.quickUntil = now + 1000;
    if (!this.silent && (changed || now - this.lastBeacon >= (now < this.quickUntil ? times.quick : times.beacon)))
      this.beacon(now);
    this.refresh();
  }

  /** You closed the door. He comes home first, then this device says goodbye and goes quiet. */
  shut(now) {
    const { dog, id } = this;
    this.shutAt ??= now;
    const isHome = !dog || (dog.at === id && dog.phase === 'here');
    if (!isHome && now - this.shutAt < CLOSING) return;
    this.bye();
    this.silent = true;
    this.ask = this.keeping = this.calling = null;
    for (const k of [...this.peers.keys()]) this.forget(k);
    if (!isHome) Object.assign(dog, { at: id, to: id, phase: 'between', since: now });
  }

  moveMine(now) {
    const { dog, id, peers, times } = this;
    const atHome = dog.at === id;
    // A screen that cannot hear his home could not show him, so it does not count.
    const hearing = (p) => (p?.hears.includes(id) ? p : null);
    const at = atHome ? this : hearing(peers.get(dog.at));
    const between = (to) => Object.assign(dog, { at: id, to, phase: 'between', since: now });
    // His screen is gone from the WiFi, or closed its door. He may still be running off it, so he takes a little longer.
    const lost = (to) => {
      between(to);
      dog.since += times.lost;
    };
    const depart = (to) => {
      if (dog.fetch?.stage === 'back') dog.fetch = null;
      Object.assign(dog, { to, phase: 'leaving', since: now, out: null });
    };
    if (dog.phase === 'here') {
      if (!at) lost(id);
      else if (!atHome && !this.open) depart(id);
      else if (!atHome && now - dog.since > (at.film ? LONGEST_FILM : LONGEST)) this.callHome(now);
      else if (dog.fetch?.stage === 'seek') {
        if (now - dog.since > times.seek || !at.active) depart(dog.fetch.back);
      } else {
        const film = this.toFilm(now);
        if (film) depart(film);
        else if (this.open && ((now > dog.moveAt && !at.film) || !at.active)) {
          const choices = this.others(dog.at);
          if (choices.length) depart(choices[Math.floor(this.random() * choices.length)]);
        }
      }
    } else if (dog.phase === 'leaving') {
      if (!at) lost(dog.to);
      else if (now - dog.since > (at.active ? times.leave : at.kind === 'pc' ? times.off : 1500)) between(dog.to);
    } else if (now - dog.since > times.gap) {
      const to = hearing(peers.get(dog.to));
      this.arrive(to && to.open && to.active && this.open ? dog.to : id, now);
    }
  }

  /** A film is on somewhere: that is where he wants to be, unless you are playing with him or called him away from it. */
  toFilm(now) {
    const { dog, id } = this;
    const list = [...this.peers]
      .filter(([, p]) => p.film && p.active && p.open && p.hears.includes(id))
      .map(([k]) => k);
    if (this.film && this.active) list.push(id);
    if (!list.length) this.called = false;
    if (!list.length || !this.open || this.called || (dog.at === id ? this.film : this.peers.get(dog.at)?.film)) {
      this.filmFrom = null;
      return null;
    }
    if (dog.fetch || now - this.playedAt < 4000) return null;
    this.filmFrom ??= now + this.random() * 2000; // not all in the same instant
    return now < this.filmFrom ? null : list[Math.floor(this.random() * list.length)];
  }

  /** Screens he could run to from there. */
  others(from) {
    const list = [...this.peers]
      .filter(([k, p]) => k !== from && p.open && p.active && p.hears.includes(this.id))
      .map(([k]) => k);
    if (from !== this.id && this.active) list.push(this.id);
    return list;
  }

  /** Can a toy thrown here reach another screen? */
  canFetch(home) {
    if (!this.open) return false;
    if (home === this.id) return this.others(this.id).length > 0;
    return !!this.guests.get(home)?.look && !!this.peers.get(home)?.open;
  }

  /** You threw a toy off this screen. His home picks where it lands. */
  thrown(home, trip, toy, now) {
    if (!isToy(toy) || !this.canFetch(home)) return false;
    if (home === this.id) return this.fetch(this.id, trip, toy, now);
    this.ask = { home, trip, toy, until: now + 1500 };
    this.quickUntil = now + 1500;
    this.beacon(now);
    return true;
  }

  fetch(from, trip, toy, now) {
    const { dog } = this;
    if (!this.open || dog?.phase !== 'here' || dog.at !== from || dog.trip !== trip) return false;
    const list = this.others(from);
    if (!list.length) return false;
    const to = list[Math.floor(this.random() * list.length)];
    Object.assign(dog, { to, phase: 'leaving', since: now, out: null, fetch: { toy, to, back: from, stage: 'out' } });
    this.quickUntil = now + 1000;
    this.beacon(now);
    this.refresh();
    return true;
  }

  /** You are playing with him, or he sleeps or watches a film, so he doesn't wander off. touched: it was you. */
  keep(home, trip, now, touched = false) {
    if (home !== this.id) {
      if (this.guests.get(home)?.trip === trip) this.keeping = { home, trip, touched, until: now + 2500 };
      return;
    }
    const { dog } = this;
    if (touched) {
      this.touched(now);
      this.playedAt = now;
    }
    if (dog?.phase === 'here' && dog.trip === trip) dog.moveAt = Math.max(dog.moveAt, now + 6000);
  }

  callHome(now) {
    this.homeUntil = now + STAYS_HOME;
    this.goTo(this.id, now);
  }
  /** You called him, so he goes at once, whatever he is doing. */
  goTo(to, now) {
    const { dog } = this;
    if (dog?.phase !== 'here' || dog.at === to) return;
    this.called = true;
    Object.assign(dog, { to, phase: 'leaving', since: now, out: null, fetch: null });
    this.quickUntil = now + 1000;
  }
  /** The other dogs on the WiFi and where they are. */
  nearby() {
    return [...this.peers]
      .filter(([, p]) => p.dog)
      .map(([home, p]) => ({
        home,
        look: p.dog.look,
        name: p.dog.name ?? '',
        lives: p.kind,
        here: p.dog.at === this.id,
        on: p.dog.at === home ? p.kind : (this.peers.get(p.dog.at)?.kind ?? null),
      }));
  }
  /** The newest version any other device has heard of. */
  get newestApp() {
    let best = null;
    for (const { app } of this.peers.values()) if (app && (!best || newer(app, best))) best = app;
    return best;
  }
  /** Bring somebody's dog to this screen, or send him home. His home decides, so it is asked. */
  call(home, here, now) {
    const p = this.peers.get(home);
    if (!p?.dog || (here && !this.open)) return false;
    this.calling = { home, here, until: now + 8000 }; // he may be on his way somewhere, so it is said until he is there
    this.quickUntil = now + 1500;
    this.beacon(now);
    return true;
  }

  /** He ran off by himself, or because it was time. side: where he went out. */
  offScreen(trip, now, side) {
    const { dog } = this;
    if (dog?.trip !== trip) return;
    if (dog.phase === 'leaving') Object.assign(dog, { phase: 'between', since: now, out: side });
    else if (dog.phase === 'here' && dog.fetch?.stage === 'seek')
      Object.assign(dog, { to: dog.fetch.back, phase: 'between', since: now, out: side });
  }

  forget(peer) {
    this.peers.delete(peer);
    const guest = this.guests.get(peer);
    if (guest) guest.leaving = true; // his home is gone, so he runs after it
  }

  /** He is not here any more, says his home. If you can still see him he runs off first, he never just vanishes. */
  letGo(home, now) {
    const guest = this.guests.get(home);
    if (guest?.gone) this.guests.delete(home);
    else if (guest) {
      guest.leaving = true;
      guest.lostAt ??= now;
    }
  }

  /** from: the address it came from. A device keeps the one it was first heard on. */
  receive(m, now, from = m?.id) {
    if (!m || m.id === this.id || this.silent) return false;
    const was = this.peers.get(m.id),
      last = this.newest.get(m.id);
    if (was && was.from !== from) return false;
    if (last?.from === from && m.n <= last.n) return !!was;
    if (
      !was &&
      !m.bye &&
      (this.peers.size >= MAX_PEERS || [...this.peers.values()].filter((p) => p.from === from).length >= PER_ADDRESS)
    )
      return false;
    this.newest.delete(m.id);
    this.newest.set(m.id, { n: m.n, from });
    if (this.newest.size > 100)
      for (const k of this.newest.keys())
        if (!this.peers.has(k)) {
          this.newest.delete(k);
          break;
        }
    if (m.bye) {
      this.forget(m.id);
      this.refresh();
      return false;
    }
    const known = m.dog ?? (was?.dog && now - was.dogSeen < 5000 ? was.dog : null); // between two screens he is nowhere for a moment
    if (this.calling?.home === m.id && m.dog?.at === (this.calling.here ? this.id : m.id)) this.calling = null;
    const peer = {
      from,
      swapped: was?.swapped ?? -Infinity,
      open: m.open,
      film: m.film,
      kind: m.kind,
      app: m.app,
      active: m.active,
      hears: m.hears,
      dog: known,
      dogSeen: m.dog ? now : was?.dogSeen,
      seen: now,
    };
    this.peers.set(m.id, peer);
    const { dog } = this;
    if (m.dog?.at === this.id) {
      const old = this.guests.get(m.id);
      const gone = old?.trip === m.dog.trip && old.gone;
      const swap = !old || old.trip !== m.dog.trip || old.look !== m.dog.look || old.name !== m.dog.name;
      if ((old || this.guests.size < this.places) && !(swap && now - peer.swapped < SWAP)) {
        if (swap) peer.swapped = now;
        this.guests.set(m.id, {
          trip: m.dog.trip,
          leaving: m.dog.leaving,
          gone,
          out: old?.out,
          side: m.dog.side,
          look: m.dog.look,
          name: m.dog.name,
          kind: m.kind,
          toy: m.dog.toy,
          stage: m.dog.stage,
        });
      }
      if (gone && (m.dog.leaving || m.dog.stage === 'seek'))
        this.beacon(now, { home: m.id, trip: m.dog.trip, side: old.out });
    } else this.letGo(m.id, now);
    if (m.left?.home === this.id && dog?.at === m.id) this.offScreen(m.left.trip, now, m.left.side);
    if (m.keep?.home === this.id && dog?.at === m.id) this.keep(this.id, m.keep.trip, now, m.keep.touched);
    if (m.call?.home === this.id && this.open) {
      if (!m.call.here) {
        if (dog?.at === m.id) this.goTo(this.id, now);
      } else if (now >= this.homeUntil) this.goTo(m.id, now);
    }
    if (m.ask?.home === this.id) this.fetch(m.id, m.ask.trip, m.ask.toy, now);
    this.refresh();
    return true;
  }

  /** The screen says: he has run off the edge, on this side. */
  ranOff(home, trip, now, side) {
    side = isSide(side) ? side : null;
    if (home === this.id) {
      this.offScreen(trip, now, side);
      return;
    }
    const guest = this.guests.get(home);
    if (!guest || guest.trip !== trip) return;
    if (!this.peers.has(home)) this.guests.delete(home);
    else {
      guest.gone = true;
      guest.out = side;
      this.beacon(now, { home, trip, side });
    }
  }

  beacon(now, left) {
    this.lastBeacon = now;
    if (!left) for (const [home, g] of this.guests) if (g.gone) left = { home, trip: g.trip, side: g.out }; // said again until his home has heard it
    const { dog } = this;
    this.send({
      v: 1,
      id: this.id,
      n: ++this.count,
      kind: this.kind,
      open: this.open && this.guests.size < this.places,
      active: this.active,
      ...(this.film && { film: true }),
      ...(this.app && { app: this.app }),
      hears: [...this.peers.keys()],
      // While he is between screens he is nowhere, so no "at" is sent.
      ...(dog &&
        dog.phase !== 'between' && {
          dog: {
            at: dog.at,
            trip: dog.trip,
            leaving: dog.phase === 'leaving',
            ...(this.look && { look: this.look }),
            ...(this.name && { name: this.name }),
            ...(dog.side && { side: dog.side }),
            ...(dog.fetch && { toy: dog.fetch.toy, stage: dog.fetch.stage }),
          },
        }),
      ...(left && { left }),
      ...(this.keeping &&
        now < this.keeping.until && {
          keep: { home: this.keeping.home, trip: this.keeping.trip, ...(this.keeping.touched && { touched: true }) },
        }),
      ...(this.calling && now < this.calling.until && { call: { home: this.calling.home, here: this.calling.here } }),
      ...(this.ask && now < this.ask.until && { ask: { home: this.ask.home, trip: this.ask.trip, toy: this.ask.toy } }),
    });
  }

  bye() {
    this.send({ v: 1, id: this.id, n: ++this.count, bye: true });
  }

  refresh() {
    const { dog } = this;
    const list = [];
    if (dog && dog.at === this.id && dog.phase !== 'between')
      list.push({
        home: this.id,
        trip: dog.trip,
        leaving: dog.phase === 'leaving',
        look: this.look,
        name: this.name,
        kind: this.kind,
        toy: dog.fetch?.toy,
        stage: dog.fetch?.stage,
        side: dog.side,
      });
    for (const [home, g] of this.guests)
      if (!g.gone)
        list.push({
          home,
          trip: g.trip,
          leaving: g.leaving,
          look: g.look,
          name: g.name,
          kind: g.kind,
          toy: g.toy,
          stage: g.stage,
          side: g.side,
        });
    const key = JSON.stringify(list);
    if (key !== this.shown) {
      this.shown = key;
      this.show(list);
    }
  }
}
module.exports = { Roam, parse, short, isLook, isVersion, newer, TIMES };
