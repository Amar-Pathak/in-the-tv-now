// Copyright (c) 2026 Amar Pathak. All rights reserved. See art/LICENSE.md.
// The jointed Doberman and his poses. Same shapes as his board in Figma.
import { strap, leather, almond, move, at as pt } from '../shapes.js';
const K = '#2B2624',
  T = '#B5651D',
  E = '#453D39',
  KF = '#1D1917',
  TF = '#8A4A12',
  TJ = '#9C5517',
  P = '#D9777C',
  EH = '#3B3431',
  E2 = '#564C48';
const rad = Math.PI / 180,
  rot = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)],
  add = (a, b) => [a[0] + b[0], a[1] + b[1]],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
// a limb piece: two circles joined by straight sides
const limb = (a, ra, b, rb) => {
  const v = sub(b, a),
    L = Math.hypot(...v) || 1,
    t = Math.atan2(v[1], v[0]),
    o = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / L)));
  const e = (c, r, g) => [c[0] + r * Math.cos(g), c[1] + r * Math.sin(g)];
  return `M${pt(e(a, ra, t + o))} A${ra} ${ra} 0 ${o < Math.PI / 2 ? 1 : 0} 1 ${pt(e(a, ra, t - o))} L${pt(e(b, rb, t - o))} A${rb} ${rb} 0 ${o > Math.PI / 2 ? 1 : 0} 1 ${pt(e(b, rb, t + o))} Z`;
};
const BODY =
  'M250 232 C300 205 350 193 400 193 C440 194 480 200 520 191 C555 183 580 180 607 164 L640 180 L700 235 C692 265 690 290 689 320 C688 355 668 385 655 408 C630 424 560 420 520 410 C475 398 440 372 395 350 C340 335 250 380 225 300 Z';
const HEAD =
  'M655 110 C664 84 690 68 716 64 C745 60 774 62 787 73 C798 83 801 98 808 111 C817 126 830 136 846 147 C860 156 862 172 852 183 L840 190 L740 200 C700 200 660 170 655 110 Z';
const MUZZLE =
  'M728 190 C722 170 735 152 760 152 C790 156 810 148 826 152 C826 165 838 180 845 190 C842 204 825 210 805 207 C785 203 768 196 752 193 C742 192 735 198 728 190 Z';
const JAW =
  'M730 184 C752 191 800 199 830 196 C838 196 841 203 835 207.5 C825 213.5 803 213 784 210 C760 206.5 736 202 730 184 Z';
// the dark edge of the upper lip when his mouth is open
const UPPER_LIP =
  'M744.5 186.5 C748.5 184.5 755 186 760 188.5 C774 193 788 200 805 203 C824 205.5 837.5 200 842.5 185 L848.8 184.5 C847 204 829 213 805 210 C786 207 771 201 758 197.5 C750 195.5 744 191 744.5 186.5 Z';
const TONGUE_IN = 'M738 188 C770 186 806 188 826 197 L826 203 L792 205 C772 202 750 196 738 188 Z';
const TONGUE =
    'M788 197 C798 192 818 193 827 199 C834 214 834 236 829 254 C824 268 808 270 801 256 C795 240 798 218 788 197 Z',
  TONGUE_LINE = 'M811 206 C817 220 818 234 815 246 C813 247 811 246 811 244 C813 232 812 220 809 208 Z';
const TONGUE_UP =
  'M788 204 C798 210 816 210 826 205 C834 190 836 168 832 150 C827 136 811 135 804 148 C798 164 800 186 788 204 Z';
// his closed mouth: a dark lip that closes the bottom of his face, from the cheek to the nose
const MOUTH_LINE =
  'M744 185.5 C748 183 755 184.8 760 187 C774 191.5 788 198 806 200.8 C823 203 836 198 842 184 L849 184 C848 201 831 211.5 807 209.3 C789 207 773 200.5 759 197.5 C750 196 743.5 191 744 185.5 Z';
// the far side of his face, showing past the bridge: brow, brow spot and a sliver of the other eye
const FAR_BROW =
  'M770 72 C780 67 791 70 799 76 C806 82 809.5 88 812.5 94 C816 99 820.3 103 820.5 109 C820.5 114.5 818 119 819 130 L800 122 Z';
const FAR_SPOT =
  'M801.5 83.5 C804.5 84.5 807.5 88 808.6 91.5 C809 94 807.2 94.6 805.6 92.8 C803.4 90.2 801.4 87 801.5 83.5 Z';
