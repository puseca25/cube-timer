// Cube timer desktop app (Windows).
// Serves the same timer page the website uses from inside the app, and talks to the
// GAN Smart Timer through bin/gan-bridge.exe, which uses Windows' own Bluetooth stack.
const { app, BrowserWindow, protocol, net, ipcMain, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { pathToFileURL } = require('url');

// Portable: keep solves and settings in a folder next to the exe, so the app and its
// data travel together (a USB stick, a synced folder). Falls back to AppData if that
// folder can't be written.
const portableDir = process.env.PORTABLE_EXECUTABLE_DIR;
if (portableDir) {
  const dataDir = path.join(portableDir, 'Cube timer data');
  try { fs.mkdirSync(dataDir, { recursive: true }); fs.accessSync(dataDir, fs.constants.W_OK); app.setPath('userData', dataDir); } catch {}
}

if (!app.requestSingleInstanceLock()) app.quit();

const updater = require('./updater');

// app://cube-timer/ is a secure origin, so the page, its scramble worker and localStorage behave as on the website
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }
]);

const WEB = path.join(__dirname, 'web');
const BRIDGE = app.isPackaged
  ? path.join(process.resourcesPath, 'bin', 'gan-bridge.exe')
  : path.join(__dirname, 'bin', 'gan-bridge.exe');

let win = null;
let bridge = null;

function stopBridge() {
  const p = bridge; bridge = null;
  if (p && p.exitCode === null) { try { p.kill(); } catch {} }
}

function startBridge(want) {
  stopBridge();
  if (process.platform !== 'win32') { send('bt:line', 'E The Bluetooth helper runs on Windows only.'); return; }
  const arg = /^[0-9A-Fa-f]{12}$/.test(String(want || '')) ? String(want) : '0';
  let p;
  try { p = spawn(BRIDGE, [arg], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (e) { send('bt:line', 'E ' + (e && e.message || e)); return; }
  bridge = p;
  let buf = '';
  p.stdout.setEncoding('utf8');
  p.stdout.on('data', ch => {
    if (bridge !== p) return;
    buf += ch; let i;
    while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (line) send('bt:line', line); }
  });
  p.on('error', e => { if (bridge !== p) return; bridge = null; send('bt:exit', String(e && e.message || e)); });
  p.on('exit', code => { if (bridge !== p) return; bridge = null; send('bt:exit', 'The Bluetooth helper stopped (code ' + code + ').'); });
}

function send(ch, v) { if (win && !win.isDestroyed()) win.webContents.send(ch, v); }

ipcMain.on('bt:start', (e, want) => startBridge(want));
ipcMain.on('bt:stop', () => stopBridge());
ipcMain.handle('app:info', () => ({ version: app.getVersion(), web: updater.state().web, portable: !!portableDir, data: app.getPath('userData') }));
ipcMain.on('app:openData', () => shell.openPath(app.getPath('userData')));

function createWindow() {
  win = new BrowserWindow({
    width: 1100, height: 760, minWidth: 360, minHeight: 520,
    backgroundColor: '#0e0f11',
    title: 'Cube timer',
    icon: path.join(WEB, 'icons', 'icon-512.png'),
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, spellcheck: false, backgroundThrottling: false }
  });
  win.loadURL('app://cube-timer/index.html');
  // links (GitHub token page and so on) open in the normal browser, never inside the app
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://cube-timer/')) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); } });
  win.on('closed', () => { win = null; stopBridge(); });
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  // the page comes from the newest downloaded update this app can run, else from the copy built in
  updater.init(WEB);
  protocol.handle('app', req => {
    const u = new URL(req.url), root = updater.root();
    let rel = decodeURIComponent(u.pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.normalize(path.join(root, rel));
    if (!file.startsWith(root + path.sep)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  createWindow();
  updater.start(() => win);
});

app.on('window-all-closed', () => { stopBridge(); app.quit(); });
app.on('before-quit', stopBridge);
app.on('will-quit', () => updater.quitting());
