// The doors: a few lines at the sides of the screen that open or shut, then fade away.
import { el } from '/dog/view.js';
const INK = '#2B2624',
  LIGHT = '#F3E9DA';
const WHOOSH = [
  [0.3, 0.26, -0.012],
  [0.5, 0.42, 0.014],
  [0.7, 0.22, 0.014],
]; // how high, how long, how bent
const ease = (v) => {
  v = Math.max(0, Math.min(1, v));
  return v * v * (3 - 2 * v);
};

/** tall: the door's height in pixels, floor: where his feet are. Shown for about a second. */
export function showDoor(svg, { open, sides, tall, floor, width, dark }) {
  const wide = tall * 0.42,
    thick = Math.max(2.5, tall / 61),
    done = [];
  for (const side of sides) {
    const g = el('g', {
      fill: 'none',
      stroke: dark ? LIGHT : INK,
      'stroke-width': thick,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      opacity: 0,
      transform: side === 'right' ? `translate(${width} 0) scale(-1 1)` : '',
    });
    const frame = el('path'),
      lines = WHOOSH.map(([y, long, bend]) =>
        el('path', { d: `M0 ${floor - tall * (1 - y)} q${(tall * long) / 2} ${tall * bend * 2} ${tall * long} 0` }),
      );
    g.append(frame, ...lines);
    svg.append(g);
    done.push({ g, frame, lines });
  }
  const start = performance.now(),
    LONG = 1.2;
  return (now) => {
    const t = (now - start) / 1000,
      k = ease((t - 0.3) / 0.38),
      swing = open ? k : 1 - k;
    for (const { g, frame, lines } of done) {
      if (t > LONG) {
        g.remove();
        continue;
      }
      g.setAttribute('opacity', Math.min(ease(t / 0.25), 1 - ease((t - 0.82) / 0.36)).toFixed(3));
      const x = wide * swing,
        drop = tall * 0.07 * (1 - swing) * swing * 4; // the free edge swings towards you on its way
      frame.setAttribute(
        'd',
        `M${-thick} ${floor - tall} L${wide} ${floor - tall} L${wide} ${floor}` +
          (swing < 0.98
            ? ` M${wide - x} ${floor - tall + drop} L${wide - x} ${floor - drop * 0.4} M${wide} ${floor - tall} L${wide - x} ${floor - tall + drop}`
            : ''),
      );
      lines.forEach((l, i) => {
        const p = ease((t - 0.3 - i * 0.04) / 0.5),
          from = -tall * 0.3,
          to = wide * (1.1 + (i === 1 ? 0.1 : 0));
        l.setAttribute(
          'transform',
          `translate(${(open ? from + (to - from) * p : to + (from - to) * p).toFixed(1)} 0)`,
        );
        l.setAttribute('opacity', p > 0 ? 1 : 0);
      });
    }
    return t <= LONG;
  };
}
