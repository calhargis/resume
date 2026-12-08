// Floating emblems: one small object over each step of the path, in the look of the molecules (design: EMBLEMS.md).
// Every emblem is data (EMBLEMS 3.2). All of them share five draw objects: three instanced meshes (box, ball, rod)
// with one dark rim-lit body material, one Lines (edges) and one Glows (lights). Nothing is allocated per frame.
import * as THREE from 'three';
import { COL, Lines, Glows } from './scene.js';
import { cx, EMITTERS, PAPERS_EM } from './surface.mjs';
import { createSim } from './sim.mjs';

const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const fract = (x) => x - Math.floor(x);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// Show windows by head z, relative to the card key's z: [a, fin, b, fout] (EMBLEMS 3.4). An emblem's own `show` wins.
// Fix round (FIXES C3): an object shrinks away before it reaches a stage edge, so most ends `b` moved up (desk review).
export const SHOW = {
  // Ends that touch the next start are tuned so two never show at once (the check's transit test proves both).
  orem: [14, 3, -1.5, 2.2], front: [2.2, 2, -0.8, 2], back: [4, 2, -3, 2], data: [3.5, 2, -2, 2],   // places: data 4 -> 3.5 (back and data met in transit)
  kingsley: [5, 3, -2.5, 2], jobnimbus: [3, 3, -1.5, 3], familysearch: [5, 3, -1.2, 2.5], byura: [5, 3, -2.5, 4.5],   // places: jobnimbus b -2.5 -> -1.5, familysearch b -2 -> -1.2 (they left the stage as the eye swings)
  cap: [9, 3, -2, 2], screen: [4, 2, -1.3, 1.8], eeper: [7, 3, -1.5, 2], car: [4.3, 2, -0.6, 2], github: [5, 2, -0.3, 3.5],
};
// Phone and tablet windows (data-win) and the emblems each one draws (FIXES D1: each object in the window next to its
// own card). An entry is an id, or [id, scale], or [id, scale, { du, dz, h }]: scale is that window's scale (0 = the
// automatic one, winScale) and the offset moves the emblem from its desktop place in that window only (FIXES D2).
export const WINDOWS = {
  // places (resume-v2): each window offset below keeps the phone place of the scene build where the desktop place moved
  D1: [['orem', 0, { du: -0.8, h: -0.7 }]],
  D2b: [['front', 0, { du: -2.2 }], ['back', 0, { du: 1.2, h: -2.8 }]],   // places (FIXES-W3 3.4): data moved to KH; pafix (FIXES-PA F2): back joins front here (its only phone window)
  // resume-v2 scene build: windows KH, K2, K3, K4 draw the land only until the Kingsley objects exist (objects lane)
  KH: [['data', 0.8]],                                   // places: the window after the Data card (K2, K3, K4 stay land only)
  D4a: [['kingsley', 0, { h: -0.2 }]],
  D3: [['jobnimbus', 4.0, { du: -3.2, h: -1.4 }]],       // places: fixed scale 4.0 (the new D3 camera is far: auto 3.0 drew 35 px on a phone on its side); du clears its pin post
  D4c: [['familysearch', 0, { du: -2 }], ['byura', 0, { du: 2 }]],
  D5b: [['cap', 0, { du: -2, h: -1.2 }], ['screen', 1.15, { du: -1.6, dz: 2.5, h: 0.6 }]],
  D6: [['eeper', 1.8, { du: -1.8, h: -0.7 }]],
  D7b: [['car', 0, { du: 1.6, h: 0.5 }], ['github', 2.8, { du: -1.5, h: -3.0 }]],   // resume-v2 scene: car du 1.5 -> 0.6; places: offsets follow the new desktop places; pafix (F1): car du 1.1 -> 1.6 (the new D7b camera put github over it)
};
export const SHORT_WIN = 200;                           // a window under this CSS height (a phone on its side) is short (FIXES D3)
// Capacities for all 13 emblems at once (the warm-up draws every one). EMBLEMS 3.3.
export const CAP = { box: 64, ball: 48, rod: 64, seg: 768, light: 40 };
// Values main.js uses for the phone windows and the camera; winScale() must use the same (one place, both import them).
export const WIN_OVERSCAN = 40;                         // CSS px drawn above and below each window (hides compositor lag)
export const NARROW_ASPECT = 0.8;                       // a box narrower than this keeps the horizontal field of this aspect

// ---------- the emblems (EMBLEMS section 2). Local frame: +x right, +y up, +z toward the facing key's eye. ----------
// Part tuples (EMBLEMS 3.2):
//   box   [x, y, z, sx, sy, sz, col, outline col or 0, g, rz, ry]   gable [x, y, z, w, h, d, col, g]   (x, y, z) = middle of the base line
//   ball  [x, y, z, rx, ry, rz, col, g]                              rod   [ax, ay, az, bx, by, bz, r, col, g]
//   line  [ax, ay, az, bx, by, bz, col, alpha, g]                    loop  [cx, cy, cz, r, n, plane 'xy'|'xz', col, alpha, g, a0, a1] (degrees)
//   light [x, y, z, size, col, k, g]
// Colours: cyan pink amber violet coral muted text. A leading '+' makes a glow part (it shines in its own colour, like
// the molecule's bonds); '+amber@0.5' sets its glow factor. On a body part 'violet@0.35' weakens its rim (a big face
// seen edge-on, as the cap's board, would otherwise fill with the rim colour). g = 1, 2 or 3 marks a moving part: it takes motion()'s out.g[g - 1]
// (out.g1 is out.g[0]). motion(e, t, out, still, vis): writes out.g[0..2] (Matrix4), out.lineA[i] / out.loopA[i] (alpha of line / loop tuple i),
// out.lineOff (local xyz offset of line tuple i, 3 floats each), out.lightK[i] (k of light i) and out.lightP (local xyz
// of each light, 3 floats each). Pure in t. still = reduced motion: write the emblem's named still. vis = the emblem's
// fade (1 in a phone window). Every out value starts at the tuple's own value (offsets at 0) each frame.
const PEOPLE = [[0, -0.65], [-0.6, 0.05], [0.6, 0.05], [-1.05, 0.75], [-0.35, 0.75], [0.35, 0.75], [1.05, 0.75]];
const REC_A = [[-1.05, 0.55], [-1.05, 0.5], [-0.6, 0.5], [-0.6, -0.2], [0, -0.2], [0, -0.38]];
const REC_B = REC_A.map(([x, y]) => [-x, y]);
function along(path, f, out, o) {                       // point at fraction f of a polyline's length
  let len = 0;
  for (let i = 1; i < path.length; i++) len += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  let d = f * len;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= l || i === path.length - 1) { const u = l > 0 ? Math.min(1, d / l) : 0; out[o] = a[0] + (b[0] - a[0]) * u; out[o + 1] = a[1] + (b[1] - a[1]) * u; return; }
    d -= l;
  }
}
const braceL = [[-0.85, 0.8], [-0.97, 0.72], [-1.0, 0.45], [-1.0, 0.15], [-1.12, 0], [-1.0, -0.15], [-1.0, -0.45], [-0.97, -0.72], [-0.85, -0.8]];
const braceRods = (pts) => pts.slice(1).map((p, k) => [pts[k][0], pts[k][1], 0, p[0], p[1], 0, 0.04, '+cyan@0.8', 0]);
// The moon's body (C5): a row of flat dark slabs along the middle of the crescent, each as tall as the crescent is
// thick there, turned along the arc and overlapping, so their faces join into one dark crescent inside its two glowing
// edge arcs. f runs tip to tip; the outer arc is (-0.2, 0) r 0.8 from 61 to 299 degrees, the inner (0.2, 0) r 0.7 from 91 to 269.
const MOON_N = 14;
const moonMid = (f) => {
  const ao = (61 + 238 * f) * Math.PI / 180, ai = (91 + 178 * f) * Math.PI / 180;
  const ox = -0.2 + 0.8 * Math.cos(ao), oy = 0.8 * Math.sin(ao), ix = 0.2 + 0.7 * Math.cos(ai), iy = 0.7 * Math.sin(ai);
  return [(ox + ix) / 2, (oy + iy) / 2, Math.hypot(ox - ix, oy - iy) / 2];
};
const moonSlabs = Array.from({ length: MOON_N }, (_, k) => {
  const a = moonMid(k / MOON_N), b = moonMid((k + 1) / MOON_N), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -0.1, len * 1.2, Math.max(0.03, 0.9 * (a[2] + b[2])), 0.16, 'amber', 0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])];   // front face at z -0.02, behind the arcs
});
const rect = (x0, y0, x1, y1, z, col, a) => [[x0, y0, z, x1, y0, z, col, a, 0], [x1, y0, z, x1, y1, z, col, a, 0], [x1, y1, z, x0, y1, z, col, a, 0], [x0, y1, z, x0, y0, z, col, a, 0]];

