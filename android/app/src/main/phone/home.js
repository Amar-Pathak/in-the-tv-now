// The TV's home: your dog, the other dogs on the WiFi, and the door. Everything is on this one screen.
import { standing, power, NAME } from '/ui/setup.js';
import { room } from '/ui/stage.js';
import { showDoor } from '/ui/door.js';
import { plain } from '/ui/update.js';
import { unpack } from '/art/dogs/looks.js';

const $ = (id) => document.getElementById(id),
  PLAIN = { kind: 'D', coat: 0, leather: 0, pendant: 0, metal: 0, letter: '' };
const ON = { pc: 'on your PC', phone: 'on your phone', tv: 'on another TV' };
const big = (s) => s[0].toUpperCase() + s.slice(1),
  lookOf = (d) => (d.look && unpack(d.look)) || PLAIN,
  nameOf = (d) => d.name || `A ${NAME[lookOf(d).kind]}`;
const and = (names) => (names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
let s = null,
  listed = '',
  around = [];
const asked = new Map(); // whom you just called, until he is there

/** The dogs who are here now, at the size they walk over your TV with. They run in when they come and are gone when they leave. */
function stage(here, there) {
  const own = s.hasDog && s.home && s.on ? [{ home: 'mine', look: s.look, mine: true, brings: s.update?.bring }] : [],
    box = document.querySelector('#home .stage');
  room
    .into(box, { floor: 487, scale: (540 * 0.252) / 620 })
    .show([...own, ...here], { letter: s.hasDog && !own.length ? unpack(s.look).letter : undefined, there });
}

function row(d) {
  const r = document.createElement('div'),
    pic = document.createElement('i'),
    words = document.createElement('span'),
    b = document.createElement('button');
  r.className = 'near';
  b.className = 'quiet';
  b.dataset.dog = d.home;
  const look = lookOf(d),
    one = standing(pic, look, look.kind === 'D' ? '-400 20 820 703' : '-150 380 340 292');
  one.view.draw(one.d.draw());
  const name = document.createElement('b'),
    where = document.createElement('small');
  name.textContent = nameOf(d);
  words.append(name, where);
  r.append(pic, words, b);
  b.onclick = () => {
    const now = s.nearby.find((n) => n.home === d.home);
    if (!now || (!s.open && !now.here)) return;
    asked.set(d.home, { here: !now.here, until: performance.now() + 8000 });
    pc.call(d.home, !now.here);
    draw();
  };
  return r;
}
function list() {
  const key = JSON.stringify([s.on, s.open, s.nearby.map((d) => [d.home, d.look, d.name])]),
    box = $('nearby'),
    was = document.activeElement?.dataset?.dog;
  if (key !== listed) {
    listed = key;
    box.replaceChildren(...s.nearby.map(row));
    if (!s.nearby.length) {
      const p = document.createElement('p');
      p.textContent = !s.on
        ? 'Switch him on to see who is around.'
        : s.open
          ? 'No other dog around. Open the app on your phone or PC, on the same WiFi.'
          : 'Open the door to see who is around.';
      box.append(p);
    }
  }
  for (const [i, d] of s.nearby.entries()) {
    const r = box.children[i],
      b = r.querySelector('button'),
      a = asked.get(d.home);
    if (a && (a.here === d.here || performance.now() > a.until)) asked.delete(d.home);
    r.querySelector('small').textContent = asked.has(d.home)
      ? 'On his way'
      : d.here
        ? 'Here now'
        : d.on
          ? big(ON[d.on])
          : 'On another screen';
    b.textContent = d.here ? 'Send him home' : 'Bring him here';
    b.disabled = !s.on || (!s.open && !d.here);
    r.classList.toggle('shut', b.disabled);
  }
  if (was && !box.contains(document.activeElement)) box.querySelector(`[data-dog="${was}"]`)?.focus();
}
const first = () => {
  if (!s.on) return document.querySelector('#home .on');
  const near = $('nearby').querySelector('button:enabled');
  return !s.open
    ? $('door')
    : s.hasDog && !s.home
      ? $('call')
      : !$('see').hidden
        ? $('see')
        : (near ?? (s.hasDog ? $('change') : $('make')));
};

function draw(there) {
  const here = s.on ? s.nearby.filter((d) => d.here) : [],
    names = here.map(nameOf),
    out = s.hasDog && !s.home && s.on;
  if (s.on) around = s.nearby;
  else s.nearby = around.map((d) => ({ ...d, here: false, on: d.here ? null : d.on })); // off: who was around, faded
  $('title').textContent = s.hasDog
    ? s.name || 'Your dog'
    : here.length
      ? `${and(names)} ${here.length > 1 ? 'are' : 'is'} visiting`
      : 'No dog here yet';
  $('where').textContent = !s.on
    ? s.silent
      ? `${s.hasDog ? 'He' : 'Everything'} is off. Nothing goes over the WiFi.`
      : 'He goes home first, then he is off.'
    : !s.canWalk
      ? 'He can’t come out yet. The TV has to allow him first.'
      : !s.hasDog
        ? here.length
          ? 'Make a dog for this TV too, if you like.'
          : 'Bring one in, or make one for this TV.'
        : s.update?.bring && !out
          ? `He brought version ${plain(s.update.version)}`
          : out
            ? `He is ${ON[s.on] ?? 'on another screen'}. He comes back when he feels like it, or when you call him.`
            : !s.open
              ? 'He waits in here until you open the door'
              : `He is here on your TV${names.length ? ', with ' + and(names) : ''}`;
  const news = !!s.update?.bring && !out;
  $('see').hidden = !news;
  $('see').textContent = 'See the update';
  $('call').hidden = !out;
  $('change').hidden = !s.hasDog || out || news;
  $('make').hidden = s.hasDog || news;
  $('door').classList.toggle('open', s.open);
  $('door').querySelector('b').textContent = `The door is ${s.open ? 'open' : 'closed'}`;
  $('door').querySelector('small').textContent = s.open
    ? 'Dogs come and go. Press to close it.'
    : 'Nobody walks over your TV. Press to open it.';
  power();
  $('door').disabled = !s.on;
  stage(here, there);
  list();
  const now = document.activeElement;
  if (now === document.body || now.disabled || now.hidden) first().focus({ preventScroll: true });
}
pc.home = (news, arrived) => {
  s = { nearby: [], ...news };
  if (arrived) listed = '';
  draw(arrived);
  if (arrived) first().focus({ preventScroll: true });
  return [];
};

$('door').onclick = () => {
  s.open = !s.open;
  pc.change({ open: s.open });
  draw();
  const own = s.hasDog ? unpack(s.look).kind : 'D',
    tall = own === 'D' ? 245 : 130;
  const step = showDoor($('doors'), {
    open: s.open,
    sides: ['left', 'right'],
    tall,
    floor: 440,
    width: 960,
    dark: false,
  });
  requestAnimationFrame(function go(now) {
    if (step(now)) requestAnimationFrame(go);
  });
};
