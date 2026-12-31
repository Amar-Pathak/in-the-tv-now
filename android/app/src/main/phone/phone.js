// Lets the shared pages talk to the phone app, the way preload.js does on the PC.
{
  const heard = {},
    answers = new Map();
  let asked = 0;
  const AHEAD = 0.25;
  const on = (name) => (f) => {
    heard[name] = f;
  };
  const room = { w: innerWidth, h: innerHeight };
  let shown = { x: 0, y: 0, w: 0, h: 0 },
    still = false,
    before = 0,
    movedAt = 0;
  /** The part of the page you can see and touch. */
  const open = (left, right, tall) => {
    const x = Math.max(0, Math.floor(left)),
      y = Math.floor(room.h - tall),
      w = Math.min(room.w, Math.ceil(right)) - x,
      h = room.h - y;
    if (w < 1 || (x === shown.x && y === shown.y && w === shown.w && h === shown.h)) return;
    shown = { x, y, w, h };
    app.open(x, y, w, h);
  };

  window.pc = {
    room,
    finger: true,
    asks: ['allow', 'notify'],
    /** The Doberman's height. The same share of the screen as on the PC when it lies on its side, and it leaves him room to walk upright. */
    tall: () => Math.min(room.h * 0.252, room.w * 0.31),
    onDogs: on('dogs'),
    onDoor: on('door'),
    onAwake: on('awake'),
    onState: on('state'),
    onGo: on('go'),
    onFeel: on('feel'),
    over() {},
    cross() {},
    menu() {},
    did() {},
    back() {},
    met: (who) => app.met(who),
    noise: (secs) => app.noise(secs),
    ranOff: (home, trip, side) => app.ranOff(home, trip, side ?? null),
    thrown: (home, trip, toy) => app.thrown(home, trip, toy),
    playing: (home, trip, you) => app.playing(home, trip, you === true),
    canFetch: (home) =>
      new Promise((f) => {
        answers.set(++asked, f);
        app.canFetch(home, asked);
      }),
    missed: () => app.missed(),
    seeUpdate: () => app.seeUpdate(),
    update: (what) => app.update(what),
    change: (news) => app.change(JSON.stringify(news)),
    callHome: () => app.callHome(),
    call: (home, here) => app.call(home, here === true),
    close: () => app.close(),
    ask: (what) => app.ask(what),
    skip: (what) => app.skip(what),
    /** Alone, he has a small window that goes along with him, so the rest of the screen works as normal. Two dogs share a strip, and a toy gets the whole screen. On a TV nothing is touched, so there it is always the strip. Where Android slides a window that moves, it stays as big as the screen. */
    follow(dogs, all) {
      if (!dogs.length && !all) return; // without a dog only a door can be drawn, and that takes the whole screen
      if (still || all || dogs.some((d) => d.flying)) return open(0, room.w, room.h);
      const tall = Math.min(room.h, Math.ceil(Math.max(...dogs.map((d) => d.tall))));
      if (dogs.length > 1 || pc.fixed || dogs[0].named) return open(0, room.w, tall);
      const { x, reach } = dogs[0],
        now = performance.now(),
        left = Math.max(0, x - reach * 1.15),
        right = Math.min(room.w, x + reach * 1.15),
        way = Math.sign(x - before);
      before = x;
      if (way) movedAt = now;
      const inside = left >= shown.x && right <= shown.x + shown.w && shown.y === Math.floor(room.h - tall);
      if (!inside)
        open(left - (way < 0 ? AHEAD * room.w : 0), right + (way > 0 ? AHEAD * room.w : 0), tall); // room for his next steps
      else if (now - movedAt > 400) open(left, right, tall);
    },
  };
  window.phone = {
    ready: () => app.ready(),
    hear: (name, news) => heard[name]?.(news),
    answer: (n, yes) => {
      answers.get(n)?.(yes);
      answers.delete(n);
    },
    room(w, h, fixed, jumps) {
      Object.assign(room, { w, h });
      pc.fixed = fixed;
      still = !jumps;
      shown = { x: 0, y: 0, w: 0, h: 0 };
      let tries = 0;
      const wait = () => {
        if (Math.abs(innerWidth - w) + Math.abs(innerHeight - h) > 3 && tries++ < 30)
          return requestAnimationFrame(wait);
        dispatchEvent(new Event('resize'));
        requestAnimationFrame(() => app.show());
      };
      wait();
    },
    touch(type, x, y) {
      dispatchEvent(
        new PointerEvent(type, {
          clientX: x,
          clientY: y,
          button: type === 'pointermove' ? -1 : 0,
          buttons: type === 'pointerup' ? 0 : 1,
          pointerType: 'touch',
        }),
      );
      if (type === 'pointerup' || type === 'pointercancel') document.dispatchEvent(new Event('mouseleave'));
    },
  };
}
