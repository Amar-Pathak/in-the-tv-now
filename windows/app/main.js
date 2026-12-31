// The PC app: one see-through window per monitor for the dogs, and one normal window for setting up.
const finishing = process.argv.indexOf('--finish-update');
if (finishing > 0) {
  require('./finish.js')
    .finish(process.argv[finishing + 1], Number(process.argv[finishing + 2]))
    .finally(() => process.exit());
  return;
}
const {
  app,
  BrowserWindow,
  Menu,
  Tray,
  ipcMain,
  nativeTheme,
  net: web,
  powerMonitor,
  protocol,
  screen,
  shell,
} = require('electron');
const { randomInt } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { Roam, TIMES } = require('./roam.js');
const { link } = require('./link.js');
const { load, clean } = require('./settings.js');
const { sense } = require('./sense.js');
const { Updates, PAGE } = require('./update.js');
const { handOver, tidy } = require('./finish.js');

const SPLIT = process.argv.includes('--split'); // pretend one monitor is two, for testing
const id = Array.from({ length: 16 }, () => randomInt(36).toString(36)).join(''); // new every time, says nothing about you
const shared = app.isPackaged ? process.resourcesPath : path.join(__dirname, '../..');
const folders = { ui: path.join(__dirname, 'ui'), dog: path.join(shared, 'dog'), art: path.join(shared, 'art') },
  ICON = path.join(folders.art, 'icon/icon.ico');
const file = () => path.join(app.getPath('userData'), 'settings.json');
const ready = new WeakSet(); // windows whose page has loaded
let windows = [],
  places = new Map(),
  dogs = [],
  settings,
  setup,
  tray,
  roam,
  net,
  problem = '',
  inside = false,
  asleep = false,
  away = [],
  film = [],
  quiet = false,
  day,
  updates;
const DAY = 24 * 3600e3,
  HOUR = Number(process.env.DOG_HOUR ?? NaN); // DOG_HOUR=22.5 pretends it is that time, for testing
const hour = () => (HOUR >= 0 ? HOUR : day.hourOf(new Date()));

app.userAgentFallback = 'In the TV now'; // all that GitHub hears when he looks for an update, nothing about this PC
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);
function serve(request) {
  const [, top, ...rest] = decodeURIComponent(new URL(request.url).pathname).split('/');
  const root = Object.hasOwn(folders, top) && folders[top],
    wanted = root && path.join(root, ...rest);
  if (!wanted || !wanted.startsWith(root + path.sep) || !fs.existsSync(wanted))
    return new Response('', { status: 404 });
  return web.fetch(pathToFileURL(wanted).toString());
}
const page = (win, name) => {
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.loadURL(`app://pc/ui/${name}`);
};
const pageSettings = {
  preload: path.join(__dirname, 'preload.js'),
  nodeIntegration: false,
  contextIsolation: true,
  sandbox: true,
  backgroundThrottling: false,
};

function areas() {
  let list = screen
    .getAllDisplays()
    .map((d) => d.workArea)
    .sort((a, b) => a.x - b.x || a.y - b.y);
  if (SPLIT)
    list = list.flatMap((a) => {
      const w = Math.floor(a.width / 2);
      return [
        { ...a, width: w },
        { ...a, x: a.x + w, width: w },
      ];
    });
  return list.map((a) => ({ ...a, y: a.y + 1, height: a.height - 1 })); // never quite full screen, so Windows doesn't take it for a game
}
/** The monitors he may be on: not the one with your game, and none during a call. */
const free = () => windows.map((_, i) => i).filter((i) => !away[i]);
/** About one dog for every 1.2 dog lengths, on all monitors together. */
const howMany = () =>
  Math.max(
    1,
    Math.min(
      8,
      areas().reduce((n, a) => n + Math.floor(a.width / (a.height * 0.252 * 1.7)), 0),
    ),
  );