const farSide = (open, skin) => {
  const y = 102 + (1 - open) * 13,
    q = (n) => n.toFixed(1),
    out = [
      ['far brow', skin, FAR_BROW],
      ['far brow spot', T, FAR_SPOT],
    ];
  const h = Math.min(6.8, (119 - y) / 2),
    oval = (x, c, rx, ry) =>
      'M' +
      [...Array(20)]
        .map((_, i) => q(x + rx * Math.cos((i * Math.PI) / 10)) + ' ' + q(c + ry * Math.sin((i * Math.PI) / 10)))
        .join(' L') +
      ' Z';
  if (open > 0.16)
    out.push(
      [
        'far eye white',
        EYES.white,
        `M798 ${q(y)} C808 ${q(y - 1)} 815.5 ${q(y + 1)} 817.3 ${q(y + 4)} C818.2 112 817 116.5 813.5 119 L800 118 Z`,
      ],
      ['far iris', EYES.iris, oval(811.7, y + h, 4.7, h)],
      ['far pupil', EYES.pupil, oval(812.3, y + h * 0.95, 2.7, h * 0.62)],
      ...(open > 0.5 ? [['far eye shine', '#FFFFFF', oval(810.6, y + h * 0.62, 1.2, 1.4)]] : []),
    );
  out.push([
    'far eyelid',
    '#120D0B',
    `M796 ${q(y - 1)} C806 ${q(y - 4)} 815 ${q(y - 2)} 821 ${q(y + 2)} C821.5 ${q(y + 4)} 819.5 ${q(y + 4.5)} 817.5 ${q(y + 3.8)} C811 ${q(y + 1.5)} 804 ${q(y + 1.5)} 796 ${q(y + 2.5)} Z`,
  ]);
  return out;
};
// the top of the muzzle catching the light, and the nose as its own rounded shape
const BRIDGE =
  'M778 69 C789 83 792 99 799 113 C807 129 820 141 836 151 L847 148 C830 136 817 126 808 111 C801 98 798 83 787 73 Z';
const NOSE = [
  [
    'nose',
    KF,
    'M835 153 C839 145 849 145 856 151 C864 158 865 171 859 179 C854 186 846 188 842 183 C836 176 832 162 835 153 Z',
  ],
  [
    'nose top',
    '#4A413D',
    'M837 153 C841 147 849 147 855 152 C861 157 862.5 164 861 169 C857 163 851 160 845 160 C841 160 838 158 837 153 Z',
  ],
  [
    'nose shine',
    '#776B65',
    'M845 151.5 C849 150 854 152.5 856.5 156.5 C853 156 848 155.5 845.5 154.5 C844 153.5 844 152 845 151.5 Z',
  ],
  [
    'nostril',
    '#0B0807',
    'M846 170 C847 165.5 852 164.5 855.5 167 C857.5 169 856.5 173 853.5 174.5 C852.5 171.5 849.5 170.5 846 170 Z',
  ],
];
// the faint dots his whiskers grow from
const WHISKERS = [
  [798, 167],
  [806, 165],
  [814, 165.5],
  [821, 168],
  [795, 174.5],
  [803, 173],
  [811, 173],
  [819, 175],
  [827, 178.5],
  [801, 181],
  [809, 181.5],
  [817, 183],
  [825, 185],
]
  .map(([x, y]) => {
    const a = 1.25,
      k = 0.7;
    return `M${x - a} ${y} C${x - a} ${y - k} ${x - k} ${y - a} ${x} ${y - a} C${x + k} ${y - a} ${x + a} ${y - k} ${x + a} ${y} C${x + a} ${y + k} ${x + k} ${y + a} ${x} ${y + a} C${x - k} ${y + a} ${x - a} ${y + k} ${x - a} ${y} Z`;
  })
  .join(' ');
const EYE = [765, 113, 12.15],
  EYES = {
    brow: T,
    skin: '#3B3431',
    ridge: '#3B3431',
    socket: '#1D1917',
    corner: '#9C8474',
    tear: '#5E3227',
    deep: '#4A2410',
    white: '#E2CFBF',
    iris: '#7C3F18',
    light: '#A9601F',
    pupil: '#120D0B',
    rim: '#5D524C',
    fold: '#564C48',
    shut: '#9A8B80',
  };
const EAR = 'M655 88 C645 100 636 110 639 116 C650 130 665 172 690 173 C706 170 712 130 712 95 C712 70 670 68 655 88 Z';
const EAR_UP = 'M662 104 C658 70 672 28 700 2 C720 26 734 56 732 88 C722 108 684 116 662 104 Z';
const PAW = 'M-19 -8 C-24 6 -20 20 -6 20 L36 20 C52 19 52 1 37 -6 C28 -10 22 -8 17 -14 C10 -24 -16 -24 -19 -8 Z';
const C0 = [450, 300],
  N0 = [640, 225],
  H0 = [700, 140],
  HIP = [290, 285],
  SH = [640, 305],
  TAIL0 = [258, 243];
const ik = (a, b, l1, l2, s) => {
  const v = sub(b, a);
  let d = Math.hypot(...v) || 1;
  const r = Math.max(Math.abs(l1 - l2) + 2, Math.min(l1 + l2 - 1, d)),
    t = Math.atan2(v[1], v[0]),
    g = Math.acos((l1 * l1 + r * r - l2 * l2) / (2 * l1 * r));
  return [
    [a[0] + l1 * Math.cos(t + s * g), a[1] + l1 * Math.sin(t + s * g)],
    [a[0] + r * Math.cos(t), a[1] + r * Math.sin(t)],
  ];
};
// the angle at a point along the tail. The list runs from the root to the tip, and the bend between two angles is always soft
const along = (a, t) => {
  const n = a.length - 1,
    i = Math.min(n - 1, Math.floor(t * n)),
    k = t * n - i,
    g = (j) => a[Math.max(0, Math.min(n, j))],
    p = g(i - 1),
    q = g(i),
    r = g(i + 1),
    s = g(i + 2);
  return n < 2 ? q + (r - q) * k : q + 0.5 * k * (r - p + k * (2 * p - 5 * q + 4 * r - s + k * (3 * (q - r) + s - p)));
};
// the tail rests on the floor instead of going through it
const FLOOR = 655,
  lies = (h, p, w, L) => {
    const room = FLOOR - w - p[1];
    return Math.sin(h) * L <= room ? h : Math.PI - Math.asin(Math.max(-0.5, Math.min(1, room / L)));
  };
