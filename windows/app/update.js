// New versions: looks on my GitHub page for one, fetches it when you say so, and checks it really comes from me.
const { createHash, createPublicKey, verify } = require('node:crypto');
const { execFile } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { isVersion, newer, short } = require('./roam.js');
const release = require('./release.json');

const DAY = 24 * 3600e3,
  HOUR = 3600e3,
  BIGGEST = 600e6,
  FILE = 'In-the-TV-now-windows.zip';
// Without a page he never looks for updates.
const PAGE = release.repo && `https://github.com/${release.repo}/releases`;

/** The signed note that comes with every release. Null if anything about it is wrong. */
function read(text, key = release.key, part = 'pc') {
  try {
    const { data, sign } = JSON.parse(text);
    if (
      !verify(
        'sha256',
        Buffer.from(data),
        createPublicKey({ key: Buffer.from(key, 'base64'), format: 'der', type: 'spki' }),
        Buffer.from(sign, 'base64'),
      )
    )
      return null;
    const { version, notes, [part]: file } = JSON.parse(data);
    if (
      !isVersion(version) ||
      !Number.isSafeInteger(file.size) ||
      file.size <= 0 ||
      file.size > BIGGEST ||
      !/^[0-9a-f]{64}$/.test(file.sha256)
    )
      return null;
    return {
      version,
      notes: (Array.isArray(notes) ? notes : [])
        .filter((n) => typeof n === 'string')
        .slice(0, 3)
        .map((n) => short(n, 60)),
      size: file.size,
      sha256: file.sha256,
    };
  } catch {
    return null;
  }
}

class Updates {
  /** version: the one that runs now. app: its folder. temp: a folder of our own for the download. */
  constructor({ version, app, temp, fetch, page = PAGE, key = release.key, unpack = unzip, changed = () => {} }) {
    Object.assign(this, {
      version,
      app,
      temp,
      fetch,
      page,
      key,
      unpack,
      changed,
      at: 'none',
      found: null,
      got: 0,
      triedAt: -Infinity,
    });
    this.note = path.join(temp, 'latest.json');
  }
  get newest() {
    return this.found?.version ?? this.version;
  }
  state() {
    const { at, found, got } = this;
    return at === 'none'
      ? { at }
      : at === 'done'
        ? { at, version: this.version }
        : { at, version: found.version, notes: found.notes, size: found.size, got };
  }
  set(at) {
    this.at = at;
    this.changed();
  }

  start() {
    try {
      fs.rmSync(path.join(this.temp, 'new'), { recursive: true, force: true });
    } catch {
      /* still closing after an update, so next time */
    }
    try {
      this.checkedAt = fs.statSync(this.note).mtimeMs;
      this.take(fs.readFileSync(this.note, 'utf8'));
    } catch {
      this.checkedAt = -Infinity;
    }
  }
  take(text) {
    const n = read(text, this.key);
    if (n && newer(n.version, this.newest)) {
      this.found = n;
      this.set('news');
    }
  }
  /** Once a day. told: another device knows a version we don't, so it is worth a look now. */
  async check(now, told = null) {
    if (!this.page || ['loading', 'ready'].includes(this.at) || now - this.triedAt < HOUR) return;
    if (now - this.checkedAt < DAY && !(isVersion(told) && newer(told, this.newest))) return;
    this.triedAt = now;
    try {
      const r = await this.fetch(`${this.page}/latest/download/update.json`, { signal: AbortSignal.timeout(20000) }),
        text = r.ok ? await r.text() : '';
      if (text.length > 10000) return;
      fs.mkdirSync(this.temp, { recursive: true });
      fs.writeFileSync(this.note, text);
      this.checkedAt = now;
      if (this.at !== 'loading') this.take(text);
    } catch {
      /* no internet, so he looks again in an hour */
    }
  }
  forget() {
    this.stop();
    this.found = null;
    if (this.at !== 'none') this.set('none');
  }

  async get() {
    if (!this.found || this.at === 'loading' || this.at === 'ready') return;
    const { found } = this,
      folder = path.join(this.temp, 'new'),
      zip = path.join(folder, FILE),
      stop = (this.stopping = new AbortController());
    this.got = 0;
    this.set('loading');
    let file;
    try {
      mayWrite(this.app);
      fs.rmSync(folder, { recursive: true, force: true });
      fs.mkdirSync(folder, { recursive: true });
      const r = await this.fetch(`${this.page}/download/v${found.version}/${FILE}`, { signal: stop.signal }),
        hash = createHash('sha256');
      if (!r.ok) throw new Error(`no file, ${r.status}`);
      file = await fs.promises.open(zip, 'w');
      let quiet;
      const wait = () => {
        clearTimeout(quiet);
        quiet = setTimeout(() => stop.abort(), 30000);
      };
      wait();
      try {
        for await (const bytes of r.body) {
          wait();
          this.got += bytes.length;
          if (this.got > found.size) throw new Error('too big');
          hash.update(bytes);
          await file.write(bytes);
        }
      } finally {
        clearTimeout(quiet);
      }
      await file.close();
      file = null;
      if (this.got !== found.size || hash.digest('hex') !== found.sha256) throw new Error('not the file I made');
      await this.unpack(zip, folder);
      fs.rmSync(zip);
      if (stop.signal.aborted) throw new Error('stopped');
      this.set('ready');
    } catch (e) {
      await file?.close().catch(() => {});
      fs.rmSync(folder, { recursive: true, force: true });
      if (this.stopping === stop && this.at === 'loading') {
        this.problem = e.message;
        this.set(this.byYou ? 'news' : 'stopped');
      }
    }
    this.byYou = false;
  }
  /** You pressed Stop. */
  stop() {
    if (this.at === 'loading') {
      this.byYou = true;
      this.stopping.abort();
    }
  }
  /** Where the new app waits, once it is here. */
  get ready() {
    return this.at === 'ready' ? path.join(this.temp, 'new', 'In the TV now-win32-x64') : null;
  }
}

function mayWrite(folder) {
  const f = path.join(folder, `.try-${process.pid}`);
  fs.writeFileSync(f, '');
  fs.rmSync(f);
}
const unzip = (zip, to) =>
  new Promise((ok, no) => {
    execFile(
      path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe'),
      ['-xf', zip, '-C', to],
      { windowsHide: true },
      (e) => (e ? no(e) : ok()),
    );
  });

module.exports = { Updates, read, PAGE, FILE };