function openWindows() {
  const old = windows;
  windows = areas().map((bounds) => {
    const win = new BrowserWindow({
      ...bounds,
      title: 'In the TV now',
      frame: false,
      transparent: true,
      hasShadow: false,
      resizable: false,
      movable: false,
      focusable: false,
      skipTaskbar: true,
      show: false,
      webPreferences: pageSettings,
    });
    win.setAlwaysOnTop(true, 'screen-saver');
    win.setIgnoreMouseEvents(true, { forward: true }); // clicks go to whatever is underneath
    win.once('ready-to-show', () => {
      win.setBounds(bounds);
      if (settings.on && !away[windows.indexOf(win)]) win.showInactive();
    });
    win.webContents.on('did-finish-load', () => {
      ready.add(win);
      share();
    });
    page(win, 'dogs.html');
    return win;
  });
  for (const p of places.values()) {
    p.at = Math.min(p.at, windows.length - 1);
    p.enter = null;
  }
  for (const win of old) win.destroy();
  away = [];
  film = [];
  roam.room = howMany();
}

/** Tells each monitor's window which dogs it holds. */
function share() {
  const list = free(),
    some = () => (list.length ? list[randomInt(list.length)] : randomInt(windows.length));
  const edge = { left: list[0], right: list.at(-1) }; // he comes in at the outer edge he should come from
  for (const d of dogs) {
    const p = places.get(d.home);
    if (!p || p.trip !== d.trip)
      places.set(d.home, { trip: d.trip, at: edge[d.side] ?? p?.backTo ?? some(), enter: null });
  }
  for (const home of places.keys())
    if (!dogs.some((d) => d.home === home)) {
      const p = places.get(home);
      if (p.backTo === undefined) places.delete(home);
      else p.trip = -1;
    }
  windows.forEach((win, i) => {
    if (win.isDestroyed() || !ready.has(win)) return;
    win.webContents.send('dogs', {
      dogs: dogs
        .filter((d) => places.get(d.home).at === i)
        .map((d) => ({
          ...d,
          enter: places.get(d.home).enter,
          turn: places.get(d.home).turn,
          mine: d.home === id,
          lonely: d.home === id && settings.touched > 0 && Date.now() - settings.touched > DAY,
        })),
      next: { left: i > 0 && !away[i - 1], right: i < windows.length - 1 && !away[i + 1] },
      dark: nativeTheme.shouldUseDarkColors,
      away: !!away[i] || inside || !settings.on,
      hidden: !win.isVisible(),
      open: settings.open,
      loud: settings.sound && !away.some(Boolean) && !film.some(Boolean),
      friends: settings.friends,
      film: !!film[i],
      filmSide: film[i] ? null : film[i - 1] ? 'left' : film[i + 1] ? 'right' : null,
      quiet,
      hints: settings.hints,
      update: bring() ? updates.newest.replace(/\.0$/, '') : null,
      hour: HOUR >= 0 ? HOUR : null,
    });
  });
  if (inside)
    for (const d of dogs) if (d.leaving) setTimeout(() => roam.ranOff(d.home, d.trip, Date.now(), 'left'), 900); // he runs out of the app's own room
  tellSetup();
}

const state = () => ({
  ...settings,
  friends: undefined,
  inside,
  silent: roam.silent,
  scale: scaleOf(setup),
  nearby: roam.nearby(),
  version: app.getVersion(),
  update: { ...updates.state(), bring: bring() },
  others: roam.peers.size,
  problem,
  home: !settings.hasDog || !roam.dog || (roam.dog.at === id && roam.dog.phase !== 'between'),
});
/** His real size on the monitor the app is on, as far as it fits in the app. */
const scaleOf = (win) =>
  Math.min(0.43, (screen.getDisplayMatching((win ?? windows[0]).getBounds()).workArea.height * 0.252) / 620);
/** He only brings the news until you say it can wait. */
const bring = () =>
  ['news', 'ready'].includes(updates.at) && !(settings.skip === updates.newest && Date.now() < settings.skipUntil);
