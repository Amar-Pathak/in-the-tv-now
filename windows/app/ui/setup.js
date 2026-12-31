// The setup window: pick a dog, make him yours, home, and settings.
import { Dog } from '/dog/movement.js';
import { View, el, pendantPicture } from '/dog/view.js';
import { room } from './stage.js';
import { showUpdate, plain } from './update.js';
import { COATS, LEATHERS, METALS, PENDANTS, pack, unpack } from '/art/dogs/looks.js';

const $ = (id) => document.getElementById(id),
  pages = [...document.querySelectorAll('main')];
const EMPTY = { kind: 'D', coat: 0, leather: 0, pendant: 0, metal: 0 };
export const NAME = { D: 'Doberman', S: 'Shih Tzu' };
let s = null,
  then = null,
  look = { ...EMPTY },
  page = '',
  typed = false,
  first = true,
  moving = [],
  wanted = '';

/** A dog standing in a box, alive: he breathes, looks around and wags. */
export function standing(parent, wanted, box, act = 'stand') {
  const svg = el('svg', { viewBox: box, 'aria-hidden': 'true' }),
    d = new Dog(wanted.kind, 0),
    view = new View(svg, wanted);
  d.do(act, 0.01);
  parent.querySelector('svg')?.remove();
  parent.prepend(svg);
  const shown = { svg, d, view };
  return shown;
}
const BIG = '-505 -260 1000 1256'; // the same for both, so you see how small a Shih Tzu really is
function show(name) {
  const from = page;
  page = name;
  moving = [];
  if (name !== 'look' && name !== 'swap' && name !== 'pick') typed = false;
  for (const p of pages) p.hidden = p.id !== name;
  if (name === 'swap') {
    // he is with you, so the other one is the choice
    const other = look.kind === 'D' ? 'S' : 'D',
      big = '-560 -50 1120 773';
    let to = other;
    const say = () => {
      $('swapTo').hidden = to === look.kind;
      $('swapTo').textContent = `Swap to the ${NAME[to]}`;
      $('keep').textContent = `Keep the ${NAME[look.kind]}`;
    };
    document.querySelector('#swap .dogs').replaceChildren(
      ...['D', 'S'].map((kind) => {
        const c = choice('card', NAME[kind], kind === other, () => {
            to = kind;
            say();
          }),
          label = document.createElement('span');
        label.textContent = NAME[kind];
        c.append(label);
        if (kind === look.kind) {
          const now = document.createElement('small');
          now.textContent = 'With you now';
          c.append(now);
        }
        moving.push(
          standing(
            c,
            { ...unpack(pack({ ...look, name: $('name').value })), kind, coat: kind === look.kind ? look.coat : 0 },
            big,
          ),
        );
        return c;
      }),
    );
    say();
  }
  if (name === 'pick') {
    const cards = [
      ['D', 'Doberman'],
      ['S', 'Shih Tzu'],
    ].map(([kind, title]) => {
      const c = choice('card', title, look.kind === kind, () => {
        look = { ...(look.kind === kind ? look : { ...EMPTY, name: look.name }), kind };
      });
      const label = document.createElement('span');
      label.textContent = title;
      c.append(label);
      moving.push(standing(c, { ...EMPTY, kind, letter: '' }, '-560 -50 1120 773'));
      return c;
    });
    document.querySelector('#pick .dogs').replaceChildren(...cards);
  }
  if (name === 'look') {
    if (!typed) $('name').value = s.name;
    typed = true;
    $('bring').textContent = s.ready && s.hasDog ? 'Save' : 'Bring him home';
    choices();
    dressed();
  }
  if (name === 'update') {
    moving = showUpdate(s, himself(), true);
    return;
  }
  if (name === 'home' && pc.home) {
    moving = pc.home(s, true);
    return;
  } // the TV has a home of its own
  words();
  fill(!['home', 'out', 'settings'].includes(from));
  (
    document.querySelector(`#${name} .main:enabled`) ?? document.querySelector(`#${name} :is(.quiet, input):enabled`)
  ).focus({ preventScroll: true });
}
/** The dogs who are on this screen now, in the room of the page you see. there: you just opened it, so they are in it already. */
function fill(there) {
  const box = document.querySelector(`#${page} .stage`);
  if (!box || !['home', 'out', 'settings'].includes(page)) return;
  const own =
      s.hasDog && s.home && s.on
        ? [{ home: 'mine', look: s.look, mine: true, brings: page === 'home' && s.update?.bring }]
        : [],
    here = s.on ? [...own, ...(s.nearby ?? []).filter((d) => d.here)] : [];
  room.into(box, pc.finger ? { floor: box.clientHeight - 28, scale: pc.tall() / 620 } : { floor: 487, scale: s.scale });
  room.show(s.inside === false ? [] : here, {
    letter: s.hasDog && !own.length ? unpack(s.look).letter : undefined,
    there: there && s.inside !== false,
  });
}
const himself = () => (s.hasDog && s.look ? unpack(s.look) : { ...EMPTY, letter: '' });
const hasNews = () => !!s?.update && s.update.at !== 'none';
function choice(cls, title, on, pick) {
  const b = document.createElement('button');
  b.className = cls;
  b.type = 'button';
  b.setAttribute('role', 'radio');
  b.setAttribute('aria-label', title);
  b.title = cls === 'card' ? '' : title;
  const mark = (yes) => {
    b.setAttribute('aria-checked', yes);
    b.tabIndex = yes ? 0 : -1;
  };
  mark(on);
  b.mark = mark;
  b.onclick = () => {
    for (const o of b.parentElement.children) o.mark?.(o === b);
    pick();
  };
  return b;
}
addEventListener('keydown', (e) => {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key],
    from = document.activeElement;
  if (!step || from.getAttribute('role') !== 'radio') return;
  e.preventDefault();
  const all = [...from.parentElement.children],
    to = all[(all.indexOf(from) + step + all.length) % all.length];
  to.click();
  to.focus();
});
function choices() {
  const lists = {
    coat: COATS[look.kind].map((c) => [c.name, c.swatch]),
    leather: LEATHERS,
    metal: METALS,
    pendant: PENDANTS,
  };
  for (const row of document.querySelectorAll('.row')) {
    const what = row.dataset.what;
    row.lastElementChild.replaceChildren(
      ...lists[what].map(([title, colour], i) => {
        const b = choice(what === 'pendant' ? 'tag' : 'dot', title, look[what] === i, () => {
          look[what] = i;
          dressed();
        });
        if (what === 'pendant') b.append(el('svg', { viewBox: '0 0 120 130', width: 46, height: 50 }));
        else
          b.append(
            el(
              'svg',
              { viewBox: '0 0 42 42', width: 42, height: 42 },
              el('circle', { cx: 21, cy: 21, r: 16, fill: colour }),
            ),
          );
        return b;
      }),
    );
  }
}
function dressed() {
  const now = unpack(pack({ ...look, name: $('name').value }));
  if (moving[0]?.d.kind === now.kind) moving[0].view.dress(now);
  else moving = [standing(document.querySelector('#look .stage'), now, BIG)];
  document
    .querySelectorAll('.tag svg')
    .forEach((svg, i) => svg.replaceChildren(pendantPicture({ ...now, pendant: i })));
}
function words() {
  if (!s) return;
  const name = s.name || 'Your dog';
  for (const h of document.querySelectorAll('.name')) h.textContent = name;
  for (const b of document.querySelectorAll('.see')) {
    b.hidden = !(b.classList.contains('all') ? hasNews() : s.update?.bring);
    b.textContent = s.update?.at === 'loading' ? 'See the download' : `See version ${plain(s.update?.version)}`;
  }
  if (pc.wide) return;
  power();
  const here = pc.finger ? 'phone' : 'PC';
  $('where').textContent = !s.on
    ? s.silent
      ? `He is off on this ${here}`
      : 'He goes home first, then he is off'
    : s.canWalk === false
      ? 'He can’t come out yet. Android has to allow him first.'
      : 'He is here with you';
  $('how').textContent = s.on
    ? `To play, close the app and double-${pc.finger ? 'tap' : 'click'} him.`
    : 'No dog, no visitors, and nothing goes over the WiFi. Switch it on and he comes back.';
  $('sound').checked = s.sound;
  $('back').textContent = s.hasDog ? 'Back' : 'Bring a dog home';
  $('tell').checked = s.tell;
  $('version').textContent = `Version ${plain(s.version)}. Designed by Amar Pathak`;
  $('door').checked = s.open;
  $('problem').textContent = s.problem;
}
/** The switch on every home, and everything else faded while he is off. */
export function power() {
  for (const b of document.querySelectorAll('.on')) {
    b.checked = s.on;
    b.previousElementSibling.textContent = s.on ? 'On' : 'Off';
    b.parentElement.hidden = b.closest('#settings') && s.hasDog;
  }
  for (const p of document.querySelectorAll('#home, #out, #settings')) {
    p.classList.toggle('off', !s.on);
    for (const b of p.querySelectorAll('button, input:not(.on)')) if (b.id !== 'back') b.disabled = !s.on;
  }
}
const home = () => show(pc.wide ? 'home' : !s.hasDog ? 'settings' : s.home || !s.on ? 'home' : 'out');
const hear = (news) => {
  s = news;
  if (first) {
    if (!over) return;
    first = false;
    if (s.look) {
      const { letter, ...l } = unpack(s.look);
      look = l;
    }
    if (s.ready && s.needs?.includes('allow')) ask();
    else if (s.ready) {
      if (s.update?.at === 'done' || (wanted && hasNews())) show('update');
      else home();
    } else show('pick');
    wanted = '';
    return;
  }
  if (s.ready && pc.asks?.includes(page) && !(s.needs ?? []).includes(page)) return ask(); // you allowed it, so on to the next one
  if (page === 'update') {
    if (!hasNews()) return home();
    moving = showUpdate(s, himself());
    return;
  }
  if (page === 'home' && pc.home) {
    moving = pc.home(s);
    return;
  }
  if (page === 'home' || page === 'out') {
    if ((page === 'home') !== (s.home || !s.on)) return home();
  }
  words();
  fill();
};
pc.onState(hear);
pc.onGo((to) => {
  if (to === 'home' && page === 'update') return home();
  if (to !== 'update') return;
  if (first || !s) wanted = to;
  else if (hasNews()) show(to);
});

