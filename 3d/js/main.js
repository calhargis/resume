// Boot, tiers, renderer, the scroll map and the frame loop.
// One place maps scroll to scene state: poseAt(s) (pure), fed by scrollMap.sAt(scrollY).
import * as THREE from 'three';
import { buildGrid, buildTrajectory, trajAt, cx, mulberry32, EMITTERS, PAPERS_EM, COURSE, POOLS, TRAJ_Z0 } from './surface.mjs';
import { createSim, tracePath, jitter, CYAN, PINK } from './sim.mjs';
import { COL, SUN_U, sunDir, buildTerrain, buildSky, buildBackdrop, buildTrajectory3D, Lines, Glows, buildPins, buildSlab, buildFarLand } from './scene.js';
import { buildMolecule } from './molecule.js';
import { buildEmblems, WIN_OVERSCAN, NARROW_ASPECT } from './emblems.js';
import { startTypewriter, initNav, initActiveCards, initRC } from './ui.js';

const params = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || params.has('calm');   // ?calm=1: the reduced-motion branch, for checks
const POSTER = params.has('poster');
// Layout: stacked (phone, tablet) under 1024 px, as in css/site.css. Tier: full needs the desktop layout and a fine pointer.
const stackedMQ = matchMedia('(max-width: 1023.98px)');
const isStacked = () => stackedMQ.matches && !POSTER;
if (POSTER) document.documentElement.classList.add('poster');
const TIER = params.get('tier') || ((POSTER || (!stackedMQ.matches && matchMedia('(pointer: fine)').matches)) ? 'full' : 'lite');   // S8d: the phone tier
const Q = TIER === 'full'
  ? { dpr: 2, step: 1, aoDirs: 12, sparks: 140, bundle: 7, trail: 48, paths: 240, pathSegs: 60, post: true, glow: 1, tubeMin: 1.6 }
  : { dpr: 1.5, step: 2, aoDirs: 6, sparks: 60, bundle: 5, trail: 24, paths: 96, pathSegs: 40, post: false, glow: 1.5, tubeMin: 2.2 };
// Reduced motion on the lite tier: single frames, so the full pixel ratio costs nothing; and no canvas multisampling,
// because its resolve differs from one page load to the next on this GPU (the stills would not be repeatable).
if (reduced && !Q.post) Q.dpr = 2;
const FOG = 0.0062;

// CONTRACT: window.__stats exists in every mode (zeros when there is no renderer). Whole-frame numbers:
// info.autoReset is off and reset() runs once at the start of each frame that draws.
let renderer = null, fps = 0;
window.__stats = () => {
  if (!renderer) return { calls: 0, triangles: 0, geometries: 0, textures: 0, programs: 0, fps: 0 };
  const i = renderer.info;
  return { calls: i.render.calls, triangles: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures,
    programs: i.programs ? i.programs.length : 0, fps: Math.round(fps), tier: TIER };
};

// The one clock. Freeze it (clock.frozen = true) and every time-driven value holds still.
export const clock = { t: params.has('t') ? parseFloat(params.get('t')) || 0 : 0, frozen: reduced || params.has('t') };   // ?t=2.5 freezes it at 2.5 s

// ---------- keys: scroll anchors -> head z and camera ----------
// eye / tgt are [u, y, z] with cx(z) added to u; rel / rtg are offsets from the trajectory head at the key's z.
// at: where in the viewport (fraction of its height) the key's anchor sits when the key is reached (default 0.35).
const KEYS = [
  { id: 'D0', z: 56, eye: [0.5, 29.0, 63], tgt: [1.5, 19.0, 16], fov: 42 },
  // D1 to KHb: the whole sun stays in the frame (top edge at least 2 degrees above it); D4a to D10f: no sun at all
  { id: 'D1', z: 20, eye: [-5, 25.0, 40], tgt: [1, 18.1, 6], fov: 46 },
  { id: 'D1b', z: 16, eye: [-5, 24.6, 38], tgt: [1, 17.9, 4], fov: 46 },
  { id: 'D2a', z: 10, eye: [5, 22.5, 24], tgt: [2.5, 16.3, -4], fov: 46 },
  { id: 'D2b', z: 4, eye: [5, 22.5, 22], tgt: [3.2, 16.3, -6], fov: 46 },
  { id: 'D2c', z: -3, eye: [4, 22.3, 19], tgt: [3.2, 16.1, -9], fov: 46 },
  { id: 'KH', z: -10, eye: [-4, 21.5, 8], tgt: [-1, 13.5, -34], fov: 44 },              // Kingsley heading: low, down the valley as it bends right into the Kingsley reach (S-4: aimed 4 left of SCENE's tgt u 3, so the sun clears the rail's 140 px fade)
  { id: 'KHb', z: -13, eye: [-4, 21.3, 7], tgt: [-1, 13.4, -35], fov: 44, anchor: 'D4a', at: 0.5 },
  { id: 'D4a', z: -20, rel: [-6, 9.6, 15], rtg: [1, -2.6, -12] },                        // Kingsley primary: the broad landing, the terraces climbing the bend behind it
  { id: 'K2', z: -31, rel: [5, 12, 12], rtg: [0.5, -3, -11] },                           // three terraces round the bend, seen from the inner bank (round C: eye 1 left and aim 2 right of publish B's rel [6, 12, 12], rtg [-1.5, -3, -11], so the K2 world gets the middle of its frame right of the line)
  { id: 'K3', z: -40, rel: [7, 12, 12], rtg: [3.4, -3, -11] },                          // round C (CB, intc): aim 2.9 right of publish B's (0.5): the line keeps the left of the frame, the racks get the middle (intc: 3.4, not CB's 2.25: with CA's K4 aim -3.5 the racks left the stage's right side at 1280x720 just after the key)
  { id: 'K4', z: -49, rel: [6.5, 12, 11], rtg: [-3.5, -3.4, -11] },                   // round C: eye and aim 1.5 left of publish B's (rel [8, 12, 11], rtg [-2, -3, -11]) and the aim 0.4 lower, so the K4 world gets the middle left of its frame, the line ahead runs clear on its right and the head stays clear of the LAUNCH and CLEAR buttons
  { id: 'D3', z: -55, eye: [15, 27, -32], tgt: [6, 8.7, -80], fov: 46 },              // Earlier experience: from the outer bank of the Kingsley apex, the head in the lower middle, the wells swinging back left ahead, far ranges and haze closing the top (S-3; the top edge stays 2.6 degrees above the horizon, under the sun's disc: no sun)
  { id: 'D3b', z: -57, eye: [15, 26.8, -33], tgt: [6, 8.6, -81], fov: 46, anchor: 'D4b', at: 0.5 },
  { id: 'D4b', z: -61.5, rel: [2.2, 8.6, 14], rtg: [0, -2.6, -14] },
  { id: 'D4c', z: -69, rel: [-2.2, 8.6, 14], rtg: [0, -2.6, -14] },
  { id: 'D4d', z: -76.5, rel: [2.2, 8.6, 14], rtg: [0, -2.6, -14] },
  { id: 'D5', z: -86, eye: [-1, 20.0, -66], tgt: [-1, 8.2, -92.5], fov: 46 },          // across the bowl and its six posts to the far rim (pitch 24 degrees)
  { id: 'D5b', z: -93, eye: [-1, 20.0, -68], tgt: [-3.5, 8.2, -93.5], fov: 46 },
  { id: 'D5c', z: -97, eye: [4, 18.5, -80], tgt: [-3, 10.3, -102], fov: 46 },   // round C (CD): from the inner bank up the bowl: the line climbs to the conference world on the crest, far ranges behind it (was eye [1.0, 19.5, -70], tgt [1.5, 9.6, -96]: the world had only the upper band). Pitch 19.5 degrees: the top edge stays 3.5 degrees above the horizon, under the sun's disc (SCENE: no sun D4a to D10f)
  { id: 'D6', z: -104, eye: [0, 17.0, -92], tgt: [0, 6.0, -126] },                      // from the crest down into the projects valley (no sun from D4 to D10)
  { id: 'D7a', z: -112, rel: [7, 7.8, 12], rtg: [-4.4, 0.4, -27.5] },   // round C (CD): from the inner bank, back and up the valley: the head and its pin low, the bowls winding up to the saddle, the eeper moon over the valley's mouth, far ranges and night sky behind (was rel [7, 5.2, 6], rtg [-1, -0.2, -8]: the moon hung over the next bowl's sparks and the line ran behind its horn). The sun is 43 degrees right of this heading: out of frame
  { id: 'D7b', z: -121, rel: [-4, 7, 10.5], rtg: [5.3, -0.8, -8] },   // worlds (F): from behind on the outer bank: the head, its pin and the bend ahead in frame, the right side open for the world (was rel [-7, 5.2, 6], rtg [1, -0.2, -8]: the head and the pin were out of frame)
  { id: 'D7c', z: -130, rel: [-6, 7.5, 10], rtg: [1, -1.5, -11] },   // publish A's camera exactly (pb-gate finding 1: the V canyon and the papers neck ahead); the GitHub world sits on the upper-right outer wall
  { id: 'D8', z: -138, eye: [-0.6, 14.2, -124], tgt: [0.6, 2.3, -164], at: 0.74 },    // the gate, as the Publications heading comes in
  { id: 'D9', z: -160, eye: [1.5, 15.5, -142], tgt: [0, 2.4, -169], fov: 44, at: 0.62 },   // the split: held from paper 1 ...
  { id: 'D9b', z: -168, eye: [1.2, 15.4, -142.5], tgt: [0, 2.4, -169], fov: 44 },         // ... to the end of paper 2
  { id: 'D10', z: -182, eye: [-1.1, 23.0, -160.2], tgt: [-1.1, 1.15, -182.9], fov: 54 },
  { id: 'D10a', z: -184.5, eye: [-1.1, 23.0, -162.7], tgt: [-1.1, 1.15, -185.4], fov: 54 },
  { id: 'D10b', z: -187, eye: [-1.1, 23.0, -165.2], tgt: [-1.1, 1.15, -187.9], fov: 54 },
  { id: 'D10c', z: -190, eye: [-1.1, 23.0, -168.2], tgt: [-1.1, 1.15, -190.9], fov: 54 },
  { id: 'D10d', z: -193, eye: [-1.1, 23.0, -171.2], tgt: [-1.1, 1.15, -193.9], fov: 54 },
  { id: 'D10e', z: -196, eye: [-1.1, 23.0, -174.2], tgt: [-1.1, 1.15, -196.9], fov: 54 },
  { id: 'D10f', z: -198, eye: [-1.1, 23.0, -176.2], tgt: [-1.1, 1.15, -198.9], fov: 54 },
  { id: 'D11', z: -208, eye: [-3.1, 3.4, -195.4], tgt: [0, 2.0, -215], fov: 40 },
  { id: 'D12', z: -214.5, eye: [-2.35, 2.6, -200.2], tgt: [0, 2.0, -215], fov: 40 },
];
const KEY_INDEX = Object.fromEntries(KEYS.map((k, i) => [k.id, i]));