const DO = {
  get: () => updates.get(),
  stop: () => updates.stop(),
  page: () => shell.openExternal(PAGE),
  seen: () => updates.set('none'),
  later: () => {
    change({ skip: updates.newest, skipUntil: Date.now() + (updates.at === 'ready' ? DAY : 7 * DAY) });
    setup?.close();
  },
  install: () => {
    if (updates.ready) {
      handOver(updates.ready, path.dirname(app.getPath('exe')));
      app.quit();
    }
  },
};
function lookForUpdate() {
  if (!app.isPackaged || !settings.ready || !settings.on || !settings.tell) return;
  roam.app = updates.newest;
  updates.check(Date.now(), roam.newestApp);
}
let told = '';
function tellSetup() {
  const now = JSON.stringify(state());
  if (setup && ready.has(setup) && now !== told) {
    told = now;
    setup.webContents.send('state', state());
  }
}
/** While you look at the app he is in there, and when you turn to something else he is back on your screen. He is never in two places. */
let turning;
function goInside(yes) {
  clearTimeout(turning);
  turning = setTimeout(
    () => {
      const now = yes && settings.ready && settings.on;
      if (now !== inside) {
        inside = now;
        share();
      }
    },
    yes ? 0 : 300,
  );
}
function openSetup(at = '') {
  if (setup) {
    setup.show();
    setup.focus();
    if (at) setup.webContents.send('go', at);
    return;
  }
  told = '';
  setup = new BrowserWindow({
    width: 960,
    height: 540,
    useContentSize: true,
    resizable: false,
    maximizable: false,
    title: 'In the TV now',
    icon: ICON,
    backgroundColor: '#F7F5F2',
    show: false,
    webPreferences: pageSettings,
  });
  setup.removeMenu();
  setup.setContentSize(960, 540);
  setup.once('ready-to-show', () => setup?.show());
  setup.webContents.on('did-finish-load', () => {
    if (!setup) return;
    ready.add(setup);
    tellSetup();
    if (at) setup.webContents.send('go', at);
  });
  setup.on('focus', () => goInside(true));
  for (const what of ['blur', 'minimize', 'hide']) setup.on(what, () => goInside(false));
  setup.on('closed', () => {
    setup = null;
    goInside(false);
  });
  page(setup, 'setup.html');
}

const save = () => {
  fs.writeFileSync(file() + '.new', JSON.stringify(settings, null, 2));
  fs.renameSync(file() + '.new', file());
};
function change(next) {
  const before = settings;
  settings = clean({ ...settings, ...next });
  if (settings.ready && !settings.touched) settings.touched = Date.now();
  save();
  if (!settings.tell && before.tell) {
    updates.forget();
    roam.app = null;
  }
  roam.look = settings.look;
  roam.name = settings.name;
  roam.wantsDog = settings.ready && settings.hasDog;
  roam.open = settings.ready && settings.on && settings.open;
  roam.room = howMany();
  if (settings.on !== before.on) power();
  if (!before.ready && setup?.isFocused()) goInside(true);
  roam.refresh();
  share();
  if (settings.ready && (settings.open !== before.open || (!before.ready && settings.open))) door(settings.open);
}
/** Off is really off: he comes home, nobody visits, and nothing is sent, heard or looked up until you switch him on again. The app itself stays. */
function power() {
  active();
  goInside(!!setup?.isFocused());
  if (!settings.on) {
    inside = false;
    updates.stop();
    setTimeout(() => {
      if (!settings.on) for (const win of windows) win.hide();
    }, TIMES.off);
    return;
  }
  windows.forEach((win, i) => {
    if (!away[i]) win.showInactive();
  });
  listen();
}
/** With the door closed nothing listens. The first time it opens only after the screen that explains the Windows question, because opening it makes Windows ask. */
function connect() {
  if (!roam.silent && settings.warned)
    net ??= link(
      (m, from) => roam.receive(m, Date.now(), from),
      (e) => {
        problem = `WiFi link problem: ${e.code}`;
      },
    );
  else if (net) {
    setTimeout((old) => old.close(), 300, net);
    net = null;
    problem = '';
  } // the goodbye goes out first
}
let savedAt = 0;
function touched(now) {
  settings.touched = now;
  if (now - savedAt > 60000) {
    savedAt = now;
    save();
  }
}
const active = () => {
  roam.active = settings.on && !asleep && free().length > 0;
  roam.film = film.some(Boolean);
};

let look,
  usedAt = Date.now(),
  busySince = 0;