// a smooth line over the place where two parts of his body meet
const between = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const over = (a, da, b, db, ends) => {
  const L = Math.hypot(...sub(b, a)) * 0.5;
  return `M${pt(a)} C${pt(
    add(
      a,
      da.map((v) => v * L),
    ),
  )} ${pt(
    sub(
      b,
      db.map((v) => v * L),
    ),
  )} ${pt(b)} L${ends.map(pt).join(' L')} Z`;
};
const NAPE = 0.78;
// Sitting he is one smooth shape: back, chest and haunch. Drawn where he sits, kept in the numbers of his standing body, so it turns and bends along while he sits down
const sat = (p) => add(C0, rot(sub(p, add(C0, [0, 150])), 44 * rad)),
  TAIL1 = sat([258, 626]);
const BACK = [
    [474, 288],
    [438, 324],
    [398, 352],
    [352, 396],
    [300, 446],
    [246, 502],
    [233, 566],
  ].map(sat),
  BELLY = [
    [250, 655],
    [392, 655],
    [452, 640],
    [500, 560],
    [520, 470],
  ].map(sat);
const CHEST = [
  [585, 230],
  [604, 258],
  [622, 280],
  [638, 300],
  [659, 325],
  [669, 356],
  [664.7, 384.4],
  [660, 414],
  [617, 457],
  [577, 480.5],
  [500, 400],
].map(sat);
const HAUNCH = [
  [300, 655],
  [262, 600],
  [280, 500],
  [356, 478],
  [430, 458],
  [474, 510],
  [462, 572],
  [456, 606],
  [436, 632],
  [408, 640],
  [372, 655],
].map(sat);
const FOLD = [
  [352, 500],
  [410, 474],
  [462, 512],
  [451, 570],
  [446, 598],
  [432, 618],
  [412, 628],
].map(sat);
const OUTLINE = new Set([
  'far brow',
  'far eye white',
  'far eyelid',
  'head',
  'muzzle',
  'upper lip',
  'mouth line',
  'nose',
]);
function dog(o) {
  o = {
    x: 0,
    y: 0,
    sit: 0,
    pitch: 0,
    bend: 0,
    neck: 0,
    head: 0,
    ear: 0,
    jaw: 0,
    eye: 1,
    col: [0.5, 0, 16],
    tail: [150, 245],
    ...o,
  };
  const pa = o.pitch * rad,
    body = (p) => {
      const q = sub(p, C0),
        b = (o.bend * rad * q[0]) / 200;
      const w = o.bend ? [q[0], q[1]].map((v, i) => (i ? 0 : v)) : 0;
      let r = o.bend
        ? add([(200 / (o.bend * rad)) * Math.sin(b), (200 / (o.bend * rad)) * (1 - Math.cos(b))], rot([0, q[1]], b))
        : q;
      return add(add(C0, [o.x, o.y]), rot(r, pa));
    };
  const out = [],
    put = (n, c, d) => out.push([n, c, d]);
  const hind = (l, far) => {
    const n = 'back leg ' + (far ? 'far' : 'near'),
      h = body(far ? add(HIP, [22, 0]) : HIP),
      [px, py, m = 5, pw = 0] = l,
      p = [px, py];
    const hk0 = add(p, [-112 * Math.sin(m * rad), -112 * Math.cos(m * rad)]),
      [kn, hk] = ik(h, hk0, 130, 180, -1);
    put(n + ' foot', far ? TF : T, limb(hk, 21, p, 19));
    put(
      n + ' paw',
      far ? TF : T,
      move(PAW, (q) => add(p, rot(q, pw * rad))),
    );
    put(n + ' shin', far ? KF : K, limb(kn, 46, hk, 22));
    put(n + ' thigh', far ? KF : K, limb(h, far ? 70 : 80, kn, 46));
  };
  const front = (l, far) => {
    const n = 'front leg ' + (far ? 'far' : 'near'),
      s = body(far ? add(SH, [-22, 0]) : SH),
      [px, py, m = 0, pw = 0, side = 1] = l,
      p = [px, py];
    const w0 = add(p, [-80 * Math.sin(m * rad), -80 * Math.cos(m * rad)]),
      [el, w] = ik(s, w0, 125, 165, side),
      mid = add(el, [(w[0] - el[0]) * 0.62, (w[1] - el[1]) * 0.62]);
    put(n + ' foot', far ? TF : T, limb(w, 20, p, 19));
    put(
      n + ' paw',
      far ? TF : T,
      move(PAW, (q) => add(p, rot(q, pw * rad))),
    );
    put(n + ' wrist', far ? TF : T, limb(mid, 26, w, 20));
    put(n + ' forearm', far ? KF : K, limb(el, 36, mid, 27));
    put(n + ' shoulder', far ? KF : K, limb(s, far ? 48 : 52, el, 36));
  };
  const tail = () => {
    const low = o.sit * o.sit,
      n = 18,
      L = (300 * (o.tailLong ?? 1) * (1 - 0.2 * o.sit)) / n,
      l = [],
      r = [];
    let p = body(between(TAIL0, TAIL1, low));
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        w = 20 * (1 - t) ** 0.85 + 10,
        bend = along(o.tail, t) * rad + (o.tailWithBody ? pa : 0),
        h = o.air ? bend : lies(bend, p, w, L),
        q = [Math.cos(h + Math.PI / 2) * w, Math.sin(h + Math.PI / 2) * w];
      l.push(add(p, q));
      r.unshift(sub(p, q));
      const go = i < n ? L : 9;
      p = add(p, [go * Math.cos(h), go * Math.sin(h)]);
    }
    const a = [...l, p, ...r],
      mid = (u, v) => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
    let d = 'M' + pt(mid(a[0], a[1]));
    for (let i = 1; i < a.length; i++) {
      const m = mid(a[i], a[(i + 1) % a.length]),
        s = i < 2 ? a[0] : mid(a[i - 1], a[i]);
      const c1 = [s[0] + (a[i][0] - s[0]) * 0.67, s[1] + (a[i][1] - s[1]) * 0.67],
        c2 = [m[0] + (a[i][0] - m[0]) * 0.67, m[1] + (a[i][1] - m[1]) * 0.67];
      d += ` C${pt(c1)} ${pt(c2)} ${pt(m)}`;
    }
    put('tail', K, d + ' Z');
    const h = l[6],
      g = sub(l[7], l[5]),
      m = Math.hypot(...g);
    const from = body(between([372, 194], BACK[6], low)),
      out = between(rot([-1, 0], pa), [-0.02, 1], low);
    put(
      'rump',
      K,
      over(
        from,
        out,
        h,
        [g[0] / m, g[1] / m],
        [r[r.length - 7], body(between([300, 285], BELLY[0], low)), body(between([330, 240], BACK[3], low))],
      ),
    );
  };
  const low = Math.max(0, Math.min(1, (o.neck - 20) / 50)),
    N = body(add(N0, [-6 * low + 8 * o.sit, 44 * low + 40 * o.sit])),
    na = o.neck * rad,
    H = add(
      N,
      rot(sub(H0, N0), na).map((v) => v * (o.reach || 1)),
    ),
    ha = o.head * rad,
    onHead = (q) => add(H, rot(sub(q, H0), ha));
  // his face never bends, so on screen it is one piece that turns with the head. Only its outline is worked out point by point
  const at0 = onHead([0, 0]),
    turn = `matrix(${[Math.cos(ha), Math.sin(ha), -Math.sin(ha), Math.cos(ha), ...at0].map((v) => v.toFixed(5)).join(' ')})`,
    face = (n, c, d) => out.push([n, c, !o.live || OUTLINE.has(n) ? move(d, onHead) : '', d, turn]);
  const folded = Math.max(0, 1 - Math.hypot(o.hn[0] - 484, o.hn[1] - 635) / 150); // how far his back leg is under him
  // while he sits down, every point comes out of the middle of his body
  const sitting = () => {
    const out1 = (k) => (q) => {
        const m = [Math.max(330, Math.min(600, q[0])), 265];
        return body([m[0] + (q[0] - m[0]) * k, m[1] + (q[1] - m[1]) * k]);
      },
      big = out1(o.sit),
      [b0, b1, b2, b3, b4, b5, b6] = BACK.map(big),
      [e0, e1, e2, e3, e4] = BELLY.map(big),
      c = CHEST.map(big),
      v = sub(H, N),
      l = Math.hypot(...v),
      u = [v[0] / l, v[1] / l],
      down = [-u[1], u[0]],
      under = add(
        N,
        add(
          v.map((n) => n * 0.62),
          down.map((n) => 51 * n * o.sit),
        ),
      ),
      breast = body(between([640, 300], [688, 336], o.sit)),
      top = add(
        add(
          N,
          v.map((n) => n * NAPE),
        ),
        [u[1] * (46 + 16 * (1 - NAPE) - 1), -u[0] * (46 + 16 * (1 - NAPE) - 1)],
      );
    const cu = (...p) => 'C' + p.map(pt).join(' ');
    put(
      'smooth back',
      K,
      `M${pt(top)} ${cu(
        add(
          top,
          u.map((n) => -40 * n),
        ),
        [b0[0] + (b0[0] - b1[0]) * 0.6, b0[1] + (b0[1] - b1[1]) * 0.6],
        b0,
      )} ${cu(b1, b2, b3)} ${cu(b4, b5, b6)} L${pt(e0)} L${pt(e1)} ${cu(e2, e3, e4)} L${pt(N)} Z`,
    );
    put(
      'chest',
      K,
      `M${pt(c[0])} ${cu(c[1], c[2], c[3])} ${cu(c[4], c[5], c[6])} ${cu(c[7], c[8], c[9])} L${pt(c[10])} Z`,
    );
    put('throat', K, over(under, [-u[0], -u[1]], breast, rot([-0.06, 1], pa), [body([600, 330]), N]));
    const kh = o.sit * folded;
    if (kh < 0.02) return;
    const h = HAUNCH.map(out1(kh)),
      f = FOLD.map(out1(kh)),
      w = 2.8 * kh,
      n = (p, s) => [p[0] + s * w * 0.7, p[1] - s * w];
    put(
      'haunch',
      K,
      `M${pt(h[0])} ${cu(h[1], h[2], h[3])} ${cu(h[4], h[5], h[6])} ${cu(h[7], h[8], h[9])} L${pt(h[10])} Z`,
    );
    put(
      'haunch fold',
      '#171311',
      `M${pt(f[0])} ${cu(...[1, 2, 3].map((i) => n(f[i], 1)))} ${cu(n(f[4], 1), n(f[5], 1), f[6])} ${cu(n(f[5], -1), n(f[4], -1), n(f[3], -1))} ${cu(n(f[2], -1), n(f[1], -1), f[0])} Z`,
    );
  };
  hind(o.hf, 1);
  front(o.ff, 1);
  tail();
  if (o.nearHindFirst) hind(o.hn);
  const trunk = move(BODY, (q) =>
    body(
      o.sit && q[0] > 470 && q[1] < 205
        ? [q[0], q[1] + (Math.max(q[1], 192 + (q[0] - 440) * 0.1) - q[1]) * o.sit]
        : q[0] > 690 && q[1] < 240
          ? [q[0] - 40 * low, q[1] + 55 * low]
          : q[0] > 530 && q[1] < 200
            ? [
                q[0],
                Math.max(
                  q[1],
                  188 +
                    (q[0] - 530) * 0.02 +
                    Math.max(0, q[0] - 530) * low * 0.42 +
                    Math.max(0, q[0] - 590) * low * 0.9,
                ),
              ]
            : q[0] > 600 && q[1] > 380
              ? add(q, [-5 * o.sit, -6 * o.sit])
              : q,
    ),
  );
  put('neck', K, limb(N, 62 - 14 * low, H, 46));
  put('body', K, trunk);
  {
    const v = sub(H, N),
      l = Math.hypot(...v),
      u = [v[0] / l, v[1] / l],
      up = [u[1], -u[0]],
      k = NAPE,
      r = 62 - 14 * low + (46 - 62 + 14 * low) * k,
      b = add(
        add(
          N,
          v.map((c) => c * k),
        ),
        up.map((c) => c * (r - 1)),
      ),
      a = body([430 - 10 * low - 30 * o.sit, 195]);
    put('nape', K, over(a, rot([1, -0.03], pa), b, u, [N, body([500, 300])]));
  }
  const legFirst = o.sit && folded > 0.75; // a folded leg lies under his smooth side, a lifted one is in front of it
  if (legFirst) hind(o.hn);
  if (o.sit > 0.02) sitting();
  if (!legFirst && !o.nearHindFirst) hind(o.hn);
  front(o.fn);
  out.push(...leather(strap(o.col, N, 62, H, 46, trunk, 10), o.over > 0.2 || o.back ? 0 : o.left ? -1 : 1, o.live));
  if (o.jaw) {
    const J = [735, 188],
      ja = (q) => add(J, rot(sub(q, J), o.jaw * rad));
    const u = onHead([826, 196]),
      v = onHead(ja([822, 204]));
    put('mouth', '#5A2326', `M${pt(onHead(J))} L${pt(u)} L${pt(v)} Z`);
    if (o.tongue)
      put(
        'tongue in',
        P,
        move(TONGUE_IN, (q) => onHead(ja(q))),
      );
    put(
      'jaw',
      KF,
      move(JAW, (q) => onHead(ja(q))),
    );
    if (o.tongue && !o.back) {
      put(
        'tongue',
        P,
        move(TONGUE, (q) => onHead(ja(q))),
      );
      put(
        'tongue line',
        '#B85F66',
        move(TONGUE_LINE, (q) => onHead(ja(q))),
      );
    }
  }
  farSide(o.eye, KF).forEach((e) => face(...e));
  face('head', K, HEAD);
  face('bridge', EH, BRIDGE);
  face('muzzle', T, MUZZLE);
  face('whisker dots', '#A75C1A', WHISKERS);
  face(...(o.jaw ? ['upper lip', KF, UPPER_LIP] : ['mouth line', KF, MOUTH_LINE]));
  NOSE.forEach((e) => face(...e));
  if (o.tongue && o.back) put('tongue', P, move(TONGUE_UP, onHead));
  almond(EYE, o.eye, null, EYES, o.lashes).forEach((e) => face(...e));
  const e0 = [682, 80],
    ea = (o.ear - o.head * 0.6) * rad;
  put('ear', E, o.earUp ? move(EAR_UP, onHead) : move(EAR, (q) => add(onHead(e0), rot(sub(q, e0), ha + ea))));
  const stroke = (...p) =>
    p
      .slice(1)
      .map((q, i) => limb(p[i], 5, q, 5.01))
      .join(' ');
  if (o.yawn || o.barking)
    [2, 22, 42].forEach((a, i) => {
      const at = (d) => onHead([735 + d * Math.cos(a * rad), 188 + d * Math.sin(a * rad)]);
      put((o.yawn ? 'yawn' : 'bark') + ' line ' + (i + 1), K, stroke(at(i === 0 ? 156 : 150), at(i === 1 ? 210 : 200)));
    });
  if (o.shiver) {
    [
      [330, 226, 316, 180],
      [430, 214, 426, 166],
      [530, 214, 540, 167],
      [668, 196, 650, 154],
      [772, 180, 780, 134],
      [876, 208, 908, 174],
    ].forEach(([a, b, c, d], i) => put('fear line ' + (i + 1), K, stroke([a, b], [c, d])));
    [
      [176, 320, -1],
      [142, 340, -1],
      [812, 392, 1],
      [846, 410, 1],
    ].forEach(([x, y, k], i) =>
      put(
        'shiver line ' + (i + 1),
        K,
        stroke([x, y], [x + 14 * k, y + 24], [x - 4 * k, y + 48], [x + 14 * k, y + 72], [x, y + 96]),
      ),
    );
  }
  if (o.board) {
    const b = onHead([835, 196]);
    const q = (x, y) => pt(add(b, [x, y]));
    put(
      'board string',
      '#8A837C',
      `M${q(-6, 0)} L${q(6, 0)} L${q(62, 74)} L${q(52, 78)} L${q(0, 12)} L${q(-52, 78)} L${q(-62, 74)} Z`,
    );
    put('board', '#F2E3C4', `M${q(-90, 70)} L${q(90, 70)} L${q(90, 180)} L${q(-90, 180)} Z`);
  }
  if (o.prop === 'edge') put('edge', '#8A837C', 'M745 172 L970 172 L970 192 L745 192 Z');
  if (o.prop === 'door') put('closed door', '#8A837C', 'M900 250 L922 250 L922 655 L900 655 Z');
  return out;
}
const G = 635;
const SIT = {
  sit: 1,
  y: 150,
  x: 0,
  pitch: -44,
  neck: 7,
  head: 0,
  tail: [172, 196],
  hf: [512, G, 86],
  hn: [484, G, 88],
  ff: [560, G, 2],
  fn: [590, G, 2],
};
const LIE = {
  y: 212,
  pitch: -4,
  neck: -4,
  head: 2,
  tail: [172, 205],
  hf: [420, G, 86],
  hn: [395, G, 88],
  ff: [790, G, 86],
  fn: [815, G, 86],
};
const STAND = { y: -12, hf: [330, G, 14], hn: [262, G, 12], ff: [610, G, 4], fn: [645, G, 4] };
const RUN2 = { y: -30, pitch: 2, bend: -8, neck: 20, head: -12, ear: 35, tail: [182, 200] };
const POSES = [
  [
    'Getting around',
    [
      ['Stand', { ...STAND, col: [0.5, 0, 16] }],
      ['Walk 1', { hf: [388, G, 40], hn: [78, 630, -16, 20], ff: [478, G, -4], fn: [782, 648, 46], col: [0.5, 0, 16] }],
      [
        'Walk 2',
        {
          y: -4,
          neck: 3,
          hf: [215, 628, -4, 14],
          hn: [300, 612, 40, 24],
          ff: [660, G, 12],
          fn: [610, 596, -50, 50],
          col: [0.5, 0, 16],
        },
      ],
      [
        'Run 1, gather',
        {
          y: -6,
          bend: 20,
          pitch: -2,
          neck: 16,
          head: -10,
          ear: 25,
          tail: [178, 205],
          hf: [520, 600, 60, 6],
          hn: [475, 615, 62, 4],
          ff: [470, 590, -70, 60],
          fn: [500, 575, -75, 70],
          col: [0.3, 0, 16],
        },
      ],
      [
        'Run 2, stretch',
        {
          ...RUN2,
          hf: [32, 500, -52, 88],
          hn: [-20, 520, -46, 94],
          ff: [850, 480, 62, -6],
          fn: [895, 510, 60, -4],
          col: [0.3, 0, 16],
        },
      ],
      [
        'Jump',
        {
          y: -90,
          pitch: -24,
          neck: 18,
          head: 4,
          ear: -20,
          tail: [140, 190],
          hf: [130, 560, -40, 45],
          hn: [95, 590, -38, 45],
          ff: [838, 172, 58, 24],
          fn: [862, 232, 52, 32],
          col: [0.5, 0, 16],
        },
      ],
      [
        'Brake',
        {
          y: 50,
          x: -20,
          pitch: -14,
          neck: -6,
          head: 6,
          ear: -22,
          tail: [195, 250],
          hf: [440, G, 60],
          hn: [405, G, 62],
          ff: [730, G, 40],
          fn: [770, G, 42],
          col: [0.5, 0, 16],
        },
      ],
      [
        'Paws on the edge',
        {
          x: 60,
          y: -70,
          pitch: -62,
          neck: 18,
          head: -4,
          tail: [120, 170],
          hf: [450, G, 14],
          hn: [405, G, 12],
          ff: [830, 150, 76],
          fn: [800, 150, 76],
          prop: 'edge',
          col: [0.7, -16, 16],
        },
      ],
    ],
  ],
  [
    'Resting',
    [
      ['Sit', { ...SIT, col: [0.34, -6, 16] }],
      ['Lie down', { ...LIE, col: [0.5, 0, 16] }],
      [
        'Head down',
        { ...LIE, y: 206, pitch: -1, eye: 0.55, ear: -26, neck: 98, head: 2, reach: 1.35, col: [0.72, -20, 16] },
      ],
      ['Asleep, curled', { curl: 1 }],
      ['Yawn', { ...SIT, eye: 0, neck: 10, head: -24, jaw: 46, yawn: 1, tongue: 0, col: [0.34, -6, 16] }],
      [
        'Stretch',
        {
          y: 62,
          pitch: 20,
          neck: -8,
          head: -6,
          jaw: 0,
          tail: [205, 265],
          hf: [300, G, 2],
          hn: [250, G, 0],
          ff: [840, G, 84],
          fn: [870, G, 84],
          col: [0.5, 0, 16],
        },
      ],
    ],
  ],
  [
    'Being a dog',
    [
      [
        'Sniff the ground',
        {
          y: 46,
          pitch: 15,
          neck: 116,
          head: 42,
          reach: 1.6,
          tail: [165, 225],
          hf: [330, G, 14],
          hn: [240, G, 8],
          ff: [590, G, 0],
          fn: [690, G, 20],
          col: [0.7, -16, 16],
        },
      ],
      ['Look up', { ...STAND, neck: -16, head: -30, col: [0.5, 0, 16] }],
      ['Pant', { ...STAND, neck: 2, head: -2, jaw: 17, tongue: 1, col: [0.5, 0, 16] }],
      [
        'Bark',
        {
          ...STAND,
          y: 4,
          pitch: -3,
          neck: 6,
          head: -16,
          jaw: 30,
          ear: -14,
          tail: [190, 238],
          fn: [668, G, 10],
          col: [0.5, 0, 16],
        },
      ],
      [
        'Barking 1, head back',
        {
          x: -62,
          y: -6,
          pitch: -5,
          neck: -20,
          head: -14,
          jaw: 7,
          ear: 8,
          tail: [190, 246],
          hf: [280, G, 14],
          hn: [212, G, 12],
          ff: [565, G, 4],
          fn: [605, G, 6],
          col: [0.5, 0, 16],
        },
      ],
      // words: text, x, y of the left end of the baseline, tilt. Never mirror them when he faces left.
      [
        'Barking 2, head forward',
        {
          x: -42,
          y: 6,
          pitch: 3,
          neck: 26,
          reach: 1.12,
          head: -20,
          jaw: 36,
          ear: -34,
          tail: [192, 250],
          barking: 1,
          words: [
            ['bark', 640, -24, -10],
            ['bark', 786, 34, 8],
          ],
          hf: [280, G, 14],
          hn: [212, G, 12],
          ff: [565, G, 4],
          fn: [612, G, 8],
          col: [0.5, 0, 16],
        },
      ],
      ['Howl', { ...SIT, eye: 0, neck: -10, head: -62, jaw: 20, ear: 10, col: [0.2, -16, 16] }],
      [
        'Shake off',
        {
          ...STAND,
          eye: 0,
          y: 12,
          neck: 34,
          head: 18,
          ear: -75,
          tail: [176, 176],
          hf: [350, G, 20],
          hn: [240, G, 10],
          ff: [590, G, -4],
          fn: [680, G, 12],
          col: [0.5, 0, 16],
        },
      ],
      ['Scratch', { ...SIT, eye: 0, neck: 34, head: 14, hn: [655, 385, 150, -120], col: [0.5, -24, 16] }],
      [
        'Dig',
        {
          y: 40,
          pitch: 16,
          neck: 66,
          head: 30,
          reach: 1.15,
          tail: [205, 255],
          hf: [340, G, 14],
          hn: [235, G, 4],
          ff: [640, G, -20, 20],
          fn: [760, 560, 40, 30],
          col: [0.5, 0, 16],
        },
      ],
      [
        'Play bow',
        {
          y: 62,
          pitch: 22,
          neck: -34,
          head: -6,
          jaw: 16,
          tongue: 1,
          ear: -14,
          tail: [215, 285],
          hf: [300, G, 2],
          hn: [250, G, 0],
          ff: [800, G, 84],
          fn: [830, G, 84],
          col: [0.5, 16, 16],
        },
      ],
      ['Give a paw', { ...SIT, fn: [800, 440, 64, -20], col: [0.34, -6, 16] }],
    ],
  ],
  [
    'How he feels',
    [
      ['Happy', { ...STAND, neck: -6, head: -8, jaw: 15, tongue: 1, ear: -10, tail: [212, 282], col: [0.5, 0, 16] }],
      [
        'Alert',
        { ...STAND, y: -6, neck: -16, head: 2, earUp: 1, tail: [186, 214], fn: [688, 560, -40, 50], col: [0.5, 0, 16] },
      ],
      ['Sad', { ...STAND, eye: 0.68, y: 20, neck: 58, head: 16, tail: [108, 72], col: [0.5, -8, 16] }],
      [
        'Scared',
        {
          y: 78,
          pitch: 4,
          neck: 40,
          head: -4,
          ear: 34,
          shiver: 1,
          tail: [96, 40],
          hf: [400, G, 54],
          hn: [350, G, 56],
          ff: [640, G, 10],
          fn: [690, G, 14],
          col: [0.3, 0, 16],
        },
      ],
    ],
  ],
  [
    'Jobs in the app',
    [
      ['Brings the update', { ...SIT, neck: 4, head: 2, board: 1, col: [0.34, -6, 16] }],
      ['Waits at a closed door', { ...SIT, neck: 0, head: -14, tail: [186, 168], prop: 'door', col: [0.34, -6, 16] }],
      [
        'Runs home',
        {
          ...RUN2,
          y: -14,
          bend: 6,
          hf: [395, 590, 56, 8],
          hn: [70, 560, -50, 55],
          ff: [520, 570, -60, 60],
          fn: [850, 560, 52, 0],
          col: [0.3, 0, 16],
        },
      ],
    ],
  ],
];
POSES.push([
  'For playing',
  [
    [
      'On his back',
      {
        back: 1,
        flip: 845,
        pitch: 8,
        neck: 75,
        head: -10,
        jaw: 18,
        tongue: 1,
        tail: [150, 215],
        hf: [430, 470, 60, 30],
        hn: [350, 515, 50, 20],
        ff: [735, 520, -50, 60],
        fn: [690, 560, -50, 60],
        col: [0.1, -16, 14],
      },
    ],
    [
      'Leans down',
      {
        y: 14,
        pitch: 8,
        neck: 56,
        head: 16,
        reach: 1.1,
        tail: [190, 245],
        hf: [330, G, 14],
        hn: [250, G, 8],
        ff: [600, G, 2],
        fn: [668, G, 12],
        col: [0.5, 0, 16],
      },
    ],
    [
      'Picked up',
      {
        air: 1,
        pitch: -62,
        neck: 34,
        head: 2,
        ear: -6,
        tail: [98, 112],
        hf: [430, 668, -14, 52],
        hn: [388, 684, -10, 52],
        ff: [628, 372, -12, 58],
        fn: [590, 392, -8, 58],
        col: [0.5, 0, 16],
      },
    ],
  ],
]);
// how his tail hangs in every pose: [angle where it leaves the body, angle at the tip]. 180 is straight back, 90 is straight down
const TAILS = {
  'Walk 2': [150, 136, 104],
  'Run 1, gather': [170, 176, 186],
  'Run 2, stretch': [176, 180, 188],
  'Runs home': [170, 178, 190],
  Jump: [168, 166, 156],
  Brake: [184, 192, 204],
  'Paws on the edge': [130, 118, 104],
  'Head down': [112, 140, 184],
  Yawn: [179, 181, 186],
  Stretch: [186, 194, 206],
  'Sniff the ground': [158, 146, 126],
  Pant: [148, 130, 102],
  Bark: [168, 174, 184],
  'Barking 1, head back': [158, 146, 128],
  'Barking 2, head forward': [184, 196, 214],
  Howl: [179, 183, 192],
  'Shake off': [172, 170, 152],
  Scratch: [179, 181, 186],
  Dig: [180, 190, 202],
  'Give a paw': [179, 181, 186],
  Sad: [112, 96, 84],
  Scared: [100, 70, 48],
  'Brings the update': [179, 182, 190],
  'Waits at a closed door': [179, 181, 186],
  'On his back': [168, 176, 190],
  'Leans down': [156, 138, 114],
  'Picked up': [104, 102, 98],
};
// the poses he wags in, from hanging loose to as high as it goes
const WAGS = {
  Stand: [
    [146, 124, 98],
    [160, 146, 112],
    [180, 170, 142],
    [196, 196, 180],
    [204, 218, 228],
  ],
  'Walk 1': [
    [150, 132, 106],
    [160, 148, 118],
    [178, 170, 146],
    [192, 192, 178],
    [200, 212, 222],
  ],
  'Look up': [
    [144, 122, 96],
    [158, 144, 110],
    [178, 168, 140],
    [192, 192, 176],
    [200, 212, 222],
  ],
  Sit: [
    [179, 181, 186],
    [179, 182, 194],
    [180, 184, 203],
    [180, 187, 213],
    [181, 191, 224],
  ],
  'Lie down': [
    [110, 140, 184],
    [114, 148, 194],
    [118, 156, 206],
    [122, 166, 216],
    [128, 176, 228],
  ],
  Happy: [
    [152, 136, 110],
    [166, 152, 120],
    [184, 176, 150],
    [200, 202, 188],
    [208, 226, 240],
  ],
  Alert: [
    [158, 146, 126],
    [168, 158, 136],
    [182, 176, 158],
    [194, 196, 186],
    [202, 214, 220],
  ],
  'Play bow': [
    [178, 168, 148],
    [190, 182, 162],
    [204, 204, 190],
    [214, 222, 220],
    [220, 240, 254],
  ],
};
for (const [, list] of POSES)
  for (const [name, o] of list) {
    if (WAGS[name]) {
      o.wags = WAGS[name];
      o.tail = WAGS[name][0];
    } else if (TAILS[name]) o.tail = TAILS[name];
  }
