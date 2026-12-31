// Notices a full-screen film, a game or a call, so he can watch along or get out of the way.
// It only looks at which program fills a monitor and whether a program is using the microphone. Nothing is saved or sent.
const FILM =
  /^(chrome|msedge|firefox|brave|opera|vivaldi|arc|zen|vlc|mpc-hc(64)?|mpc-be(64)?|potplayer(mini(64)?)?|mpv(net)?|smplayer|kodi|stremio.*|wmplayer|microsoft\.media\.player|video\.ui|netflix|primevideo|disneyplus|plex.*|gom|kmplayer(64)?|itunes|appletv)$/i;
const STORE_FILM = /netflix|prime video|movies|films|media player|disney|hotstar|jio|zee5|sonyliv|hulu|apple tv/i; // Windows apps share one frame, so their name decides
const CALLS =
  /^(chrome|msedge|firefox|brave|opera|vivaldi|arc|zen|zoom|(ms-?)?teams|skype|webex(mta)?|atmgr|ciscocollabhost|discord|slack|whatsapp|telegram|signal|viber|googlemeet)$|^(msteams|microsoft\.skypeapp|5319275a\.whatsappdesktop)/i;
const SHELL =
  /^(progman|workerw|shell_traywnd|windows\.ui\.core\.corewindow|xamlexplorerhostislandwindow|multitaskingviewframe|foregroundstaging)$/i;

/** What is on the monitor in front: film, game or nothing. Not sure means game, so he never sits in your way. */
function kindOf({ name, className = '', title = '' }) {
  if (SHELL.test(className)) return null;
  if (/^applicationframehost$/i.test(name)) return STORE_FILM.test(title) ? 'film' : 'game';
  return FILM.test(name) ? 'film' : 'game';
}
/** windows: front to back, with real pixels. For each monitor, the first window that hides most of it decides, whichever window you clicked last. */
function covering(windows, monitors) {
  return monitors.map((m) => {
    const w = windows.find((q) => {
      const wide = Math.min(q.x + q.width, m.x + m.width) - Math.max(q.x, m.x),
        high = Math.min(q.y + q.height, m.y + m.height) - Math.max(q.y, m.y);
      return wide > 0 && high > 0 && wide * high > (m.width * m.height) / 2;
    });
    return w && ['x', 'y', 'width', 'height'].every((k) => Math.abs(m[k] - w[k]) <= 1) ? w : null;
  });
}
const isCall = (program) => CALLS.test(program);