/** Once a second: is there a film, a game or a call, and are you working? */
function watchPc() {
  if (!settings.on) return;
  const now = Date.now(),
    idle = powerMonitor.getSystemIdleTime(),
    { full, call } = look();
  if (idle > 20) busySince = 0;
  else busySince ||= now;
  const isQuiet = busySince > 0 && now - busySince > 60000;
  if (idle < 5 && now - usedAt > 2 * 3600e3) feel('greet');
  usedAt = Math.max(usedAt, now - idle * 1000);
  const on = (i, kind) => !SPLIT && full[i] === kind,
    films = windows.map((_, i) => !call && on(i, 'film')),
    gone = windows.map((_, i) => call || on(i, 'game'));
  if (films.every((v, i) => v === !!film[i]) && isQuiet === quiet && gone.every((g, i) => g === !!away[i])) return;
  const before = away;
  film = films;
  quiet = isQuiet;
  away = gone;
  active();
  gone.forEach((g, i) => {
    const win = windows[i];
    if (g === !!before[i]) return;
    if (!g) {
      if (settings.on) win.showInactive();
      return;
    }
    setTimeout(() => {
      // he runs off first, then comes in on a free monitor
      if (!away[i] || win.isDestroyed()) return;
      win.hide();
      for (const p of places.values())
        if (p.at === i && free().length) Object.assign(p, { at: free()[randomInt(free().length)], enter: null });
      share();
    }, TIMES.off);
  });
  share();
}
/** Windows can stop passing the mouse on after the PC slept, so ask for it again. */
function listen() {
  const all = windows.filter((w) => !w.isDestroyed());
  for (const win of all) win.setIgnoreMouseEvents(true);
  for (const win of all) {
    win.setIgnoreMouseEvents(true, { forward: true });
    if (ready.has(win)) win.webContents.send('awake');
  }
}
/** The doors only show while they open or shut. */
function door(open) {
  if (!settings.on) return;
  windows.forEach((win, i) => {
    if (!away[i] && !win.isDestroyed() && ready.has(win))
      win.webContents.send('door', {
        open,
        left: i === 0,
        right: i === windows.length - 1,
        kind: settings.hasDog ? settings.look[0] : 'D',
      });
  });
}
/** Something he notices, on every monitor: you are back, or another screen turned on. */
function feel(what) {
  for (const w of windows) if (!w.isDestroyed() && ready.has(w)) w.webContents.send('feel', what);
}
let near = 0,
  nearAt = Date.now() - 9.5 * 60000;
/** Another screen turned on nearby, and he hears it. Not more than once in ten minutes. */
function lookAround(now) {
  const n = [...roam.peers.values()].filter((p) => p.active).length;
  if (n > near && now - nearAt > 600000) {
    nearAt = now;
    feel('near');
  }
  near = n;
}

const menu = () =>
  Menu.buildFromTemplate([
    { label: 'Open the app', click: () => openSetup() },
    ...(['news', 'ready', 'loading'].includes(updates.at)
      ? [{ label: `See version ${updates.newest.replace(/\.0$/, '')}`, click: () => openSetup('update') }]
      : []),
    {
      label: `Switch ${settings.hasDog ? 'him ' : ''}${settings.on ? 'off' : 'on'}`,
      enabled: settings.ready,
      click: () => change({ on: !settings.on }),
    },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]);

