// Cube timer scrambler: WCA scrambles for every official event, and a picture of each scrambled puzzle.
//
// Built from cubing.js (https://js.cubing.net, MPL-2.0) with esbuild into vendor/scrambler.js: see build.mjs.
// It is one plain script that runs as a Web Worker. Where workers are unavailable the page can load it as a
// normal script instead and call self.CTScrambler directly.
//
//   postMessage({ id, ev })        -> { id, s, pic }   a new scramble for a WCA event id, with its picture
//   postMessage({ id, ev, s })     -> { id, s, pic }   the picture of a given scramble
//   pic is { n, f } for NxN cubes (f = face letters in U R F D L B order), { clock } for Clock (18 hand positions)
//   or { box, p } for the rest (p = [colour, polygon points] pairs)
import { random333Scramble, random333OrientedScramble, addOrientationSuffix, setIsInsideWorker, initialize333 } from "cubing-chunks/chunk-QOLD6GH2.js";
import { puzzles } from "cubing-chunks/chunk-6R47S6MP.js";
import { random444Scramble } from "cubing-chunks/search-dynamic-solve-4x4x4-KNSBAM7Q.js";
import { wasmRandomScrambleForEvent } from "cubing-chunks/twips-IMF5RNH5.js";

setIsInsideWorker(true);

// 4x4 blindfolded: random orientation, written as rotations
const ROT = [[null, "x", "x2", "x'", "z", "z'"], [null, "y", "y2", "y'"]];

async function scramble(ev) {
  switch (ev) {
    case "333": case "333oh": return (await random333Scramble()).toString();
    case "333bf": return (await random333OrientedScramble()).toString();
    case "444": return (await random444Scramble()).toString();
    case "444bf": return addOrientationSuffix(await random444Scramble(), ROT).toString();
    case "222":
      return (await wasmRandomScrambleForEvent(ev)).experimentalSimplify({ puzzleSpecificSimplifyOptions: { quantumMoveOrder: () => 4 } }).toString();
    case "555": case "666": case "777": case "555bf": case "333fm":
    case "minx": case "pyram": case "skewb": case "sq1": case "clock":
      return (await wasmRandomScrambleForEvent(ev)).toString();
  }
  throw new Error("unknown event " + ev);
}

/* ---- NxN cubes: turn the stickers themselves, so every size up to 7x7 draws the same way ---- */
const SIZE = { 222: 2, 333: 3, "333oh": 3, "333bf": 3, "333fm": 3, 444: 4, "444bf": 4, 555: 5, "555bf": 5, 666: 6, 777: 7 };
const TURN = {
  R: [0, 1, v => [v[0], v[2], -v[1]]], L: [0, -1, v => [v[0], -v[2], v[1]]],
  U: [1, 1, v => [-v[2], v[1], v[0]]], D: [1, -1, v => [v[2], v[1], -v[0]]],
  F: [2, 1, v => [v[1], -v[0], v[2]]], B: [2, -1, v => [-v[1], v[0], v[2]]]
};
const ROTS = { x: "R", y: "U", z: "F" };
const AT = {   // face -> sticker at (row, column), as seen in the net; c(k) runs from -(n-1) to n-1
  U: (r, c) => [[c, 9, r], [0, 1, 0]], R: (r, c) => [[9, -r, -c], [1, 0, 0]], F: (r, c) => [[c, -r, 9], [0, 0, 1]],
  D: (r, c) => [[c, -9, -r], [0, -1, 0]], L: (r, c) => [[-9, -r, c], [-1, 0, 0]], B: (r, c) => [[-c, -r, -9], [0, 0, -1]]
};
function cubeFaces(n, s) {
  const m = n - 1, st = [];
  const slots = [];
  for (const f of "URFDLB") for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const [p, nrm] = AT[f](2 * r - m, 2 * c - m);
    const q = p.map(v => Math.abs(v) === 9 ? Math.sign(v) * m : v);
    slots.push(q.join() + "|" + nrm.join());
    st.push({ p: q, n: nrm, c: f });
  }
  for (const tok of s.split(/\s+/).filter(Boolean)) {
    const a = /^(\d+)?([URFDLB])(w)?(\d)?(')?$/.exec(tok), b = /^([xyz])(\d)?(')?$/.exec(tok);
    if (!a && !b) throw new Error("bad move " + tok);
    const face = a ? a[2] : ROTS[b[1]], [ax, sg, fn] = TURN[face];
    const layers = a ? (a[1] ? Number(a[1]) : a[3] ? 2 : 1) : n;
    const amt = Number((a ? a[4] : b[2]) || 1) % 4, times = (a ? a[5] : b[3]) ? 4 - amt : amt;
    for (const x of st) if (x.p[ax] * sg > m - 2 * layers) for (let k = 0; k < times; k++) { x.p = fn(x.p); x.n = fn(x.n); }
  }
  const z = v => v.map(x => x + 0);
  const at = new Map(st.map(x => [z(x.p).join() + "|" + z(x.n).join(), x.c]));
  return slots.map(k => at.get(k.split("|").map(v => v.split(",").map(x => Number(x) + 0).join()).join("|"))).join("");
}

