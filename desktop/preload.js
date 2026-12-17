// What the timer page may use from the desktop app: the native Bluetooth helper, and nothing else.
const { contextBridge, ipcRenderer } = require('electron');

const lineCbs = [], exitCbs = [];
ipcRenderer.on('bt:line', (e, l) => lineCbs.forEach(f => { try { f(l); } catch {} }));
ipcRenderer.on('bt:exit', (e, m) => exitCbs.forEach(f => { try { f(m); } catch {} }));
const upCbs = [];
ipcRenderer.on('up:status', (e, s) => upCbs.forEach(f => { try { f(s); } catch {} }));

contextBridge.exposeInMainWorld('ctNative', {
  platform: process.platform,
  bt: {
    start: want => ipcRenderer.send('bt:start', String(want || '0')),
    stop: () => ipcRenderer.send('bt:stop'),
    onLine: f => { if (typeof f === 'function') lineCbs.push(f); },
    onExit: f => { if (typeof f === 'function') exitCbs.push(f); }
  },
  info: () => ipcRenderer.invoke('app:info'),
  update: {
    state: () => ipcRenderer.invoke('up:state'),
    onState: f => { if (typeof f === 'function') upCbs.push(f); },
    check: () => ipcRenderer.send('up:check'),
    apply: () => ipcRenderer.invoke('up:apply')
  },
  openData: () => ipcRenderer.send('app:openData')
});
