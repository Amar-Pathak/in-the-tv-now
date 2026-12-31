// Copyright (c) 2026 Amar Pathak. All rights reserved. See art/LICENSE.md.
// The collar and the eyes, shared by both dogs.
import { LEATHERS } from './looks.js';
const [, LEATHER, INK, THREAD] = LEATHERS[0]; // drawn in red, looks.js has the other leathers
// He is redrawn many times a second, also on slow TVs, and most of that work is numbers and text. So numbers become text by hand, and a drawing is only read once.
const text = (n) => {
  const r = Math.round(n * 10),
    a = r < 0 ? -r : r,
    whole = Math.floor(a / 10),
    rest = a - whole * 10;
  return (r < 0 ? '-' : '') + whole + (rest ? '.' + rest : '');
};
/** A point as text, one digit behind the dot. */
export const at = (p) => text(p[0]) + ' ' + text(p[1]);
const read = new Map();
/** Every point of a drawing, moved by fn. */
export function move(d, fn) {
  let t = read.get(d);
  if (!t) {
    t = { words: [], points: [] };
    let end = 0;
    for (const m of d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)) {
      t.words.push(d.slice(end, m.index));
      t.points.push([+m[1], +m[2]]);
      end = m.index + m[0].length;
    }
    t.words.push(d.slice(end));
    if (read.size > 500) read.clear();
    read.set(d, t);
  }
  let out = '';
  for (let i = 0; i < t.points.length; i++) out += t.words[i] + at(fn(t.points[i]));
  return out + t.words[t.points.length];
}
const eyes = new WeakMap(),
  self = (p) => p;
/** An eye only changes when it opens or shuts, so it is worked out once for each step, and then only moved along with the head. Without on you get it in the head's own numbers. */
const kept = (make) => (place, open, on, c, lashes) => {
  let all = eyes.get(c);
  if (!all) eyes.set(c, (all = new Map()));
  const step = Math.round(open * 50) / 50,
    key = step + (lashes ? 'l' : '') + place;
  let one = all.get(key);
  if (!one) all.set(key, (one = make(place, step, self, c, lashes)));
  return on ? one.map(([n, colour, d]) => [n, colour, move(d, on)]) : one;
};
const P = (p) => p[0].toFixed(2) + ' ' + p[1].toFixed(2),
  add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