const CURL = [
  [
    'back',
    K,
    'M130 560 C130 430 270 365 440 368 C620 372 760 440 762 555 C762 625 700 655 600 655 L260 655 C180 655 130 625 130 560 Z',
  ],
  [
    'thigh',
    KF,
    'M170 590 C165 510 225 465 300 470 C370 476 410 530 395 600 C385 640 350 655 300 655 L235 655 C195 655 172 632 170 590 Z',
  ],
  ['back paw', T, 'M330 618 C340 606 420 610 446 616 C468 622 470 655 446 655 L345 655 C322 655 318 632 330 618 Z'],
  ...leather('M676 425 C722 470 750 545 722 631 L700 640 C728 556 702 486 655 414 Z'),
  [
    'tail',
    K,
    'M150 560 C120 620 150 668 230 668 C300 670 350 668 400 658 C412 654 408 642 396 644 C340 650 300 648 250 640 C200 636 190 600 200 570 Z',
  ],
];
function parts(o) {
  if (!o.curl) return dog(o);
  const H = [610, 560],
    m = (q) => add(H, rot([-(q[0] - 700), q[1] - 140], -6 * rad));
  return [
    ...CURL.slice(0, 4),
    ...farSide(0, K).map(([n, c, d]) => [n, c, move(d, m)]),
    ['head', EH, move(HEAD, m)],
    ['bridge', E, move(BRIDGE, m)],
    ['muzzle', T, move(MUZZLE, m)],
    ['whisker dots', '#A75C1A', move(WHISKERS, m)],
    ['mouth line', KF, move(MOUTH_LINE, m)],
    ...NOSE.map(([n, c, d]) => [n, c, move(d, m)]),
    ...almond(EYE, 0, m, { ...EYES, ridge: '#453D39', skin: '#453D39' }),
    ['ear', E2, move(EAR, m)],
    ...CURL.slice(4),
  ];
}
export { parts, dog, POSES };
