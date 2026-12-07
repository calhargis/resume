// Floating emblems: one small object over each step of the path, in the look of the molecules (design: EMBLEMS.md).
// Every emblem is data (EMBLEMS 3.2). All of them share five draw objects: three instanced meshes (box, ball, rod)
// with one dark rim-lit body material, one Lines (edges) and one Glows (lights). Nothing is allocated per frame.
import * as THREE from 'three';
import { COL, Lines, Glows } from './scene.js';
import { cx } from './surface.mjs';

const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const fract = (x) => x - Math.floor(x);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// Show windows by head z, relative to the card key's z: [a, fin, b, fout] (EMBLEMS 3.4). An emblem's own `show` wins.
export const SHOW = {
  orem: [14, 3, -3, 3], front: [4, 2, -3, 2], back: [4, 2, -3, 2], data: [4, 2, -4, 2],
  kingsley: [5, 3, -4, 3], jobnimbus: [5, 3, -4, 3], familysearch: [5, 3, -4, 3], byura: [5, 3, -2.5, 3],
  cap: [9, 3, -3, 2], screen: [4, 2, -4, 3], eeper: [7, 3, -4, 2], car: [5, 2, -4, 2], github: [5, 2, -3, 2],
};
// Phone and tablet windows (data-win) and the emblems each one draws (EMBLEMS 3.6). An entry is an id, or
// [id, window scale] to set that emblem's window scale by hand (fix rule 4). Ids with no emblem data are skipped.
export const WINDOWS = {
  // Fix rule 4 (placement check, 390x844): jobnimbus overlapped kingsley in D4a and byura overlapped familysearch in D4c
  // at every window scale down to 1.25, so each moved to the neighbouring window where it measures 50 px or more:
  // jobnimbus to D3 (55 px), byura to D5b (118 px). The design's table had D4a: kingsley, jobnimbus; D4c: familysearch, byura.
  D1: ['orem'], D2b: ['front', 'back', 'data'], D3: ['jobnimbus'], D4a: ['kingsley'], D4c: ['familysearch'],
  D5b: ['byura', 'cap', 'screen'], D6: ['eeper'], D7b: ['car', 'github'],
};
// Capacities for all 13 emblems at once (the warm-up draws every one). EMBLEMS 3.3.
export const CAP = { box: 48, ball: 48, rod: 64, seg: 512, light: 32 };

// ---------- the emblems (EMBLEMS section 2). Local frame: +x right, +y up, +z toward the facing key's eye. ----------
// Part tuples (EMBLEMS 3.2):
//   box   [x, y, z, sx, sy, sz, col, outline col or 0, g, rz, ry]   gable [x, y, z, w, h, d, col, g]   (x, y, z) = middle of the base line
//   ball  [x, y, z, rx, ry, rz, col, g]                              rod   [ax, ay, az, bx, by, bz, r, col, g]
//   line  [ax, ay, az, bx, by, bz, col, alpha, g]                    loop  [cx, cy, cz, r, n, plane 'xy'|'xz', col, alpha, g, a0, a1] (degrees)
//   light [x, y, z, size, col, k, g]
// Colours: cyan pink amber violet coral muted text. A leading '+' makes a glow part (it shines in its own colour, like
// the molecule's bonds); '+amber@0.5' sets its glow factor. g = 1 marks a moving part: it takes motion()'s out.g1.
// motion(e, t, out, still, vis): writes out.g1 (Matrix4), out.lineA[i] / out.loopA[i] (alpha of line / loop tuple i),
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
const braceRods = (pts) => pts.slice(1).map((p, k) => [pts[k][0], pts[k][1], 0, p[0], p[1], 0, 0.05, '+text@0.8', 0]);
const rect = (x0, y0, x1, y1, z, col, a) => [[x0, y0, z, x1, y0, z, col, a, 0], [x1, y0, z, x1, y1, z, col, a, 0], [x1, y1, z, x0, y1, z, col, a, 0], [x0, y1, z, x0, y0, z, col, a, 0]];

const GIT_B = [[-0.45, -0.2], [-0.1, 0.3], [0.4, 0.3], [0.9, -0.2]];
const GIT_RUN = [[-0.9, -0.2], ...GIT_B];
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
function carEmblem(N) {                                 // N = +1: the nose is at local +x; -1: at local -x
  const zs = [-1.3, -0.78, -0.26, 0.26, 0.78, 1.3];
  return { id: 'car', card: 'D7b', face: 'D7b', at: { du: 0.8, dz: -3.0, h: 2.6 }, scale: 0.7, tilt: -0.15, bob: 0.05, sway: 0,
    box: [[0, -0.1, 0, 1.7, 0.3, 0.8, 'cyan', 'cyan', 0], [-0.15 * N, 0.16, 0, 0.8, 0.24, 0.66, 'cyan', 'cyan', 0]],   // body; cabin set back from the nose
    rod: [-0.55, 0.55].flatMap((x) => [-0.42, 0.42].map((z) => [x, -0.25, z - 0.06, x, -0.25, z + 0.06, 0.17, 'muted', 0])),
    light: [[0.86 * N, -0.08, 0.25, 0.08, 'amber', 1.2, 0], [0.86 * N, -0.08, -0.25, 0.08, 'amber', 1.2, 0],
      [-0.86 * N, -0.05, 0.28, 0.07, 'pink', 1.0, 0], [-0.86 * N, -0.05, -0.28, 0.07, 'pink', 1.0, 0]],
    line: [[-0.86 * N, -0.02, -0.3, -0.86 * N, -0.02, 0.3, 'pink', 0.9, 0],                                 // 0: tail strip
      ...zs.map((z) => [-1.3, -0.45, z, 1.3, -0.45, z, 'violet', 0.45, 0]),                              // 1..6: the grid along x
      ...zs.map(() => [0, -0.45, -1.3, 0, -0.45, 1.3, 'violet', 0.45, 0])],                              // 7..12: along z, moved by motion
    motion(e, t, out, still) {                          // the lines along z run from the nose to the tail
      const tt = still ? 0 : t;
      for (let k = 0; k < 6; k++) out.lineOff[(7 + k) * 3] = -N * (-1.3 + 2.6 * fract(k / 6 + 0.4 * tt / 2.6));
    } };
}