export const flat = (d) => {
  const out = [];
  let at = [0, 0];
  for (const [, c, s] of d.matchAll(/([MLC])([^MLCZ]*)/g)) {
    const n = s.trim().split(/[ ,]+/).map(Number);
    if (c !== 'C') for (let i = 0; i < n.length; i += 2) out.push((at = [n[i], n[i + 1]]));
    else
      for (let i = 0; i < n.length; i += 6) {
        const [a, b, e, g, x, y] = n.slice(i, i + 6);
        for (let k = 1; k <= 8; k++) {
          const t = k / 8,
            u = 1 - t;
          out.push([
            u * u * u * at[0] + 3 * u * u * t * a + 3 * u * t * t * e + t * t * t * x,
            u * u * u * at[1] + 3 * u * u * t * b + 3 * u * t * t * g + t * t * t * y,
          ]);
        }
        at = [x, y];
      }
  }
  return out;
};
export const inside = (p, q) => {
  let r = false;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++)
    if (
      q[i][1] > p[1] !== q[j][1] > p[1] &&
      p[0] < ((q[j][0] - q[i][0]) * (p[1] - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]
    )
      r = !r;
  return r;
};
// designed by amar pathak, drawn letter by letter. 1103 long, the letters stand on 0. It is part of my artwork and stays on every collar
const SIGNATURE =
  'M56 -10L56 0L37 0L37 -8L31 -2Q27 1 21 1L21 1Q12 1 7 -5Q2 -11 2 -22L2 -22Q2 -32 7 -39Q12 -46 22 -46L31 -44L37 -38L37 -59L28 -59L28 -69L50 -69L50 -10ZM37 -23L34 -33Q31 -36 26 -36L19 -33Q16 -29 16 -22L16 -22Q16 -16 19 -13Q22 -9 26 -9L26 -9Q31 -9 34 -13ZM93 -16L103 -14Q103 -8 97 -4Q92 1 82 1L82 1Q72 1 66 -5Q59 -10 59 -22L59 -22Q59 -32 65 -39Q71 -46 82 -46L82 -46Q91 -46 97 -41Q103 -35 103 -26L102 -20L73 -20Q74 -9 83 -9L83 -9Q88 -9 90 -12L93 -16ZM73 -27L90 -27L88 -34Q86 -37 82 -37L82 -37Q78 -37 76 -34Q73 -32 73 -27ZM149 -14L149 -14Q149 -6 143 -3Q137 1 127 1L118 0L108 -3L110 -16L120 -15L120 -9L127 -8L133 -10L136 -13Q136 -16 132 -17L113 -22Q109 -25 109 -32L109 -32Q109 -40 115 -43L128 -46Q137 -46 145 -42L146 -30L136 -29L136 -36L129 -37L124 -36L123 -32Q123 -29 126 -29L136 -27L145 -23Q149 -20 149 -14ZM173 -53L160 -53L160 -66L173 -66ZM179 -10L179 0L154 0L154 -10L160 -10L160 -35L154 -35L154 -45L173 -45L173 -10ZM237 -45L237 -35L231 -35L231 -2Q231 9 225 15Q218 22 206 22L192 19Q186 17 183 9L193 3Q198 12 206 12L206 12Q211 12 214 8Q218 5 218 -2L218 -8L212 -2L203 0Q195 0 189 -5Q183 -11 183 -22L183 -22Q183 -32 189 -39Q194 -46 204 -46L212 -44L218 -38L218 -45ZM218 -23L215 -33L208 -36Q203 -36 200 -33L198 -22L200 -13L207 -10Q212 -10 215 -14ZM296 -10L296 0L271 0L271 -10L277 -10L277 -25L275 -34L269 -36L262 -33L260 -26L260 -10L266 -10L266 0L241 0L241 -10L247 -10L247 -35L240 -35L240 -45L260 -45L260 -38Q264 -46 274 -46L274 -46Q281 -46 285 -42Q290 -38 290 -30L290 -10ZM333 -16L344 -14Q343 -8 338 -4Q332 1 323 1L323 1Q312 1 306 -5Q299 -10 299 -22L299 -22Q299 -32 305 -39Q311 -46 322 -46L322 -46Q331 -46 337 -41Q343 -35 343 -26L342 -20L313 -20Q314 -9 323 -9L323 -9Q329 -9 330 -12L333 -16ZM313 -27L330 -27L328 -34Q327 -37 322 -37L322 -37Q318 -37 316 -34L313 -27ZM401 -10L401 0L382 0L382 -8L377 -2Q373 1 367 1L367 1Q358 1 353 -5Q348 -11 348 -22L348 -22Q348 -32 353 -39Q358 -46 368 -46L377 -44L382 -38L382 -59L373 -59L373 -69L395 -69L395 -10ZM382 -23L379 -33L372 -36L364 -33Q361 -29 361 -22L361 -22Q361 -16 364 -13Q367 -9 371 -9L371 -9Q376 -9 379 -13ZM474 -24L474 -24Q474 -14 469 -6Q464 1 454 1L454 1Q443 1 439 -7L438 0L425 0L427 -14L427 -59L421 -59L421 -69L440 -69L440 -36L445 -43Q449 -46 455 -46L455 -46Q463 -46 469 -40Q474 -34 474 -24ZM461 -22L461 -22Q461 -29 458 -32Q455 -36 451 -36L451 -36Q445 -36 443 -32L440 -23L442 -13Q445 -9 450 -9L450 -9Q455 -9 458 -12Q461 -16 461 -22ZM527 -45L527 -35L523 -35L504 11L510 11L510 21L485 21L485 11L492 11L496 1L480 -35L475 -35L475 -45L498 -45L498 -35L494 -35L503 -15L510 -35L506 -35L506 -45ZM549 -30L551 -42L561 -45L570 -46Q577 -46 583 -42Q588 -38 588 -31L588 -11Q588 -8 591 -8L593 -8L593 -1L585 1Q576 1 575 -8L570 -2L561 1L551 -2Q547 -5 547 -12L547 -12Q547 -20 553 -23L568 -26L575 -25L574 -33Q573 -37 568 -37L564 -37L561 -35L559 -29ZM575 -18L575 -19L569 -20L563 -18Q560 -17 560 -13L561 -10L565 -8L572 -11Q575 -13 575 -18ZM681 -10L681 0L662 0L662 -25L660 -34L654 -36Q650 -36 648 -33L646 -25L646 -10L652 -10L652 0L633 0L633 -25L631 -34L625 -36Q620 -36 618 -33L616 -25L616 -10L625 -10L625 0L597 0L597 -10L603 -10L603 -35L598 -35L598 -45L616 -45L616 -38Q621 -46 630 -46L639 -44L645 -36Q649 -46 659 -46L659 -46Q666 -46 670 -42Q675 -38 675 -30L675 -10ZM687 -30L689 -42L699 -45L708 -46Q716 -46 721 -42Q726 -38 726 -31L726 -11Q726 -8 729 -8L731 -8L731 -1L723 1Q714 1 713 -8L708 -2L699 1L689 -2Q685 -5 685 -12L685 -12Q685 -20 691 -23L706 -26L713 -25L712 -33Q711 -37 706 -37L702 -37L699 -35L697 -29ZM713 -18L713 -19L707 -20L701 -18Q698 -17 698 -13L699 -10L703 -8L710 -11Q713 -13 713 -18ZM764 -46L773 -43L775 -27L765 -26L764 -34L760 -35L756 -33L755 -28L755 -10L763 -10L763 0L736 0L736 -10L742 -10L742 -35L735 -35L735 -45L754 -45L754 -36L757 -43ZM849 -24L849 -24Q849 -14 844 -6Q838 1 828 1L828 1Q819 1 814 -6L814 11L822 11L822 21L795 21L795 11L801 11L801 -35L795 -35L795 -45L814 -45L814 -36L820 -43Q823 -46 830 -46L830 -46Q838 -46 843 -40Q849 -34 849 -24ZM835 -22L835 -22Q835 -29 832 -32Q830 -36 825 -36L825 -36Q820 -36 817 -32L814 -21L817 -12Q820 -9 825 -9L825 -9Q830 -9 832 -12Q835 -16 835 -22ZM856 -30L858 -42L868 -45L877 -46Q884 -46 890 -42Q895 -38 895 -31L895 -11Q895 -8 898 -8L900 -8L900 -1L892 1Q883 1 882 -8L877 -2L868 1L858 -2Q854 -5 854 -12L854 -12Q854 -20 860 -23L875 -26L882 -25L881 -33Q880 -37 875 -37L871 -37L868 -35L866 -29ZM882 -18L882 -19L876 -20L870 -18Q867 -17 867 -13L868 -10L872 -8L879 -11Q882 -13 882 -18ZM933 -17L942 -14Q941 -6 937 -3Q932 1 925 1L925 1Q918 1 913 -3Q909 -6 909 -13L909 -36L902 -36L902 -45L909 -45L909 -59L922 -59L922 -45L938 -45L938 -36L922 -36L922 -16Q922 -10 927 -10L930 -11L933 -17ZM998 -10L998 0L973 0L973 -10L979 -10L979 -25L977 -34L971 -36Q967 -36 965 -33Q962 -31 962 -26L962 -10L968 -10L968 0L943 0L943 -10L949 -10L949 -59L943 -59L943 -69L962 -69L962 -38Q966 -46 976 -46L976 -46Q983 -46 988 -42Q992 -38 992 -30L992 -10ZM1004 -30L1006 -42L1016 -45L1026 -46Q1033 -46 1038 -42Q1044 -38 1044 -31L1044 -11Q1044 -8 1047 -8L1049 -8L1049 -1L1041 1Q1032 1 1031 -8L1025 -2Q1022 1 1016 1L1007 -2Q1002 -5 1002 -12L1002 -12Q1002 -20 1009 -23L1023 -26L1031 -25L1030 -33Q1029 -37 1023 -37L1020 -37L1016 -35L1015 -29ZM1031 -18L1031 -19L1024 -20L1018 -18L1016 -13L1017 -10L1021 -8L1027 -11Q1030 -13 1031 -18ZM1104 -10L1104 0L1081 0L1081 -10L1085 -10L1077 -19L1071 -19L1071 -10L1075 -10L1075 0L1052 0L1052 -10L1058 -10L1058 -59L1051 -59L1051 -69L1071 -69L1071 -28L1078 -28L1085 -35L1079 -35L1079 -45L1102 -45L1102 -35L1097 -35L1087 -24L1100 -10Z';