const SCR_BARS = [[-0.45, 0.35, 'cyan'], [0, 0.6, 'pink'], [0.45, 0.85, 'amber']];   // the screen's bars: x, height, colour
const KS_WIN =[[-0.55, -0.2], [0.55, -0.2], [0.55, -0.7], [-0.55, -0.7]];   // the house's windows, in lighting order
const GIT_MAIN = [-1.2, -0.6, 0, 0.6, 1.2], GIT_Y = -0.25;   // five commits on main, 0.6 apart
const GIT_B = [[-0.6, GIT_Y], [-0.05, 0.35], [0.65, 0.35], [1.2, GIT_Y]];   // the branch: leaves at commit 2, two commits, merges at commit 5
const GIT_RUN = [[-1.2, GIT_Y], ...GIT_B];
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
function carEmblem(N) {                                 // N = +1: the nose is at local +x; -1: at local -x
  const zs = [-1.3, -0.78, -0.26, 0.26, 0.78, 1.3];
  // Fix round: dark violet body and cabin with cyan outlines (the cyan faces read pale); a low, long cabin (it read as a pickup);
  // du 0.8 -> 0.2 (it left by the right edge at full size as the eye swings to D7c).
  return { id: 'car', card: 'D7b', face: 'D7b', at: { du: -0.3, dz: -3.0, h: 2.9 }, scale: 0.6,   // places: du 0.2 -> -0.3, scale 0.78 -> 0.6 (304 px wide on the new land; max 240)
      tilt: -0.15, bob: 0.05, sway: 0,
    box: [[0, -0.1, 0, 1.7, 0.3, 0.8, 'violet@0.25', 'cyan', 0], [-0.15 * N, 0.14, 0, 0.8, 0.18, 0.66, 'violet@0.25', 'cyan', 0]],   // body; cabin set back from the nose
    loop: [-0.55, 0.55].flatMap((x) => [-0.49, 0.49].map((z) => [x, -0.25, z, 0.17, 12, 'xy', 'cyan', 0.8, 0])),   // FIXES-2 S2: wheels
    rod: [-0.55, 0.55].flatMap((x) => [-0.42, 0.42].map((z) => [x, -0.25, z - 0.06, x, -0.25, z + 0.06, 0.17, 'muted', 0])),
    light: [[0.86 * N, -0.08, 0.25, 0.06, 'amber', 0.8, 0], [0.86 * N, -0.08, -0.25, 0.06, 'amber', 0.8, 0],
      [-0.86 * N, -0.05, 0.28, 0.07, 'pink', 1.0, 0], [-0.86 * N, -0.05, -0.28, 0.07, 'pink', 1.0, 0]],
    line: [[-0.86 * N, -0.02, -0.3, -0.86 * N, -0.02, 0.3, 'pink', 0.9, 0],                                 // 0: tail strip
      ...[-0.33, 0.33].flatMap((z) => [[0.4 * N, 0.05, z, 0.25 * N, 0.23, z, 'cyan', 0.8, 0], [-0.78 * N, 0.05, z, -0.55 * N, 0.23, z, 'cyan', 0.8, 0]]),   // 1..4: windscreen, rear window
      ...zs.map((z) => [-1.3, -0.45, z, 1.3, -0.45, z, 'violet', 0.45, 0]),                              // 5..10: the grid along x
      ...zs.map(() => [0, -0.45, -1.3, 0, -0.45, 1.3, 'violet', 0.45, 0])],                              // 11..16: along z, moved by motion
    motion(e, t, out, still) {                          // the lines along z run from the nose to the tail
      const tt = still ? 0 : t;
      for (let k = 0; k < 6; k++) out.lineOff[(11 + k) * 3] = -N * (-1.3 + 2.6 * fract(k / 6 + 0.7 * tt / 2.6));
    } };
}

