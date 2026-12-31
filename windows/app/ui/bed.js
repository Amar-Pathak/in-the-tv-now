// His bed, for when he is out. With a dog it has his ball and his letter on the tag, without one both are missing.
import { el } from '/dog/view.js';
const line = (d, stroke, w) => el('path', { d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round' }),
  shape = (d, fill) => el('path', { d, fill });

export function bed(letter) {
  const g = [
    el('ellipse', { cx: 150, cy: 122, rx: 142, ry: 8, fill: '#1A1A1A', 'fill-opacity': 0.2 }),
    shape('M20 84C16 34 62 10 150 10C238 10 284 34 280 84H20Z', '#7E4224'),
    shape('M42 78C42 46 88 34 150 34C212 34 258 46 258 78H42Z', '#5A2D17'),
    shape('M44 86C44 62 90 50 150 50C210 50 256 62 256 86L250 100H50L44 86Z', '#E8D8C0'),
    shape('M88 72C104 63 128 60 148 61C168 62 180 67 186 73C172 81 104 82 88 72Z', '#D3BC9C'),
    line('M74 30C95 23 120 20 150 20C180 20 205 23 226 30', '#9A5A36', 5),
  ];
  if (letter !== undefined)
    g.push(
      el('circle', { cx: 215, cy: 65, r: 15.9, fill: '#D6DB45' }),
      line('M204.2 53.7C212.7 59.3 212.7 70.7 204.2 76.3', '#F7F5F2', 2.3),
      line('M225.8 53.7C217.3 59.3 217.3 70.7 225.8 76.3', '#F7F5F2', 2.3),
    );
  g.push(
    shape(
      'M8 82C6 58 28 48 48 58C72 72 104 84 150 84C196 84 228 72 252 58C272 48 294 58 292 82C291 108 278 123 252 123H48C22 123 9 108 8 82Z',
      '#8F4D2B',
    ),
    line('M20 72C24 61 36 60 47 67C73 82 106 93 150 93C194 93 227 82 253 67C264 60 276 61 280 72', '#A9683F', 5),
    line('M66 100C62 106 60 112 60 118M234 100C238 106 240 112 240 118', '#6B3519', 3),
    el('circle', { cx: 150, cy: 91.7, r: 2.6, fill: 'none', stroke: '#8A8178', 'stroke-width': 1.3 }),
    el('circle', { cx: 150, cy: 107.4, r: 13.1, fill: '#D9A93A' }),
  );
  const tag = el('text', {
    x: 150,
    y: 112.4,
    'font-size': 14,
    'font-weight': 700,
    'text-anchor': 'middle',
    fill: '#2B2523',
  });
  tag.textContent = letter ?? '';
  g.push(tag);
  return el('svg', { viewBox: '0 0 300 132', class: 'bed', 'aria-hidden': 'true' }, ...g);
}