// Start-up split (S-6): window.__startup holds the ms of each step before ready (performance.now(), from navigation).
const SU = { t0: performance.now() }, su = (k, t) => { SU[k] = Math.round(performance.now() - t); return performance.now(); };
let suT = SU.t0;
const grid = buildGrid();
const traj = buildTrajectory(grid);
suT = su('gridMs', suT);                                   // the land law sampled: physics and look heights, the trajectory
const _h = [0, 0, 0];
for (const k of KEYS) {                                    // resolve every key to world-space eye and target
  trajAt(traj, k.z, _h);
  k.E = k.rel ? [cx(_h[2] + k.rel[2]) + k.rel[0], _h[1] + k.rel[1], _h[2] + k.rel[2]] : [k.eye[0] + cx(k.eye[2]), k.eye[1], k.eye[2]];
  k.T = k.rtg ? [_h[0] + k.rtg[0] + cx(_h[2] + k.rtg[2]) - cx(_h[2]), _h[1] + k.rtg[1], _h[2] + k.rtg[2]] : [k.tgt[0] + cx(k.tgt[2]), k.tgt[1], k.tgt[2]];
  k.fov = k.fov || 42;
}
const crom = (a, b, c, d, t) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
// Pure: key-space position s (float index into KEYS) -> pose. Eye and target are Catmull-Rom through the keys.
function poseAt(s, out) {
  const n = KEYS.length - 1;
  s = Math.min(n, Math.max(0, s));
  const i = Math.min(n - 1, Math.floor(s)), t = s - i;
  const k0 = KEYS[Math.max(0, i - 1)], k1 = KEYS[i], k2 = KEYS[i + 1], k3 = KEYS[Math.min(n, i + 2)];
  for (let c = 0; c < 3; c++) {
    out.eye[c] = crom(k0.E[c], k1.E[c], k2.E[c], k3.E[c], t);
    out.tgt[c] = crom(k0.T[c], k1.T[c], k2.T[c], k3.T[c], t);
  }
  out.eye[1] = Math.max(out.eye[1], grid.look(out.eye[0], out.eye[2]) + 1.3);   // never inside the ground
  out.fov = k1.fov + (k2.fov - k1.fov) * t;
  out.headZ = k1.z + (k2.z - k1.z) * t;
  out.s = s;
  return out;
}
const newPose = () => ({ eye: [0, 0, 0], tgt: [0, 0, 0], fov: 42, headZ: 56, s: 0 });

