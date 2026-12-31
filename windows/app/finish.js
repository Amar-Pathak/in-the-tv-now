// The last step of an update. The new app runs from its download folder, puts itself in the place of the old one and starts it there.
const path = require('node:path');
const { spawn } = require('node:child_process');
const OLD = 'before the update',
  EXE = 'In the TV now.exe';
const sleep = (ms) =>
  new Promise((f) => {
    setTimeout(f, ms);
  });
const runs = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
async function patient(f, tries = 40) {
  for (let i = 1; ; i++)
    try {
      return f();
    } catch (e) {
      if (i >= tries) throw e;
      await sleep(250);
    }
}

/** Only touches what belongs to the app, because the folder may hold other things of yours. If anything goes wrong, the old app is put back. */
async function swap(fs, from, to, tries) {
  const old = path.join(to, OLD),
    moved = [],
    added = [];
  fs.rmSync(old, { recursive: true, force: true });
  fs.mkdirSync(old);
  try {
    for (const name of fs.readdirSync(from)) {
      const now = path.join(to, name);
      if (fs.existsSync(now)) {
        await patient(() => fs.renameSync(now, path.join(old, name)), tries);
        moved.push(name);
      }
      added.push(name);
      fs.cpSync(path.join(from, name), now, { recursive: true });
    }
    return true;
  } catch {
    for (const name of added)
      try {
        fs.rmSync(path.join(to, name), { recursive: true, force: true });
      } catch {
        /* the next line says whether it matters */
      }
    for (const name of moved)
      await patient(() => fs.renameSync(path.join(old, name), path.join(to, name)), tries).catch(() => {});
    return false;
  }
}
const passOn = () => process.argv.filter((a) => /^--(user-data-dir|remote-debugging-port)=/.test(a));
const start = (exe, args) => spawn(exe, args, { detached: true, stdio: 'ignore' }).unref();

/** Called by the old app, just before it quits. */
const handOver = (ready, app) =>
  start(path.join(ready, EXE), ['--finish-update', app, String(process.pid), ...passOn()]);
async function finish(to, pid) {
  const fs = require('original-fs');
  for (let i = 0; i < 80 && runs(pid); i++) await sleep(250);
  const good = await swap(fs, path.dirname(process.execPath), to);
  start(path.join(to, EXE), [good ? '--updated' : '--not-updated', ...passOn()]);
}
/** The old app is not needed any more. */
function tidy(app) {
  const fs = require('original-fs');
  setTimeout(() => {
    try {
      fs.rmSync(path.join(app, OLD), { recursive: true, force: true });
    } catch {
      /* next time */
    }
  }, 8000);
}
module.exports = { swap, finish, handOver, tidy };