export const EMBLEMS = [
  // 1. City of Orem: a city hall (EMBLEMS 2.1)
  { id: 'orem', card: 'D1b', face: 'D1b', at: { du: -1.0, dz: 0, h: 6.0 }, scale: 1.0,          // h 5.6 -> 6.0 (fix rule 1)
    box: [[0, -1.27, 0, 3.0, 0.16, 1.4, 'amber', 'amber', 0], [0, -1.11, 0, 2.6, 0.16, 1.2, 'amber', 'amber', 0],
      [0, -0.62, -0.25, 2.2, 0.8, 0.5, 'muted', 0, 0], [0, 0, 0, 2.7, 0.45, 1.1, 'amber', 'amber', 0]],
    gable: [[0, 0.225, 0, 2.7, 0.45, 1.0, 'amber', 0]],
    rod: [...[-0.9, -0.3, 0.3, 0.9].map((x) => [x, -1.03, 0.35, x, -0.225, 0.35, 0.09, 'text', 0]),
      [0, 0.45, -0.2, 0, 0.8, -0.2, 0.42, 'amber', 0], [0, 1.15, -0.2, 0, 1.32, -0.2, 0.03, '+amber', 0]],
    ball: [[0, 0.8, -0.2, 0.42, 0.36, 0.42, 'amber', 0]],
    light: [[0, 1.35, -0.2, 0.16, 'amber', 1.0, 0], ...[-0.6, 0, 0.6].map((x) => [x, -0.6, 0.02, 0.12, 'amber', 0.8, 0])],
    line: [[-1.35, 0.225, 0.52, 0, 0.675, 0.52, 'amber', 0.7, 0], [0, 0.675, 0.52, 1.35, 0.225, 0.52, 'amber', 0.7, 0]],
    motion(e, t, out, still) {                          // the three windows light in turn
      for (let k = 0; k < 3; k++) out.lightK[1 + k] = still ? 0.8 : 0.4 + 0.8 * (fract(t / 2.4 - k / 3) < 0.33 ? 1 : 0);
    } },
  // 2. Frontend: a browser window with a phone in front (EMBLEMS 2.2)
  { id: 'front', card: 'D2a', face: 'D2a', at: { du: 3.4, dz: -1.0, h: 5.6 }, scale: 0.6,     // du 1.4 -> 3.4, h 3.6 -> 5.6, scale 1 -> 0.6 (fix rule 1-3)
    box: [[-0.3, 0.1, 0, 2.0, 1.3, 0.06, 'cyan', 'cyan', 0], [0.85, -0.15, 0.25, 0.72, 1.3, 0.08, 'pink', 'pink', 0]],
    light: [[-1.15, 0.64, 0.05, 0.07, 'pink', 1.0, 0], [-1.03, 0.64, 0.05, 0.07, 'amber', 1.0, 0], [-0.91, 0.64, 0.05, 0.07, 'cyan', 1.0, 0]],
    line: [
      ...[0.35, 0.2, 0.05].map((y) => [-0.2, y, 0.04, 0.55, y, 0.04, 'cyan', 0.6, 0]),   // 0..2: the text lines that "load"
      [-1.3, 0.55, 0.04, 0.7, 0.55, 0.04, 'cyan', 0.6, 0], ...rect(-1.15, 0.0, -0.35, 0.42, 0.04, 'cyan', 0.6),
      [-1.15, -0.3, 0.04, -0.6, -0.3, 0.04, 'cyan', 0.6, 0],
      [0.75, 0.38, 0.3, 0.95, 0.38, 0.3, 'pink', 0.7, 0], ...[0.15, -0.1, -0.35].map((y) => [0.6, y, 0.3, 1.1, y, 0.3, 'pink', 0.7, 0]),
      [0.75, -0.68, 0.3, 0.95, -0.68, 0.3, 'pink', 0.7, 0]],
    motion(e, t, out, still) {
      for (let k = 0; k < 3; k++) out.lineA[k] = still ? 0.75 : 0.35 + 0.55 * (fract(t / 2.4 - k / 3) < 0.33 ? 1 : 0);
    } },
  // 3. Backend: a gear between curly braces (EMBLEMS 2.3)
  { id: 'back', card: 'D2b', face: 'D2b', at: { du: 0, dz: 0, h: 4.0 }, scale: 1.0,
    rod: [[0, 0, -0.11, 0, 0, 0.11, 0.5, 'coral', 1], ...braceRods(braceL), ...braceRods(braceL.map(([x, y]) => [-x, y]))],
    box: Array.from({ length: 8 }, (_, k) => { const a = k * Math.PI / 4; return [0.6 * Math.cos(a), 0.6 * Math.sin(a), 0, 0.22, 0.22, 0.22, 'coral', 0, 1, a]; }),
    ball: [[0, 0, 0.13, 0.14, 0.14, 0.14, '+amber', 1]],
    loop: [[0, 0, 0.115, 0.5, 20, 'xy', 'coral', 0.6, 1]],
    motion(e, t, out, still) { out.g1.makeRotationZ(still ? 0 : 0.5 * t); } },
  // 4. Data and hosting: a database stack beside a server tower (EMBLEMS 2.4)
  { id: 'data', card: 'D2c', face: 'D2c', at: { du: 3.0, dz: -2.0, h: 5.6 }, scale: 1.0,
    rod: [...[-0.6, -0.05, 0.5].map((y) => [-0.55, y - 0.225, 0, -0.55, y + 0.225, 0, 0.55, 'cyan', 0]), [0, -0.05, 0, 0.4, -0.05, 0, 0.03, '+cyan', 0]],
    loop: [-0.825, -0.375, 0.175, 0.725].map((y) => [-0.55, y, 0, 0.555, 16, 'xz', 'cyan', 0.5, 0]),
    box: [[0.75, -0.05, 0, 0.7, 1.7, 0.7, 'violet', 'violet', 0]],
    line: [0.5, 0.2, -0.1, -0.4].map((y) => [0.55, y, 0.36, 0.95, y, 0.36, 'muted', 0.5, 0]),
    light: [0.5, 0.2, -0.1, -0.4].map((y, k) => [0.98, y, 0.37, 0.06, k % 2 ? 'cyan' : 'amber', 1.0, 0]),
    motion(e, t, out, still) {                          // a bright band climbs the stack; the LEDs blink
      const b = still ? 1 : Math.floor(fract(t / 2.4) * 4);
      for (let k = 0; k < 4; k++) out.loopA[k] = k === b ? 1.0 : 0.5;
      const tt = still ? 0 : t;
      for (let k = 0; k < 4; k++) out.lightK[k] = fract(0.7 * tt + 0.37 * k) > 0.3 ? 1.0 : 0.25;
    } },
  // 5. Kingsley: a gabled house with lit windows (EMBLEMS 2.5)
  // No active x1.4 on the windows (design 2.5): on the full tier the five lit panes bloomed over the whole front wall, so the
  // wall read cream, not as a dark body. The windows keep their normal glow; the active card still raises rim, edges and size.
  { id: 'kingsley', card: 'D4a', face: 'D4a', at: { du: 3.9, dz: -0.5, h: 5.0 }, scale: 1.0,   // du 3.4 -> 3.9, h 3.0 -> 5.0 (fix rule 1-2)
    box: [[0, -0.45, 0, 1.8, 1.3, 1.2, 'coral', 'coral', 0], [0.5, 0.55, -0.2, 0.22, 0.5, 0.22, 'coral', 0, 0],
      [0, -0.82, 0.61, 0.32, 0.56, 0.02, '+amber@0.5', 0, 0],
      ...[[-0.55, -0.2], [0.55, -0.2], [-0.55, -0.7], [0.55, -0.7]].map(([x, y]) => [x, y, 0.61, 0.28, 0.28, 0.02, '+amber', 0, 0])],
    gable: [[0, 0.2, 0, 2.2, 0.8, 1.16, 'coral', 0]],
    line: [[-1.1, 0.2, 0.6, 0, 1.0, 0.6, 'coral', 0.7, 0], [0, 1.0, 0.6, 1.1, 0.2, 0.6, 'coral', 0.7, 0]] },
  // 6. JobNimbus: a magnifying glass over a bug (EMBLEMS 2.6)
  { id: 'jobnimbus', card: 'D4b', face: 'D4b', at: { du: 3.4, dz: -0.5, h: 4.6 }, scale: 1.0,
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
  { id: 'familysearch', card: 'D4c', face: 'D4c', at: { du: -3.4, dz: -0.5, h: 3.4 }, scale: 1.0,
    ball: PEOPLE.flatMap(([x, y]) => [[x, y + 0.12, 0, 0.11, 0.11, 0.11, 'text', 0], [x, y - 0.08, 0, 0.18, 0.12, 0.1, 'cyan', 0]]),
    line: [[0, -0.38, 0, -0.2], [-0.6, -0.2, 0.6, -0.2], [-0.6, -0.2, -0.6, -0.15], [0.6, -0.2, 0.6, -0.15],
      ...[1, -1].flatMap((s) => [[-0.6 * s, 0.32, -0.6 * s, 0.5], [-1.05 * s, 0.5, -0.35 * s, 0.5], [-1.05 * s, 0.5, -1.05 * s, 0.55], [-0.35 * s, 0.5, -0.35 * s, 0.55]]),
    ].map(([ax, ay, bx, by]) => [ax, ay, 0, bx, by, 0, 'cyan', 0.6, 0]),
    light: [[0, 0, 0, 0.09, 'amber', 1.2, 1], [0, 0, 0, 0.09, 'amber', 1.2, 1], [0, 0, 0, 0.09, 'amber', 1.2, 1]],
    motion(e, t, out, still) {                          // amber records run down the links
      const ph = [0, 0.33, 0.66];
      for (let k = 0; k < 3; k++) {
        const f = still ? ph[k] : fract(t / 3 + ph[k]);
        along(k === 1 ? REC_B : REC_A, f, out.lightP, k * 3); out.lightP[k * 3 + 2] = 0;
        out.lightK[k] = 1.2 * (still ? 1 : Math.sin(Math.PI * f));
      }
    } },
  // 8. BYU research assistant: a scatter chart split by a dashed line (EMBLEMS 2.8)
  { id: 'byura', card: 'D4d', face: 'D4d', at: { du: -3.4, dz: -0.5, h: 3.4 }, scale: 1.0,
    box: [[0, 0, -0.06, 2.1, 1.6, 0.04, 'violet', 'muted', 0]],
    rod: [[-0.9, -0.65, 0, 0.95, -0.65, 0, 0.025, '+muted', 0], [-0.9, -0.65, 0, -0.9, 0.7, 0, 0.025, '+muted', 0]],
    ball: [...[[-0.6, -0.4], [-0.35, -0.5], [-0.5, -0.15], [-0.2, -0.3], [-0.7, 0.05], [-0.3, 0.0]].map(([x, y]) => [x, y, 0.02, 0.09, 0.09, 0.09, 'cyan', 0]),
      ...[[0.2, 0.35], [0.45, 0.2], [0.6, 0.5], [0.35, 0.55], [0.7, 0.1], [0.15, 0.6]].map(([x, y]) => [x, y, 0.02, 0.09, 0.09, 0.09, 'pink', 0])],
    line: Array.from({ length: 6 }, (_, k) => {         // the boundary as six dashes, each the first 60% of one sixth
      const f0 = k / 6, f1 = f0 + 0.6 / 6, x = (f) => -0.75 + 1.5 * f, y = (f) => 0.55 - 1.1 * f;
      return [x(f0), y(f0), 0.03, x(f1), y(f1), 0.03, 'amber', 0.9, 1];
    }),
    motion(e, t, out, still) { out.g1.makeRotationZ(still ? 0 : 0.08 * Math.sin(0.4 * t)); } },
  // 9. BYU degree: a graduation cap with a tassel (EMBLEMS 2.9)
  // tilt +0.12, not -0.25: the board is level, so leaning the top away from the eye showed it edge-on (a flat line) from the
  // D5b eye. At +0.12 the eye sees the board's top and the skull under it, which is what reads as a mortarboard
  // (at 0 the board's top caught the sun as a white glare; at +0.25 it hid the skull).
  { id: 'cap', card: 'D5b', face: 'D5b', at: { du: -3.2, dz: -1.0, h: 5.0 }, scale: 0.9, tilt: 0.12,   // h 4.2 -> 5.0, scale 1 -> 0.9 (fix rule 1 and 3)
    box: [[0, 0.25, 0, 2.26, 0.08, 2.26, 'violet', 'cyan', 0, 0, Math.PI / 4]],          // the board, a corner to +x
    rod: [[0, -0.4, 0, 0, 0.21, 0, 0.62, 'violet', 0], [1.45, 0.29, 0, 1.45, -0.25, 0, 0.035, '+amber', 1]],
    ball: [[0, 0.31, 0, 0.08, 0.08, 0.08, '+amber', 0], [1.45, -0.35, 0, 0.07, 0.14, 0.07, '+amber', 1]],
    line: [[0, 0.31, 0, 1.45, 0.3, 0, 'amber', 0.8, 0]],
    motion(e, t, out, still) {                          // the tassel swings about local z through (1.45, 0.3, 0)
      const a = still ? 0 : 0.2 * Math.sin(t);
      out.g1.makeTranslation(1.45, 0.3, 0).multiply(_m.makeRotationZ(a)).multiply(_m2.makeTranslation(-1.45, -0.3, 0));
    } },
  // 10. Conference: a presentation screen on a tripod with a bar chart (EMBLEMS 2.10)
  { id: 'screen', card: 'D5c', face: 'D5c', at: { du: -2.5, dz: -1.0, h: 3.6 }, scale: 1.6,
    box: [[0, 0.35, 0, 1.9, 1.15, 0.05, 'violet', 'muted', 0], [0, 0.96, 0, 2.0, 0.1, 0.1, 'muted', 0, 0],
      ...[[-0.45, 0.35, '+cyan'], [0, 0.6, '+pink'], [0.45, 0.85, '+amber']].map(([x, hh, c]) => [x, -0.1 + hh / 2, 0.04, 0.24, hh, 0.02, c, 0, 1])],
    line: [[-0.7, -0.1, 0.04, 0.7, -0.1, 0.04, 'text', 0.5, 0]],
    rod: [[0, -0.22, -0.02, 0, -1.1, -0.02, 0.03, 'muted', 0],
      ...[[-0.45, -1.1, 0.2], [0.45, -1.1, 0.2], [0, -1.1, -0.45]].map(([x, y, z]) => [0, -0.75, -0.02, x, y, z, 0.025, 'muted', 0])],
    motion(e, t, out, still, vis) {                     // the bars grow with the fade-in, then hold (the same under reduced motion)
      out.g1.makeTranslation(0, -0.1, 0).multiply(_m.makeScale(1, Math.max(0.001, sm(vis)), 1)).multiply(_m2.makeTranslation(0, 0.1, 0));
    } },
  // 11. eeper: a crescent moon, rising Z marks and a small camera (EMBLEMS 2.11)
  { id: 'eeper', card: 'D7a', face: 'D7a', at: { du: -2.5, dz: -5.0, h: 3.2 }, scale: 1.0,
    loop: [[-0.2, 0, 0, 0.8, 20, 'xy', 'amber', 0.95, 0, 61, 299], [0.2, 0, 0, 0.7, 16, 'xy', 'amber', 0.95, 0, 91, 269]],
    line: [[0.45, 0.35, 0.3], [0.75, 0.62, 0.24], [1.0, 0.85, 0.18]].flatMap(([x, y, z]) => [   // three Zs: top, diagonal, bottom
      [x, y, 0, x + z, y, 0, 'cyan', 0.85, 1], [x + z, y, 0, x, y - z, 0, 'cyan', 0.85, 1], [x, y - z, 0, x + z, y - z, 0, 'cyan', 0.85, 1]]),
    ball: [[-0.15, -0.95, 0.05, 0.26, 0.22, 0.22, 'violet', 0]],
    light: [[-0.15, -0.95, 0.3, 0.12, 'pink', 1.2, 0]],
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
  { id: 'github', card: 'D7c', face: 'D7c', at: { du: -1.5, dz: -2.0, h: 3.6 }, scale: 0.8,    // scale 1 -> 0.8 (fix rule 3)
    ball: [...[-0.9, -0.45, 0, 0.45, 0.9].map((x) => [x, -0.2, 0, 0.11, 0.11, 0.11, 'cyan', 0]),
      [-0.1, 0.3, 0, 0.1, 0.1, 0.1, 'pink', 0], [0.4, 0.3, 0, 0.1, 0.1, 0.1, 'pink', 0]],
    rod: [...[-0.9, -0.45, 0, 0.45].map((x) => [x, -0.2, 0, x + 0.45, -0.2, 0, 0.035, '+cyan', 0]),
      ...GIT_B.slice(1).map((p, k) => [GIT_B[k][0], GIT_B[k][1], 0, p[0], p[1], 0, 0.035, '+pink', 0])],
    light: [[0.9, -0.2, 0.05, 0.18, 'amber', 1.0, 0], [0, 0, 0, 0.09, 'amber', 1.3, 1]],
    motion(e, t, out, still) {                          // one amber point runs the branch
      along(GIT_RUN, still ? 0.5 : fract(t / 3), out.lightP, 3); out.lightP[5] = 0.05;
    } },
];

// ---------- the system ----------
const BOX_EDGES = [[0, 1], [1, 3], [3, 2], [2, 0], [4, 5], [5, 7], [7, 6], [6, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
const BOX_CORNERS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(i & 1 ? 0.5 : -0.5, i & 2 ? 0.5 : -0.5, i & 4 ? 0.5 : -0.5));
const UP = new THREE.Vector3(0, 1, 0);

function parseCol(name) {
  let glow = 0, n = name;
  if (n[0] === '+') { n = n.slice(1); glow = 1; const at = n.indexOf('@'); if (at > 0) { glow = parseFloat(n.slice(at + 1)); n = n.slice(0, at); } }
  if (!COL[n]) throw new Error(`emblems: unknown colour ${name}`);
  return { col: COL[n], name: n, glow };
}

// Expands one emblem's tuples into local matrices and segments (once, at build).
function expand(d) {
  const solids = [], segs = [], lights = [], box3 = new THREE.Box3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
  const addSolid = (kind, mat, colName, g) => {
    const c = parseCol(colName);
    solids.push({ kind, m: mat.clone(), col: c.col, glow: c.glow, g: g ? 1 : 0 });
    const ex = kind === 'box' ? 1 : 2, ey = kind === 'ball' ? 2 : 1;   // unit box +-0.5; ball +-1; rod +-1 across, +-0.5 along
    for (const p of BOX_CORNERS) box3.expandByPoint(v.set(p.x * ex, p.y * ey, p.z * ex).applyMatrix4(mat));
  };
  const addSeg = (ax, ay, az, bx, by, bz, colName, alpha, g, src, idx) => {
    const c = parseCol(colName);
    segs.push({ a: new THREE.Vector3(ax, ay, az), b: new THREE.Vector3(bx, by, bz), col: c.col, text: c.name === 'text', alpha, g: g ? 1 : 0, src, idx });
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
    lights.push({ p: new THREE.Vector3(x, y, z), size, col: parseCol(col).col, k, g: g ? 1 : 0 });
    box3.expandByPoint(v.set(x, y, z));
  });
  return { solids, segs, lights, box3 };
}

export function buildEmblems({ grid, keys, keyIndex, lite = false, reduced = false, list = EMBLEMS, glow = {} }) {
  const group = new THREE.Group();
  group.visible = false;
  // ---- one body material for the three meshes: dark, a fresnel rim in the instance colour; aGlow > 0 = a glow part ----
  const uRimK = { value: lite ? 0.9 : 0.6 };
  const mat = new THREE.MeshStandardMaterial({ color: '#2A1D5C', roughness: 0.5, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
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
  function place(e, at, scale) {
    e.at = at; e.scale = scale;
    const ax = e.pu + at.du + cx(e.pz + at.dz), az = e.pz + at.dz, half = (e.W * scale) / 2;
    e.ground = [[0, 0], [half, 0], [-half, 0], [0, half], [0, -half]].map(([dx, dz]) => grid.height(ax + dx, az + dz));
    e.anchor.set(ax, Math.max(...e.ground) + at.h, az);
    e.yaw = Math.atan2(e.eye[0] - e.anchor.x, e.eye[2] - e.anchor.z);
  }
  let need = { box: 0, ball: 0, rod: 0, seg: 0, light: 0 };
  const v = new THREE.Vector3();
  list.forEach((d, i) => {
    const pinEl = document.querySelector(`[data-key="${d.card}"][data-pin]`), ki = keyIndex[d.card], fi = keyIndex[d.face || d.card];
    if (!pinEl || ki == null || fi == null) return;
    const [pu, pz] = pinEl.dataset.pin.split(',').map(Number);
    const x = expand(d);
    const e = {
      d, id: d.id, i, card: d.card, kz: keys[ki].z, show: d.show || SHOW[d.id], anchor: new THREE.Vector3(), ground: null, W: x.box3.max.x - x.box3.min.x,
      pu, pz, eye: keys[fi].E, pin: { x: pu + cx(pz), z: pz, y: grid.height(pu + cx(pz), pz) },
      tilt: d.tilt ?? -0.25, bob: d.bob ?? 0.08, sway: d.sway ?? 0.12, ...x, ka: 0, kaT: 0,
      out: { g1: new THREE.Matrix4(), lineA: new Float32Array((d.line || []).length), loopA: new Float32Array((d.loop || []).length), lineOff: new Float32Array((d.line || []).length * 3),
        lightK: new Float32Array(x.lights.length), lightP: new Float32Array(x.lights.length * 3) },
    };
    e.base = { lineA: Float32Array.from(d.line || [], (l) => l[7]), loopA: Float32Array.from(d.loop || [], (l) => l[7]),
      lightK: Float32Array.from(x.lights, (l) => l.k), lightP: Float32Array.from(x.lights.flatMap((l) => [l.p.x, l.p.y, l.p.z])) };
    place(e, d.at, d.scale ?? 1);
    for (const s of x.solids) need[s.kind]++;
    need.seg += x.segs.length; need.light += x.lights.length;
    E.push(e); byId[d.id] = e;
  });
  for (const k of Object.keys(CAP)) if (need[k] > CAP[k]) console.warn(`emblems: ${need[k]} ${k} parts exceed the capacity ${CAP[k]}`);

  const visAt = (e, headZ) => {
    const [a, fin, b, fout] = e.show, zOn = e.kz + a, zOff = e.kz + b;
    return sm((zOn - headZ) / fin) * (1 - sm((zOff - headZ) / fout));
  };

  // ---- per frame ----
  const M = new THREE.Matrix4(), MG = new THREE.Matrix4(), T = new THREE.Matrix4(), q = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ');
  const pos = new THREE.Vector3(), scl = new THREE.Vector3(), va = new THREE.Vector3(), vb = new THREE.Vector3(), tc = new THREE.Color();
  function poseMatrix(e, vis, sw, t, out) {
    const still = reduced, bob = still ? 0 : e.bob * Math.sin(0.5 * t + 1.3 * e.i), sway = still ? 0 : e.sway * Math.sin(0.35 * t + 1.3 * e.i);
    const s = e.scale * (0.35 + 0.65 * vis) * (1 + 0.08 * e.ka) * sw;
    pos.set(e.anchor.x, e.anchor.y + bob - 0.5 * (1 - vis), e.anchor.z);
    q.setFromEuler(eul.set(e.tilt, e.yaw + sway, 0, 'YXZ'));
    return out.compose(pos, q, scl.set(s, s, s));
  }
  function begin() { meshes.box.n = meshes.ball.n = meshes.rod.n = 0; edges.reset(); lights.reset(); }
  function write(e, vis, sw, t) {
    const o = e.out, d = e.d, ka = e.ka;
    o.g1.identity();
    o.lineA.set(e.base.lineA); o.loopA.set(e.base.loopA); o.lightK.set(e.base.lightK); o.lightP.set(e.base.lightP); o.lineOff.fill(0);
    if (d.motion) d.motion(e, t, o, reduced, vis);
    poseMatrix(e, vis, sw, t, M);
    MG.multiplyMatrices(M, o.g1);
    const s = M.elements;                                // world scale of this emblem (uniform)
    const sc = Math.hypot(s[0], s[1], s[2]);
    const rimK = 1 + 0.6 * ka, aGlowK = glowK * (d.activeGlow ? 1 + (d.activeGlow - 1) * ka : 1);
    for (const p of e.solids) {
      const mm = meshes[p.kind];
      if (mm.n >= mm.cap) continue;
      T.multiplyMatrices(p.g ? MG : M, p.m);
      T.toArray(mm.m.instanceMatrix.array, mm.n * 16);
      tc.copy(p.col).multiplyScalar(p.glow ? 1 : rimK).toArray(mm.m.instanceColor.array, mm.n * 3);
      mm.ag.array[mm.n] = p.glow * aGlowK;
      mm.n++;
    }
    const ek = vis * (1 + 0.5 * ka) * edgeK;
    for (const sg of e.segs) {
      const base = sg.src === 'line' ? o.lineA[sg.idx] : sg.src === 'loop' ? o.loopA[sg.idx] : sg.alpha;
      const al = Math.min(sg.text ? 0.55 : 0.9, base * ek);
      if (al < 0.003) continue;
      const mx = sg.g ? MG : M;
      va.copy(sg.a); vb.copy(sg.b);
      if (sg.src === 'line') { const j = sg.idx * 3, lo = o.lineOff; va.x += lo[j]; va.y += lo[j + 1]; va.z += lo[j + 2]; vb.x += lo[j]; vb.y += lo[j + 1]; vb.z += lo[j + 2]; }
      va.applyMatrix4(mx); vb.applyMatrix4(mx);
      edges.seg(va.x, va.y, va.z, vb.x, vb.y, vb.z, sg.col, al);
    }
    for (let i = 0; i < e.lights.length; i++) {
      const l = e.lights[i];
      va.set(o.lightP[i * 3], o.lightP[i * 3 + 1], o.lightP[i * 3 + 2]).applyMatrix4(l.g ? MG : M);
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
    edges.mesh.visible = edges.count > 0; lights.mesh.visible = lights.count > 0;
    group.visible = any || edges.count > 0 || lights.count > 0;
  }
  // ka eases toward the active state at dt * 6 (instant under reduced motion and with the clock held, dt = 0).
  let easedAt = NaN;
  function ease(t, dt) {
    if (t === easedAt && dt > 0) return;
    easedAt = t;
    for (const e of E) e.ka = (reduced || !(dt > 0)) ? e.kaT : e.ka + (e.kaT - e.ka) * Math.min(1, dt * 6);
  }
  let last = '';
  const kaSig = () => { let s = ''; for (const e of E) s += e.ka.toFixed(4) + ','; return s; };

  // Desktop: the emblems of the head's stretch (at most 2), by head z. warm: all of them at vis 1 (shader warm-up).
  function update(headZ, t, dt, warm) {
    ease(t, dt);
    const sig = `u|${headZ.toFixed(3)}|${t}|${kaSig()}|${warm ? 1 : 0}`;
    if (sig === last) return;
    last = sig;
    begin();
    for (const e of E) {
      const vis = warm ? 1 : visAt(e, headZ);
      if (vis >= 0.01) write(e, vis, 1, t);
    }
    end();
  }
  // Phone and tablet windows: only that window's list, at vis 1 (the window's own gradients fade it), window-scaled.
  const swCache = new Map();
  function winScale(key, e, hCss, wCss) {
    const ck = `${key}|${e.id}|${Math.round(hCss)}|${Math.round(wCss)}`;
    let sw = swCache.get(ck);
    if (sw != null) return sw;
    const k = keys[keyIndex[key]], dir = va.set(k.T[0] - k.E[0], k.T[1] - k.E[1], k.T[2] - k.E[2]).normalize();
    const dep = vb.set(e.anchor.x - k.E[0], e.anchor.y - k.E[1], e.anchor.z - k.E[2]).dot(dir);
    const full = hCss + 80, tanO = Math.tan(k.fov * Math.PI / 360) * full / hCss, asp = wCss / full;
    const tanC = asp < 0.8 ? tanO * 0.8 / asp : tanO;
    const px1 = e.W * e.scale * (full / 2) / (Math.max(0.1, dep) * tanC);
    sw = clamp(60 / px1, 1.25, 2.0);
    swCache.set(ck, sw);
    return sw;
  }
  function updateWin(key, t, dt, pose, hCss, wCss = innerWidth) {
    ease(t, dt);
    const sig = `w|${key}|${t}|${kaSig()}|${Math.round(hCss)}|${Math.round(wCss)}`;
    if (sig === last) return;
    last = sig;
    begin();
    for (const it of WINDOWS[key] || []) {
      const id = Array.isArray(it) ? it[0] : it, e = byId[id];
      if (!e) continue;
      write(e, 1, Array.isArray(it) ? it[1] : winScale(key, e, hCss, wCss), t);
    }
    end();
  }
  function setActive(keySet) { for (const e of E) e.kaT = keySet.has(e.card) ? 1 : 0; }
  function setRes(wPx, hPx, px) { edges.mat.uniforms.uRes.value.set(wPx, hPx); if (px != null) LU.uPx.value = px; }

  // ---- the placement check (?check=emblems, dev only; EMBLEMS 3.10). One line per failure. ----
  // ctx: { mode 'desktop' | 'phone', camera, setCamera(pose, aspect), poseAt(s, out), newPose(), trajAt(z, out),
  //        view { w, h } (desktop stage, CSS px), wins [{ key, w, h }] (phone windows, CSS px), label }
  function check(ctx) {
    const lines = [], { camera } = ctx, tag = ctx.label ? ` (${ctx.label})` : '';
    const nd = new THREE.Vector3(), h3 = [0, 0, 0];
    const fail = (s) => lines.push(s + tag);
    const proj = (x, y, z, w, h, yOff = 0) => {
      nd.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); const behind = nd.z > -0.05;
      nd.set(x, y, z).project(camera);
      return { x: (nd.x + 1) / 2 * w, y: (1 - nd.y) / 2 * (h + 2 * yOff) - yOff, behind };
    };
    const rectOf = (e, vis, sw, w, h, yOff) => {
      const Mx = poseMatrix(e, vis, sw, 0, new THREE.Matrix4());
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, lowY = 1e9, behind = false;
      for (const c of BOX_CORNERS) {
        const wp = new THREE.Vector3(c.x + 0.5, c.y + 0.5, c.z + 0.5);
        wp.set(e.box3.min.x + (e.box3.max.x - e.box3.min.x) * wp.x, e.box3.min.y + (e.box3.max.y - e.box3.min.y) * wp.y, e.box3.min.z + (e.box3.max.z - e.box3.min.z) * wp.z).applyMatrix4(Mx);
        lowY = Math.min(lowY, wp.y);
        const p = proj(wp.x, wp.y, wp.z, w, h, yOff);
        behind = behind || p.behind;
        x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
      }
      return { x0, y0, x1, y1, lowY, behind };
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
    const clearOf = (e, r, w, h, yOff, headZ, at) => {
      const g = 12;
      const pb = proj(e.pin.x, e.pin.y, e.pin.z, w, h, yOff), pt = proj(e.pin.x, e.pin.y + 2.2, e.pin.z, w, h, yOff);
      if (!pb.behind && !pt.behind && segHits(r, g, pb.x, pb.y, pt.x, pt.y)) fail(`emblem ${e.id} at ${at}: rect meets its pin post`);
      ctx.trajAt(headZ, h3);
      const hp = proj(h3[0], h3[1] + 0.06, h3[2], w, h, yOff);
      if (!hp.behind) {
        const nx = clamp(hp.x, r.x0 - g, r.x1 + g), ny = clamp(hp.y, r.y0 - g, r.y1 + g);
        if (Math.hypot(hp.x - nx, hp.y - ny) < 13) fail(`emblem ${e.id} at ${at}: rect meets the head glow`);
      }
      let prev = null;
      for (let z = e.kz + 2; z >= e.kz - 30; z -= 0.25) {
        ctx.trajAt(z, h3);
        const p = proj(h3[0], h3[1], h3[2], w, h, yOff);
        if (prev && !p.behind && !prev.behind && segHits(r, g, prev.x, prev.y, p.x, p.y)) { fail(`emblem ${e.id} at ${at}: rect meets the trajectory at z ${z.toFixed(2)}`); break; }
        prev = p;
      }
    };
    const groundCheck = (e, r, at) => {
      for (const gy of e.ground) if (r.lowY - gy < 0.9) { fail(`emblem ${e.id} at ${at}: body ${(r.lowY - gy).toFixed(2)} over the ground (min 0.9)`); break; }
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
            if (wd < 100 || wd > 260) fail(`emblem ${e.id} at ${at}: width ${wd.toFixed(0)} px (100..260)`);
            groundCheck(e, rectOf(e, 1, 1, w, h, 0), at);
          }
        }
        for (let s = 0; s <= keys.length - 1; s += 0.02) {
          ctx.poseAt(s, pose);
          const de = Math.hypot(pose.eye[0] - e.anchor.x, pose.eye[1] - e.anchor.y, pose.eye[2] - e.anchor.z);
          if (visAt(e, pose.headZ) > 0.05 && de < 6) {
            fail(`emblem ${e.id}: anchor under 6 units from the eye at key position ${s.toFixed(2)} (${de.toFixed(2)} units, vis ${visAt(e, pose.headZ).toFixed(2)})`); break;
          }
        }
      }
      for (const e of E) if (visAt(e, 56) > 0) fail(`emblem ${e.id}: shows at the hero (head z 56)`);
      for (let z = 60; z >= -180; z -= 0.25) {
        const on = E.filter((e) => visAt(e, z) > 0.01);
        if (on.length > 2) { fail(`head z ${z}: ${on.length} emblems shown (${on.map((e) => e.id).join(', ')})`); break; }
      }
    } else {
      for (const win of ctx.wins) {
        const ids = (WINDOWS[win.key] || []).map((it) => (Array.isArray(it) ? it : [it, null])).filter(([id]) => byId[id]);
        if (!ids.length) continue;
        ctx.poseAt(keyIndex[win.key], pose);
        const full = win.h + 80;
        pose.fov = 2 * Math.atan(Math.tan(pose.fov * Math.PI / 360) * full / win.h) * 180 / Math.PI;
        ctx.setCamera(pose, win.w / full);
        const rects = [];
        for (const [id, swSet] of ids) {
          const e = byId[id], sw = swSet ?? winScale(win.key, e, win.h, win.w), at = `window ${win.key}`;
          const r = rectOf(e, 1, sw, win.w, win.h, 40);
          if (r.behind) { fail(`emblem ${e.id} in ${at}: behind the eye`); continue; }
          clearOf(e, r, win.w, win.h, 40, pose.headZ, at);
          const m = Math.min(r.x0, r.y0, win.w - r.x1, win.h - r.y1);
          if (m < 8) fail(`emblem ${e.id} in ${at}: rect ${m.toFixed(0)} px from the window edge (min 8)`);
          const wd = r.x1 - r.x0;
          if (wd < 50) fail(`emblem ${e.id} in ${at}: width ${wd.toFixed(0)} px (min 50)`);
          if (ctx.verbose) fail(`info ${e.id} in ${at}: window scale ${sw.toFixed(2)}, width ${wd.toFixed(0)} px, depth ${(-new THREE.Vector3().copy(e.anchor).applyMatrix4(camera.matrixWorldInverse).z).toFixed(1)}`);
          groundCheck(e, r, at);
          for (const o of rects) if (r.x0 < o.r.x1 && o.r.x0 < r.x1 && r.y0 < o.r.y1 && o.r.y0 < r.y1) fail(`emblem ${e.id} in ${at}: rect overlaps ${o.id}`);
          rects.push({ id: e.id, r });
        }
      }
    }
    return lines;
  }
  // Rects for the proof scripts (dev): the emblem's projected rect with the current camera.
  // Dev (?check=emblems): try other placements without a reload. over = { id: { du, dz, h, scale } }.
  function replace(over) { for (const id in over) { const e = byId[id], o = over[id]; if (e) place(e, { du: o.du ?? e.at.du, dz: o.dz ?? e.at.dz, h: o.h ?? e.at.h }, o.scale ?? e.scale); } swCache.clear(); last = ''; }
  return { group, update, updateWin, setActive, setRes, check, replace, emblems: E, visAt };
}