export const EMBLEMS = [
  // 1. City of Orem: a city hall (EMBLEMS 2.1)
  // Fix round: scale 1 -> 1.2; middle box muted -> violet and columns text -> amber (no chalky faces, C1);
  // window lights 0.12 -> 0.2, off 0.4 -> 0.15 (visible at this size).
  { id: 'orem', card: 'D1b', face: 'D1b', at: { du: -0.5, dz: 0, h: 7.7 }, scale: 1.2,   // fix round: du -1.0 -> -0.5, h 6.0 -> 6.5; places: h 6.5 -> 7.7 (the winding line ran behind it)
    box: [[0, -1.27, 0, 3.0, 0.16, 1.4, 'amber', 'amber', 0], [0, -1.11, 0, 2.6, 0.16, 1.2, 'amber', 'amber', 0],
      [0, -0.62, -0.25, 2.2, 0.8, 0.5, 'violet', 0, 0], [0, 0, 0, 2.7, 0.45, 1.1, 'amber', 'amber', 0]],
    gable: [[0, 0.225, 0, 2.7, 0.45, 1.0, 'amber', 0]],
    rod: [...[-0.9, -0.3, 0.3, 0.9].map((x) => [x, -1.03, 0.35, x, -0.225, 0.35, 0.09, 'amber', 0]),
      [0, 0.45, -0.2, 0, 0.8, -0.2, 0.42, 'amber', 0], [0, 1.15, -0.2, 0, 1.32, -0.2, 0.03, '+amber', 0]],
    ball: [[0, 0.8, -0.2, 0.42, 0.36, 0.42, 'amber', 0]],
    light: [[0, 1.35, -0.2, 0.16, 'amber', 1.0, 0], ...[-0.6, 0, 0.6].map((x) => [x, -0.6, 0.02, 0.2, 'amber', 0.8, 0])],
    line: [[-1.35, 0.225, 0.52, 0, 0.675, 0.52, 'amber', 0.7, 0], [0, 0.675, 0.52, 1.35, 0.225, 0.52, 'amber', 0.7, 0]],
    motion(e, t, out, still) {                          // the three windows light in turn
      for (let k = 0; k < 3; k++) out.lightK[1 + k] = still ? 0.8 : 0.15 + 1.05 * (fract(t / 2.4 - k / 3) < 0.33 ? 1 : 0);
    } },
  // 2. Frontend: a browser window with a phone in front (EMBLEMS 2.2)
  // Scale 1.0, du 3.8, h 6.2 (fix rounds: 0.6 -> 0.85 -> 1.0, du 3.4 -> 2.6 -> 3.8); slabs 0.22 deep (the rim shows a side), so
  // the face lines and lights sit on the front faces (z 0.12 and 0.37); the phone (1.5 tall) has a home bar, not a fourth
  // list line; the loading lines change 0.1 -> 1.0 (0.35 -> 0.9 did not show at this size).
  { id: 'front', card: 'D2a', face: 'D2a', at: { du: 4.6, dz: -1.0, h: 6.2 }, scale: 1.0,   // places: du 3.8 -> 4.6 (20 px from the stage edge as it fades)
    box: [[-0.3, 0.1, 0, 2.0, 1.3, 0.22, 'cyan', 'cyan', 0], [0.85, -0.2, 0.25, 0.72, 1.5, 0.22, 'pink', 'pink', 0]],
    light: [[-1.15, 0.64, 0.12, 0.07, 'pink', 1.0, 0], [-1.03, 0.64, 0.12, 0.07, 'amber', 1.0, 0], [-0.91, 0.64, 0.12, 0.07, 'cyan', 1.0, 0]],
    line: [
      ...[0.35, 0.2, 0.05].map((y) => [-0.2, y, 0.12, 0.55, y, 0.12, 'cyan', 0.6, 0]),   // 0..2: the text lines that "load"
      [-1.3, 0.55, 0.12, 0.7, 0.55, 0.12, 'cyan', 0.6, 0], ...rect(-1.15, 0.0, -0.35, 0.42, 0.12, 'cyan', 0.6),
      [-1.15, -0.3, 0.12, -0.6, -0.3, 0.12, 'cyan', 0.6, 0],
      [0.75, 0.42, 0.37, 0.95, 0.42, 0.37, 'pink', 0.7, 0], ...[0.15, -0.1].map((y) => [0.6, y, 0.37, 1.1, y, 0.37, 'pink', 0.7, 0]),
      [0.75, -0.75, 0.37, 0.95, -0.75, 0.37, 'pink', 0.9, 0]],                          // the home bar
    motion(e, t, out, still) {
      for (let k = 0; k < 3; k++) out.lineA[k] = still ? 0.75 : 0.1 + 0.9 * (fract(t / 2.4 - k / 3) < 0.33 ? 1 : 0);
    } },
  // 3. Backend: a gear between curly braces (EMBLEMS 2.3)
  // Fix round: scale 1 -> 1.25; braces +text -> +cyan, radius 0.05 -> 0.04 (chalky); teeth outlined coral; hub 0.14 -> 0.10.
  { id: 'back', card: 'D2b', face: 'D2b', at: { du: 0.5, dz: 0, h: 5.6 }, scale: 1.25,   // places: du 0 -> 0.5, h 4.0 -> 5.6 (clear of the line)
    rod: [[0, 0, -0.11, 0, 0, 0.11, 0.5, 'coral', 1], ...braceRods(braceL), ...braceRods(braceL.map(([x, y]) => [-x, y]))],
    box: Array.from({ length: 8 }, (_, k) => { const a = k * Math.PI / 4; return [0.6 * Math.cos(a), 0.6 * Math.sin(a), 0, 0.22, 0.22, 0.22, 'coral', 'coral', 1, a]; }),
    ball: [[0, 0, 0.13, 0.10, 0.10, 0.10, '+amber', 1]],
    loop: [[0, 0, 0.115, 0.5, 20, 'xy', 'coral', 0.6, 1]],
    motion(e, t, out, still) { out.g1.makeRotationZ(still ? 0 : 0.5 * t); } },
  // 4. Data and hosting: a database stack beside a server tower (EMBLEMS 2.4)
  // Scale 1.5 (1.3 measured 136 px), du 1.7, h 5.3 (clear of the sun); cylinders cyan@0.5; LEDs 0.09; band 0.25 off.
  { id: 'data', card: 'D2c', face: 'D2c', at: { du: 1.7, dz: -2.0, h: 5.3 }, scale: 1.5,
    rod: [...[-0.6, -0.05, 0.5].map((y) => [-0.55, y - 0.225, 0, -0.55, y + 0.225, 0, 0.55, 'cyan@0.5', 0]), [0, -0.05, 0, 0.4, -0.05, 0, 0.03, '+cyan', 0]],
    loop: [-0.825, -0.375, 0.175, 0.725].map((y) => [-0.55, y, 0, 0.555, 16, 'xz', 'cyan', 0.5, 0]),
    box: [[0.75, -0.05, 0, 0.7, 1.7, 0.7, 'violet', 'violet', 0]],
    line: [0.5, 0.2, -0.1, -0.4].map((y) => [0.55, y, 0.36, 0.95, y, 0.36, 'muted', 0.5, 0]),
    light: [0.5, 0.2, -0.1, -0.4].map((y, k) => [0.98, y, 0.37, 0.09, k % 2 ? 'cyan' : 'amber', 1.0, 0]),
    motion(e, t, out, still) {                          // a bright band climbs the stack; the LEDs blink
      const b = still ? 1 : Math.floor(fract(t / 2.4) * 4);
      for (let k = 0; k < 4; k++) out.loopA[k] = k === b ? 1.0 : 0.25;
      const tt = still ? 0 : t;
      for (let k = 0; k < 4; k++) out.lightK[k] = fract(0.7 * tt + 0.37 * k) > 0.3 ? 1.0 : 0.25;
    } },
  // 5. Kingsley: a gabled house with lit windows (EMBLEMS 2.5)
  // No active x1.4 on the windows (design 2.5): on the full tier the five lit panes bloomed over the whole front wall, so the
  // wall read cream, not as a dark body. The windows keep their normal glow; the active card still raises rim, edges and size.
  // Scale 0.8 (h 4.4 met the far line, so h stays 5.0 and the smaller house sits lower under the top bar). The wall is a
  // dark body (coral@0.4) with an amber outline; the windows are dark 0.22 panes with an amber outline and an amber light
  // each that comes on in turn (the sign of life, as orem); the door is a dark body with an amber outline (C1); the roof
  // slope lines also on the back.
  { id: 'kingsley', card: 'D4a', face: 'D4a', at: { du: 3.9, dz: -0.5, h: 5.0 }, scale: 1.05,   // du 3.4 -> 3.9 (fix rule 2); places: scale 0.8 -> 1.05 (117 px wide; min 150)
    box: [[0, -0.45, 0, 1.8, 1.3, 1.2, 'coral@0.4', 'amber', 0], [0.5, 0.55, -0.2, 0.22, 0.5, 0.22, 'coral', 0, 0],
      [0, -0.82, 0.61, 0.32, 0.56, 0.02, 'violet', 'amber', 0],
      ...KS_WIN.map(([x, y]) => [x, y, 0.61, 0.22, 0.22, 0.02, 'violet', 'amber', 0])],   // FIXES-2 S3: dark panes, amber outline
    gable: [[0, 0.2, 0, 2.2, 0.8, 1.16, 'coral', 0]],
    light: [...KS_WIN.map(([x, y]) => [x, y, 0.64, 0.15, 'amber', 0.3, 0]), [0.5, 0.84, -0.2, 0.09, 'coral', 0.8, 0]],
    line: [[-1.1, 0.2, 0.6, 0, 1.0, 0.6, 'coral', 0.7, 0], [0, 1.0, 0.6, 1.1, 0.2, 0.6, 'coral', 0.7, 0],
      [-1.1, 0.2, -0.6, 0, 1.0, -0.6, 'coral', 0.7, 0], [0, 1.0, -0.6, 1.1, 0.2, -0.6, 'coral', 0.7, 0]],
    motion(e, t, out, still) {                          // the windows light in turn (period 2.4 s); the chimney glows
      for (let k = 0; k < 4; k++) out.lightK[k] = still ? 0.9 : 0.1 + 1.1 * (fract(t / 2.4 - k / 4) < 0.25 ? 1 : 0);
      out.lightK[4] = still ? 0.8 : 0.55 + 0.35 * Math.sin(2 * Math.PI * t / 1.8);
    } },
  // 6. JobNimbus: a magnifying glass over a bug (EMBLEMS 2.6)
  { id: 'jobnimbus', card: 'D4b', face: 'D4b', at: { du: 0.2, dz: -0.5, h: 6.4 }, scale: 1.0,   // places: du 1.5 -> 0.2, h 4.6 -> 6.4, scale 1.15 -> 1.0 (it left by the right edge after its key)
       // scale 1 -> 1.15 (fix round); du 3.4 -> 1.5 (resume-v2 scene: the well frame swings with the bend)
    ball: [[-0.2, -0.25, 0, 0.3, 0.4, 0.2, 'pink', 0], [-0.2, 0.28, 0, 0.17, 0.17, 0.17, 'pink', 0]],
    line: [
      ...[0, -0.25, -0.5].flatMap((y) => [[-0.45, y, -0.75, y + 0.1], [-0.75, y + 0.1, -0.85, y - 0.1]].flatMap(([ax, ay, bx, by]) => [
        [ax, ay, 0, bx, by, 0, 'pink', 0.8, 0], [-0.4 - ax, ay, 0, -0.4 - bx, by, 0, 'pink', 0.8, 0]])),
      [-0.27, 0.42, 0, -0.4, 0.65, 0, 'pink', 0.8, 0], [-0.13, 0.42, 0, 0, 0.65, 0, 'pink', 0.8, 0],
      [-0.2, 0.12, 0.21, -0.2, -0.6, 0.21, 'pink', 0.8, 0]],     // wing split on the body's front face (design: z 0, inside the body)
    loop: [[0.15, 0.05, 0.25, 0.55, 24, 'xy', 'cyan', 0.9, 1], [0.15, 0.05, 0.25, 0.6, 24, 'xy', 'cyan', 0.5, 1]],
    rod: [[0.54, -0.34, 0.25, 1.0, -0.8, 0.25, 0.08, 'muted', 1]],
    motion(e, t, out, still) { out.g1.makeTranslation(still ? 0 : 0.3 * Math.sin(0.6 * t), 0, 0); } },
  // 7. FamilySearch: a three-generation family tree of person figures (EMBLEMS 2.7)
  // du -2.6 (off the rail edge); heads +amber@0.6, r 0.09 (grey text heads rendered muddy); records 0.22, k 2.0.
  { id: 'familysearch', card: 'D4c', face: 'D4c', at: { du: -2.6, dz: -0.5, h: 3.4 }, scale: 1.0,
    ball: PEOPLE.flatMap(([x, y]) => [[x, y + 0.12, 0, 0.09, 0.09, 0.09, '+amber@0.6', 0], [x, y - 0.08, 0, 0.18, 0.12, 0.1, 'cyan', 0]]),
    line: [[0, -0.38, 0, -0.2], [-0.6, -0.2, 0.6, -0.2], [-0.6, -0.2, -0.6, -0.15], [0.6, -0.2, 0.6, -0.15],
      ...[1, -1].flatMap((s) => [[-0.6 * s, 0.32, -0.6 * s, 0.5], [-1.05 * s, 0.5, -0.35 * s, 0.5], [-1.05 * s, 0.5, -1.05 * s, 0.55], [-0.35 * s, 0.5, -0.35 * s, 0.55]]),
    ].map(([ax, ay, bx, by]) => [ax, ay, 0, bx, by, 0, 'cyan', 0.6, 0]),
    light: [0, 1, 2].map(() => [0, 0, 0, 0.22, 'amber', 2.0, 1]),
    motion(e, t, out, still) {                          // amber records run down the links
      const ph = [0, 0.33, 0.66];
      for (let k = 0; k < 3; k++) {
        const f = still ? ph[k] : fract(t / 3 + ph[k]);
        along(k === 1 ? REC_B : REC_A, f, out.lightP, k * 3); out.lightP[k * 3 + 2] = 0;
        out.lightK[k] = 2.0 * (still ? 1 : Math.sin(Math.PI * f));
      }
    } },
  // 8. BYU research assistant: a scatter chart split by a dashed line (EMBLEMS 2.8)
  // Fix round: scale 1 -> 1.15, du -3.4 -> -2.8; axes +muted -> +cyan@0.6 and the panel outline muted -> violet (chalky);
  // the dashes are thin +amber rods (as lines they rendered cream); the line rocks 0.25 rad.
  { id: 'byura', card: 'D4d', face: 'D4d', at: { du: -0.3, dz: -1.5, h: 3.4 }, scale: 1.15,   // du -2.8 -> -0.3, dz -0.5 -> -1.5 (resume-v2 scene)
    box: [[0, 0, -0.06, 2.1, 1.6, 0.04, 'violet', 'violet', 0]],
    rod: [[-0.9, -0.65, 0, 0.95, -0.65, 0, 0.025, '+cyan@0.6', 0], [-0.9, -0.65, 0, -0.9, 0.7, 0, 0.025, '+cyan@0.6', 0],
      ...Array.from({ length: 6 }, (_, k) => {          // the boundary as six dashes, each the first 60% of one sixth
        const f0 = k / 6, f1 = f0 + 0.6 / 6, x = (f) => -0.75 + 1.5 * f, y = (f) => 0.55 - 1.1 * f;
        return [x(f0), y(f0), 0.03, x(f1), y(f1), 0.03, 0.028, '+amber', 1];
      })],
    ball: [...[[-0.6, -0.4], [-0.35, -0.5], [-0.5, -0.15], [-0.2, -0.3], [-0.7, 0.05], [-0.3, 0.0]].map(([x, y]) => [x, y, 0.02, 0.09, 0.09, 0.09, 'cyan', 0]),
      ...[[0.2, 0.35], [0.45, 0.2], [0.6, 0.5], [0.35, 0.55], [0.7, 0.1], [0.15, 0.6]].map(([x, y]) => [x, y, 0.02, 0.09, 0.09, 0.09, 'pink', 0])],
    motion(e, t, out, still) { out.g1.makeRotationZ(still ? 0 : 0.25 * Math.sin(0.4 * t)); } },
  // 9. BYU degree: a graduation cap with a tassel (EMBLEMS 2.9)
  // tilt +0.12, not -0.25: the board is level, so leaning the top away from the eye showed it edge-on (a flat line) from the
  // D5b eye. At +0.12 the eye sees the board's top and the skull under it, which is what reads as a mortarboard
  // (at 0 the board's top caught the sun as a white glare; at +0.25 it hid the skull).
  // Scale 1.35, du -2.6, h 5.8 (clear of the near line at 1280x720); the board's rim violet@0.15 (seen edge-on its top filled
  // with the rim colour and was the lightest face; muted, the critic's value, made it chalky white); tassel 0.35 rad.
  { id: 'cap', card: 'D5b', face: 'D5b', at: { du: -2.6, dz: -1.0, h: 7.0 }, scale: 1.35, tilt: 0.12,   // places: h 5.8 -> 7.0
    box: [[0, 0.25, 0, 2.26, 0.08, 2.26, 'violet@0.15', 'cyan', 0, 0, Math.PI / 4]],           // the board, a corner to +x
    rod: [[0, -0.4, 0, 0, 0.21, 0, 0.62, 'violet', 0], [1.45, 0.29, 0, 1.45, -0.25, 0, 0.035, '+amber', 1]],
    ball: [[0, 0.31, 0, 0.08, 0.08, 0.08, '+amber', 0], [1.45, -0.35, 0, 0.07, 0.14, 0.07, '+amber', 1]],
    line: [[0, 0.31, 0, 1.45, 0.3, 0, 'amber', 0.8, 0]],
    motion(e, t, out, still) {                          // the tassel swings about local z through (1.45, 0.3, 0)
      const a = still ? 0 : 0.35 * Math.sin(t);
      out.g1.makeTranslation(1.45, 0.3, 0).multiply(_m.makeRotationZ(a)).multiply(_m2.makeTranslation(-1.45, -0.3, 0));
    } },
  // 10. Conference: a presentation screen on a tripod with a bar chart (EMBLEMS 2.10)
  // Scale 2.1 (2.0 measured 148 px), du -3.0, h 2.5, tilt 0, with a short tripod (feet at -0.6), so the screen's top sits
  // 40 px or more under the top bar and the body 0.9 over the ground; the bars are dark bodies with coloured outlines and a
  // thin glowing top each (they were flat pastel paint); frame and top case outlined cyan, base line cyan.
  // After the grow each bar breathes on its own (height 0.7 .. 1.0, period 3 s, 1 s apart: motion groups 1 to 3).
  { id: 'screen', card: 'D5c', face: 'D5c', at: { du: -3.4, dz: -0.5, h: 2.5 }, scale: 2.1, tilt: 0,   // places: du -3.0 -> -3.4, dz -1.0 -> -0.5 (top 40 -> 47 px under the bar at 1280x720, clear of its pin)
    box: [[0, 0.35, 0, 1.9, 1.15, 0.05, 'violet', 'cyan', 0], [0, 0.96, 0, 2.0, 0.1, 0.1, 'violet', 'cyan', 0],
      ...SCR_BARS.map(([x, hh, c], k) => [x, -0.1 + hh / 2, 0.05, 0.24, hh, 0.06, 'violet', c, k + 1])],
    line: [[-0.7, -0.1, 0.08, 0.7, -0.1, 0.08, 'cyan', 0.6, 0]],
    rod: [[0, -0.22, -0.02, 0, -0.6, -0.02, 0.03, 'muted', 0],                                           // the tripod, feet at -0.6
      ...[[-0.42, -0.6, 0.18], [0.42, -0.6, 0.18], [0, -0.6, -0.42]].map(([x, y, z]) => [0, -0.4, -0.02, x, y, z, 0.025, 'muted', 0]),
      ...SCR_BARS.map(([x, hh, c], k) => [x - 0.12, -0.1 + hh, 0.085, x + 0.12, -0.1 + hh, 0.085, 0.022, '+' + c, k + 1])],
    motion(e, t, out, still, vis) {                     // the bars grow with the fade-in, then breathe 0.7..1.0, 1 s apart (reduced motion: they hold)
      for (let b = 0; b < 3; b++) {
        const k = Math.max(0.001, sm(vis)) * (still ? 1 : 0.85 + 0.15 * Math.sin(2 * Math.PI * (t - b) / 3));
        out.g[b].makeTranslation(0, -0.1, 0).multiply(_m.makeScale(1, k, 1)).multiply(_m2.makeTranslation(0, 0.1, 0));
      }
    } },
  // 11. eeper: a crescent moon, rising Z marks and a small camera (EMBLEMS 2.11)
  // Fix round: the moon has a body (dark slabs along the crescent, amber rim, inside its two glowing edge arcs); the camera
  // is a 0.7 x 0.48 box with a pink lens (the dark ball did not read); scale 1.15, du 0.5, h 2.8 (out of the corner;
  // at -1.2 it left by the left edge at full size as the eye swings to D7b).
  { id: 'eeper', card: 'D7a', face: 'D7a', at: { du: 0.5, dz: -5.0, h: 4.4 }, scale: 1.15,   // places: h 2.8 -> 4.4
    loop: [[-0.2, 0, 0, 0.8, 20, 'xy', 'amber', 0.95, 0, 61, 299], [0.2, 0, 0, 0.7, 16, 'xy', 'amber', 0.95, 0, 91, 269]],
    line: [[0.45, 0.35, 0.3], [0.75, 0.62, 0.24], [1.0, 0.85, 0.18]].flatMap(([x, y, z]) => [   // three Zs: top, diagonal, bottom
      [x, y, 0, x + z, y, 0, 'cyan', 0.85, 1], [x + z, y, 0, x, y - z, 0, 'cyan', 0.85, 1], [x, y - z, 0, x + z, y - z, 0, 'cyan', 0.85, 1]]),
    box: [...moonSlabs, [-0.15, -1.05, 0.05, 0.7, 0.48, 0.3, 'violet', 'cyan', 0]],
    light: [[-0.15, -1.05, 0.3, 0.17, 'pink', 1.3, 0]],
    motion(e, t, out, still) {                          // the Zs rise and fade; the lens pulses
      for (let k = 0; k < 3; k++) {
        const f = still ? 0 : fract(t / 3 + k / 3);
        for (let j = 0; j < 3; j++) { out.lineOff[(k * 3 + j) * 3 + 1] = 0.4 * f; out.lineA[k * 3 + j] = 0.85 * (1 - f); }
      }
      out.lightK[0] = still ? 1.1 : 1.1 + 0.3 * Math.sin(2 * Math.PI * t / 1.2);
    } },
  // 12. TurboGrid: a low two-box car on a square of grid (EMBLEMS 2.12). Long axis along local x; N = the nose's side:
  // the end whose world z is lower after the facing yaw. With the D7b eye on the left of the path that is local -x.
  // If the D7b key or the place changes, check the sign (the headlights must be at the end nearer the far valley).
  carEmblem(-1),
  // 13. More on GitHub: a branch graph, five commits on main and a branch out and back (EMBLEMS 2.13)
  // Commits are flat discs (r 0.16 on main, 0.15 on the branch, 0.04 deep) that face the eye, 0.6 apart, so each thin
  // glowing link (r 0.025, as the molecule's bonds; inside a disc it is hidden) shows between two discs. The branch
  // leaves main at commit 2 and merges at commit 5; an arrow head points into the merge and an amber ring (r 0.25)
  // marks it. One amber runner light (0.14) runs the branch. FIXES-3 A1: the wider spacing with scale 0.8 -> 0.65.
  { id: 'github', card: 'D7c', face: 'D7c', at: { du: -0.3, dz: -2.0, h: 5.4 }, scale: 0.65,   // places: h 3.6 -> 5.4 (off the papers neck in the D7c frame)
    ball: [...GIT_MAIN.map((x) => [x, GIT_Y, 0, 0.16, 0.16, 0.04, 'cyan', 0]),
      ...GIT_B.slice(1, 3).map(([x, y]) => [x, y, 0, 0.15, 0.15, 0.04, 'pink', 0])],
    rod: [...GIT_MAIN.slice(1).map((x, k) => [GIT_MAIN[k], GIT_Y, 0, x, GIT_Y, 0, 0.025, '+cyan', 0]),
      ...GIT_B.slice(1).map((p, k) => [GIT_B[k][0], GIT_B[k][1], 0, p[0], p[1], 0, 0.025, '+pink', 0]),
      [1.018, -0.051, 0.02, 0.988, 0.106, 0.02, 0.025, '+pink', 0], [1.018, -0.051, 0.02, 0.863, -0.008, 0.02, 0.025, '+pink', 0]],   // the arrow head, its tip just outside the ring
    loop: [[1.2, GIT_Y, 0.03, 0.25, 20, 'xy', 'amber', 0.9, 0]],
    light: [[1.2, GIT_Y, 0.05, 0.12, 'amber', 1.0, 0], [0, 0, 0, 0.14, 'amber', 1.6, 1]],
    motion(e, t, out, still) {                          // one amber point runs the branch
      along(GIT_RUN, still ? 0.5 : fract(t / 3), out.lightP, 3); out.lightP[5] = 0.05;
    } },
];

