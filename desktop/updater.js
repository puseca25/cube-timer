// Automatic updates, Steam style: every launch (and every 6 hours) the app checks puseca.com,
// downloads what changed in the background and swaps it in, so the next launch is new.
//
// Two kinds of update, both described by update.json on the feed:
//   content: the timer page and its files (small). Saved to <data>/updates/web-<version>/ and
//            served from there; it can apply on the spot by reloading the window.
//   app:     a new desktop app (Electron, Bluetooth helper). The portable exe is downloaded beside
//            itself and takes its place when the app closes (its launcher keeps the exe locked
//            while it runs); the zip build is unpacked and copied over its folder after it quits.
// Every file is checked against the SHA-256 in update.json before it is used.
const { app, net, ipcMain, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const crypto = require('crypto');
const { spawn, spawnSync } = require('child_process');

const FEED = (process.env.CT_UPDATE_FEED || 'https://puseca.com/timer/desktop/').replace(/\/?$/, '/');
const SHELL = app.getVersion();
const EXE = process.env.PORTABLE_EXECUTABLE_FILE || '';
const INSTALL = EXE ? 'portable' : app.isPackaged ? 'zip' : 'dev';
const EVERY = 6 * 3600 * 1000;

const okV = v => /^\d+\.\d+\.\d+$/.test(String(v));
function cmpV(a, b) {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0 ? 1 : -1; }
  return 0;
}

let UP = '', bundled = '', root = '', busy = false, getWin = () => null, pending = null, relaunching = false, lastSent = 0;
const S = { state: 'idle', kind: '', version: '', progress: 0, error: '', notes: '', checkedAt: 0, web: SHELL, shell: SHELL, install: INSTALL };

let later = null;
function send(force) {
  const now = Date.now();
  // progress is sent at most 4 times a second, and the latest value always gets through
  if (!force && now - lastSent < 250) { if (!later) later = setTimeout(() => { later = null; send(true); }, 250 - (now - lastSent)); return; }
  clearTimeout(later); later = null;
  lastSent = now;
  for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send('up:status', { ...S });
}
function set(o, force = true) { Object.assign(S, o); send(force); }

/* ---------- startup: pick the newest page this app can run, tidy up ---------- */
function init(web) {
  bundled = root = web;
  UP = path.join(app.getPath('userData'), 'updates');
  try { fs.mkdirSync(UP, { recursive: true }); } catch {}
  let best = null;
  for (const d of safeList(UP)) {
    const m = /^web-(\d+\.\d+\.\d+)$/.exec(d); if (!m) continue;
    let info = null; try { info = JSON.parse(fs.readFileSync(path.join(UP, d, '.ok'), 'utf8')); } catch {}
    if (!info || cmpV(info.minShell || '0.0.0', SHELL) > 0 || cmpV(m[1], SHELL) <= 0) continue;
    if (!best || cmpV(m[1], best.v) > 0) best = { v: m[1], dir: path.join(UP, d) };
  }
  if (best) { root = best.dir; S.web = best.v; }
  // anything not in use: older pages, half-finished downloads, a zip update that has been applied
  for (const d of safeList(UP)) {
    const full = path.join(UP, d);
    if (full === root || d === 'pending.json' || d === 'apply-update.log') continue;
    if (/^app-/.test(d) && fs.existsSync(path.join(UP, 'pending.json'))) continue;
    rm(full);
  }
  // a downloaded app update still waiting to go in (the app was closed in a way that skipped it) stays ready
  try { pending = JSON.parse(fs.readFileSync(path.join(UP, 'pending.json'), 'utf8')); } catch { pending = null; }
  const usable = pending && pending.kind === INSTALL && okV(pending.version) && cmpV(pending.version, SHELL) > 0
    && (INSTALL === 'zip' ? fs.existsSync(pending.stage || '') : pending.file === EXE + '.update' && fs.existsSync(pending.file));
  if (!usable) { if (pending) { rm(path.join(UP, 'pending.json')); if (INSTALL === 'zip') rm(pending.stage || ''); } pending = null; }
  if (EXE) { rm(EXE + '.old'); if (!pending) rm(EXE + '.update'); }
  if (pending) Object.assign(S, { state: 'ready', kind: 'app', version: pending.version, progress: 1 });
  return root;
}
const safeList = d => { try { return fs.readdirSync(d); } catch { return []; } };
function rm(p) { if (!p) return; try { fs.rmSync(p, { recursive: true, force: true }); } catch {} }

