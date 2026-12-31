// Draws one dog into an SVG: shadow, light edge, the dog, his collar and pendant, motion lines and what he carries.
import { METALS, PENDANTS, TOYS, recolour, unpack } from '../art/dogs/looks.js';
import { motionLines } from './lines.js';

const NS = 'http://www.w3.org/2000/svg';
export const el = (name, attrs = {}, ...kids) => {
  const e = document.createElementNS(NS, name);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  e.append(...kids);
  return e;
};
/** Only writes what changed: he is redrawn many times a second. */
const set = (e, k, v) => {
  if (e['_' + k] !== v) {
    e['_' + k] = v;
    e.setAttribute(k, v);
  }
};
/** The numbers of a drawing as points. */
const points = (d) => {
  const n = d.match(/-?[\d.]+/g).map(Number),
    out = [];
  for (let i = 0; i + 1 < n.length; i += 2) out.push([n[i], n[i + 1]]);
  return out;
};
const INK = '#2B2624',
  LIGHT = '#F3E9DA',
  FLOOR = 655;
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/** Where a toy sits in his mouth, in the numbers of his own drawing. */
export function mouth(parts) {
  const find = (n) => parts.find((p) => p[0] === n);
  const box = (d) => {
    const p = points(d),
      x = p.map((q) => q[0]),
      y = p.map((q) => q[1]);
    return [Math.min(...x), Math.max(...x), Math.max(...y)];
  };
  const muzzle = find('muzzle');
  if (muzzle) {
    const b = box(muzzle[2]);
    return [b[1] - 24, b[2] + 6];
  }
  const nose = box(find('nose')[2]);
  return [nose[1] - 26, nose[2] + 48];
}
/** A small dog gets a smaller ball. */
export const toyScale = (dog) => (dog === 'S' ? 0.6 : 1);
export function toyPicture(kind) {
  const t = TOYS[kind],
    g = el('g');
  for (const [colour, d] of t.shapes)
    g.append(
      colour === 'line'
        ? el('path', { d, fill: 'none', stroke: t.line[0], 'stroke-width': t.line[1], 'stroke-linecap': 'round' })
        : el('path', { d, fill: colour }),
    );
  g.setAttribute('transform', `translate(${-t.width / 2} ${-t.height / 2})`);
  return el('g', {}, g);
}
export function pendantPicture(look, letterFill = '#3A2A12') {
  const [, ring, shape, y, size] = PENDANTS[look.pendant];
  const letter = el('text', {
    x: 60,
    y: y + size * 0.363,
    'font-size': size,
    'font-weight': 700,
    'text-anchor': 'middle',
    fill: letterFill,
  });
  letter.textContent = look.letter ?? '';
  return el(
    'g',
    {},
    el('circle', { cx: 60, cy: ring, r: 10, fill: 'none', stroke: '#8A8178', 'stroke-width': 5 }),
    el('path', { d: shape, fill: METALS[look.metal][1] }),
    letter,
  );
}

