// Makes the files for a release, signed, in dist. The version is the one in windows/app/package.json, for all three apps.
// Needs JAVA_HOME and ANDROID_HOME. Run: node tools/release.mjs "What is new" "One more thing"
import { createHash, sign } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { KEYS, RELEASE, ROOT } from './paths.mjs';

const { read, FILE } = createRequire(import.meta.url)('../windows/app/update.js');
const { repo } = JSON.parse(fs.readFileSync(RELEASE, 'utf8'));
if (!repo) throw new Error('Put the GitHub address, like name/project, in windows/app/release.json first.');
const notes = process.argv.slice(2),
  app = path.join(ROOT, 'windows/app'),
  android = path.join(ROOT, 'android'),
  out = path.join(ROOT, 'dist'),
  APK = 'In-the-TV-now.apk';
if (!notes.length || notes.length > 3 || notes.some((n) => n.length > 60))
  throw new Error('Say what is new in one to three lines of at most 60 letters.');
const { version } = JSON.parse(fs.readFileSync(path.join(app, 'package.json'), 'utf8')),
  run = (line, cwd) => execFileSync(line, { cwd, shell: true, stdio: 'inherit' });

run('npm run exe', app);
run(`${process.platform === 'win32' ? '.\\gradlew.bat' : './gradlew'} --offline -q :app:assembleRelease`, android);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
execFileSync(path.join(process.env.SystemRoot, 'System32/tar.exe'), [
  '-a',
  '-cf',
  path.join(out, FILE),
  '-C',
  path.join(app, 'dist'),
  'In the TV now-win32-x64',
]);
fs.copyFileSync(path.join(android, 'app/build/outputs/apk/release/app-release.apk'), path.join(out, APK));

const about = (name) => {
  const bytes = fs.readFileSync(path.join(out, name));
  return { size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
};
const data = JSON.stringify({ version, notes, pc: about(FILE), android: about(APK) });
const note = JSON.stringify({
  data,
  sign: sign('sha256', Buffer.from(data), fs.readFileSync(path.join(KEYS, 'updates.pem'))).toString('base64'),
});
if (!read(note) || !read(note, undefined, 'android'))
  throw new Error('The apps would not accept this release. Does the key in release.json belong to updates.pem?');
fs.writeFileSync(path.join(out, 'update.json'), note);
console.log(
  `Version ${version} is in ${out}. On GitHub it goes into a release with the tag v${version}, all three files.`,
);