/* ---------- network ---------- */
async function getJSON(url) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 15000);
  let r;
  try { r = await net.fetch(url + '?t=' + Date.now(), { signal: ac.signal, cache: 'no-store' }); }
  catch (e) { const er = new Error('offline'); er.offline = true; throw er; }
  finally { clearTimeout(t); }
  if (r.status === 404) return {};   // nothing published yet: same as up to date
  if (!r.ok) throw new Error('The update server answered ' + r.status);
  return r.json();
}
// streams url to file, hashing as it goes; a stall of 30 s gives up
async function download(url, file, want, onBytes) {
  const ac = new AbortController(); let t = setTimeout(() => ac.abort(), 30000);
  let r;
  try { r = await net.fetch(url, { signal: ac.signal, cache: 'no-store' }); }
  catch { clearTimeout(t); const er = new Error('offline'); er.offline = true; throw er; }
  if (!r.ok) { clearTimeout(t); throw new Error('Download failed (' + r.status + ')'); }
  const h = crypto.createHash('sha256'), ws = fs.createWriteStream(file), rd = r.body.getReader();
  const done = new Promise((res, rej) => { ws.on('finish', res); ws.on('error', rej); });
  try {
    for (;;) {
      const { done: end, value } = await rd.read();
      if (end) break;
      clearTimeout(t); t = setTimeout(() => ac.abort(), 30000);
      h.update(value);
      if (!ws.write(value)) await new Promise(res => ws.once('drain', res));
      onBytes && onBytes(value.length);
    }
  } catch (e) { ws.destroy(); rm(file); const er = new Error('The download was interrupted'); er.offline = true; throw er; }
  finally { clearTimeout(t); }
  ws.end(); await done;
  if (want && h.digest('hex') !== String(want).toLowerCase()) { rm(file); throw new Error('A downloaded file didn’t match its checksum, so it wasn’t used'); }
}
function shaFile(file) {
  return new Promise(res => { const h = crypto.createHash('sha256'), s = fs.createReadStream(file); s.on('data', d => h.update(d)); s.on('end', () => res(h.digest('hex'))); s.on('error', () => res('')); });
}
function writable(dir) {
  const probe = path.join(dir, '.ct-write-test-' + process.pid);
  try { fs.writeFileSync(probe, '1'); fs.rmSync(probe); return true; } catch { return false; }
}

/* ---------- checking ---------- */
// downloads come over https; a local test feed (CT_UPDATE_FEED=http://127.0.0.1:…/) may serve its own files
const okUrl = u => /^https:\/\//.test(String(u)) || (/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(FEED) && String(u).startsWith(FEED));
const hasShell = m => {
  const s = m && m.shell, a = s && s[INSTALL];
  return !!(INSTALL !== 'dev' && s && okV(s.version) && cmpV(s.version, SHELL) > 0 && a && okUrl(a.url) && /^[0-9a-f]{64}$/i.test(a.sha256));
};
const hasContent = m => okV(m.version) && cmpV(m.version, S.web) > 0 && cmpV(m.minShell || '0.0.0', SHELL) <= 0 && m.files && typeof m.files === 'object';

async function check() {
  if (busy || S.state === 'ready') { send(true); return; }
  busy = true; set({ state: 'checking', error: '', progress: 0 });
  try {
    const m = await getJSON(FEED + 'update.json');
    S.checkedAt = Date.now(); S.notes = String(m.notes || '').slice(0, 500);
    if (hasShell(m)) await getApp(m);
    else if (hasContent(m)) await getContent(m);
    else set({ state: 'current', kind: '', version: '' });
  } catch (e) {
    set({ state: e.offline ? 'offline' : 'error', error: e.offline ? '' : String(e && e.message || e), progress: 0 });
  } finally { busy = false; }
}

