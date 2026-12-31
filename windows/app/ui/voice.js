// His bark. A heavy dog sounds deeper than a light one, so a new breed gets its own voice from its weight.

const BARKS = [0.18, 0.63],
  EACH = 1.5; // when his mouth opens in 'bark', which repeats
let ctx = null,
  resting = 0;
const files = {};
const load = (name) =>
  (files[name] ??= fetch(`/ui/sounds/${name}.wav`)
    .then((r) => r.arrayBuffer())
    .then((b) => ctx.decodeAudioData(b))
    .catch(() => null));
/** How fast a recording plays for a dog of this weight. */
export const pitch = (kg) => Math.max(0.7, Math.min(1.6, (18 / kg) ** 0.28));

async function play(name, rate, loud) {
  ctx ??= new AudioContext();
  clearTimeout(resting);
  const sound = await load(name);
  if (!sound) return;
  await ctx.resume();
  const from = ctx.createBufferSource(),
    volume = ctx.createGain();
  from.buffer = sound;
  from.playbackRate.value = rate;
  volume.gain.value = loud;
  from.connect(volume).connect(ctx.destination);
  from.start();
  const secs = 1.5 + sound.duration / rate;
  globalThis.pc.noise?.(secs);
  clearTimeout(resting);
  resting = setTimeout(() => ctx.suspend(), 1000 * secs); // nothing stays open, or the phone would think music is playing
}
/** Call it for every picture of him. It hears when he opens his mouth. */
export function voice(d, allowed) {
  const was = d.act === d.heardAct && d.t >= d.heardAt ? d.heardAt : -1,
    now = d.t;
  d.heardAct = d.act;
  d.heardAt = now;
  if (!allowed) return;
  const rate = pitch(d.K.kg) * (0.96 + Math.random() * 0.08);
  if (d.act === 'bark')
    for (const at of BARKS) {
      const n = Math.floor((now - at) / EACH);
      if (n >= 0 && n > Math.floor((was - at) / EACH)) {
        play(at < 0.4 ? 'bark-1' : 'bark-2', rate, 0.35);
        break;
      }
    }
}