function windowsSense() {
  const koffi = require('koffi'),
    user = koffi.load('user32.dll'),
    kernel = koffi.load('kernel32.dll'),
    reg = koffi.load('advapi32.dll'),
    dwm = koffi.load('dwmapi.dll');
  koffi.struct('DOG_RECT', { left: 'int32', top: 'int32', right: 'int32', bottom: 'int32' });
  const GetTopWindow = user.func('void* __stdcall GetTopWindow(void* w)'),
    GetWindow = user.func('void* __stdcall GetWindow(void* w, uint32 which)'),
    IsWindowVisible = user.func('int __stdcall IsWindowVisible(void* w)'),
    IsIconic = user.func('int __stdcall IsIconic(void* w)');
  const GetWindowLongW = user.func('int32 __stdcall GetWindowLongW(void* w, int i)'),
    DwmGetWindowAttribute = dwm.func(
      'int32 __stdcall DwmGetWindowAttribute(void* w, uint32 what, _Out_ int32* out, uint32 n)',
    );
  const GetWindowRect = user.func('int __stdcall GetWindowRect(void* w, _Out_ DOG_RECT* r)');
  const GetWindowThreadProcessId = user.func('uint32 __stdcall GetWindowThreadProcessId(void* w, _Out_ uint32* pid)');
  const GetClassNameW = user.func('int __stdcall GetClassNameW(void* w, void* s, int n)'),
    GetWindowTextW = user.func('int __stdcall GetWindowTextW(void* w, void* s, int n)');
  const OpenProcess = kernel.func('void* __stdcall OpenProcess(uint32 access, int inherit, uint32 pid)'),
    CloseHandle = kernel.func('int __stdcall CloseHandle(void* h)');
  const QueryFullProcessImageNameW = kernel.func(
    'int __stdcall QueryFullProcessImageNameW(void* h, uint32 flags, void* s, _Inout_ uint32* n)',
  );
  const RegOpenKeyExW = reg.func(
      'int32 __stdcall RegOpenKeyExW(intptr key, str16 sub, uint32 o, uint32 access, _Out_ intptr* out)',
    ),
    RegCloseKey = reg.func('int32 __stdcall RegCloseKey(intptr key)');
  const RegEnumKeyExW = reg.func(
    'int32 __stdcall RegEnumKeyExW(intptr key, uint32 i, void* name, _Inout_ uint32* n, void* a, void* b, void* c, void* d)',
  );
  const RegQueryValueExW = reg.func(
    'int32 __stdcall RegQueryValueExW(intptr key, str16 name, void* a, void* type, void* data, _Inout_ uint32* n)',
  );
  const text = (f, size = 512) => {
    const b = Buffer.alloc(size * 2),
      n = f(b, size);
    return b.toString('utf16le', 0, n * 2);
  };

  const OVERLAY = 0x80 | 0x20 | 0x08000000; // tool windows, windows the mouse goes through, and ones you can't click into: overlays and my own dogs
  /** The big windows you can see, front to back. */
  function big() {
    const out = [];
    for (let w = GetTopWindow(null), i = 0; w && i < 5000; w = GetWindow(w, 2), i++) {
      if (!IsWindowVisible(w) || IsIconic(w) || GetWindowLongW(w, -20) & OVERLAY) continue;
      const r = {};
      if (!GetWindowRect(w, r) || r.right - r.left < 400 || r.bottom - r.top < 300) continue;
      const cloaked = [0];
      DwmGetWindowAttribute(w, 14, cloaked, 4);
      if (cloaked[0]) continue;
      const pid = [0];
      GetWindowThreadProcessId(w, pid);
      if (pid[0] === process.pid) continue;
      out.push({ w, pid: pid[0], x: r.left, y: r.top, width: r.right - r.left, height: r.bottom - r.top });
    }
    return out;
  }
  function program({ w, pid }) {
    let name = '';
    const h = OpenProcess(0x1000, 0, pid);
    if (h) {
      const n = [1024],
        b = Buffer.alloc(2048);
      if (QueryFullProcessImageNameW(h, 0, b, n))
        name = b
          .toString('utf16le', 0, n[0] * 2)
          .split('\\')
          .pop()
          .replace(/\.exe$/i, '');
      CloseHandle(h);
    }
    const title = /^applicationframehost$/i.test(name) ? text((b, n) => GetWindowTextW(w, b, n)) : '';
    return { name, title, className: text((b, n) => GetClassNameW(w, b, n)) };
  }
  const HKCU = -2147483647,
    READ = 0x20019,
    MIC = 'Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\microphone';
  const time = (key, name) => {
    const b = Buffer.alloc(8),
      n = [8];
    return RegQueryValueExW(key, name, null, null, b, n) ? null : Number(b.readBigUInt64LE() / 10000n) - 11644473600000;
  };
  /** Programs that use the microphone right now. Windows keeps this list itself. A crashed program can stay on it, so anything from before the PC started is ignored. */
  function microphones(path = MIC, started = Date.now() - require('node:os').uptime() * 1000) {
    const out = [],
      key = [0];
    if (RegOpenKeyExW(HKCU, path, 0, READ, key)) return out;
    for (let i = 0; i < 300; i++) {
      const b = Buffer.alloc(1024),
        n = [512];
      if (RegEnumKeyExW(key[0], i, b, n, null, null, null, null)) break;
      const name = b.toString('utf16le', 0, n[0] * 2);
      if (name === 'NonPackaged') {
        out.push(...microphones(`${path}\\${name}`, started));
        continue;
      }
      const sub = [0];
      if (RegOpenKeyExW(HKCU, `${path}\\${name}`, 0, READ, sub)) continue;
      const from = time(sub[0], 'LastUsedTimeStart'),
        to = time(sub[0], 'LastUsedTimeStop');
      RegCloseKey(sub[0]);
      if (from > started && to !== null && to < 0)
        out.push(
          name
            .split('#')
            .pop()
            .replace(/\.exe$/i, ''),
        );
    }
    RegCloseKey(key[0]);
    return out;
  }
  return { big, program, microphones };
}

/** monitors(): their full size in real pixels. Returns look(), which says what is on: { full: film, game or null for each monitor, call }. */
function sense(monitors) {
  let win = null;
  try {
    if (process.platform === 'win32') win = windowsSense();
  } catch (e) {
    console.error('He cannot notice films:', e.message);
  }
  let call = false,
    turn = 0;
  return () => {
    if (!win) return { full: [], call: false };
    try {
      if (turn++ % 3 === 0) call = win.microphones().some(isCall);
      return { full: covering(win.big(), monitors()).map((w) => w && kindOf(win.program(w))), call };
    } catch {
      return { full: [], call: false };
    }
  };
}
module.exports = { sense, covering, kindOf, isCall, windowsSense };