// The light of each section, by head z: [z, fog, upland, fill light, sheen]. Linear between rows.
const LOOK = [
  [58, '#1E0C42', '#3A1552', '#2A1A6E', '#5A3A9A'],
  [0, '#1E0C42', '#3A1552', '#2A1A6E', '#5A3A9A'],     // Experience: violet
  [-82, '#141A52', '#1A2C78', '#1C3A96', '#3E62C8'],   // Education: indigo
  [-98, '#141A52', '#1A2C78', '#1C3A96', '#3E62C8'],
  [-110, '#2A0C40', '#5C1650', '#4C1670', '#A23A92'],   // Projects: magenta
  [-132, '#2A0C40', '#5C1650', '#4C1670', '#A23A92'],
  [-144, '#1E0C42', '#3A1552', '#2A1A6E', '#5A3A9A'],  // Publications: the hero's violet again
  [-176, '#1E0C42', '#3A1552', '#2A1A6E', '#5A3A9A'],
  [-186, '#17124E', '#2A1C6A', '#28248C', '#4A4EB4'],  // Skills: blue violet
  [-200, '#17124E', '#2A1C6A', '#28248C', '#4A4EB4'],
  [-210, '#280C3C', '#4C1650', '#3A1A6E', '#7E3A8C'],  // the end: dusk
].map((r) => [r[0], ...r.slice(1).map((h) => new THREE.Color(h))]);
function sectionLook(z, fog, c2, fill, sheen) {
  let i = 0;
  while (i < LOOK.length - 2 && z < LOOK[i + 1][0]) i++;
  const a = LOOK[i], b = LOOK[i + 1], t = Math.min(1, Math.max(0, (a[0] - z) / (a[0] - b[0])));
  fog.lerpColors(a[1], b[1], t); c2.lerpColors(a[2], b[2], t); fill.lerpColors(a[3], b[3], t); sheen.lerpColors(a[4], b[4], t);
}
// Phone windows that do not reuse a desktop key as it is: [eye, target, fov] in the same (u, y, z) form.
const WIN_POSE = { D0: { eye: [0.5, 25.5, 50], tgt: [1.2, 17.6, 15], fov: 43.5 } };   // close on the hero fork, the sun still whole

// Scroll map: y_i is the scrollY that puts key i's anchor at 35% of the viewport height (clamped, strictly rising).
const scrollMap = (() => {
  const anchors = KEYS.map((k) => document.querySelector(`[data-key="${k.anchor || k.id}"]`));
  let ys = KEYS.map((_, i) => i), max = 1;
  function measure() {
    max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    let prev = -1;
    ys = anchors.map((a, i) => {
      let y = a ? a.getBoundingClientRect().top + scrollY - innerHeight * (KEYS[i].at ?? 0.35) : prev + 1;
      if (i === 0) y = 0;
      if (i === KEYS.length - 1) y = max;
      y = Math.min(max - (KEYS.length - 1 - i), Math.max(prev + 1, y));
      prev = y;
      return y;
    });
  }
  function sAt(y) {
    if (y <= ys[0]) return 0;
    const n = ys.length - 1;
    if (y >= ys[n]) return n;
    let lo = 0, hi = n;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ys[m] <= y) lo = m; else hi = m; }
    return lo + (y - ys[lo]) / (ys[hi] - ys[lo]);
  }
  const headZAt = (s) => { const i = Math.min(KEYS.length - 2, Math.floor(s)); return KEYS[i].z + (KEYS[i + 1].z - KEYS[i].z) * (s - i); };
  return { measure, sAt, headZAt, max: () => max, ys: () => ys };
})();
const progress = () => Math.min(1, Math.max(0, scrollY / scrollMap.max()));

// ---------- DOM behaviour (works without WebGL) ----------
initNav(reduced);
scrollMap.measure();
const rc = initRC(
  (f) => { trajAt(traj, scrollMap.headZAt(scrollMap.sAt(f * scrollMap.max())), _h); return _h[1]; },
  () => ['experience', 'education', 'projects', 'skills', 'resume'].map((id) =>
    Math.min(1, Math.max(0, (document.getElementById(id).getBoundingClientRect().top + scrollY - innerHeight * 0.35) / scrollMap.max()))),
);
rc.rebuild(); rc.update(progress());
let world = null;
const cards = initActiveCards((card) => world && world.onActiveCard(card));
function relayout() { scrollMap.measure(); rc.rebuild(); rc.update(progress()); cards.refresh(); if (world) world.invalidate(); }
addEventListener('resize', relayout);
addEventListener('scroll', () => rc.update(progress()), { passive: true });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
new ResizeObserver(relayout).observe(document.getElementById('main'));

const nextFrame = () => new Promise((r) => requestAnimationFrame(r));
function hasWebGL2() { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } }
// The loading cover (index.html .ld-cover, up under html.ld): once the scene is ready it fades (0.34 s; at once under
// reduced motion), never gone sooner than 500 ms after the first paint, then leaves the layout. Resolves when it is gone.
// (A failed start adds .no-webgl, which hides it at once in site.css.)
function uncover() {
  const root = document.documentElement;
  if (!root.classList.contains('ld')) return Promise.resolve();
  const pe = performance.getEntriesByType('paint'), fp = pe.find((e) => e.name === 'first-paint') || pe.find((e) => e.name === 'first-contentful-paint');
  const fade = reduced ? 0 : 340, later = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));
  return later((fp ? fp.startTime : 0) + 500 - fade - performance.now())
    .then(() => { root.classList.add('ld-out'); return later(fade && fade + 20); })
    .then(() => { root.classList.remove('ld', 'ld-out'); });
}

// CONTRACT: no WebGL (or ?nowebgl=1) -> the CSS stage stays; the page is still "ready".
if (params.has('nowebgl') || !hasWebGL2()) {
  document.documentElement.classList.add('no-webgl');
  startTypewriter(reduced);
  window.__CONCEPT_READY = true;
} else {
  // The scene failed to start: fall back to the no-WebGL layout, as above, so the page is never left without its stage.
  start().catch((e) => { console.error(e); document.documentElement.classList.add('no-webgl'); startTypewriter(reduced); window.__CONCEPT_READY = true; });
}