// ---------- the system ----------
const BOX_EDGES = [[0, 1], [1, 3], [3, 2], [2, 0], [4, 5], [5, 7], [7, 6], [6, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
const BOX_CORNERS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(i & 1 ? 0.5 : -0.5, i & 2 ? 0.5 : -0.5, i & 4 ? 0.5 : -0.5));
const UP = new THREE.Vector3(0, 1, 0), AMBER_LITE = COL.amber.clone().multiply(new THREE.Color(1, 0.45, 0.15));
const EDGE_ATTR = [['aA', 3], ['aB', 3], ['aC', 4]], LIGHT_ATTR = ['aP', 'aC'];   // Lines / Glows attributes and their item sizes

function parseCol(name) {
  let glow = 0, n = name, k = 1;
  if (n[0] === '+') { n = n.slice(1); glow = 1; const at = n.indexOf('@'); if (at > 0) { glow = parseFloat(n.slice(at + 1)); n = n.slice(0, at); } }
  else { const at = n.indexOf('@'); if (at > 0) { k = parseFloat(n.slice(at + 1)); n = n.slice(0, at); } }   // 'violet@0.35': a weaker rim
  if (!COL[n]) throw new Error(`emblems: unknown colour ${name}`);
  return { col: k === 1 ? COL[n] : COL[n].clone().multiplyScalar(k), name: n, glow };
}

// Expands one emblem's tuples into local matrices and segments (once, at build).
function expand(d) {
  const solids = [], segs = [], lights = [], box3 = new THREE.Box3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
  const addSolid = (kind, mat, colName, g) => {
    const c = parseCol(colName);
    solids.push({ kind, m: mat.clone(), col: c.col, glow: c.glow, g: g || 0 });
    const ex = kind === 'box' ? 1 : 2, ey = kind === 'ball' ? 2 : 1;   // unit box +-0.5; ball +-1; rod +-1 across, +-0.5 along
    for (const p of BOX_CORNERS) box3.expandByPoint(v.set(p.x * ex, p.y * ey, p.z * ex).applyMatrix4(mat));
  };
  const addSeg = (ax, ay, az, bx, by, bz, colName, alpha, g, src, idx) => {
    const c = parseCol(colName);
    segs.push({ a: new THREE.Vector3(ax, ay, az), b: new THREE.Vector3(bx, by, bz), col: c.col, name: c.name, alpha, g: g || 0, src, idx });
    box3.expandByPoint(v.set(ax, ay, az)); box3.expandByPoint(v.set(bx, by, bz));
  };
  (d.box || []).forEach((b) => {
    const [x, y, z, sx, sy, sz, col, o, g, rz = 0, ry = 0] = b;            // ry: a turn about y (the cap's board, 45 degrees)
    m.compose(v.set(x, y, z), q.setFromEuler(new THREE.Euler(0, ry, rz)), s.set(sx, sy, sz));
    addSolid('box', m, col, g);
    if (o) { const w = BOX_CORNERS.map((p) => p.clone().applyMatrix4(m)); for (const [i, j] of BOX_EDGES) addSeg(w[i].x, w[i].y, w[i].z, w[j].x, w[j].y, w[j].z, o, 0.5, g, 'box', 0); }
  });
  (d.gable || []).forEach(([x, y, z, w, h, dd, col, g]) => {   // the box mesh as a rhombus: T * S(w/sqrt2, h*sqrt2, d) * Rz(pi/4)
    m.makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeScale(w / Math.SQRT2, h * Math.SQRT2, dd)).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 4));
    addSolid('box', m, col, g);
  });
  (d.ball || []).forEach(([x, y, z, rx, ry, rz, col, g]) => { m.compose(v.set(x, y, z), q.identity(), s.set(rx, ry, rz)); addSolid('ball', m, col, g); });
  (d.rod || []).forEach(([ax, ay, az, bx, by, bz, r, col, g]) => {
    const a = new THREE.Vector3(ax, ay, az), dir = new THREE.Vector3(bx - ax, by - ay, bz - az), len = dir.length();
    m.compose(a.addScaledVector(dir, 0.5), q.setFromUnitVectors(UP, dir.normalize()), s.set(r, len, r));
    addSolid('rod', m, col, g);
  });
  (d.line || []).forEach(([ax, ay, az, bx, by, bz, col, alpha, g], i) => addSeg(ax, ay, az, bx, by, bz, col, alpha, g, 'line', i));
  (d.loop || []).forEach(([lx, ly, lz, r, n, plane, col, alpha, g, a0 = 0, a1 = 360], i) => {
    const pt = (k) => { const a = (a0 + (a1 - a0) * k / n) * Math.PI / 180, c = Math.cos(a) * r, sn = Math.sin(a) * r;
      return plane === 'xz' ? [lx + c, ly, lz + sn] : [lx + c, ly + sn, lz]; };
    for (let k = 0; k < n; k++) { const p = pt(k), p2 = pt(k + 1); addSeg(p[0], p[1], p[2], p2[0], p2[1], p2[2], col, alpha, g, 'loop', i); }
  });
  (d.light || []).forEach(([x, y, z, size, col, k, g]) => {
    lights.push({ p: new THREE.Vector3(x, y, z), size, col: parseCol(col).col, k, g: g || 0 });
    box3.expandByPoint(v.set(x, y, z));
  });
  return { solids, segs, lights, box3 };
}

