// Bundles src/scrambler.js and the parts of cubing.js it uses into one script.
//   npm ci && npm run build     (writes ../vendor/scrambler.js)
import { build } from 'esbuild';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const chunks = path.join(here, 'node_modules/cubing/dist/lib/cubing/chunks');
const r = await build({
  entryPoints: [path.join(here, 'src/scrambler.js')],
  outfile: process.argv[2] || path.join(here, '../vendor/scrambler.js'),
  bundle: true, format: 'iife', platform: 'browser', target: 'es2022', minify: true, legalComments: 'none', metafile: true,
  alias: { 'cubing-chunks': chunks },
  external: ['node:worker_threads'],
  banner: { js: '/* Cube timer scrambler. Contains cubing.js 0.66.1 (https://js.cubing.net), licensed MPL-2.0: see LICENSE-cubing.md. Source and build script: scrambler/ in the cube-timer repository. */' }
});
const o = Object.values(r.metafile.outputs)[0];
console.log('built', Math.round(o.bytes / 1024) + ' KB');
for (const [k, v] of Object.entries(o.inputs).sort((a, b) => b[1].bytesInOutput - a[1].bytesInOutput).slice(0, 12)) console.log('  ', Math.round(v.bytesInOutput / 1024) + ' KB', k);