async function start() {
  const canvas = document.getElementById('scene');
  const stage = canvas.parentNode;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !Q.post && !reduced, powerPreference: 'high-performance' });   // WebGL2 only in r187
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, Q.dpr));   // CONTRACT: capped at 2 (1.5 on the lite tier)
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.info.autoReset = false;
  renderer.setClearColor(COL.night, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.3, 2400);

  // --- static world (two steps with a frame between, so the first paint is never blocked for long) ---
  suT = performance.now();
  const terrain = buildTerrain(grid, { step: Q.step, aoDirs: Q.aoDirs, fogDen: FOG, blend: !reduced });
  suT = su('terrainMs', suT);                              // the ribbon mesh and its bakes
  await nextFrame();
  suT = su('frameGapMs', suT);
  const sky = buildSky(FOG);
  if (TIER === 'lite') sky.mat.uniforms.uRad.value = 3.0 * Math.PI / 180;   // a smaller sun fits whole in the low phone windows
  const line3d = buildTrajectory3D(traj, FOG, { minPx: Q.tubeMin });
  scene.add(sky.mesh, buildBackdrop(FOG), terrain.mesh, line3d.mesh);
  suT = su('skyMs', suT);
  scene.add(buildFarLand(terrain.mat, { spacing: TIER === 'lite' ? 8 : 5 }));   // the land runs on round the ribbon to the horizon
  suT = su('farLandMs', suT);

  // pins: one per card with data-pin (u,z), plus six short coursework posts
  const pinCards = [...document.querySelectorAll('[data-pin]')];
  const pinList = pinCards.map((c) => { const [u, z] = c.dataset.pin.split(',').map(Number); return { x: u + cx(z), z, h: 2.2, r: 1 }; });
  const coursePin0 = pinList.length;
  for (const c of COURSE) pinList.push({ x: c[0] + cx(c[1]), z: c[1], h: 1.8, r: 0.5 });
  const pins = buildPins(pinList, grid);
  scene.add(pins.post, pins.ring);

  const slab = buildSlab(grid, { x: KEYS[KEY_INDEX.D12].E[0], z: KEYS[KEY_INDEX.D12].E[2] }, FOG);
  scene.add(slab.slab);

  // static lines: hero ghost paths and the papers bundle (seeded launches traced once)
  const lite = TIER === 'lite';
  const statics = new Lines(Q.paths * Q.pathSegs + 40 * 48 + 64, { width: lite ? 1.8 : 1.3, reveal: true, solid: 0.7 });   // bounded: where 240 paths share the neck they weave cyan and pink, they do not add up to white
  const classCol = [COL.muted, COL.cyan, COL.pink];   // undecided sparks are muted, so cyan and pink carry the frame
  {
    const tmp = { x: 0, z: 0, vx: 0, vz: 0 }, buf = new Float32Array((Q.pathSegs + 1) * 3), r2 = mulberry32(4405);
    const addPath = (em, seconds, segs, alpha) => {
      jitter(r2, em[0], em[1], em[2], tmp);
      const cls = tracePath(grid, tmp.x, tmp.z, tmp.vx, tmp.vz, seconds, segs, buf);
      const col = classCol[cls];
      for (let k = 0; k < segs; k++) {
        const r = Math.min(1, (k + 1) / 25), o = k * 3, fade = (0.6 + 0.4 * r) * Math.min(1, (k + 1) / 6) * (1 - 0.4 * k / segs);   // thinner where the paths still share the neck
        statics.seg(buf[o], buf[o + 1], buf[o + 2], buf[o + 3], buf[o + 4], buf[o + 5], col, alpha * fade);
      }
    };
    for (let i = 0; i < (lite ? 40 : 24); i++) addPath(EMITTERS[0], 9, 48, lite ? 0.3 : 0.22);   // lite: no bloom, so the fan of ghost paths carries the split
    for (let i = 0; i < Q.paths; i++) addPath(EMITTERS[PAPERS_EM], 15, Q.pathSegs, lite ? 0.15 : 0.12);
    statics.commit();
  }
  scene.add(statics.mesh);

  // live sparks
  const sim = createSim(grid, { max: Q.sparks, trail: Q.trail });
  const trails = new Lines(Q.sparks * Q.trail + 64, { width: Q.post ? 1.7 : 2.1 });
  const glows = new Glows(Q.sparks + 64 + 80);
  glows.mat.uniforms.uScale.value = Q.glow; glows.mat.uniforms.uHalo.value = Q.post ? 1 : 1.3;   // no bloom on the lite tier: slightly larger sparks with a halo
  glows.mat.uniforms.uCore.value = Q.post ? 3.5 : 2.2;                          // core radius cap, device px
  const dots = new Glows(64);                                                   // skills pool dots: their own, larger core (one dot per pill must read)
  dots.mat.uniforms.uScale.value = Q.glow; dots.mat.uniforms.uHalo.value = Q.post ? 1 : 1.3; dots.mat.uniforms.uCore.value = Q.post ? 6.3 : 4;
  scene.add(trails.mesh, glows.mesh, dots.mesh);

  // skills pools: one dot per pill, phyllotaxis in each pool
  const groups = [...document.querySelectorAll('.skillgroup')];
  const poolDots = [];
  groups.forEach((g, gi) => {
    const n = g.querySelectorAll('.pills li').length, p = POOLS[gi];
    for (let k = 0; k < n; k++) {
      const r = 0.55 * Math.sqrt(k + 0.5), a = k * 2.39996;
      const x = p[0] + cx(p[1]) + Math.cos(a) * r, z = p[1] + Math.sin(a) * r;
      poolDots.push({ g: gi, x, y: grid.height(x, z) + 0.26, z });   // clear of the slope: the larger dot is never cut by the ground
    }
  });

  const mol = buildMolecule();
  scene.add(mol.group);
  // floating emblems, one per step (emblems.js): five shared draw objects, none drawn while no emblem shows
  const emb = buildEmblems({ grid, keys: KEYS, keyIndex: KEY_INDEX, lite: TIER === 'lite', reduced, terrain: terrain.mat.uniforms, scroll: scrollMap });
  scene.add(emb.group);
  const sunLight = new THREE.DirectionalLight(COL.sun, 2.4), hemi = new THREE.HemisphereLight('#6a58c8', '#1a0a3a', 1.6);
  const front = new THREE.DirectionalLight('#d8ceff', 1.5); front.position.set(-6, 9, 20);   // lights the molecule from the viewer's side
  scene.add(sunLight, hemi, front);

  // --- post (full tier): bloom at half size, tone map, then vignette + grain in display space ---
  let composer = null, grainPass = null, bloom = null;
  if (Q.post) {
    const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { ShaderPass }, { OutputPass }] = await Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/RenderPass.js'),
      import('three/addons/postprocessing/UnrealBloomPass.js'), import('three/addons/postprocessing/ShaderPass.js'),
      import('three/addons/postprocessing/OutputPass.js')]);
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.5, 0.95);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    grainPass = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uTime: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; varying vec2 vUv;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uTime) * 43758.5453); }
        void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 q = vUv - 0.5;
          c.rgb *= 1.0 - 0.25 * smoothstep(0.35, 0.85, length(q) * 1.25);
          c.rgb += (hash(gl_FragCoord.xy) - 0.5) * 0.022;
          gl_FragColor = c; }`,
    });
    composer.addPass(grainPass);
  }

  // ---------- state ----------
  const pose = newPose(), winPose = newPose();
  const sunV = new THREE.Vector3(), headV = new THREE.Vector3();
  let sCur = scrollMap.sAt(scrollY), emitter = -1, fireAcc = 0, drawOn = reduced ? 1 : 0, readyAt = -1;
  let activePool = -1, poolK = 0, hoverCard = null;
  const activePins = new Set();
  const wins = [...document.querySelectorAll('.win')].map((el) => ({ el, key: el.dataset.win, rect: null }));
  const keyParam = params.get('key') || (POSTER ? 'D0' : null);   // the poster is the hero frame
  const cssSize = { w: 1, h: 1 };
  let barH = 64;                                           // height of the fixed top bar (desktop layout), measured in resize()
  const U = terrain.mat.uniforms;
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const sm01 = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

  // Reduced motion: nothing moves, so a frame is drawn only when something changed (scroll, resize, active card, Launch).
  let pending = false, warm = false;
  function invalidate() {
    if (!reduced || pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; renderFrame(0); });
  }

  function resize() {
    const w = stage.clientWidth || innerWidth, h = stage.clientHeight || innerHeight;
    cssSize.w = w; cssSize.h = h;
    barH = document.querySelector('.topbar').getBoundingClientRect().height;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, Q.dpr));
    renderer.setSize(w, h, false);
    if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }
    invalidate();
  }
  addEventListener('resize', resize);
  new ResizeObserver(resize).observe(stage);
  resize();

  // Emitters with no fork ahead: their sparks carry the colour of the side they start on.
  const tinted = (e) => e !== 0 && e !== PAPERS_EM;
  // Reduced motion shows no live sparks: each emitter gets 60 seeded whole paths, with a dot where each one ends.
  const calm = reduced ? { lines: new Lines(80 * 48, { width: 1.3, solid: 0.7 }), ends: [], rnd: null, buf: new Float32Array(49 * 3), tmp: { x: 0, z: 0, vx: 0, vz: 0 } } : null;
  if (calm) scene.add(calm.lines.mesh);
  function calmPath(e) {
    const em = EMITTERS[e], c = calm;
    jitter(c.rnd, em[0], em[1], em[2], c.tmp);
    const side = c.tmp.x - (em[0] + cx(em[1])) < 0 ? CYAN : PINK;
    // a fork spreads its paths; a single bowl stacks them, so those are shorter and fainter
    let cls = tracePath(grid, c.tmp.x, c.tmp.z, c.tmp.vx, c.tmp.vz, tinted(e) ? 8 : 14, 48, c.buf);
    if (!cls && tinted(e)) cls = side;
    for (let k = 0; k < 48; k++) {
      const o = k * 3, r = Math.min(1, (k + 1) / 10);
      c.lines.seg(c.buf[o], c.buf[o + 1], c.buf[o + 2], c.buf[o + 3], c.buf[o + 4], c.buf[o + 5], classCol[cls], (tinted(e) ? 0.13 : cls ? 0.3 : 0.2) * r * r);
    }
    c.ends.push(c.buf[144], c.buf[145], c.buf[146], cls);
  }
  function setEmitter(headZ) {
    let e = 0;
    for (let i = 0; i < EMITTERS.length; i++) if (EMITTERS[i][1] >= headZ - 0.01) e = i;
    if (e === emitter) return;
    emitter = e; fireAcc = 0;
    if (calm) {
      calm.rnd = mulberry32(7000 + e); calm.lines.reset(); calm.ends.length = 0;
      for (let i = 0; i < 60; i++) calmPath(e);
      calm.lines.commit();
      return;
    }
    sim.clear();
    // a still frame always holds sparks in flight and sparks that already took a colour
    sim.preroll(17, EMITTERS[e], Q.bundle, 4.2, tinted(e));
  }
  function fire() {
    const e = Math.max(0, emitter);
    if (calm) { if (calm.ends.length < 80 * 4) { calmPath(e); calm.lines.commit(); } invalidate(); return; }
    sim.launch(EMITTERS[e][0], EMITTERS[e][1], EMITTERS[e][2], Q.bundle, tinted(e));
  }
  function clearSparks() {
    if (calm) { calm.lines.reset(); calm.lines.commit(); calm.ends.length = 0; invalidate(); } else sim.clear();
  }

  // Scene state that depends on the head position and time (not on the camera).
  function applyState(headZ, q, t, dt) {
    trajAt(traj, headZ, _h); headV.set(_h[0], _h[1], _h[2]);
    const k = Math.min(1, Math.max(0, (TRAJ_Z0 - headZ) / (TRAJ_Z0 + 212)));
    const elev = (4 + 7 * k * k * (3 - 2 * k)) * Math.PI / 180;
    sunDir(elev, sunV);
    SUN_U.value.copy(sunV); U.uSunTan.value = Math.tan(elev);
    U.uHead.value.copy(headV);
    U.uRing.value = Math.min(1, Math.max(0, (-140 - headZ) / 8)) * Math.min(1, Math.max(0, (headZ + 186) / 6));
    sectionLook(headZ, COL.fog, U.c2.value, U.uFill.value, U.uSheen.value);     // COL.fog is the one colour object behind every fog uniform
    const show = warm ? 1 : sm01((-184 - headZ) / 5);                       // the page rises once the Skills flight is under way (it would be cut by the top bar earlier)
    slab.setShow(show); U.uSlab.value.z = show;
    sky.mat.uniforms.uTime.value = t;
    sunLight.position.copy(sunV).multiplyScalar(50);
    line3d.mat.uniforms.uHeadZ.value = headZ;
    line3d.mat.uniforms.uDrawZ.value = 60 - 280 * drawOn;   // the draw-on reaches z -220, past the line's end (z -214.7): no jump at its end
    line3d.mat.uniforms.uAhead.value = 1 - 0.92 * sm01((-140 - headZ) / 6) * (1 - sm01((-172 - headZ) / 6));   // in the split frame the path ahead is only hinted
    line3d.mat.uniforms.uHot.value = 2.3 - 0.8 * sm01((-140 - headZ) / 6) * (1 - sm01((-172 - headZ) / 6));     // in the split the line behind the head is cyan, not a white core in the neck
    U.uSunK.value = 0.2 * (1 - 0.7 * sm01((-78 - headZ) / 6) * (1 - sm01((-98 - headZ) / 8)));               // Education: one indigo light, the rose sun at 30%
    statics.mat.uniforms.uRevealZ.value = headZ - 34;
    if (grainPass) grainPass.uniforms.uTime.value = clock.frozen ? 0 : (t % 10);
    mol.update(q, t, warm ? -156 : headZ);
    if (warm || !isStacked()) emb.update(headZ, t, dt, warm);              // stacked layout: each window writes its own list (updateWin)
    // pool highlight eases in
    const P = U.uPool.value;
    if (activePool >= 0) { P.x = POOLS[activePool][0] + cx(POOLS[activePool][1]); P.y = POOLS[activePool][1]; }
    P.z = reduced ? (activePool >= 0 ? 1 : 0) : poolK;
  }

  function fillDynamic() {
    const S = sim.S;
    trails.reset(); glows.reset();
    if (!calm) for (let i = 0; i < S.max; i++) {
      if (!S.alive[i]) continue;
      const cls = S.cls[i], col = classCol[cls], f = S.fade[i], n = S.tn[i], tl = S.trail, base = i * tl;
      // a trail fades out as its spark comes to rest, so resting sparks never pile up into a white scribble
      const mv = clamp01((Math.hypot(S.vx[i], S.vz[i]) - 0.06) / 0.3), ta = (cls ? 0.6 : 0.35) * f * mv;
      let px = S.x[i], py = S.y[i] + 0.07, pz = S.z[i];
      if (ta > 0.01) for (let k = 0; k < n; k++) {
        const o = (base + ((S.th[i] - 1 - k + tl * 2) % tl)) * 3;
        const a = (1 - k / n);
        trails.seg(px, py, pz, S.tx[o], S.tx[o + 1], S.tx[o + 2], col, ta * a * a);
        px = S.tx[o]; py = S.tx[o + 1]; pz = S.tx[o + 2];
      }
      // at rest: class colour, 0.6x, no hot core (cores are opaque, so a clump stays in its colour)
      // a spark with no class fades in as its trail grows and fades out when it comes to rest: it is never a bare grey speck
      const un = cls ? 1 : Math.min(1, mv * 4) * Math.min(1, n / 12);
      if (un > 0.01) glows.add(S.x[i], S.y[i] + 0.12, S.z[i], cls ? 0.13 + 0.21 * mv : 0.08 + 0.10 * mv, col, (cls ? 0.8 + 1.0 * mv : (0.4 + 0.25 * mv) * un) * f, cls ? 0.3 + 0.9 * mv : 0.25);
    }
    if (calm) for (let i = 0; i < calm.ends.length; i += 4) {
      const cls = calm.ends[i + 3];
      glows.add(calm.ends[i], calm.ends[i + 1] + 0.05, calm.ends[i + 2], cls ? 0.15 : 0.09, classCol[cls], cls ? 0.8 : 0.4, cls ? 0.35 : 0.25);
    }
    glows.add(headV.x, headV.y + 0.06, headV.z, 0.5, COL.cyan, 1.5 - 0.55 * sm01((-206 - headV.z) / 6), 1.0);   // at the page's foot the head is a cyan point, not a white orb
    const pk = reduced ? 1 : poolK;
    dots.reset();
    for (const d of poolDots) {
      const on = d.g === activePool ? pk : 0;
      dots.add(d.x, d.y, d.z, 0.54, on > 0.5 ? COL.cyan : COL.muted, 0.6 + 0.32 * on, 0.5);   // resting groups lavender at 60%; the active group's are cyan
    }
    dots.commit();
    if (ptr.on && TIER === 'full' && !reduced) {              // hover reticle: an amber point with a short downhill tick
      const gx = grid.gradX(ptr.x, ptr.z), gz = grid.gradZ(ptr.x, ptr.z), gl = Math.hypot(gx, gz) + 1e-5;
      const tx = ptr.x - gx / gl * 0.9, tz = ptr.z - gz / gl * 0.9;
      glows.add(ptr.x, ptr.y + 0.08, ptr.z, 0.34, COL.amber, 1.5, 0.9);
      trails.seg(ptr.x, ptr.y + 0.08, ptr.z, tx, grid.look(tx, tz) + 0.08, tz, COL.amber, 0.9);
    }
    if (ptr.down && ptr.drag) for (let k = 1; k <= 40; k++) glows.add(predict[k * 3], predict[k * 3 + 1] + 0.05, predict[k * 3 + 2], 0.11, COL.amber, 1.3 * (1 - k / 60), 0.3);
    trails.commit(); glows.commit();
  }

  function setCamera(p, aspect) {
    camera.aspect = aspect;
    // narrow boxes keep the horizontal field of an 0.92 box
    camera.fov = aspect < NARROW_ASPECT ? 2 * Math.atan(Math.tan(p.fov * Math.PI / 360) * NARROW_ASPECT / aspect) * 180 / Math.PI : p.fov;
    camera.position.set(p.eye[0], p.eye[1], p.eye[2]);
    camera.lookAt(p.tgt[0], p.tgt[1], p.tgt[2]);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  // The sun's arc pair is drawn only while the whole disc is inside the frame (topPx: pixels covered by the top bar).
  const _sv = new THREE.Vector3();
  function sunArc(topPx, hPx) {
    _sv.copy(sunV).multiplyScalar(1000).add(camera.position).project(camera);
    if (_sv.z > 1) return 0;
    const rY = Math.tan(sky.mat.uniforms.uRad.value) / Math.tan(camera.fov * Math.PI / 360), rX = rY / camera.aspect;
    const top = 1 - 2 * topPx / hPx;
    const cut = Math.max(_sv.y + rY - top, -1 - (_sv.y - rY), Math.abs(_sv.x) + rX - 1);   // > 0: part of the disc is outside
    return 1 - sm01(cut / (0.5 * rY) + 1);
  }
  function setRes(wPx, hPx) {
    trails.mat.uniforms.uRes.value.set(wPx, hPx); statics.mat.uniforms.uRes.value.set(wPx, hPx);
    if (calm) calm.lines.mat.uniforms.uRes.value.set(wPx, hPx);
    mol.setRes(wPx, hPx);
    const px = 2 * Math.tan(camera.fov * Math.PI / 360) / hPx;     // world units per pixel at distance 1
    emb.setRes(wPx, hPx, px);
    glows.mat.uniforms.uPx.value = px; dots.mat.uniforms.uPx.value = px; line3d.mat.uniforms.uPx.value = px; pins.setPx(px * renderer.getPixelRatio());
  }

  // Molecule progress q, a pure function of the key-space position: the ring opens while the split frame is held.
  const iD8 = KEY_INDEX.D8, iD9b = KEY_INDEX.D9b;
  const molQ = (s) => params.has('q') ? clamp01(parseFloat(params.get('q'))) : clamp01((s - iD8 - 0.45) / (iD9b - iD8 - 0.6));

  // Stacked layout: which windows are in view, and the pose of each (a slow dolly as the window crosses the viewport).
  function visibleWins() {
    const out = [];
    for (const w of wins) {
      const r = w.el.getBoundingClientRect();
      if (r.height < 2 || r.bottom <= 0 || r.top >= cssSize.h) continue;
      w.rect = r; w.travel = Math.min(1, Math.max(0, (cssSize.h - r.top) / (cssSize.h + r.height)));
      w.vis = Math.min(r.bottom, cssSize.h) - Math.max(r.top, 0);
      out.push(w);
    }
    return out;
  }
  function winS(w) {
    if (w.key === 'D8m') return KEY_INDEX.D8;
    const i = KEY_INDEX[w.key];
    return (w.key === 'D0' || reduced) ? i : i + ((w.travel ?? 0.5) - 0.5) * 0.4;   // a slow dolly as the window crosses the viewport
  }
  function winPoseOf(w, out) {
    if (keyParam) return poseAt(KEY_INDEX[keyParam.replace(/m$/, '')] ?? 0, out);
    poseAt(winS(w), out);
    const o = WIN_POSE[w.key];
    if (o) {
      out.eye[0] = o.eye[0] + cx(o.eye[2]); out.eye[1] = o.eye[1]; out.eye[2] = o.eye[2];
      out.tgt[0] = o.tgt[0] + cx(o.tgt[2]); out.tgt[1] = o.tgt[1]; out.tgt[2] = o.tgt[2]; out.fov = o.fov;
    }
    if (w.key === 'D8m') mol.closeUp(out);
    return out;
  }

  let lastT = 0;
  // Renders one frame for a key-space position s at clock time t. All scene state derives from (s, t) and the sim.
  let drawn = 0;                                         // frames drawn so far (reduced motion: proof that nothing redraws by itself)
  function renderFrame(dt) {
    const t = clock.t;
    let drew = false;
    drawn++;
    if (isStacked()) {
      const vis = visibleWins();
      if (!vis.length) return false;
      let main = vis[0];
      for (const w of vis) if (w.vis > main.vis) main = w;
      winPoseOf(main, pose);
      const tr = reduced ? 0.5 : main.travel;
      const q = params.has('q') ? molQ(0) : main.key === 'D8m' ? clamp01((tr - 0.2) / 0.6) : main.key === 'D9' ? 0.4 + 0.6 * clamp01((tr - 0.2) / 0.6) : molQ(pose.s);
      setEmitter(pose.headZ);
      if (dt > 0) step(dt);
      applyState(pose.headZ, q, t, dt);
      fillDynamic();
      renderer.info.reset();
      renderer.setScissorTest(true);
      const pr = renderer.getPixelRatio();
      for (const w of vis) {
        const r = w.rect, top = Math.max(0, r.top - WIN_OVERSCAN), bot = Math.min(cssSize.h, r.bottom + WIN_OVERSCAN);   // overscan hides compositor lag
        const full = r.height + 2 * WIN_OVERSCAN;
        winPoseOf(w, winPose);
        // widen the lens by the overscan, so the visible gap shows exactly the composed frame
        winPose.fov = 2 * Math.atan(Math.tan(winPose.fov * Math.PI / 360) * full / r.height) * 180 / Math.PI;
        setCamera(winPose, r.width / full);
        setRes(r.width * pr, full * pr);
        if (!warm) emb.updateWin(w.key, t, dt, r.height, r.width, w.travel);   // this window's emblems, before its render
        sky.mat.uniforms.uArc.value = sunArc(40, full);
        // the camera frames the whole window (plus overscan); the viewport is that box, the scissor its visible part
        renderer.setViewport(r.left, cssSize.h - (r.bottom + WIN_OVERSCAN), r.width, full);
        renderer.setScissor(r.left, cssSize.h - bot, r.width, bot - top);
        renderer.render(scene, camera);
      }
      renderer.setScissorTest(false);
      drew = true;
    } else {
      const target = keyParam ? (KEY_INDEX[keyParam] ?? 0) : scrollMap.sAt(scrollY);
      sCur = (clock.frozen || keyParam || dt <= 0) ? target : THREE.MathUtils.damp(sCur, target, 6, dt);
      if (Math.abs(sCur - target) < 1e-4) sCur = target;
      poseAt(sCur, pose);
      setEmitter(pose.headZ);
      if (dt > 0) step(dt);
      applyState(pose.headZ, molQ(sCur), t, dt);
      // pointer parallax: the eye shifts up to 0.5 units
      ptr.kx += (ptr.px - ptr.kx) * Math.min(1, dt * 4); ptr.ky += (ptr.py - ptr.ky) * Math.min(1, dt * 4);
      pose.eye[0] += ptr.kx * 0.5; pose.eye[1] -= ptr.ky * 0.3;
      setCamera(pose, cssSize.w / cssSize.h);
      sky.mat.uniforms.uArc.value = sunArc(POSTER ? 0 : stage.offsetTop >= 0 ? Math.max(0, barH - stage.getBoundingClientRect().top) : 0, cssSize.h);
      fillDynamic();
      const pr = renderer.getPixelRatio();
      setRes(cssSize.w * pr, cssSize.h * pr);
      renderer.info.reset();
      if (composer) composer.render(); else renderer.render(scene, camera);
      drew = true;
    }
    return drew;
  }
  function step(dt) {
    fireAcc += dt;
    if (fireAcc >= 2.4) { fireAcc -= 2.4; fire(); }
    sim.advance(dt);
    if (readyAt >= 0 && drawOn < 1) drawOn = Math.min(1, (clock.t - readyAt) / 0.9);
    const want = activePool >= 0 ? 1 : 0;
    poolK += (want - poolK) * Math.min(1, dt * 6);
  }

  // Guard (full tier): if the median frame time over 90 frames is above 20 ms, lower the render scale. One way, twice at most.
  const guard = { buf: new Float32Array(90), n: 0, level: 0, scales: [1.5, 1] };
  function guardTick(ms) {
    if (!composer || clock.frozen || guard.level >= guard.scales.length || clock.t < readyAt + 1.5) return;
    guard.buf[guard.n++] = ms;
    if (guard.n < 90) return;
    guard.n = 0;
    const med = Float32Array.from(guard.buf).sort()[45];
    if (med > 20) { Q.dpr = Math.min(Q.dpr, guard.scales[guard.level++]); resize(); }
  }
  let frames = 0, fpsT = performance.now();
  function frame(now) {
    guardTick(now - lastT);
    const dt = Math.min(0.1, Math.max(0, (now - lastT) / 1000)); lastT = now;
    if (!clock.frozen) clock.t += dt;
    renderFrame(clock.frozen ? 0 : dt);
    frames++;
    if (now - fpsT >= 1000) { fps = frames * 1000 / (now - fpsT); frames = 0; fpsT = now; }
  }

  // ---------- links between the rail and the scene ----------
  function refreshPins() {
    activePins.clear();
    for (const c of [cards.current(), hoverCard]) {
      if (!c) continue;
      const i = pinCards.indexOf(c);
      if (i >= 0) activePins.add(i);
      if (c.dataset.key === 'D5b') for (let k = 0; k < COURSE.length; k++) activePins.add(coursePin0 + k);
    }
    pins.setActive(activePins);
    emb.setActive(new Set([cards.current(), hoverCard].filter(Boolean).map((c) => c.dataset.key)));
    const g = hoverCard && hoverCard.dataset.pool != null ? hoverCard : cards.current();
    activePool = g && g.dataset.pool != null ? Number(g.dataset.pool) : -1;
    invalidate();
  }
  cards.cards.forEach((c) => {
    c.addEventListener('pointerenter', () => { hoverCard = c; refreshPins(); });
    c.addEventListener('pointerleave', () => { hoverCard = null; refreshPins(); });
    c.addEventListener('focusin', () => { hoverCard = c; refreshPins(); });
    c.addEventListener('focusout', () => { hoverCard = null; refreshPins(); });
  });
  refreshPins();

  // Launch / Clear (real buttons).
  document.querySelector('[data-act="launch"]').addEventListener('click', fire);
  document.querySelector('[data-act="clear"]').addEventListener('click', clearSparks);

  // ---------- pointer: reticle, click to drop, drag to throw (native scrolling is never blocked) ----------
  const ray = { o: new THREE.Vector3(), d: new THREE.Vector3() }, hit = new THREE.Vector3(), ndc = new THREE.Vector2();
  // Ray from a client point through the given box (the stage, or a scene window) into the terrain grid.
  function pick(cx_, cy_, box, out) {
    ndc.set(((cx_ - box.left) / box.width) * 2 - 1, -(((cy_ - box.top) / box.height) * 2 - 1));
    ray.o.copy(camera.position); ray.d.set(ndc.x, ndc.y, 0.5).unproject(camera).sub(ray.o).normalize();
    let t0 = 0, t1 = 0, found = false;
    for (let t = 1; t < 260; t += 0.6) {
      const x = ray.o.x + ray.d.x * t, y = ray.o.y + ray.d.y * t, z = ray.o.z + ray.d.z * t;
      if (Math.abs(x - cx(z)) > 38 || z > 63 || z < -242) { if (y < -3) break; continue; }
      if (y <= grid.look(x, z)) { t0 = t - 0.6; t1 = t; found = true; break; }
    }
    if (!found) return false;
    for (let i = 0; i < 8; i++) { const m = (t0 + t1) / 2; if (ray.o.y + ray.d.y * m <= grid.look(ray.o.x + ray.d.x * m, ray.o.z + ray.d.z * m)) t1 = m; else t0 = m; }
    out.set(ray.o.x + ray.d.x * t1, 0, ray.o.z + ray.d.z * t1); out.y = grid.look(out.x, out.z);
    return Math.abs(out.x - cx(out.z)) <= 20;   // past |u| 20 the sparks' land (grid.height) drops under the land that is seen
  }
  const ptr = { on: false, x: 0, z: 0, y: 0, down: false, sx: 0, sy: 0, x0: 0, z0: 0, vx: 0, vz: 0, drag: false, px: 0, py: 0, kx: 0, ky: 0 };
  const predict = new Float32Array(41 * 3);
  function aimFrom(e, box) {
    if (!pick(e.clientX, e.clientY, box, hit)) { ptr.on = false; return false; }
    ptr.on = true; ptr.x = hit.x; ptr.y = hit.y; ptr.z = hit.z;
    return true;
  }
  function onDown(e, box) {
    if (!aimFrom(e, box)) return;
    ptr.down = true; ptr.drag = false; ptr.sx = e.clientX; ptr.sy = e.clientY; ptr.x0 = ptr.x; ptr.z0 = ptr.z; ptr.vx = ptr.vz = 0;
  }
  function onMove(e, box, touch) {
    aimFrom(e, box);
    if (!ptr.down) return;
    const dx = e.clientX - ptr.sx, dy = e.clientY - ptr.sy;
    // touch: only a sideways drag aims a throw; a vertical drag is the page scrolling
    if (!ptr.drag && Math.hypot(dx, dy) > 6 && (!touch || (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)))) ptr.drag = true;
    if (ptr.drag && ptr.on) {
      let vx = (ptr.x - ptr.x0) * 1.6, vz = (ptr.z - ptr.z0) * 1.6; const sp = Math.hypot(vx, vz);
      if (sp > 9) { vx *= 9 / sp; vz *= 9 / sp; }
      ptr.vx = vx; ptr.vz = vz;
      tracePath(grid, ptr.x0, ptr.z0, vx, vz, 4.5, 40, predict);
    }
  }
  function onUp() {
    if (!ptr.down) return;
    ptr.down = false;
    if (ptr.drag) sim.throwFrom(ptr.x0, ptr.z0, ptr.vx, ptr.vz, Q.bundle);
    else sim.throwFrom(ptr.x0, ptr.z0, 0, 0, Q.bundle);          // a click or tap drops a bundle at rest
    ptr.drag = false;
  }
  if (reduced) {
    for (const el of isStacked() ? wins.map((w) => w.el) : [stage]) el.addEventListener('click', fire);   // one whole path per click, nothing moves
  } else if (TIER === 'full') {
    stage.addEventListener('pointermove', (e) => {
      const box = stage.getBoundingClientRect();
      ptr.px = ((e.clientX - box.left) / box.width) * 2 - 1; ptr.py = ((e.clientY - box.top) / box.height) * 2 - 1;
      onMove(e, box, e.pointerType === 'touch');
    });
    stage.addEventListener('pointerdown', (e) => onDown(e, stage.getBoundingClientRect()));
    stage.addEventListener('pointerleave', () => { ptr.on = false; ptr.px = ptr.py = 0; });
  } else {
    const boxOf = (e) => (e.currentTarget === stage ? stage : e.currentTarget).getBoundingClientRect();
    const targets = isStacked() ? wins.map((w) => w.el) : [stage];
    for (const el of targets) {
      el.addEventListener('pointerdown', (e) => {
        if (el !== stage) { const w = wins.find((q) => q.el === el); setCamera(winPoseOf(w, winPose), el.clientWidth / el.clientHeight); }
        onDown(e, boxOf(e));
      });
      el.addEventListener('pointermove', (e) => { if (ptr.down) onMove(e, boxOf(e), true); });
    }
  }
  if (!reduced) addEventListener('pointerup', onUp);
  addEventListener('pointercancel', () => { ptr.down = false; ptr.drag = false; });   // the browser took the gesture for scrolling: drop the aim

  world = { onActiveCard: refreshPins, invalidate };
  if (reduced) addEventListener('scroll', invalidate, { passive: true });

  // CONTRACT: pause rendering while the tab is hidden.
  // Reduced motion: there is no loop at all; invalidate() draws single frames.
  const run = () => { if (reduced) { invalidate(); return; } lastT = performance.now(); renderer.setAnimationLoop(frame); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) renderer.setAnimationLoop(null); else run(); });

  // CONTRACT: ready only after the bakes, the pre-roll, the shader compile and one full frame.
  mol.group.visible = true; slab.setShow(1);              // every object is visible for the compile, so no shader builds on first scroll
  emb.update(0, 0, 0, true);                              // all emblems at vis 1 for the compile and the warm frame
  suT = su('worldMs', suT);                                // pins, page, lines, sparks, molecules, objects, post set-up
  await renderer.compileAsync(scene, camera);
  suT = su('compileMs', suT);                              // shader compile
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  suT = su('fontsMs', suT);
  scrollMap.measure(); rc.rebuild();
  sCur = scrollMap.sAt(scrollY);
  lastT = performance.now();
  // Warm-up: one frame through the real pipeline (composer targets and all) with the molecule and the page shown,
  // so no shader variant is built on the first scroll. Then the first real frame.
  warm = true; renderFrame(0); warm = false;
  renderFrame(0);
  suT = su('firstFramesMs', suT);                          // the warm frame and the first real frame
  await nextFrame();
  su('lastFrameMs', suT);
  SU.readyAt = Math.round(performance.now()); delete SU.t0; window.__startup = SU;
  performance.mark('scene-ready');                        // the scene's own ready moment (the cover then leaves; the flag follows)
  const cv = document.querySelector('.ld-cover');
  if (cv && getComputedStyle(cv).visibility === 'hidden') document.documentElement.classList.remove('ld');   // the 8 s fail-safe took the cover: keep the scene's own fade
  document.documentElement.classList.add('is-ready');
  readyAt = clock.t;
  startTypewriter(reduced);
  if (params.get('check') === 'emblems') {                // dev only: the emblem placement check (EMBLEMS 3.10)
    const runCheck = (over) => {
      if (over) emb.replace(over.at || {}, over.win);
      const lines = emb.check({
        mode: isStacked() ? 'phone' : 'desktop', camera, setCamera, poseAt, newPose, trajAt: (z, out) => trajAt(traj, z, out),
        winPose: (key, travel, out) => winPoseOf({ key, travel }, out),
        view: { w: cssSize.w, h: cssSize.h }, wins: wins.map((w) => ({ key: w.key, w: w.el.clientWidth, h: w.el.clientHeight })),
        label: `${innerWidth}x${innerHeight}`, verbose: !!(over && over.verbose),
        molVisible: (z) => { mol.update(0.5, 0, z); return mol.group.visible; },
      });
      invalidate();
      return lines;
    };
    window.__emblemCheck = runCheck();
    for (const l of window.__emblemCheck) console.log(l);
    window.__emblemRecheck = runCheck;
    window.__emblemRects = () => emb.rects(camera, cssSize.w, cssSize.h);   // the scroll sweep (dev)
  }
  if (params.has('dev')) window.__dev = { scrollMap, emb, camera, css: cssSize, keys: KEYS, sparks: (on) => { for (const m of [trails.mesh, glows.mesh, calm && calm.lines.mesh]) if (m) m.visible = on; invalidate(); } };   // dev only: the worlds' story stills and pace (work/kit)
  if (!document.hidden) run();                            // the scene draws under the fading cover
  uncover().then(() => { window.__CONCEPT_READY = true; });   // LOADER 9: the flag is set once the cover is gone
}