async function getContent(m) {
  const v = m.version, dir = path.join(UP, 'web-' + v), tmp = dir + '.partial';
  const files = Object.entries(m.files).filter(([rel, f]) => f && /^[0-9a-f]{64}$/i.test(f.sha256));
  for (const [rel] of files) if (!/^[\w.\- ]+(\/[\w.\- ]+)*$/.test(rel) || rel.split('/').some(p => p === '..' || p === '.')) throw new Error('The update lists a file it shouldn’t: ' + rel);
  if (!files.some(([rel]) => rel === 'index.html')) throw new Error('The update has no page');
  rm(tmp); await fsp.mkdir(tmp, { recursive: true });
  const total = files.reduce((a, [, f]) => a + (Number(f.size) || 1), 0); let got = 0;
  set({ state: 'downloading', kind: 'content', version: v, progress: 0 });
  for (const [rel, f] of files) {
    const out = path.join(tmp, ...rel.split('/')), have = path.join(root, ...rel.split('/'));
    await fsp.mkdir(path.dirname(out), { recursive: true });
    if (fs.existsSync(have) && await shaFile(have) === f.sha256.toLowerCase()) await fsp.copyFile(have, out);   // unchanged: no download
    else await download(FEED + rel.split('/').map(encodeURIComponent).join('/'), out, f.sha256);
    got += Number(f.size) || 1;
    set({ progress: Math.min(1, got / total) }, false);
  }
  await fsp.writeFile(path.join(tmp, '.ok'), JSON.stringify({ version: v, minShell: m.minShell || '0.0.0', notes: S.notes }));
  rm(dir); await fsp.rename(tmp, dir);
  S.next = dir;
  set({ state: 'ready', kind: 'content', version: v, progress: 1 });
}

async function getApp(m) {
  const v = m.shell.version, a = m.shell[INSTALL];
  let size = Number(a.size) || 0, got = 0;
  const tick = n => { got += n; set({ progress: size ? Math.min(1, got / size) : 0 }, false); };
  if (INSTALL === 'portable') {
    const dir = path.dirname(EXE);
    if (!writable(dir)) throw new Error('This folder is read-only, so the app can’t update itself here. Download the new version from GitHub instead.');
    set({ state: 'downloading', kind: 'app', version: v, progress: 0 });
    // the portable launcher keeps its own exe locked while it runs, so the new exe waits beside it
    // and takes its place as soon as the app closes (see afterExit)
    const tmp = EXE + '.update';
    await download(a.url, tmp, a.sha256, tick);
    pending = { kind: 'portable', version: v, file: tmp };
    await fsp.writeFile(path.join(UP, 'pending.json'), JSON.stringify(pending));
    set({ state: 'ready', kind: 'app', version: v, progress: 1 });
    return;
  }
  // zip build: unpack beside the data, copy over the app's folder once it has quit
  const inst = path.dirname(process.execPath);
  if (!writable(inst)) throw new Error('The app’s folder is read-only, so it can’t update itself. Download the new version from GitHub instead.');
  set({ state: 'downloading', kind: 'app', version: v, progress: 0 });
  const zip = path.join(UP, 'app-' + v + '.zip'), stage = path.join(UP, 'app-' + v);
  await download(a.url, zip, a.sha256, tick);
  rm(stage);
  await ps(`Expand-Archive -LiteralPath ${q(zip)} -DestinationPath ${q(stage)} -Force`);
  rm(zip);
  if (!fs.existsSync(path.join(stage, path.basename(process.execPath)))) { rm(stage); throw new Error('The downloaded update is missing the app'); }
  pending = { kind: 'zip', version: v, stage, inst };
  await fsp.writeFile(path.join(UP, 'pending.json'), JSON.stringify(pending));
  set({ state: 'ready', kind: 'app', version: v, progress: 1 });
}