export class View {
  constructor(parent, look) {
    this.shadow = el('ellipse', { cy: FLOOR, ry: 15, fill: '#000' });
    this.edge = el('path', {
      fill: LIGHT,
      stroke: LIGHT,
      'stroke-width': 11,
      'stroke-linejoin': 'round',
      opacity: 0.8,
    });
    this.shapes = el('g');
    this.lines = el('g', { fill: 'none', 'stroke-width': 9, 'stroke-linecap': 'round' });
    this.bark = el('g');
    this.carried = el('g');
    this.body = el('g', {}, this.edge, this.shapes, this.carried, this.lines);
    this.g = el('g', {}, this.body, this.bark);
    this.all = el('g', { class: 'dog' }, this.shadow, this.g);
    this.pendant = el('g');
    this.lit = false;
    parent.append(this.all);
    this.dress(typeof look === 'string' ? unpack(look) : look);
  }
  dress(look) {
    this.look = look;
    this.key = null;
    this.change = recolour(look);
    this.swing = 0;
    this.pendant.replaceChildren(pendantPicture(look));
  }
  light(on) {
    this.lit = on;
  }
  draw(v, toy = null) {
    const names = v.parts.map((p) => p[0]).join();
    if (names !== this.key) {
      this.key = names;
      this.paths = v.parts.map(([n]) => el('path', { 'data-n': n }));
      this.faces = [];
      const rows = [];
      let face = null; // pieces that only move along, like his face, go together in one group
      v.parts.forEach((p, i) => {
        if (!p[3]) {
          face = null;
          rows.push(this.paths[i]);
          return;
        }
        if (!face || v.parts[i - 1][4] !== p[4]) {
          rows.push((face = el('g')));
          this.faces.push([face, i]);
        }
        face.append(this.paths[i]);
      });
      this.shapes.replaceChildren(...rows);
      this.paths[v.parts.findIndex((p) => p[0] === 'collar words')].parentNode.after(this.pendant);
    }
    let whole = '';
    for (const [g, i] of this.faces) set(g, 'transform', v.parts[i][4]);
    v.parts.forEach(([n, c, d, own], i) => {
      const p = this.paths[i];
      set(p, 'd', own ?? d);
      set(p, 'fill', this.lit && / line /.test(n) ? LIGHT : (this.change[c] ?? c));
      if (this.lit && d && !/ line |edge|door|board|collar /.test(n)) whole += d + ' ';
    });
    set(this.edge, 'd', whole);
    this.hang(v);
    this.write(v);
    const [cx, w, strong] = v.shadow;
    set(this.shadow, 'ry', 15 * v.scale);
    set(this.shadow, 'cx', (v.x + (cx - v.middle) * v.turn * v.scale).toFixed(1));
    set(this.shadow, 'rx', ((w / 2) * v.scale * Math.max(0.45, Math.abs(v.turn))).toFixed(1));
    set(this.shadow, 'opacity', (0.2 * strong).toFixed(3));
    set(
      this.g,
      'transform',
      `translate(${v.x.toFixed(1)} ${(FLOOR * (1 - v.scale) - v.lift).toFixed(1)}) scale(${v.scale})`,
    );
    set(
      this.body,
      'transform',
      `scale(${v.turn.toFixed(3)} 1) translate(${-v.middle} ${((v.flip / 2) * (1 - v.roll)).toFixed(1)}) scale(1 ${v.roll.toFixed(3)})`,
    );
    const lines = motionLines(v.kind, v.act, v.t);
    while (this.lines.childNodes.length < lines.length) this.lines.append(el('path'));
    set(this.lines, 'stroke', this.lit ? LIGHT : INK);
    this.lines.childNodes.forEach((p, i) => {
      const l = lines[i];
      set(p, 'opacity', l ? l[1].toFixed(2) : 0);
      if (l) {
        set(p, 'd', l[0]);
        set(p, 'transform', `translate(${l[2].toFixed(1)} 0)`);
      }
    });
    this.carry(v, toy);
    this.say(v);
  }
  hang(v) {
    const hangs = !v.asleep && !v.behind;
    set(this.pendant, 'display', hangs ? 'inline' : 'none');
    if (!hangs) return;
    const q = points(v.parts.find((p) => p[0] === 'collar')[2]),
      [x, y] = mid(q[3], q[6]),
      ring = PENDANTS[this.look.pendant][1],
      k = v.kind === 'D' ? 0.45 : 0.36,
      face = v.turn < 0 ? -1 : 1;
    const pull = Math.max(-28, Math.min(28, ((this.was ?? x) - x) * 3));
    this.was = x;
    this.swing += (pull - this.swing) * 0.12;
    set(
      this.pendant,
      'transform',
      `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${this.swing.toFixed(1)}) scale(${k * face} ${k * Math.sign(v.roll)}) translate(-60 ${-ring})`,
    );
  }
  /** The word on the board he brings. */
  write(v) {
    const board = v.parts.find((p) => p[0] === 'board');
    if (!board) {
      this.sign?.remove();
      this.sign = null;
      return;
    }
    if (!this.sign) {
      this.sign = el('text', {
        'font-family': 'Zilla Slab, serif',
        'font-weight': 700,
        'text-anchor': 'middle',
        fill: '#1A1A1A',
      });
      this.sign.textContent = 'New';
      this.carried.after(this.sign);
    }
    const p = points(board[2]),
      x = p.map((q) => q[0]),
      y = p.map((q) => q[1]),
      wide = Math.max(...x) - Math.min(...x);
    set(this.sign, 'font-size', (wide * 0.4).toFixed(0));
    set(
      this.sign,
      'transform',
      `translate(${((Math.max(...x) + Math.min(...x)) / 2).toFixed(1)} ${((Math.max(...y) + Math.min(...y)) / 2 + wide * 0.13).toFixed(1)}) scale(${v.turn < 0 ? -1 : 1} 1)`,
    );
  }
  carry(v, toy) {
    if (v.behind) toy = null;
    if (toy !== this.toy) {
      this.toy = toy;
      this.carried.replaceChildren(...(toy ? [toyPicture(toy)] : []));
    }
    if (toy) {
      const [x, y] = mouth(v.parts);
      set(this.carried, 'transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${toyScale(v.kind) / v.scale})`);
    }
  }
  say(v) {
    const w = v.words || [],
      dir = v.turn < 0 ? -1 : 1,
      key = w.map((q) => q[0]).join() + '/' + dir + this.lit;
    if (key === this.said) return;
    this.said = key;
    this.bark.replaceChildren(
      ...w.map(([s, x, y, a]) => {
        const X = (x - v.middle) * dir,
          t = el('text', {
            x: X,
            y,
            transform: `rotate(${a * dir} ${X} ${y})`,
            'font-size': v.kind === 'D' ? 62 : 38,
            'font-weight': 800,
            fill: this.lit ? LIGHT : INK,
            'text-anchor': dir > 0 ? 'start' : 'end',
          });
        t.textContent = s;
        return t;
      }),
    );
  }
  remove() {
    this.all.remove();
  }
}