$('next').onclick = () => show('look');
$('noDog').onclick = () => settle({ hasDog: false, open: true });
$('swapDog').onclick = () => show(s.ready && s.hasDog ? 'swap' : 'pick');
$('swapTo').onclick = () => {
  look = { ...look, kind: look.kind === 'D' ? 'S' : 'D', coat: 0 };
  show('look');
};
$('keep').onclick = () => show('look');
/** The first time, Windows asks about the WiFi, so he explains that before anything is opened. */
const settle = (news) => {
  then = { ...news, ready: true, warned: true };
  if (pc.asks) {
    pc.change(then);
    s = { ...s, ...then };
    then = null;
    ask();
  } else if (s.warned) finish();
  else show('warn');
};
/** A phone has questions of its own, each with a screen that explains it first. */
function ask() {
  const next = pc.asks.find((q) => (s.needs ?? []).includes(q));
  if (next) show(next);
  else {
    home();
    if (s.canWalk && !pc.wide) pc.close();
  }
}
function finish() {
  const n = then;
  then = null;
  pc.change(n);
  pc.close();
}
if ($('ready')) $('ready').onclick = finish;
for (const b of document.querySelectorAll('[data-ask]')) b.onclick = () => pc.ask(b.dataset.ask);
for (const b of document.querySelectorAll('[data-skip]'))
  b.onclick = () => {
    s.needs = s.needs.filter((q) => q !== b.dataset.skip);
    pc.skip(b.dataset.skip);
    ask();
  };
