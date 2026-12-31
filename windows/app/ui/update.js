// The update, told by your own dog: he brings the news, walks along while it downloads, and is happy when it is done.
import { Dog } from '/dog/movement.js';
import { View, el } from '/dog/view.js';

const $ = (id) => document.getElementById(id),
  FLOOR = 655,
  LONG = 780;
/** 1.1.0 is 1.1 */
export const plain = (v) => String(v ?? '').replace(/\.0$/, '');
const mb = (n) => (n < 10e6 ? (n / 1e6).toFixed(1) : Math.round(n / 1e6));
let shown = '',
  scene = null;

function words(s) {
  const u = s.update,
    dog = s.hasDog ? s.name || 'Your dog' : '',
    v = plain(u.version),
    now = plain(s.version),
    pc = !globalThis.pc.asks,
    tv = !!globalThis.pc.wide;
  return {
    news: {
      title: dog ? `${dog} has news` : 'There is news',
      first: `Version ${v} is ready. You have ${now}.`,
      notes: u.notes,
      act: 'board',
      main: [`Update, ${mb(u.size)} MB`, 'get'],
      quiet: ['Not now', 'later'],
    },
    loading: {
      title: dog ? 'He is fetching it' : 'Fetching it',
      first: `${mb(u.got)} of ${mb(u.size)} MB`,
      text: tv ? '' : pc ? 'You can keep working. He tells you when it is here.' : 'You can keep using your phone.',
      act: 'bar',
      quiet: ['Stop', 'stop'],
    },
    ready: pc
      ? {
          title: 'It is here',
          first: `${dog ? 'He goes out for a few seconds and comes back as' : 'The app closes for a few seconds and comes back as'} version ${v}.`,
          act: 'board',
          main: ['Restart now', 'install'],
          quiet: ['Later', 'later'],
        }
      : {
          title: tv ? 'Your TV asks once more' : 'Android asks you once more',
          first:
            'This is normal. Press Update and he is back in a few seconds. The first time, Android also asks whether this app may install updates. Allow it once.',
          act: 'ask',
          main: ['Install it', 'install'],
          quiet: ['Later', 'later'],
        },
    done: {
      title: 'All done',
      first: `You have version ${v}. Same dog, same look, same door.`,
      act: 'happy',
      main: ['Good boy', 'seen'],
    },
    stopped: {
      title: 'The download stopped',
      first: `${dog ? 'He' : 'This app'} still has version ${now}, and everything works as before.`,
      text: tv ? 'Try again later, he will bring it back.' : '',
      act: 'sad',
      main: ['Try again', 'get'],
      quiet: tv ? ['Later', 'later'] : ['Open the download page', 'page'],
    },
  }[u.at];
}

function question() {
  const box = document.createElement('div'),
    add = (tag, text, cls = '') => {
      const n = document.createElement(tag);
      n.textContent = text;
      n.className = cls;
      box.append(n);
    };
  box.className = 'asks';
  add('b', 'In the TV now');
  add('p', 'Do you want to update this app?');
  add('span', 'Cancel');
  add('span', 'Update', 'yes');
  const tag = document.createElement('b');
  tag.className = 'tag-note';
  tag.textContent = 'What Android shows';
  return [tag, box];
}
/** With a bar he walks on it, half as big. */
function drawn(act, look) {
  const bar = act === 'bar',
    k = bar ? 0.5 : 1,
    svg = el('svg', { viewBox: '-505 -260 1000 1256', 'aria-hidden': 'true' }),
    g = el('g', { transform: `translate(0 ${FLOOR * (1 - k)}) scale(${k})` });
  const line = (w, fill) => el('rect', { x: -LONG / 2, y: FLOOR, width: w, height: 24, rx: 12, fill }),
    full = line(LONG, '#BFB5A9'),
    part = line(24, '#B3242B');
  if (bar) svg.append(full, part);
  svg.append(g);
  const d = new Dog(look.kind, bar ? -LONG / 2 / k : 0),
    view = new View(g, look);
  d.do(bar ? 'stand' : act, 0.01);
  return {
    svg,
    d,
    view,
    move: (share) => {
      if (!bar) return;
      part.setAttribute('width', Math.max(24, LONG * share));
      const x = (LONG / k) * (share - 0.5);
      if (x > d.x + 60) d.go(x);
      else if (d.there) d.do('stand');
    },
  };
}

/** Fills the page with what is going on now. look: your dog. Returns the dog that moves on it, if there is one. */
export function showUpdate(s, look, arrived) {
  const w = words(s);
  if (!w) return [];
  const key = JSON.stringify([s.update.at, look]),
    fresh = arrived || key !== shown,
    stage = document.querySelector('#update .stage');
  shown = key;
  $('uTitle').textContent = w.title;
  $('uFirst').textContent = w.first;
  $('uText').textContent = w.text ?? '';
  $('uText').hidden = !w.text;
  if (fresh) {
    $('uNotes').hidden = !w.notes?.length;
    $('uNotes')
      .querySelector('ul')
      .replaceChildren(
        ...(w.notes ?? []).map((n) => {
          const li = document.createElement('li');
          li.textContent = n;
          return li;
        }),
      );
    for (const [id, b] of [
      ['uMain', w.main],
      ['uQuiet', w.quiet],
    ]) {
      $(id).hidden = !b;
      if (b) {
        $(id).textContent = b[0];
        $(id).onclick = () => pc.update(b[1]);
      }
    }
    scene = w.act === 'ask' ? null : drawn(w.act, look);
    stage.replaceChildren(...(scene ? [scene.svg] : question()));
    stage.classList.toggle('bare', ['bar', 'ask'].includes(w.act));
    if (!pc.asks || pc.wide) (w.main ? $('uMain') : $('uQuiet')).focus({ preventScroll: true });
  }
  if (s.update.at === 'loading') scene?.move(s.update.got / s.update.size);
  return scene ? [scene] : [];
}