export function buildEmblems({ grid, keys, keyIndex, lite = false, reduced = false, list = EMBLEMS, glow = {} }) {
  const group = new THREE.Group();
  group.visible = false;
  // ---- one body material for the three meshes: dark, a fresnel rim in the instance colour; aGlow > 0 = a glow part ----
  const uRimK = { value: lite ? 0.9 : 0.6 };
  const mat = new THREE.MeshStandardMaterial({ color: '#1E1444', roughness: 0.7, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uRimK = uRimK;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRimK;\nvarying float vGlow;')
      .replace('#include <color_fragment>', '')
      .replace('#include <emissivemap_fragment>', `float rimF = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.2);
        totalEmissiveRadiance = mix(vColor.rgb * rimF * uRimK, vColor.rgb * 1.15 * vGlow, step(0.001, vGlow));`);
  };
  const mk = (geo, n) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const ag = new THREE.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aGlow', ag);
    m.frustumCulled = false; m.count = 0; m.visible = false;
    group.add(m);
    return { m, ag, n: 0, cap: n };
  };
  const meshes = {
    box: mk(new THREE.BoxGeometry(1, 1, 1), CAP.box),
    ball: mk(new THREE.IcosahedronGeometry(1, 2), CAP.ball),
    rod: mk(new THREE.CylinderGeometry(1, 1, 1, 12, 1, false), CAP.rod),
  };
  const edges = new Lines(CAP.seg, { width: lite ? 2.4 : 2.0 });
  const lights = new Glows(CAP.light);
  const LU = lights.mat.uniforms;
  LU.uScale.value = glow.scale ?? (lite ? 1.5 : 1); LU.uHalo.value = glow.halo ?? (lite ? 1.3 : 1); LU.uCore.value = glow.core ?? (lite ? 2.0 : 3.5);
  edges.mesh.visible = false; lights.mesh.visible = false;
  group.add(edges.mesh, lights.mesh);
  const edgeK = lite ? 1.3 : 1, glowK = lite ? 1.3 : 1;

  // ---- expand every emblem once; place it from its card's pin (read from the page, so the emblems follow the land) ----
  const E = [], byId = {};
  // Anchor from the pin: x = pin.u + du + cx(z), z = pin.z + dz, y = the highest of 5 ground samples + h; then the facing yaw.
  function anchorOf(e, at, scale, o, eye = e.eye) {     // writes o.anchor, o.ground, o.yaw (o = the emblem, or a window place)
    const ax = e.pu + at.du + cx(e.pz + at.dz), az = e.pz + at.dz, half = (e.W * scale) / 2;
    o.ground = [[0, 0], [half, 0], [-half, 0], [0, half], [0, -half]].map(([dx, dz]) => grid.look(ax + dx, az + dz));
    o.anchor.set(ax, Math.max(...o.ground) + at.h, az);
    o.yaw = Math.atan2(eye[0] - o.anchor.x, eye[2] - o.anchor.z);
    return o;
  }
  function place(e, at, scale) { e.at = at; e.scale = scale; anchorOf(e, at, scale, e); }
  let need = { box: 0, ball: 0, rod: 0, seg: 0, light: 0 };
  const v = new THREE.Vector3();
  list.forEach((d, i) => {
    const pinEl = document.querySelector(`[data-key="${d.card}"][data-pin]`), ki = keyIndex[d.card], fi = keyIndex[d.face || d.card];
    if (!pinEl || ki == null || fi == null) return;
    const [pu, pz] = pinEl.dataset.pin.split(',').map(Number);
    const x = expand(d);
    // Edge alpha caps. Text-colour edges stay soft (0.55). Lite tier (phones, FIXES D5): its x1.3 edges, wider and added up
    // where two outlines meet, turned amber outlines cream-white. So there amber edges and amber bodies (their rim) take a
    // deeper amber (AMBER_LITE) and amber edges are capped at 0.4 (FIXES-3 A3); the car's grid (violet lines) at 0.4, so it
    // does not out-shine the car.
    if (lite) for (const so of x.solids) if (!so.glow && so.col === COL.amber) so.col = AMBER_LITE;
    for (const sg of x.segs) {
      sg.cap = sg.name === 'text' ? 0.55 : lite && sg.name === 'amber' ? 0.4 : lite && sg.name === 'violet' && sg.src === 'line' ? 0.4 : 0.9;
      if (lite && sg.name === 'amber') sg.col = AMBER_LITE;
    }
    const e = {
      d, id: d.id, i, card: d.card, kz: keys[ki].z, show: d.show || SHOW[d.id], anchor: new THREE.Vector3(), ground: null, W: x.box3.max.x - x.box3.min.x,
      pu, pz, eye: keys[fi].E, pin: { x: pu + cx(pz), z: pz, y: grid.height(pu + cx(pz), pz) },
      tilt: d.tilt ?? -0.25, bob: d.bob ?? 0.08, sway: d.sway ?? 0.12, ...x, ka: 0, kaT: 0,
      out: { g: [0, 1, 2].map(() => new THREE.Matrix4()), lineA: new Float32Array((d.line || []).length), loopA: new Float32Array((d.loop || []).length), lineOff: new Float32Array((d.line || []).length * 3),
        lightK: new Float32Array(x.lights.length), lightP: new Float32Array(x.lights.length * 3) },
    };
    e.base = { lineA: Float32Array.from(d.line || [], (l) => l[7]), loopA: Float32Array.from(d.loop || [], (l) => l[7]),
      lightK: Float32Array.from(x.lights, (l) => l.k), lightP: Float32Array.from(x.lights.flatMap((l) => [l.p.x, l.p.y, l.p.z])) };
    place(e, d.at, d.scale ?? 1);
    for (const s of x.solids) need[s.kind]++;
    need.seg += x.segs.length; need.light += x.lights.length;
    e.out.g1 = e.out.g[0];
    E.push(e); byId[d.id] = e;
  });
  for (const k of Object.keys(CAP)) if (need[k] > CAP[k]) console.warn(`emblems: ${need[k]} ${k} parts exceed the capacity ${CAP[k]}`);
  // A wrong table entry warns once at build (a typo would silently drop an emblem from a phone window or break a frame).
  for (const e of E) if (!e.show) console.warn(`emblems: ${e.id} has no show row (SHOW or its own show)`);
  for (const wk in WINDOWS) for (const it of WINDOWS[wk]) {
    const id = Array.isArray(it) ? it[0] : it;
    if (!list.some((d) => d.id === id)) console.warn(`emblems: window ${wk} lists an unknown emblem id ${id}`);
  }
  for (const wk in WINDOWS) if (keyIndex[wk] == null) console.warn(`emblems: window ${wk} is not a key`);
  // The window lists, read from WINDOWS once (and again after a dev replace): { e, k, pl } per entry, where pl is the
  // window's own place (anchor, ground, yaw) when the entry has an offset; that place faces the window's own eye (an
  // emblem shown beside another card's key, as github in D7b, would otherwise be seen at a slant). sw / swH / swW cache
  // its window scale.
  const WL = {};
  function buildWinLists() {
    for (const wk in WL) delete WL[wk];
    for (const wk in WINDOWS) {
      WL[wk] = [];
      for (const it of WINDOWS[wk]) {
        const [id, k = 0, off = null] = Array.isArray(it) ? it : [it], e = byId[id];
        if (!e) continue;
        const pl = off ? anchorOf(e, { du: e.at.du + (off.du || 0), dz: e.at.dz + (off.dz || 0), h: e.at.h + (off.h || 0) }, e.scale, { anchor: new THREE.Vector3() }, keys[keyIndex[wk]]?.E) : null;
        WL[wk].push({ e, k, pl, sw: 1, lift: 0, swH: NaN, swW: NaN });
      }
    }
  }
  buildWinLists();

  const visAt = (e, headZ) => {
    const [a, fin, b, fout] = e.show, zOn = e.kz + a, zOff = e.kz + b;
    return sm((zOn - headZ) / fin) * (1 - sm((zOff - headZ) / fout));
  };

  // ---- per frame ----
  const M = new THREE.Matrix4(), MG = [0, 1, 2].map(() => new THREE.Matrix4()), T = new THREE.Matrix4(), q = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ');
  const pos = new THREE.Vector3(), scl = new THREE.Vector3(), va = new THREE.Vector3(), vb = new THREE.Vector3(), tc = new THREE.Color();
  function poseMatrix(e, vis, sw, t, out, pl = e, lift = 0) {   // pl: the place (the emblem's own, or a window's); lift: units up
    const still = reduced, bob = still ? 0 : e.bob * Math.sin(0.5 * t + 1.3 * e.i), sway = still ? 0 : e.sway * Math.sin(0.35 * t + 1.3 * e.i);
    const s = e.scale * (0.35 + 0.65 * vis) * (1 + 0.08 * e.ka) * sw;
    pos.set(pl.anchor.x, pl.anchor.y + lift + bob - 0.5 * (1 - vis), pl.anchor.z);
    q.setFromEuler(eul.set(e.tilt, pl.yaw + sway, 0, 'YXZ'));
    return out.compose(pos, q, scl.set(s, s, s));
  }
  function begin() { meshes.box.n = meshes.ball.n = meshes.rod.n = 0; edges.reset(); lights.reset(); }
  function write(e, vis, sw, t, pl = e, lift = 0) {
    const o = e.out, d = e.d, ka = e.ka;
    for (const g of o.g) g.identity();
    o.lineA.set(e.base.lineA); o.loopA.set(e.base.loopA); o.lightK.set(e.base.lightK); o.lightP.set(e.base.lightP); o.lineOff.fill(0);
    if (d.motion) d.motion(e, t, o, reduced, vis);
    poseMatrix(e, vis, sw, t, M, pl, lift);
    for (let k = 0; k < 3; k++) MG[k].multiplyMatrices(M, o.g[k]);
    const s = M.elements;                                // world scale of this emblem (uniform)
    const sc = Math.hypot(s[0], s[1], s[2]);
    const rimK = 1 + 0.6 * ka, aGlowK = glowK * (d.activeGlow ? 1 + (d.activeGlow - 1) * ka : 1);
    for (const p of e.solids) {
      const mm = meshes[p.kind];
      if (mm.n >= mm.cap) continue;
      T.multiplyMatrices(p.g ? MG[p.g - 1] : M, p.m);
      T.toArray(mm.m.instanceMatrix.array, mm.n * 16);
      tc.copy(p.col).multiplyScalar(p.glow ? 1 : rimK).toArray(mm.m.instanceColor.array, mm.n * 3);
      mm.ag.array[mm.n] = p.glow * aGlowK;
      mm.n++;
    }
    const ek = vis * (1 + 0.5 * ka) * edgeK;
    for (const sg of e.segs) {
      const base = sg.src === 'line' ? o.lineA[sg.idx] : sg.src === 'loop' ? o.loopA[sg.idx] : sg.alpha;
      const al = Math.min(sg.cap, base * ek);
      if (al < 0.003) continue;
      const mx = sg.g ? MG[sg.g - 1] : M;
      va.copy(sg.a); vb.copy(sg.b);
      if (sg.src === 'line') { const j = sg.idx * 3, lo = o.lineOff; va.x += lo[j]; va.y += lo[j + 1]; va.z += lo[j + 2]; vb.x += lo[j]; vb.y += lo[j + 1]; vb.z += lo[j + 2]; }
      va.applyMatrix4(mx); vb.applyMatrix4(mx);
      edges.seg(va.x, va.y, va.z, vb.x, vb.y, vb.z, sg.col, al);
    }
    for (let i = 0; i < e.lights.length; i++) {
      const l = e.lights[i];
      va.set(o.lightP[i * 3], o.lightP[i * 3 + 1], o.lightP[i * 3 + 2]).applyMatrix4(l.g ? MG[l.g - 1] : M);
      const k = Math.min(1.4, o.lightK[i] * vis * (1 + 0.5 * ka));
      if (k > 0.003) lights.add(va.x, va.y, va.z, l.size * sc, l.col, k, 0.6);
    }
  }
  function end() {
    let any = false;
    for (const k of ['box', 'ball', 'rod']) {
      const mm = meshes[k], n = mm.n;
      mm.m.count = n; mm.m.visible = n > 0; any = any || n > 0;
      if (!n) continue;
      const im = mm.m.instanceMatrix, ic = mm.m.instanceColor;
      im.clearUpdateRanges(); im.addUpdateRange(0, n * 16); im.needsUpdate = true;
      ic.clearUpdateRanges(); ic.addUpdateRange(0, n * 3); ic.needsUpdate = true;
      mm.ag.clearUpdateRanges(); mm.ag.addUpdateRange(0, n); mm.ag.needsUpdate = true;
    }
    edges.commit(); lights.commit();
    if (edges.count) for (const [a, n] of EDGE_ATTR) { const at = edges[a]; at.clearUpdateRanges(); at.addUpdateRange(0, edges.count * n); }
    if (lights.count) for (const a of LIGHT_ATTR) { const at = lights[a]; at.clearUpdateRanges(); at.addUpdateRange(0, lights.count * 4); }   // only the written range
    edges.mesh.visible = edges.count > 0; lights.mesh.visible = lights.count > 0;
    group.visible = any || edges.count > 0 || lights.count > 0;
  }
  // ka eases toward the active state at dt * 6 (instant under reduced motion and with the clock held, dt = 0).
  // dirty: a ka moved, the active set or a placement changed; the skip rule then draws again. No strings per frame.
  let easedAt = NaN, dirty = true;
  function ease(t, dt) {
    if (t === easedAt && dt > 0) return;
    easedAt = t;
    for (const e of E) {
      const ka = (reduced || !(dt > 0)) ? e.kaT : e.ka + (e.kaT - e.ka) * Math.min(1, dt * 6);
      if (Math.abs(ka - e.ka) > 1e-5) dirty = true;
      e.ka = ka;
    }
  }
  const last = { mode: '', z: NaN, t: NaN, warm: false, key: '', h: NaN, w: NaN };
  const same = (mode, z, t, warm, key, h, w) => {
    if (!dirty && last.mode === mode && last.z === z && last.t === t && last.warm === warm && last.key === key && last.h === h && last.w === w) return true;
    last.mode = mode; last.z = z; last.t = t; last.warm = warm; last.key = key; last.h = h; last.w = w; dirty = false;
    return false;
  };

  // Desktop: the emblems of the head's stretch (at most 2), by head z. warm: all of them at vis 1 (shader warm-up).
  function update(headZ, t, dt, warm) {
    ease(t, dt);
    if (same('u', headZ, t, !!warm, '', 0, 0)) return;
    begin();
    for (const e of E) {
      const vis = warm ? 1 : visAt(e, headZ);
      e.vis = vis; e.t = t; e.z = headZ;
      if (vis >= 0.01) write(e, vis, 1, t);
    }
    end();
  }
  // Phone and tablet windows: only that window's list, at vis 1 (the window's own gradients fade it), window-scaled.
  // The window scale: the entry's own, or the automatic one (about 72 CSS px wide, clamped to 1.25..2.4; FIXES-2 S14). A short
  // window: the entry's own or the old automatic one (60 px, 1.25..2.0), with the clamp raised to 3.0 so each object is about
  // 46 px wide (FIXES D3), and the emblem rises by what it grew under its anchor (its lowest point keeps its height). Cached (sw, lift).
  function winScale(key, ent, hCss, wCss) {
    if (ent.swH === hCss && ent.swW === wCss) return ent.sw;
    const e = ent.e, A = (ent.pl || e).anchor, k = keys[keyIndex[key]], dir = va.set(k.T[0] - k.E[0], k.T[1] - k.E[1], k.T[2] - k.E[2]).normalize();
    const dep = vb.set(A.x - k.E[0], A.y - k.E[1], A.z - k.E[2]).dot(dir);
    const full = hCss + 2 * WIN_OVERSCAN, tanO = Math.tan(k.fov * Math.PI / 360) * full / hCss, asp = wCss / full;
    const tanC = asp < NARROW_ASPECT ? tanO * NARROW_ASPECT / asp : tanO;
    const px1 = e.W * e.scale * (full / 2) / (Math.max(0.1, dep) * tanC);
    const short = hCss < SHORT_WIN, sw0 = ent.k || (short ? clamp(60 / px1, 1.25, 2.0) : clamp(72 / px1, 1.25, 2.4)), sw = short ? Math.max(sw0, Math.min(3.0, 46 / px1)) : sw0;
    ent.lift = (sw - sw0) * e.scale * Math.max(0, -e.box3.min.y);
    ent.sw = sw; ent.swH = hCss; ent.swW = wCss;
    return sw;
  }
  // A short window shows only the first of its list (FIXES D3: the others collide with it there).
  const winCount = (L, hCss) => (hCss < SHORT_WIN ? Math.min(1, L.length) : L.length);
  function updateWin(key, t, dt, hCss, wCss = innerWidth) {
    ease(t, dt);
    hCss = Math.round(hCss); wCss = Math.round(wCss);
    if (same('w', 0, t, false, key, hCss, wCss)) return;
    begin();
    const L = WL[key] || [];
    for (let i = 0, n = winCount(L, hCss); i < n; i++) write(L[i].e, 1, winScale(key, L[i], hCss, wCss), t, L[i].pl || L[i].e, L[i].lift);
    end();
  }
  function setActive(keySet) { for (const e of E) e.kaT = keySet.has(e.card) ? 1 : 0; }
  function setRes(wPx, hPx, px) { edges.mat.uniforms.uRes.value.set(wPx, hPx); if (px != null) LU.uPx.value = px; }

  // ---- the placement check (?check=emblems, dev only; EMBLEMS 3.10). One line per failure. ----
  // ctx: { mode 'desktop' | 'phone', camera, setCamera(pose, aspect), poseAt(s, out), newPose(), trajAt(z, out),
  //        view { w, h } (desktop stage, CSS px), wins [{ key, w, h }] (phone windows, CSS px), label }
  const clusters = {};
  function check(ctx) {
    const lines = [], { camera } = ctx, tag = ctx.label ? ` (${ctx.label})` : '';
    const nd = new THREE.Vector3(), h3 = [0, 0, 0], hd = [0, 0, 0];
    const fail = (s) => lines.push(s + tag);
    const proj = (x, y, z, w, h, yOff = 0) => {
      nd.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); const behind = nd.z > -0.05, depth = -nd.z;
      nd.set(x, y, z).project(camera);
      return { x: (nd.x + 1) / 2 * w, y: (1 - nd.y) / 2 * (h + 2 * yOff) - yOff, behind, depth };
    };
    const rectOf = (e, vis, sw, w, h, yOff, pl = e, lift = 0) => {
      const Mx = poseMatrix(e, vis, sw, 0, new THREE.Matrix4(), pl, lift);
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, lowY = 1e9, behind = false, near = 1e9;
      for (const c of BOX_CORNERS) {
        const wp = new THREE.Vector3(c.x + 0.5, c.y + 0.5, c.z + 0.5);
        wp.set(e.box3.min.x + (e.box3.max.x - e.box3.min.x) * wp.x, e.box3.min.y + (e.box3.max.y - e.box3.min.y) * wp.y, e.box3.min.z + (e.box3.max.z - e.box3.min.z) * wp.z).applyMatrix4(Mx);
        lowY = Math.min(lowY, wp.y);
        const p = proj(wp.x, wp.y, wp.z, w, h, yOff);
        behind = behind || p.behind; near = Math.min(near, p.depth);
        x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
      }
      return { x0, y0, x1, y1, lowY, behind, near };
    };
    const segHits = (r, g, ax, ay, bx, by) => {          // segment against the rect grown by g (Liang-Barsky)
      const X0 = r.x0 - g, Y0 = r.y0 - g, X1 = r.x1 + g, Y1 = r.y1 + g, dx = bx - ax, dy = by - ay;
      let t0 = 0, t1 = 1;
      for (const [p, qq] of [[-dx, ax - X0], [dx, X1 - ax], [-dy, ay - Y0], [dy, Y1 - ay]]) {
        if (p === 0) { if (qq < 0) return false; continue; }
        const r_ = qq / p;
        if (p < 0) { if (r_ > t1) return false; if (r_ > t0) t0 = r_; } else { if (r_ < t0) return false; if (r_ < t1) t1 = r_; }
      }
      return true;
    };
    // nearOnly (phone windows, FIXES E): only the stretch of line nearer to the eye than the object counts; the far line
    // that passes behind an object is no fault. The pin post counts there only where the rect covers it (R21: hides it).
    const clearOf = (e, r, w, h, yOff, headZ, at, nearOnly = false) => {
      const g = nearOnly && h < SHORT_WIN ? 6 : 12;       // a short window is about half the size: half the margin
      const pb = proj(e.pin.x, e.pin.y, e.pin.z, w, h, yOff), pt = proj(e.pin.x, e.pin.y + 2.2, e.pin.z, w, h, yOff);
      if (!pb.behind && !pt.behind && segHits(r, nearOnly ? 0 : g, pb.x, pb.y, pt.x, pt.y)) fail(`emblem ${e.id} at ${at}: rect meets its pin post`);
      ctx.trajAt(headZ, h3);
      const hp = proj(h3[0], h3[1] + 0.06, h3[2], w, h, yOff);
      if (!hp.behind) {
        const nx = clamp(hp.x, r.x0 - g, r.x1 + g), ny = clamp(hp.y, r.y0 - g, r.y1 + g);
        if (Math.hypot(hp.x - nx, hp.y - ny) < 13) fail(`emblem ${e.id} at ${at}: rect meets the head glow`);
      }
      let prev = null;
      const z0 = nearOnly ? headZ + 2 : e.kz + 2, z1 = nearOnly ? headZ - 60 : e.kz - 30;
      for (let z = z0; z >= z1; z -= 0.25) {
        ctx.trajAt(z, h3);
        const p = proj(h3[0], h3[1], h3[2], w, h, yOff);
        const far = nearOnly && prev && p.depth > r.near && prev.depth > r.near;
        if (prev && !far && !p.behind && !prev.behind && segHits(r, g, prev.x, prev.y, p.x, p.y)) { fail(`emblem ${e.id} at ${at}: rect meets the ${nearOnly ? 'near ' : ''}trajectory at z ${z.toFixed(2)}`); break; }
        prev = p;
      }
    };
    const groundCheck = (e, r, at, ground = e.ground) => {
      for (const gy of ground) if (r.lowY - gy < 0.9) { fail(`emblem ${e.id} at ${at}: body ${(r.lowY - gy).toFixed(2)} over the ground (min 0.9)`); break; }
    };
    // The resting sparks of a window: a seeded run of the live sim for the emitter the page uses at that head z (6 s after
    // its pre-roll, sampled every 0.25 s), every slow spark head (speed under 0.36, fade over 0.2). Cached per emitter.
    // The window test takes only those within 3 units of the trajectory head (the bright cluster; FIXES-3 A2).
    const sparksAt = (headZ) => {
      let ei = 0;
      for (let i = 0; i < EMITTERS.length; i++) if (EMITTERS[i][1] >= headZ - 0.01) ei = i;
      if (clusters[ei]) return clusters[ei];
      const sim = createSim(grid, { max: lite ? 60 : 140, trail: 2 }), S = sim.S, em = EMITTERS[ei], n = lite ? 5 : 7, tint = ei !== 0 && ei !== PAPERS_EM, P = [];
      sim.preroll(17, em, n, 4.2, tint);
      for (let k = 0; k < 24; k++) {
        if (k % 10 === 0) sim.launch(em[0], em[1], em[2], n, tint);
        sim.advance(0.25);
        for (let i = 0; i < S.max; i++) if (S.alive[i] && S.fade[i] > 0.2 && Math.hypot(S.vx[i], S.vz[i]) < 0.36) P.push(S.x[i], S.y[i] + 0.07, S.z[i]);
      }
      return (clusters[ei] = P);
    };
    const pose = ctx.newPose();
    if (ctx.mode === 'desktop') {
      const { w, h } = ctx.view;
      for (const e of E) {
        const ki = keyIndex[e.card];
        for (const k of [ki - 1, ki, ki + 1]) {
          if (k < 0 || k >= keys.length) continue;
          ctx.poseAt(k, pose);
          const vis = visAt(e, pose.headZ);
          if (vis <= 0.01) continue;
          const at = keys[k].id;
          ctx.setCamera(pose, w / h);
          const saveKa = e.ka; e.ka = k === ki ? 1 : 0;
          const r = rectOf(e, vis, 1, w, h, 0);
          e.ka = saveKa;
          if (r.behind) { fail(`emblem ${e.id} at ${at}: behind the eye`); continue; }
          clearOf(e, r, w, h, 0, pose.headZ, at);
          const m = Math.min(r.x0, r.y0, w - r.x1, h - r.y1);
          if (m < 8) fail(`emblem ${e.id} at ${at}: rect ${m.toFixed(0)} px from the stage edge (min 8)`);
          if (k === ki) {
            const wd = r.x1 - r.x0;
            // FIXES C2: 150..240 px on a 1440x900 page (stage 836 px tall); a screen width scales with the stage height
            const k836 = h / 836, lo = 150 * k836, hi = 240 * k836;
            if (wd < lo || wd > hi) fail(`emblem ${e.id} at ${at}: width ${wd.toFixed(0)} px (${lo.toFixed(0)}..${hi.toFixed(0)})`);
            groundCheck(e, rectOf(e, 1, 1, w, h, 0), at);
          }
        }
        for (let s = 0; s <= keys.length - 1; s += 0.02) {
          ctx.poseAt(s, pose);
          const de = Math.hypot(pose.eye[0] - e.anchor.x, pose.eye[1] - e.anchor.y, pose.eye[2] - e.anchor.z);
          if (visAt(e, pose.headZ) >= 0.01 && de < 6) {
            fail(`emblem ${e.id}: anchor under 6 units from the eye at key position ${s.toFixed(2)} (${de.toFixed(2)} units, vis ${visAt(e, pose.headZ).toFixed(2)})`); break;
          }
        }
      }
      // FIXES C3, the transit: on the whole camera path (key steps of 0.01), every drawn emblem (vis >= 0.01) stays at least
      // 4 px inside the stage (the rail and the top bar are outside it; 4 px covers the bob and sway this rect leaves out),
      // no two drawn emblems overlap, and the eye stays 6 units or more from each anchor.
      const edgeHit = {}, pairHit = {};
      for (let s = 0; s <= keys.length - 1; s += 0.01) {
        ctx.poseAt(s, pose);
        const on = E.filter((e) => visAt(e, pose.headZ) >= 0.01);
        if (!on.length) continue;
        ctx.setCamera(pose, w / h);
        const rs = on.map((e) => ({ e, vis: visAt(e, pose.headZ), r: rectOf(e, visAt(e, pose.headZ), 1, w, h, 0) }));
        for (const { e, vis, r } of rs) {
          const m = Math.min(r.x0, r.y0, w - r.x1, h - r.y1);
          if (!edgeHit[e.id] && (r.behind || m < 4)) { edgeHit[e.id] = 1; fail(`emblem ${e.id}: ${r.behind ? 'behind the eye' : `rect ${m.toFixed(0)} px from the stage edge`} in transit at key position ${s.toFixed(2)} (vis ${vis.toFixed(2)}, min 4)`); }
        }
        for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
          const A = rs[i].r, B = rs[j].r, k = rs[i].e.id + '|' + rs[j].e.id;
          if (!pairHit[k] && A.x0 < B.x1 && B.x0 < A.x1 && A.y0 < B.y1 && B.y0 < A.y1) { pairHit[k] = 1; fail(`emblems ${rs[i].e.id} and ${rs[j].e.id} overlap at key position ${s.toFixed(2)} (vis ${rs[i].vis.toFixed(2)}, ${rs[j].vis.toFixed(2)})`); }
        }
      }
      for (const e of E) if (visAt(e, 56) > 0) fail(`emblem ${e.id}: shows at the hero (head z 56)`);
      if (ctx.molVisible) for (let z = -96; z >= -216; z -= 0.05) {   // no emblem while the molecules show
        const on = E.filter((e) => visAt(e, z) > 0.01);
        if (on.length && ctx.molVisible(z)) { fail(`head z ${z.toFixed(2)}: ${on.map((e) => e.id).join(', ')} shown with the molecules`); break; }
      }
      for (let z = 60; z >= -216; z -= 0.25) {
        const on = E.filter((e) => visAt(e, z) > 0.01);
        if (on.length > 2) { fail(`head z ${z}: ${on.length} emblems shown (${on.map((e) => e.id).join(', ')})`); break; }
      }
    } else {
      // Phone and tablet windows (FIXES D2 to D4, E). Each window is checked with its camera at the centre of its pass and
      // at the two ends where the window is still whole on the screen (the dolly moves the eye as a window crosses).
      //   width: at least 60 px (54 under 380 px wide, 44 in a short window); edges: 12 px from the sides and out of the
      //   28 px fades at the top and bottom (a short window: 4 px inside it, nothing cut); no overlap in a window;
      //   clear of the head glow, the own pin post and the near line; the body 0.9 over the ground.
      const H = ctx.view.h;
      for (const win of ctx.wins) {
        const L = WL[win.key] || [], n = winCount(L, win.h);
        if (!n) continue;
        const short = win.h < SHORT_WIN, at = `window ${win.key}`, full = win.h + 2 * WIN_OVERSCAN;
        const floor = short ? 44 : win.w < 380 ? 54 : 60, mx = short ? 4 : 12, my = short ? 4 : 28;
        const trs = reduced || win.h >= H ? [0.5] : [0.5, win.h / (H + win.h), H / (H + win.h)];
        const seen = new Set(), once = (s) => { const k = s.replace(/ \(pass [\d.]+\)/, '').replace(/ at z .*| -?\d+ px.*| [-\d.]+ over.*/, ''); if (!seen.has(k)) { seen.add(k); fail(s); } };
        for (const tr of trs) {
          ctx.winPose(win.key, tr, pose);
          pose.fov = 2 * Math.atan(Math.tan(pose.fov * Math.PI / 360) * full / win.h) * 180 / Math.PI;
          ctx.setCamera(pose, win.w / full);
          const rects = [], tag2 = tr === 0.5 ? '' : ` (pass ${tr.toFixed(2)})`;
          for (let i = 0; i < n; i++) {
            const ent = L[i], e = ent.e, pl = ent.pl || e, sw = winScale(win.key, ent, win.h, win.w);
            const r = rectOf(e, 1, sw, win.w, win.h, WIN_OVERSCAN, pl, ent.lift);
            if (r.behind) { once(`emblem ${e.id} in ${at}: behind the eye${tag2}`); continue; }
            const n0 = lines.length;
            clearOf(e, r, win.w, win.h, WIN_OVERSCAN, pose.headZ, at, true);
            let dc = 1e9, cb = [1e9, 1e9, -1e9, -1e9], P = sparksAt(pose.headZ), nP = 0;   // FIXES-3 A2: the head cluster, 12 px clear
            ctx.trajAt(pose.headZ, hd);
            for (let j = 0; j < P.length; j += 3) {
              if (Math.hypot(P[j] - hd[0], P[j + 1] - hd[1], P[j + 2] - hd[2]) > 3) continue;   // only the sparks within 3 units of the head
              nP++;
              const p = proj(P[j], P[j + 1], P[j + 2], win.w, win.h, WIN_OVERSCAN);
              if (!p.behind) { dc = Math.min(dc, Math.hypot(p.x - clamp(p.x, r.x0, r.x1), p.y - clamp(p.y, r.y0, r.y1))); cb = [Math.min(cb[0], p.x), Math.min(cb[1], p.y), Math.max(cb[2], p.x), Math.max(cb[3], p.y)]; }
            }
            if (dc < 12) fail(`emblem ${e.id} in ${at}: rect ${dc.toFixed(0)} px from a spark of the head cluster (min 12)`);
            for (const s of lines.splice(n0)) once(s.slice(0, s.length - tag.length) + tag2);
            const mX = Math.min(r.x0, win.w - r.x1), mY = Math.min(r.y0, win.h - r.y1);
            if (mX < mx || mY < my) once(`emblem ${e.id} in ${at}: rect ${Math.round(mX < mx ? mX : mY)} px from the window ${mX < mx ? 'side' : 'top or bottom'} (min ${mX < mx ? mx : my})${tag2}`);
            const wd = r.x1 - r.x0;
            if (tr === 0.5 && wd < floor) once(`emblem ${e.id} in ${at}: width ${wd.toFixed(0)} px (min ${floor})`);
            if (tr === 0.5 && ctx.verbose) fail(`info ${e.id} in ${at}: window scale ${sw.toFixed(2)}, width ${wd.toFixed(0)} px, sparks ${dc.toFixed(0)} px (${nP} in ${cb.map(Math.round)}), rect ${r.x0.toFixed(0)},${r.y0.toFixed(0)} .. ${r.x1.toFixed(0)},${r.y1.toFixed(0)} in ${win.w}x${win.h}`);
            if (tr === 0.5) groundCheck(e, r, at, pl.ground);
            for (const o of rects) if (r.x0 < o.r.x1 && o.r.x0 < r.x1 && r.y0 < o.r.y1 && o.r.y0 < r.y1) once(`emblem ${e.id} in ${at}: rect overlaps ${o.id}${tag2}`);
            rects.push({ id: e.id, r });
          }
        }
      }
    }
    return lines;
  }
  // Dev (?check=emblems): try other placements without a reload. over = { id: { du, dz, h, scale, show } };
  // win = { key: [entries] } replaces those window lists.
  function replace(over, win) { if (win) Object.assign(WINDOWS, win); for (const id in over) { const e = byId[id], o = over[id]; if (e) place(e, { du: o.du ?? e.at.du, dz: o.dz ?? e.at.dz, h: o.h ?? e.at.h }, o.scale ?? e.scale); if (e && o.show) e.show = o.show; } buildWinLists(); dirty = true; }
  // Dev (?check=emblems, the scroll sweep): the screen rect (CSS px) of every emblem the last desktop update drew, from its
  // drawn parts (solids as their boxes, edges, lights), and the eye distance to its anchor, with the given camera.
  function rects(camera, w, h) {
    const out = [], M1 = new THREE.Matrix4(), M2 = [0, 1, 2].map(() => new THREE.Matrix4()), T1 = new THREE.Matrix4(), p = new THREE.Vector3();
    for (const e of E) {
      if (!(e.vis >= 0.01)) continue;
      const o = e.out;
      for (const g of o.g) g.identity(); o.lightP.set(e.base.lightP); o.lineOff.fill(0);
      if (e.d.motion) e.d.motion(e, e.t, o, reduced, e.vis);
      poseMatrix(e, e.vis, 1, e.t, M1); for (let k = 0; k < 3; k++) M2[k].multiplyMatrices(M1, o.g[k]);
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      const add = (v) => { v.project(camera); const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
      for (const s of e.solids) {
        T1.multiplyMatrices(s.g ? M2[s.g - 1] : M1, s.m);
        const ex = s.kind === 'box' ? 1 : 2, ey = s.kind === 'ball' ? 2 : 1;
        for (const c of BOX_CORNERS) add(p.set(c.x * ex, c.y * ey, c.z * ex).applyMatrix4(T1));
      }
      for (const sg of e.segs) {
        const j = sg.idx * 3, lo = sg.src === 'line' ? o.lineOff : null;
        add(p.copy(sg.a).add(lo ? va.set(lo[j], lo[j + 1], lo[j + 2]) : va.set(0, 0, 0)).applyMatrix4(sg.g ? M2[sg.g - 1] : M1));
        add(p.copy(sg.b).add(lo ? va.set(lo[j], lo[j + 1], lo[j + 2]) : va.set(0, 0, 0)).applyMatrix4(sg.g ? M2[sg.g - 1] : M1));
      }
      for (let i = 0; i < e.lights.length; i++) add(p.set(o.lightP[i * 3], o.lightP[i * 3 + 1], o.lightP[i * 3 + 2]).applyMatrix4(e.lights[i].g ? M2[e.lights[i].g - 1] : M1));
      out.push({ id: e.id, vis: e.vis, x0, y0, x1, y1, eye: camera.position.distanceTo(e.anchor), z: e.z, kz: e.kz, show: e.show });
    }
    dirty = true;
    return out;
  }
  return { group, update, updateWin, setActive, setRes, check, replace, rects, emblems: E, visAt };
}
