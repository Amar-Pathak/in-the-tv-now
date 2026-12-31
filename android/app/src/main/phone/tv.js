// The TV: the same first screens as the PC, a home of its own (home.js), and the remote moves between the buttons.
{
  pc.asks = ['allow'];
  pc.wide = true;
  if (Math.abs(innerWidth - 960) > 20) document.documentElement.style.zoom = innerWidth / 960; // drawn for 960 wide, whatever the TV calls its size

  const middle = (r) => [(r.left + r.right) / 2, (r.top + r.bottom) / 2],
    isChoice = (n) => n.getAttribute('role') === 'radio';
  /** The nearest thing in that direction. A row of choices counts once, as the one that is chosen. */
  function nearest(from, all, way) {
    const a = from.getBoundingClientRect(),
      [ax, ay] = middle(a);
    let best = null,
      least = Infinity;
    for (const n of all) {
      if (
        n === from ||
        (isChoice(n) && (n.parentElement === from.parentElement || n.getAttribute('aria-checked') !== 'true'))
      )
        continue;
      const b = n.getBoundingClientRect(),
        [bx, by] = middle(b);
      const gap = { up: a.top - b.bottom, down: b.top - a.bottom, left: a.left - b.right, right: b.left - a.right }[
        way
      ];
      if (gap < -4) continue;
      const cost = way === 'up' || way === 'down' ? gap * 10 + Math.abs(bx - ax) : gap + Math.abs(by - ay) * 3;
      if (cost < least) {
        least = cost;
        best = n;
      }
    }
    return best;
  }
  phone.remote = (way) => {
    const page = document.querySelector('main:not([hidden])'),
      all = [...page.querySelectorAll('button:enabled, input')].filter((n) => n.offsetWidth),
      at = document.activeElement;
    if (!all.includes(at)) return (page.querySelector('.main') ?? all[0])?.focus();
    if (way === 'ok') return at.id === 'name' ? app.keyboard(true) : at.click();
    if (isChoice(at) && (way === 'left' || way === 'right')) {
      const next = way === 'left' ? at.previousElementSibling : at.nextElementSibling;
      if (next && isChoice(next)) {
        next.click();
        return next.focus();
      }
    }
    nearest(at, all, way)?.focus();
  };
  let here = null; // where the remote is, always marked
  (function mark() {
    requestAnimationFrame(mark);
    const at = document.activeElement;
    if (at === here) return;
    here?.classList.remove('here');
    here = at;
    if (at !== document.body) at.classList.add('here');
  })();
  /** This TV has no page for it that an app can open. */
  phone.noPage = () => {
    document.getElementById('steps').textContent =
      "Some TVs don't have this page. The project page on GitHub shows how to allow it from a computer.";
  };
  addEventListener(
    'keydown',
    (e) => {
      // the name is typed, so on to his colours
      if (e.key !== 'Enter' || e.target.id !== 'name') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      app.keyboard(false);
      phone.remote('down');
    },
    true,
  );
}
