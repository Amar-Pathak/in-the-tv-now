// Runs inside the finished app: can it still see what is on the screen? Packing it wrong once hid every film from him.
const path = require('node:path'),
  { execFileSync } = require('node:child_process');
const folder = path.join(__dirname, 'dist', 'In the TV now-win32-x64');
const code = `const w = require(${JSON.stringify(path.join(folder, 'resources', 'app.asar', 'sense.js'))}).windowsSense(); w.big(); w.microphones(); console.log('ok')`;
const said = execFileSync(path.join(folder, 'In the TV now.exe'), ['-e', code], {
  env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
  encoding: 'utf8',
});
if (said.trim() !== 'ok') throw new Error('The finished app cannot see films: ' + said);
console.log('The finished app sees films, games and calls.');