/* ---- Megaminx, Pyraminx, Skewb: cubing.js knows each puzzle and where its stickers sit ---- */
const PUZ = { minx: "megaminx", pyram: "pyraminx", skewb: "skewb", clock: "clock" };
const COLORS = {   // cubing.js sticker colour -> this app's
  "#ffffff": "#ffffff", "#008800": "#008f45", "#8800dd": "#7c2fd6", "#f4f400": "#ffd500", "#0000ff": "#1a55e0", "#ff0000": "#e0262f",
  "#e8d0a0": "#f6eec0", "#3399ff": "#7ccbff", "#ff8000": "#ff7a00", "#99ff00": "#8ee000", "#ff66cc": "#ff8fd0", "#888888": "#8f9196",
  limegreen: "#00a651", red: "#e0262f", "#26f": "#1a55e0", yellow: "#ffd500", "#44ee00": "#00a651", "#2266ff": "#1a55e0"
};
const art = {};
const puzzle = ev => art[ev] || (art[ev] = (async () => {
  const P = puzzles[PUZ[ev]], k = await P.kpuzzle();
  if (ev === "clock") return { k };
  const svg = await P.svg(), slot = {}, box = [1e9, 1e9, -1e9, -1e9], R = v => Math.round(v * 100) / 100;
  for (const m of svg.matchAll(/<(polygon|use)\b[^>]*\bid="([A-Z0-9_]+-l\d+-o\d+)"[^>]*>/g)) {
    const fill = /fill:\s*([^;"]+)/.exec(m[0])[1].trim(); let v;
    if (m[1] === "polygon") { const n = /points="([^"]+)"/.exec(m[0])[1].trim().split(/[\s,]+/).map(Number); v = []; for (let i = 0; i < n.length; i += 2) v.push([n[i], n[i + 1]]); }
    else {   // Pyraminx: up and down triangles on a grid
      const [, x, y] = /translate\(\s*([-\d.]+)\s*,?\s*([-\d.]+)?/.exec(m[0]).map(Number), up = /#stickerA/.test(m[0]);
      v = (up ? [[0, 1], [1, 0], [2, 1]] : [[0, 0], [1, 1], [2, 0]]).map(q => [(x + q[0]) * 100, ((y || 0) + q[1]) * 173.205]);
    }
    for (const [x, y] of v) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
    slot[m[2]] = { c: COLORS[fill] || fill, v: v.map(q => q.map(R).join()).join(" ") };
  }
  return { k, slot, box: [box[0], box[1], box[2] - box[0], box[3] - box[1]].map(R) };
})());
async function stickers(ev, s) {
  const { k, slot, box } = await puzzle(ev), pat = k.defaultPattern().applyAlg(s.replace(/\n/g, " ")), p = new Map();
  for (const o of k.definition.orbits) {
    const d = pat.patternData[o.orbitName], N = o.numOrientations;
    for (let i = 0; i < o.numPieces; i++) for (let r = 0; r < N; r++) {
      const to = slot[o.orbitName + "-l" + i + "-o" + r], from = slot[o.orbitName + "-l" + d.pieces[i] + "-o" + ((N - d.orientation[i] + r) % N)];
      if (to && from) p.set(to.v, from.c);   // a centre is listed once per orientation: same place, same colour
    }
  }
  return { box, p: [...p].map(([v, c]) => [c, v]) };
}
async function clock(s) {   // 18 hands, 0 to 11: the side facing you after the scramble first
  const { k } = await puzzle("clock");
  return { clock: k.defaultPattern().applyAlg(s).patternData.DIALS.orientation.slice() };
}

/* ---- Square-1: 12 slots of 30 degrees per layer, clockwise seen from above, starting right of the cut at the back ---- */
const SQ = { U: "#ffd500", D: "#ffffff", F: "#e0262f", R: "#00a651", B: "#ff7a00", L: "#1a55e0" };
function square1(s) {
  const c = (id, a, b) => [{ id, f: a }, { id, f: b }], e = (id, a) => [{ id, f: a }];
  const ring = y => [...c(y + 1, "B", "R"), ...e(y + 2, "R"), ...c(y + 3, "R", "F"), ...e(y + 4, "F"), ...c(y + 5, "F", "L"), ...e(y + 6, "L"), ...c(y + 7, "L", "B"), ...e(y + 8, "B")].map(x => ({ ...x, y }));
  let T = ring("U"), D = ring("D"), flip = false;
  const turn = (l, n) => l.map((_, i) => l[((i - n) % 12 + 12) % 12]);
  for (const m of s.matchAll(/\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)|\//g)) {
    if (m[0] === "/") {
      if (T[0].id === T[11].id || T[5].id === T[6].id || D[0].id === D[11].id || D[5].id === D[6].id) throw new Error("the slice is blocked");
      const t = T.slice(), d = D.slice(); for (let k = 0; k < 6; k++) { T[k] = d[5 - k]; D[k] = t[5 - k]; } flip = !flip;
    } else { T = turn(T, Number(m[1])); D = turn(D, -Number(m[2])); }
  }
  const p = [], rad = d => d * Math.PI / 180, R = v => Math.round(v * 100) / 100;
  const layer = (L, cx, below) => {
    // angles are clockwise from the back seen from above; from below the picture is flipped top to bottom, so the front is on top
    const at = (a, r) => R(cx + Math.sin(rad(a)) * r) + "," + R(150 + (below ? 1 : -1) * Math.cos(rad(a)) * r);
    const E = 100 / Math.cos(rad(15)), K = 100 * Math.SQRT2, I = .74;
    for (let k = 0; k < 12; k++) {
      const q = L[k], n = L[(k + 1) % 12], pv = L[(k + 11) % 12], a = 15 + 30 * k, top = SQ[q.y];
      if (q.id === pv.id) continue;
      if (q.id === n.id) {
        p.push([top, [at(0, 0), at(a, E * I), at(a + 30, K * I), at(a + 60, E * I)].join(" ")]);
        p.push([SQ[q.f], [at(a, E * I), at(a, E), at(a + 30, K), at(a + 30, K * I)].join(" ")], [SQ[n.f], [at(a + 30, K * I), at(a + 30, K), at(a + 60, E), at(a + 60, E * I)].join(" ")]);
      } else p.push([top, [at(0, 0), at(a, E * I), at(a + 30, E * I)].join(" ")], [SQ[q.f], [at(a, E * I), at(a, E), at(a + 30, E), at(a + 30, E * I)].join(" ")]);
    }
  };
  layer(T, 150, false); layer(D, 480, true);
  const w = flip ? 73.2 : 126.8, box = (x, y, W, c) => p.push([c, [[x, y], [x + W, y], [x + W, y + 26], [x, y + 26]].map(q => q.map(R).join()).join(" ")]);
  box(50, 306, 73.2, SQ.F); box(123.2, 306, w, flip ? SQ.B : SQ.F);     // the middle slice, seen from the front
  return { box: [6, 6, 618, 328], p };
}
async function picture(ev, s) {
  if (SIZE[ev]) return { n: SIZE[ev], f: cubeFaces(SIZE[ev], s) };
  return ev === "sq1" ? square1(s) : ev === "clock" ? clock(s) : stickers(ev, s);
}
async function run(q) {
  const s = q.s != null ? q.s : await scramble(q.ev);
  let pic = null; try { pic = await picture(q.ev, s); } catch (e) { pic = null; }
  return { id: q.id, s, pic };
}
self.CTScrambler = { run };

if (typeof document === "undefined") {
  // one at a time, in the order asked
  let line = Promise.resolve();
  self.onmessage = e => { const q = e.data; line = line.then(() => run(q)).then(r => postMessage(r), er => postMessage({ id: q.id, err: String(er && er.message || er) })); };
  initialize333().then(() => postMessage({ ready: 1 }), er => postMessage({ fail: String(er) }));
}
