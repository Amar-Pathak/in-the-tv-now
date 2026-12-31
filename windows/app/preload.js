const { contextBridge, ipcRenderer } = require('electron');
const on = (name) => (f) => ipcRenderer.on(name, (_e, news) => f(news));
const send =
  (name) =>
  (...a) =>
    ipcRenderer.send(name, ...a);
contextBridge.exposeInMainWorld('pc', {
  onDogs: on('dogs'),
  onDoor: on('door'),
  onAwake: on('awake'),
  onState: on('state'),
  onGo: on('go'),
  onFeel: on('feel'),
  over: send('over-dog'),
  ranOff: send('ran-off'),
  cross: send('cross'),
  menu: send('menu'),
  thrown: send('thrown'),
  back: send('back'),
  playing: send('playing'),
  did: send('did'),
  met: send('met'),
  seeUpdate: send('see-update'),
  canFetch: (home) => ipcRenderer.invoke('can-fetch', home),
  change: send('change'),
  callHome: send('call-home'),
  close: send('close'),
  update: send('update'),
});
