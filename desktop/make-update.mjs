// Builds the update feed the desktop app checks on every launch (see updater.js):
//   update/            copy this folder's contents to puseca-site/timer/desktop/ and deploy
//     update.json      versions, notes, and the SHA-256 and size of every file
//     index.html, …    the page and its files, exactly as the app runs them (web/, after npm run sync)
//
//   node make-update.mjs [--shell] [--notes "text"] [--version x.y.z] [--prev path-or-url] [--web dir] [--dist dir] [--out dir]
//
// --shell   this release has a new desktop app too: lists dist/Cube-timer-<v>-portable.exe and
//           -x64.zip, which must be uploaded to the GitHub release v<v>. Without it, the app part
//           is carried over from the live feed (or --prev), and people only get the new page.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const pkg = JSON.parse(fs.readFileSync(path.join(here, 'package.json'), 'utf8'));
const version = opt('--version', pkg.version), web = path.resolve(here, opt('--web', 'web')), out = path.resolve(here, opt('--out', 'update'));
const dist = path.resolve(here, opt('--dist', 'dist')), FEED = 'https://puseca.com/timer/desktop/';
const repo = 'https://github.com/puseca25/cube-timer/releases/download/';
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('version must be x.y.z: ' + version);
if (!fs.existsSync(path.join(web, 'index.html'))) throw new Error('no page in ' + web + ': run npm run sync first');

const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const walk = (d, pre = '') => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name), pre + e.name + '/') : [pre + e.name]);

let shell;
if (args.includes('--shell')) {
  shell = { version };
  for (const [kind, name] of [['portable', `Cube-timer-${version}-portable.exe`], ['zip', `Cube-timer-${version}-x64.zip`]]) {
    const f = path.join(dist, name);
    if (!fs.existsSync(f)) throw new Error('missing ' + f + ': run npm run dist first');
    shell[kind] = { url: opt('--base', repo + 'v' + version + '/') + name, sha256: sha(f), size: fs.statSync(f).size };
  }
} else {
  const prev = opt('--prev', FEED + 'update.json');
  let m = null;
  try { m = /^https?:/.test(prev) ? await (await fetch(prev, { cache: 'no-store' })).json() : JSON.parse(fs.readFileSync(prev, 'utf8')); }
  catch (e) { console.warn('No previous feed at ' + prev + ' (' + e.message + '): the app part is left out, so only the page updates.'); }
  shell = m && m.shell;
}

fs.rmSync(out, { recursive: true, force: true });
const files = {};
for (const rel of walk(web).sort()) {
  if (rel.startsWith('.')) continue;
  const src = path.join(web, ...rel.split('/')), dst = path.join(out, ...rel.split('/'));
  fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst);
  files[rel] = { sha256: sha(src), size: fs.statSync(src).size };
}
// the oldest app that can run this page: the newest app release, or 1.1.0 (the first that updates itself)
const manifest = { version, minShell: opt('--min-shell', shell ? shell.version : '1.1.0'), notes: opt('--notes', ''), date: new Date().toISOString().slice(0, 10), files };
if (shell) manifest.shell = shell;
fs.writeFileSync(path.join(out, 'update.json'), JSON.stringify(manifest, null, 1) + '\n');
console.log(`update ${version}: ${Object.keys(files).length} files` + (shell ? `, app ${shell.version}` : ', no app part') + ` -> ${out}`);