/** A leather collar: the strap with darker edges, a soft shine, stitches, and my words burnt into it. d: the strap, signed: 1 read to the right, -1 when he is drawn mirrored, 0 seen from behind. live: on screen, where the finished leather only moves along with him. */
export function leather(d, signed = 0, live = false) {
  const q = d.match(/-?[\d.]+ -?[\d.]+/g).map((p) => p.split(' ').map(Number)),
    [x, y] = q[0],
    bent = q.map((p) => [Math.round((p[0] - x) * 2) / 2, Math.round((p[1] - y) * 2) / 2]),
    key = signed + ' ' + bent;
  let made = worn.get(key);
  if (!made) {
    if (worn.size > 200) worn.clear();
    worn.set(key, (made = burn(bent, signed)));
  }
  const place = `translate(${at(q[0])})`,
    along = (p) => [p[0] + x, p[1] + y];
  return [
    ['collar', LEATHER, d],
    ...made.map(([n, colour, own]) => (live ? [n, colour, '', own, place] : [n, colour, move(own, along)])),
  ];
}
const worn = new Map();
/** Everything on top of the strap. It is only worked out again when the strap bends. */
function burn(q, signed) {
  const end = q.length >= 10 ? 9 : 7;
  const curve = (o, t) => {
    const u = 1 - t,
      a = u * u * u,
      b = 3 * u * u * t,
      c = 3 * u * t * t,
      e = t * t * t;
    return [
      a * o[0][0] + b * o[1][0] + c * o[2][0] + e * o[3][0],
      a * o[0][1] + b * o[1][1] + c * o[2][1] + e * o[3][1],
    ];
  };
  const head = q.slice(0, 4),
    chest = [0, 1, 2, 3].map((i) => q[end - i]),
    on = (t, f) => {
      const a = curve(head, t),
        b = curve(chest, t);
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    };
  let long = 0;
  for (let i = 1, was = on(0, 0.5); i < 9; i++) {
    const p = on(i / 8, 0.5);
    long += Math.hypot(p[0] - was[0], p[1] - was[1]);
    was = p;
  }
  const a = on(0.5, 0),
    b = on(0.5, 1),
    wide = Math.hypot(b[0] - a[0], b[1] - a[1]),
    side = (f) => [0, 1, 2, 3].map((i) => add(head[i], [chest[i][0] - head[i][0], chest[i][1] - head[i][1]], f));
  const band = (from, to) => {
    const m = side(from),
      n = side(to);
    return `M${at(m[0])} C${at(m[1])} ${at(m[2])} ${at(m[3])} L${at(n[3])} C${at(n[2])} ${at(n[1])} ${at(n[0])} Z`;
  };
  const many = Math.max(6, Math.round((long / wide) * 4)),
    stitch = (f) => {
      let s = '';
      for (let i = 0; i < many; i++) {
        const t = (i + 0.25) / many,
          u = t + 0.52 / many;
        s += `M${at(on(t, f - 0.025))} L${at(on(u, f - 0.025))} L${at(on(u, f + 0.025))} L${at(on(t, f + 0.025))} Z `;
      }
      return s;
    };
  const size = Math.min(wide * 0.453, (long * (signed < 0 ? 0.83 : 0.86)) / 11.03),
    start = signed < 0 ? 0.13 : 0.035;
  const words = signed
    ? move(SIGNATURE, ([x, y]) => {
        const t = start + ((x / 100) * size) / long;
        return on(signed < 0 ? 1 - t : t, 0.5 + ((0.3 + y / 100) * size) / wide);
      })
    : '';
  return [
    ['collar edges', '#0000003D', band(0, 0.17) + ' ' + band(0.83, 1)],
    ['collar edges, darker', '#00000029', band(0, 0.1) + ' ' + band(0.9, 1)],
    ['collar shine', '#FFFFFF1A', band(0.2, 0.52)],
    ['collar shine, lighter', '#FFFFFF12', band(0.28, 0.44)],
    ['collar stitches', THREAD, stitch(0.1) + stitch(0.9)],
    ['collar words', INK, words],
  ];
}
let last, shape;
/** The strap: from the edge of the nape to the edge of the throat. at: how far up the neck, tilt: degrees, sag: how low it hangs. */
export function strap([high, tilt, sag], N, rN, H, rH, body, w) {
  const v = [H[0] - N[0], H[1] - N[1]],
    L = Math.hypot(...v) || 1,
    u = [v[0] / L, v[1] / L],
    a = (tilt * Math.PI) / 180,
    c = add(N, v, high);
  const n = [u[1] * Math.cos(a) + u[0] * Math.sin(a), -u[0] * Math.cos(a) + u[1] * Math.sin(a)],
    poly = body === last ? shape : ((last = body), (shape = flat(body)));
  const on = (p) => {
    const t = Math.max(0, Math.min(1, ((p[0] - N[0]) * u[0] + (p[1] - N[1]) * u[1]) / L));
    return Math.hypot(p[0] - N[0] - v[0] * t, p[1] - N[1] - v[1] * t) < rN + (rH - rN) * t || inside(p, poly);
  };
  const edge = (s) => {
    let d = 8;
    while (d < rN * 2.5 && on(add(c, n, s * d))) d += 6;
    let lo = d - 6;
    for (let i = 0; i < 4; i++) {
      const m = (lo + d) / 2;
      if (on(add(c, n, s * m))) lo = m;
      else d = m;
    }
    return add(c, n, s * lo);
  };
  const p = edge(1),
    q = edge(-1),
    g = [q[0] - p[0], q[1] - p[1]],
    len = Math.hypot(...g) || 1,
    m = [-g[1] / len, g[0] / len],
    down = m[0] * u[0] + m[1] * u[1] > 0 ? [-m[0], -m[1]] : m;
  const line = (k) => [
      add(p, down, k),
      add(add(p, g, 0.22), down, sag + k),
      add(add(p, g, 0.72), down, sag + k),
      add(q, down, k),
    ],
    o = line(w),
    i = line(-w),
    dir = [g[0] / len, g[1] / len];
  const tuck = (s, k) => {
    for (let d = 0; d < 18 && !on(add(s[k], dir, k ? -1.5 : 1.5)); d += 3) s[k] = add(s[k], dir, k ? -3 : 3);
  };
  tuck(o, 0);
  tuck(i, 0);
  const e = [(g[0] / len) * w * 0.9, (g[1] / len) * w * 0.9];
  return `M${at(i[0])} C${at(i[1])} ${at(i[2])} ${at(i[3])} C${at(add(i[3], e))} ${at(add(o[3], e))} ${at(o[3])} C${at(o[2])} ${at(o[1])} ${at(o[0])} Z`;
}
/** An eye that can close. open: 1 wide open, 0 shut. Points are in the head's own numbers. */
export const eye = kept(([x, y, w, h, look], open, on, c) => {
  const n = 16,
    dome = (t) => Math.sqrt(Math.max(0, 1 - t * t)),
    up = (t) => y - h * (1.75 * open - 0.75) * dome(t),
    low = (t) => y + h * 0.75 * dome(t),
    T = [...Array(n + 1)].map((_, i) => -Math.cos((i / n) * Math.PI));
  const shape = (a, b) =>
    'M' +
    [...T.map((t) => [x + t * w, a(t)]), ...[...T].reverse().map((t) => [x + t * w, b(t)])]
      .map((p) => P(on(p)))
      .join(' L') +
    ' Z';
  const lid = [
    'eyelid',
    c.lid,
    shape(
      (t) => (open < 0.12 ? low(t) : up(t)) - c.line * (1 - t * t * 0.8),
      (t) => (open < 0.12 ? low(t) : up(t)) + 1,
    ),
  ];
  const lashes = !c.lash
    ? []
    : [
        [
          'eyelashes',
          c.lash,
          [-0.05, 0.42, 0.84]
            .map((t, i) => {
              const shut = open < 0.4,
                x0 = x + t * w,
                y0 = (open < 0.12 ? low(t) : up(t)) + (shut ? 1 : -c.line * 0.6),
                long = h * (shut ? 0.62 : 0.72),
                a = ((shut ? 1 : -1) * (78 - i * 17) * Math.PI) / 180,
                dx = Math.cos(a),
                dy = Math.sin(a),
                b = 1.7;
              const tip = [x0 + dx * long, y0 + dy * long],
                bend = [x0 + dx * long * 0.5 + dy * (shut ? -1.4 : 1.4), y0 + dy * long * 0.5];
              return `M${P(on([x0 - b, y0]))} L${P(on([bend[0] - b * 0.7, bend[1]]))} L${P(on(tip))} L${P(on([bend[0] + b * 0.7, bend[1]]))} L${P(on([x0 + b, y0]))} Z`;
            })
            .join(' '),
        ],
      ];
  if (open < 0.12) return [lid, ...lashes];
  const round = (cx, cy, r) =>
    'M' +
    [...Array(24)]
      .map((_, i) => {
        const a = (i / 12) * Math.PI,
          px = Math.max(x - w, Math.min(x + w, cx + r * Math.cos(a))),
          t = (px - x) / w;
        return P(on([px, Math.max(up(t), Math.min(low(t), cy + r * Math.sin(a)))]));
      })
      .join(' L') +
    ' Z';
  return [
    ['eye', c.iris, shape(up, low)],
    ['pupil', c.pupil, round(x + look, y - h * 0.12, h * c.size)],
    ['eye shine', '#FFFFFF', open > 0.45 ? round(x + look + h * 0.3, y - h * 0.42, h * 0.24) : round(x + look, y, 0.1)],
    lid,
    ...lashes,
  ];
});
/** The Doberman's eye, measured from my Soft 3D picture: an almond with a low front corner, a brown iris, a dark lid with a fold above it, and the brow spot. */
export const almond = kept(([x, y, w], open, on, c, lashes = false) => {
  const n = 20,
    T = [...Array(n + 1)].map((_, i) => -Math.cos((i / n) * Math.PI)),
    dome = (t) => Math.pow(Math.max(0, 1 - t * t), 0.72);
  const base = (t) => 0.3 + 0.3 * t,
    up = (t) => base(t) - (1.5 * open - 0.4) * dome(t + 0.0),
    low = (t) => base(t) + 0.4 * dome(t),
    at = (px, py) => P(on([x + px * w, y + py * w]));
  const band = (a, b, s = -1, e = 1) => {
    const q = T.filter((t) => t >= s && t <= e);
    return 'M' + [...q.map((t) => at(t, a(t))), ...[...q].reverse().map((t) => at(t, b(t)))].join(' L') + ' Z';
  };
  const disc = (cx, cy, r, only = 9) =>
    'M' +
    [...Array(28)]
      .map((_, i) => {
        const a = (i / 14) * Math.PI,
          px = Math.max(-1, Math.min(1, cx + r * Math.cos(a)));
        return at(px, Math.max(up(px), Math.min(low(px), up(px) + only, cy + r * Math.sin(a))));
      })
      .join(' L') +
    ' Z';
  const brow = (() => {
    const a = 0.62,
      k = Math.cos(a),
      s = Math.sin(a),
      q = (u, v) => at(1.02 + u * k - v * s, -1.62 + u * s + v * k);
    return `M${q(-0.66, 0.05)} C${q(-0.62, -0.42)} ${q(0.05, -0.52)} ${q(0.42, -0.36)} C${q(0.8, -0.18)} ${q(0.8, 0.3)} ${q(0.42, 0.4)} C${q(0.05, 0.46)} ${q(-0.6, 0.42)} ${q(-0.66, 0.05)} Z`;
  })();
  const wide = (q) =>
      'M' + at(...q[0]) + ' ' + q.slice(1).reduce((o, p, i) => o + (i % 3 === 0 ? 'C' : '') + at(...p) + ' ', '') + 'Z',
    lift = (1 - open) * 0.55,
    shut = open < 0.16;
  // the hollow he looks out of: a ridge above, the cheekbone below, dark skin running out past both corners
  const socket = [
    [
      'brow ridge',
      c.ridge,
      wide([
        [-1.75, -0.1],
        [-1.5, -1.25 + lift],
        [-0.5, -1.95 + lift],
        [0.45, -1.62 + lift],
        [1.15, -1.35 + lift],
        [1.55, -0.6],
        [1.72, 0.3],
        [1.2, -0.55],
        [0.6, -1.0],
        [-0.1, -1.05],
        [-0.8, -1.05],
        [-1.3, -0.6],
        [-1.75, -0.1],
      ]),
    ],
    [
      'cheekbone',
      c.ridge,
      wide([
        [-1.2, 0.72],
        [-0.5, 1.12],
        [0.5, 1.35],
        [1.5, 1.2],
        [1.0, 1.75],
        [-0.4, 1.65],
        [-1.2, 0.72],
      ]),
    ],
    [
      'eye socket',
      c.socket,
      wide([
        [-1.62, 0.02],
        [-1.25, -0.75 + lift],
        [-0.55, -1.32 + lift],
        [0.12, -1.24 + lift],
        [0.8, -1.16 + lift],
        [1.15, -0.35],
        [1.3, 0.35],
        [1.5, 0.72],
        [1.85, 1.02],
        [2.15, 1.42],
        [1.7, 1.28],
        [1.3, 1.18],
        [0.95, 1.08],
        [0.3, 1.08],
        [-0.75, 0.82],
        [-1.62, 0.02],
      ]),
    ],
  ];
  if (open < 0.95) socket.push(['eyelid', c.skin, band((t) => base(t) - 1.16 * dome(t), shut ? low : up)]);
  const out = [...socket, ['brow spot', c.brow, brow]],
    thin = (t) => Math.pow(Math.max(0, 1 - t * t), 0.45);
  if (!shut)
    out.push(
      ['eye corners', c.corner, band(up, low)],
      ['eye white', c.white, disc(-0.02, 0.1, 0.8)],
      ['tear corner', c.tear, band(up, low, 0.8, 1)],
      ['white in shadow', c.corner, band(up, (t) => Math.min(low(t), up(t) + 0.42 * thin(t)))],
      ['iris', c.iris, disc(0.16, 0, 0.72)],
      ['iris light', c.light, disc(0.2, 0.2, 0.48)],
      ['iris in shadow', c.deep, disc(0.16, 0, 0.7, 0.4)],
      ['pupil', c.pupil, disc(0.19, -0.02, 0.43)],
      ['eye shine', '#FFFFFF', open > 0.5 ? disc(0.05, -0.27, 0.15) : disc(0, 0, 0.001)],
      ['lid shadow', c.pupil, band(up, (t) => up(t) + 0.2 * thin(t))],
      ['lower lid', c.rim, band(low, (t) => low(t) + 0.1 * thin(t))],
      [
        'eyelid fold',
        c.fold,
        band(
          (t) => up(t) - 0.16 - 0.1 * thin(t),
          (t) => up(t) - 0.16 * thin(t) - 0.02,
          -0.95,
          0.72,
        ),
      ],
    );
  else
    out.push(
      [
        'closed eye',
        c.shut,
        band(
          (t) => low(t) - 0.04,
          (t) => low(t) + 0.2 * thin(t),
        ),
      ],
      [
        'eyelid fold',
        c.fold,
        band(
          (t) => low(t) - 0.62 - 0.1 * thin(t),
          (t) => low(t) - 0.6,
          -0.6,
          0.5,
        ),
      ],
    );
  if (lashes)
    out.push([
      'eyelashes',
      c.shut,
      [-0.72, -0.4, -0.05]
        .map((t, i) => {
          const y0 = shut ? low(t) + 0.1 : up(t) - 0.02,
            d = shut ? 1 : -1,
            L = [0.42, 0.46, 0.4][i],
            dx = -0.8 + i * 0.28;
          return `M${at(t - 0.06, y0)} Q${at(t + dx * L * 0.35, y0 + d * L * 0.75)} ${at(t + dx * L, y0 + d * L)} Q${at(t + dx * L * 0.2 + 0.1, y0 + d * L * 0.6)} ${at(t + 0.08, y0)} Z`;
        })
        .join(' '),
    ]);
  return out;
});
