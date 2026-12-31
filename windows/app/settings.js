// What this PC remembers: your dog, whether he is switched on, the door, whether he may be heard, which dogs met here, which hints you have done, when you last touched him and which update can wait. Stays on this PC.
const fs = require('node:fs');
const { short, isLook, isVersion } = require('./roam.js');
const START = {
  ready: false,
  hasDog: true,
  name: '',
  look: 'D.0.0.0.0.',
  on: true,
  open: true,
  sound: true,
  warned: false,
  hints: 0,
  touched: 0,
  tell: true,
  skip: '',
  skipUntil: 0,
  friends: [],
};
const MOST = 60; // pairs of dogs, the newest are at the end
const isPair = (v) => typeof v === 'string' && v.length <= 100 && !/\p{C}/u.test(v);
function clean(s) {
  const out = { ...START };
  if (!s || typeof s !== 'object') return out;
  for (const k of ['ready', 'hasDog', 'on', 'open', 'sound', 'warned', 'tell'])
    if (typeof s[k] === 'boolean') out[k] = s[k];
  if (typeof s.name === 'string') out.name = short(s.name);
  if (isLook(s.look)) out.look = s.look;
  if (s.warned === undefined) out.warned = out.ready; // from before that screen existed
  if (Number.isInteger(s.hints) && s.hints >= 0 && s.hints < 64) out.hints = s.hints;
  if (Number.isSafeInteger(s.touched) && s.touched > 0) out.touched = s.touched;
  if (isVersion(s.skip) && Number.isSafeInteger(s.skipUntil))
    Object.assign(out, { skip: s.skip, skipUntil: s.skipUntil });
  if (Array.isArray(s.friends)) out.friends = s.friends.filter(isPair).slice(-MOST);
  return out;
}
function load(file) {
  try {
    return clean(JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch {
    return clean(null);
  }
}
module.exports = { load, clean };