/* ---------- applying ---------- */
const q = s => "'" + String(s).replace(/'/g, "''") + "'";
const PSARGS = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass'];
// runs a script that outlives the app. A detached PowerShell can exit without running anything, and
// an ordinary child is closed with the app, so a short-lived PowerShell starts it with Start-Process.
function psDetached(script) {
  const file = path.join(UP, 'apply-update.ps1'), log = path.join(UP, 'apply-update.log');
  fs.writeFileSync(file, '\ufeff' + `$log = ${q(log)}; function Note($m) { Add-Content -LiteralPath $log -Value ((Get-Date -Format s) + ' ' + $m) }
Note 'waiting for the app to close'
${script}
Note 'done'
`, 'utf8');
  const cmd = `Start-Process -FilePath powershell.exe -WindowStyle Hidden -ArgumentList ${q(PSARGS.join(' ') + ' -File "' + file + '"')}`;
  spawnSync('powershell.exe', [...PSARGS, '-EncodedCommand', Buffer.from(cmd, 'utf16le').toString('base64')], { windowsHide: true, stdio: 'ignore', timeout: 15000 });
}
function ps(script) {
  return new Promise((res, rej) => {
    const enc = Buffer.from('$ErrorActionPreference = "Stop"; ' + script, 'utf16le').toString('base64');
    const p = spawn('powershell.exe', [...PSARGS, '-EncodedCommand', enc], { windowsHide: true, stdio: 'ignore' });
    p.on('error', rej); p.on('exit', c => c === 0 ? res() : rej(new Error('Unpacking the update failed')));
  });
}
// waits for this app (every process of its exe, and the portable launcher) to exit, puts a downloaded
// app update in place, and starts the app again if asked
function afterExit(relaunch) {
  const exe = EXE || process.execPath, pj = q(path.join(UP, 'pending.json'));
  let s = `Wait-Process -Id ${process.pid} -ErrorAction SilentlyContinue; $t = Get-Date;
while ((Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq ${q(process.execPath)} }) -and ((Get-Date) - $t).TotalSeconds -lt 30) { Start-Sleep -Milliseconds 200 }
`;
  if (EXE) s += `Wait-Process -Id ${process.ppid} -Timeout 60 -ErrorAction SilentlyContinue
`;
  if (pending && pending.kind === 'zip') s += `Note 'copying version ${pending.version} in'
robocopy ${q(pending.stage)} ${q(pending.inst)} /E /R:10 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null
Note "robocopy exit code $LASTEXITCODE"
if ($LASTEXITCODE -lt 8) { Remove-Item -LiteralPath ${q(pending.stage)} -Recurse -Force -ErrorAction SilentlyContinue; Remove-Item -LiteralPath ${pj} -Force -ErrorAction SilentlyContinue }
`;
  if (pending && pending.kind === 'portable') s += `Note 'swapping in version ${pending.version}'
for ($i = 0; $i -lt 30; $i++) {
  try { Move-Item -LiteralPath ${q(EXE)} -Destination ${q(EXE + '.old')} -Force -ErrorAction Stop } catch { Start-Sleep -Seconds 1; continue }
  try { Move-Item -LiteralPath ${q(pending.file)} -Destination ${q(EXE)} -Force -ErrorAction Stop } catch { Move-Item -LiteralPath ${q(EXE + '.old')} -Destination ${q(EXE)} -Force; Note "swap failed: $_"; break }
  Remove-Item -LiteralPath ${q(EXE + '.old')} -Force -ErrorAction SilentlyContinue; Remove-Item -LiteralPath ${pj} -Force -ErrorAction SilentlyContinue; Note 'swapped'; break
}
`;
  if (relaunch) s += `Note 'starting the app again'
Start-Process -FilePath ${q(exe)}
`;
  psDetached(s);
}
function apply() {
  if (S.state !== 'ready') return false;
  if (S.kind === 'content' && S.next) {
    root = S.next; S.web = S.version; S.next = '';
    set({ state: 'current', kind: '', version: '', progress: 0 });
    const w = getWin(); if (w && !w.isDestroyed()) w.webContents.reloadIgnoringCache();
    return true;
  }
  if (S.kind === 'app') { relaunching = true; afterExit(true); app.quit(); return true; }
  return false;
}
// an app update that has been downloaded goes in when the app closes, so the next launch is new
function quitting() { if (!relaunching && pending) { relaunching = true; afterExit(false); } }

function start(win) {
  getWin = win;
  ipcMain.handle('up:state', () => ({ ...S }));
  ipcMain.on('up:check', () => { check(); });
  ipcMain.handle('up:apply', () => apply());
  setTimeout(check, 4000);
  setInterval(check, EVERY);
}

module.exports = { init, start, quitting, root: () => root, state: () => ({ ...S }) };