if (!app.requestSingleInstanceLock()) app.quit();
else
  app.whenReady().then(async () => {
    protocol.handle('app', serve);
    day = await import(pathToFileURL(path.join(folders.dog, 'day.js')));
    look = sense(() =>
      screen
        .getAllDisplays()
        .map((d) => ({ d, a: d.workArea }))
        .sort((p, q) => p.a.x - q.a.x || p.a.y - q.a.y)
        .map(({ d }) => screen.dipToScreenRect(null, d.bounds)),
    );
    settings = load(file());
    updates = new Updates({
      version: app.getVersion(),
      app: path.dirname(app.getPath('exe')),
      temp: path.join(app.getPath('userData'), 'update'),
      fetch: (url, o) => web.fetch(url, o),
      ...(process.env.DOG_UPDATE && { page: process.env.DOG_UPDATE }),
      changed: () => {
        if (roam) share();
      },
    });
    if (app.isPackaged && settings.tell && settings.on) updates.start();
    if (process.argv.includes('--updated')) {
      updates.at = 'done';
      tidy(path.dirname(app.getPath('exe')));
    } else if (process.argv.includes('--not-updated') && updates.found) updates.at = 'stopped';
    roam = new Roam({
      id,
      look: settings.look,
      name: settings.name,
      kind: 'pc',
      hasDog: settings.ready && settings.hasDog,
      open: settings.ready && settings.on && settings.open,
      send: (m) => net?.send(m),
      touched,
      times: {
        ...TIMES,
        get stay() {
          return day.stayFor(hour());
        },
      },
      show: (list) => {
        dogs = list;
        share();
      },
    });
    openWindows();
    active();

    const from = (e) => windows.findIndex((w) => !w.isDestroyed() && w.webContents === e.sender);
    const dogsOnly = (name, f) =>
      ipcMain.on(name, (e, ...a) => {
        const i = from(e);
        if (i >= 0) f(i, ...a);
      });
    const setupOnly = (name, f) =>
      ipcMain.on(name, (e, ...a) => {
        if (setup && e.sender === setup.webContents) f(...a);
      });
    dogsOnly('over-dog', (i, over) => windows[i].setIgnoreMouseEvents(over !== true, { forward: true }));
    dogsOnly('ran-off', (_i, home, trip, side) => roam.ranOff(home, trip, Date.now(), side));
    dogsOnly('menu', () => tray.popUpContextMenu(menu(), screen.getCursorScreenPoint()));
    dogsOnly('cross', (i, home, trip, side, how) => {
      const p = places.get(home),
        to = i + (side === 'right' ? 1 : -1);
      if (!p || p.trip !== trip || p.at !== i) return;
      if (!windows[to] || away[to])
        p.turn = how?.stride?.at; // a game or a call just took that monitor, so he turns around
      else Object.assign(p, { at: to, enter: { side: side === 'right' ? 'left' : 'right', ...how } });
      share();
    });
    const thrownFrom = (i, home) => {
      const p = places.get(home);
      if (p) p.backTo = i;
    };
    ipcMain.handle('can-fetch', (e, home) => from(e) >= 0 && roam.canFetch(home));
    dogsOnly('thrown', (i, home, trip, toy) => {
      if (roam.thrown(home, trip, toy, Date.now())) thrownFrom(i, home);
    });
    dogsOnly('back', (_i, home) => {
      const p = places.get(home);
      if (p) delete p.backTo;
    });

    dogsOnly('playing', (_i, home, trip, you) => roam.keep(home, trip, Date.now(), you === true));
    dogsOnly('did', (_i, hint) => {
      if (Number.isInteger(hint) && hint >= 0 && hint < 6 && !((settings.hints >> hint) & 1)) {
        settings.hints |= 1 << hint;
        save();
        share();
      }
    });

    dogsOnly('met', (_i, who) => {
      if (!settings.friends.includes(who)) {
        settings = clean({ ...settings, friends: [...settings.friends, who] });
        save();
      }
    });

    setupOnly('change', (next) => {
      if (next && typeof next === 'object') change(next);
    });
    setupOnly('call-home', () => roam.callHome(Date.now()));
    setupOnly('close', () => setup.close());
    setupOnly('update', (what) => {
      if (Object.hasOwn(DO, what)) DO[what]();
    });
    dogsOnly('see-update', () => openSetup('update'));

    let refit;
    const later = () => {
      clearTimeout(refit);
      refit = setTimeout(openWindows, 500);
    };
    for (const what of ['display-added', 'display-removed', 'display-metrics-changed']) screen.on(what, later);
    for (const [what, on] of [
      ['lock-screen', false],
      ['suspend', false],
      ['unlock-screen', true],
      ['resume', true],
    ])
      powerMonitor.on(what, () => {
        asleep = !on;
        active();
        if (on) listen();
      });
    nativeTheme.on('updated', share);

    tray = new Tray(ICON);
    tray.setToolTip('In the TV now');
    tray.on('click', () => openSetup());
    tray.on('right-click', () => tray.popUpContextMenu(menu()));
    app.on('second-instance', () => openSetup());
    const tick = () => {
      const now = Date.now();
      roam.tick(now);
      connect();
      lookAround(now);
      tellSetup();
    };
    const clocks = [setInterval(tick, 100), setInterval(watchPc, 1000), setInterval(lookForUpdate, 60000)];
    setTimeout(lookForUpdate, 5000);
    if (!settings.ready) openSetup();
    else if (['done', 'stopped'].includes(updates.at)) openSetup('update');

    let said = false;
    app.on('before-quit', (e) => {
      if (said) return;
      said = true;
      e.preventDefault();
      roam.bye();
      clocks.forEach(clearInterval); // the windows are gone in a moment
      setTimeout(() => app.quit(), 150);
    });
  });
app.on('window-all-closed', () => {}); // the dogs stay when the app window is closed
