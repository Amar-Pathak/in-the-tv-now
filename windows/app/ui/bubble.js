// Hold still on a dog and a speech bubble says his name and where he lives.
import { el } from '/dog/view.js';
const INK = '#1A1A1A',
  LONG = 4000,
  HIGH = 58,
  TAIL = 11;
const HOMES = { pc: 'Lives on the PC', phone: 'Lives on the phone', tv: 'Lives on the TV' };
export const homeOf = (dog) => (dog.mine ? 'Lives here' : (HOMES[dog.kind] ?? 'Just visiting'));
const line = (s, y, size, weight, fill, font) => {
  const t = el('text', {
    x: 0,
    y,
    'font-size': size,
    'font-weight': weight,
    'text-anchor': 'middle',
    fill,
    ...(font && { 'font-family': font }),
  });
  t.textContent = s;
  return t;
};

export class Bubble {
  constructor(svg) {
    this.all = el('g', { class: 'hint', display: 'none' });
    svg.append(this.all);
    this.pet = null;
  }
  get tall() {
    return HIGH + TAIL + 8;
  }
  /** words: something else to say than who he is, for as long as he is busy with it. */
  show(pet, now, words = null) {
    const a = line(words?.[0] ?? (pet.name || 'No name yet'), 28, 22, 700, INK, 'Zilla Slab, serif'),
      b = line(words?.[1] ?? pet.lives, 47, 13, 500, '#5C5C5C');
    this.all.replaceChildren(a, b);
    this.all.setAttribute('display', 'inline');
    this.w = Math.max(a.getComputedTextLength(), b.getComputedTextLength(), 60) + 36;
    this.tail = el('path', { fill: '#fff' });
    this.all.prepend(
      el('rect', { x: -this.w / 2, y: 0, width: this.w, height: HIGH, rx: 18, fill: '#fff' }),
      this.tail,
    );
    this.pet = pet;
    this.began = now;
    this.until = now + (words ? 30000 : LONG);
    this.busy = words && pet.busy;
  }
  hide() {
    this.pet = null;
    this.all.setAttribute('display', 'none');
  }
  /** head: { x, top } in pixels on this screen. */
  draw(now, wide, head) {
    if (!this.pet) return;
    if (now > this.until || !head || (this.busy && this.pet.busy !== this.busy)) return this.hide();
    const x = Math.max(this.w / 2 + 8, Math.min(wide - this.w / 2 - 8, head.x)),
      y = Math.max(8, head.top - HIGH - TAIL - 4),
      at = Math.max(-this.w / 2 + 24, Math.min(this.w / 2 - 24, head.x - x));
    const k = Math.min(1, (now - this.began) / 160, (this.until - now) / 250);
    this.tail.setAttribute('d', `M${at - 10} ${HIGH - 1}L${at} ${HIGH + TAIL}L${at + 10} ${HIGH - 1}Z`);
    this.all.setAttribute('opacity', k.toFixed(2));
    this.all.setAttribute('transform', `translate(${x.toFixed(1)} ${(y + 8 * (1 - k)).toFixed(1)})`);
  }
}