/** Android's back gesture. Returns false when there is nothing to go back to. */
if (pc.asks)
  globalThis.goBack = () => {
    const to = {
      look: s?.ready && s.hasDog ? 'home' : 'pick',
      pick: pc.wide && s?.ready ? 'home' : '',
      swap: 'look',
      settings: s?.hasDog ? 'home' : '',
      update: 'home',
    }[page];
    if (to === 'home') home();
    else if (to) show(to);
    return !!to;
  };
$('name').oninput = dressed;
$('name').onkeydown = (e) => {
  if (e.key === 'Enter') $('bring').click();
};
$('bring').onclick = () => {
  const name = $('name').value.trim(),
    was = s.ready && s.hasDog,
    news = { hasDog: true, name, look: pack({ ...look, name }) };
  if (was) {
    pc.change(news);
    s = { ...s, name, look: pack({ ...look, name }) };
    home();
  } else settle(news);
};
$('change').onclick = () => {
  const { letter, ...l } = unpack(s.look);
  look = l;
  show('look');
};
for (const b of document.querySelectorAll('.see')) b.onclick = () => show('update');
if (pc.wide) {
  $('make').onclick = () => show('pick');
  $('see').onclick = () => show('update');
}
$('call').onclick = () => pc.callHome();
for (const b of document.querySelectorAll('.on'))
  b.onchange = () => {
    s.on = b.checked;
    pc.change({ on: s.on });
    if (pc.wide) moving = pc.home(s);
    else if (page !== 'settings') home();
    else {
      words();
      fill();
    }
  };
if (!pc.wide) {
  $('toSettings').onclick = $('outSettings').onclick = () => show('settings');
  $('door').onchange = () => pc.change({ open: $('door').checked });
  $('tell').onchange = () => pc.change({ tell: $('tell').checked });
  $('sound').onchange = () => pc.change({ sound: $('sound').checked });
  $('back').onclick = () => (s.hasDog ? home() : show('pick'));
}

// the splash, for about a second
const leap = new View($('leap'), { ...EMPTY, letter: 'B' }),
  runner = new Dog('D', 0);
runner.last = runner.pose('Run 2, stretch');
let last = 0,
  began = 0,
  over = false;
const START = pc.asks && !pc.wide ? [225, 238, 0.285] : [553, 58, 0.456]; // where he ends up, and his size
(function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  if (!over) {
    began ||= now;
    const t = (now - began) / 1000,
      k = 1 - (1 - Math.min(1, t / 0.5)) ** 3;
    leap.draw({ ...runner.draw(), x: 0, lift: 0, act: '' });
    leap.shadow.remove();
    $('leap').setAttribute(
      'transform',
      `translate(${START[0] - 150 * (1 - k)} ${START[1] + 14 * (1 - k)}) scale(${START[2]})`,
    );
    $('leap').setAttribute('opacity', Math.min(1, t / 0.2));
    if (t > 1.3 && s) {
      over = true;
      const n = s;
      s = null;
      hear(n);
    }
  }
  room.step(dt);
  for (const m of moving) {
    m.d.step(dt);
    m.view.draw(m.d.draw());
  }
})(0);
