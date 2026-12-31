// The first time with him: one hint at a time on the real screen, each stays until you have done it once.
import { el } from '/dog/view.js';
const HINTS = [
  ['Click him', 'He looks at you'],
  ['Rub his back with the mouse', 'Back and forth, button or not'],
  ['Hold the button and pull up', 'You pick him up'],
  ['Double-click him', 'His toys pop out'],
  ['Drag a toy and let go', 'He runs after it'],
  ['Right-click him', 'Open the app, or switch him off'],
];
const END = ['That is everything', 'These hints will not come back'],
  ALL = 63,
  INK = '#1A1A1A',
  RED = '#B3242B',
  LEFT = '#CFC7BD',
  BLUE = '#2F6DB5',
  PALE = '#9CC6F5';
const ease = (v) => {
    v = Math.max(0, Math.min(1, v));
    return v * v * (3 - 2 * v);
  },
  mix = (a, b, k) => a + (b - a) * k;
const text = (s, y, size, weight, fill) => {
  const t = el('text', { x: 0, y, 'font-size': size, 'font-weight': weight, 'text-anchor': 'middle', fill });
  t.textContent = s;
  return t;
};

export class Hints {
  constructor(svg) {
    this.done = ALL;
    this.pill = el('g', { class: 'hint' });
    this.trail = el('path', {
      fill: 'none',
      'stroke-width': 5,
      'stroke-linecap': 'round',
      'stroke-dasharray': '0.1 11',
    });
    this.ring = el('circle', { fill: 'none', stroke: BLUE, 'stroke-width': 4 });
    this.ring2 = this.ring.cloneNode();
    this.menu = el(
      'g',
      {},
      el('rect', { x: -164, y: -104, width: 160, height: 100, rx: 8, fill: '#fff', stroke: '#D5CEC5' }),
      ...['Open the app', 'Switch him off', 'Quit'].map((s, i) => {
        const t = el('text', { x: -150, y: -78 + i * 29, 'font-size': 14, fill: INK });
        t.textContent = s;
        return t;
      }),
    );
    this.arrow = el('path', {
      d: 'M0 0V29L7 23L11.500 33.500L17 31L12.500 21H21.500Z',
      fill: '#fff',
      stroke: INK,
      'stroke-width': 2.5,
      'stroke-linejoin': 'round',
    });
    this.demo = el('g', {}, this.trail, this.ring, this.ring2, this.menu, this.arrow);
    this.all = el('g', { display: 'none' }, this.demo, this.pill);
    svg.append(this.all);
  }
  /** Which hints you have done, as the app remembers it. */
  learned(done) {
    if (done === ALL && this.done !== ALL && this.shown) this.until = performance.now() + 4500;
    this.done = done;
  }
  get now() {
    return this.done === ALL
      ? performance.now() < (this.until ?? 0)
        ? 6
        : -1
      : [0, 1, 2, 3, 4, 5].find((i) => !((this.done >> i) & 1));
  }
  card(i, sub) {
    const key = i + sub + this.done;
    if (key === this.key) return;
    this.key = key;
    const [title, small] = i === 6 ? END : HINTS[i],
      a = text(title, 33, 22, 600, INK),
      b = text(sub || small, 58, 15, 400, '#4A4A4A');
    this.pill.replaceChildren(a, b);
    const w = Math.max(a.getComputedTextLength(), b.getComputedTextLength(), 100) + 48;
    this.pill.prepend(el('rect', { x: -w / 2, y: 0, width: w, height: 94, rx: 18, fill: '#fff' }));
    for (let q = 0; q < 6; q++)
      this.pill.append(
        el('circle', {
          cx: (q - 2.5) * 16,
          cy: 77,
          r: 4.5,
          fill: i === 6 || (this.done >> q) & 1 ? INK : q === i ? RED : LEFT,
        }),
      );
    this.began = performance.now();
  }
  /** him: { x, y, size } in pixels, the middle of his body. toy: where a toy hangs, or null. busy: you are doing something, so only the words stay. Returns true while something moves. */
  draw(now, width, him, toy, busy) {
    const i = this.now,
      show = i >= 0 && !!him;
    if (show !== this.shown) {
      this.shown = show;
      this.all.setAttribute('display', show ? 'inline' : 'none');
    }
    if (!show) return false;
    const drag = i === 4 && !toy; // the toys went away again
    this.card(i, drag ? 'Double-click him for his toys' : '');
    this.pill.setAttribute('transform', `translate(${width / 2} 22)`);
    const LONG = 2.8,
      turn = Math.floor((now - this.began) / 1000 / LONG),
      t = ((now - this.began) / 1000) % LONG,
      on = i < 6 && !busy && turn % 6 < 3; // shown three times, then a rest
    this.demo.setAttribute('display', on ? 'inline' : 'none');
    if (!on) return i === 6;
    const { x, y, size } = him,
      act = drag ? 3 : i,
      fade = Math.min(ease(t / 0.25), 1 - ease((t - LONG + 0.3) / 0.3));
    this.demo.setAttribute('opacity', fade.toFixed(3));
    let at = [mix(x + size * 0.5, x, ease(t / 0.8)), mix(y - size * 0.15, y, ease(t / 0.8))],
      path = '',
      rings = [];
    if (act === 0 || act === 5) rings = [t - 0.95];
    if (act === 3) rings = [t - 0.95, t - 1.25];
    if (act === 1) {
      const a = size * 0.34,
        b = size * 0.09,
        top = y - size * 0.1;
      path = `M${x - a} ${top}A${a} ${b} 0 1 1 ${x + a} ${top}A${a} ${b} 0 1 1 ${x - a} ${top}`;
      at = [x + Math.sin(t * 5) * a, top + Math.cos(t * 5) * b];
    }
    if (act === 2) {
      const k = ease((t - 1.1) / 1);
      path = `M${x} ${y}V${y - size * 0.55}`;
      rings = [t - 0.6];
      at = [mix(x + size * 0.5, x, ease(t / 0.5)), y - size * 0.55 * k];
    }
    if (act === 4) {
      const s = toy.x < width / 2 ? 1 : -1,
        far = Math.min(width * 0.3, size * 1.3) * s,
        up = size * 0.3,
        k = ease((t - 0.5) / 1.2);
      path = `M${toy.x} ${toy.y}q${far / 2} ${-up} ${far} 0`;
      at = [toy.x + far * k, toy.y - up * 2 * k * (1 - k)];
    }
    this.trail.setAttribute('d', path);
    this.trail.setAttribute('stroke', act === 1 ? PALE : BLUE);
    [this.ring, this.ring2].forEach((c, q) => {
      const k = (rings[q] ?? -1) / 0.55,
        yes = k > 0 && k < 1;
      c.setAttribute('opacity', yes ? 1 - k : 0);
      if (yes) {
        c.setAttribute('r', 8 + 26 * k);
        c.setAttribute('cx', x);
        c.setAttribute('cy', y);
      }
    });
    this.menu.setAttribute('opacity', act === 5 ? ease((t - 1.2) / 0.2) : 0);
    this.menu.setAttribute('transform', `translate(${x} ${y})`);
    for (const c of [this.ring, this.ring2]) c.setAttribute('stroke', him.dark ? PALE : BLUE);
    this.arrow.setAttribute('transform', `translate(${at[0].toFixed(1)} ${at[1].toFixed(1)})`);
    return true;
  }
}
