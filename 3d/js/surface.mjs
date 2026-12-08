// The potential energy surface. No three.js import: Node (tools/check-sim.mjs) runs this file too.
// Travel runs along -Z from z = 64 to z = -244. u = x - cx(z) is the distance from the valley centre.
// The grid is a RIBBON in (u, z): column i is u = X0 + i*DX, so the mesh and the physics follow the
// winding centre line cx(z). X0/X1 are u limits now, not x limits.

export const X0 = -40, X1 = 40, Z0 = 64, Z1 = -244;
export const NX = 201, NZ = 857;                       // physics grid = full-tier mesh vertices (DZ 0.36 as before)
const DX = (X1 - X0) / (NX - 1), DZ = (Z0 - Z1) / (NZ - 1);

const w = (hw) => 2 / (hw * hw);                        // half-width -> k
// Old knots at z <= -21.7 (JobNimbus onward) move 36 units down the valley; the Kingsley stretch fills z -12 .. -57.
const SH = (tab) => tab.map(([z, ...v]) => [z <= -21.7 ? z - 36 : z, ...v]);
// Knot tables, z descending. Smoothstep between knots, so every F knot is a well floor or a saddle.
const F_K = [[64, 21.0], [58, 20.6], [50, 21.2], [44, 20.2], [32, 18.6], [24, 16.0], [16, 15.0], [0, 14.6], [-10, 15.6],
  // Kingsley: a broad landing (primary card) and three terraces stepping down round the bend, each with a lip
  [-20, 14.6], [-25.5, 14.95], [-31, 14.2], [-35.5, 14.55], [-40, 13.8], [-44.5, 14.15], [-49, 13.4], [-55, 13.75],
  ...SH([[-25.5, 12.0], [-29.25, 12.3], [-33, 11.2], [-36.75, 11.5], [-40.5, 10.4], [-46, 11.4],
  [-57, 8.6], [-68, 9.8], [-76, 7.6], [-80.5, 7.9], [-85, 6.8], [-89.5, 7.1], [-94, 6.0], [-102, 7.6], [-110, 4.6], [-118, 5.0],
  [-126, 4.8], [-134, 4.6], [-143, 3.8], [-148, 1.4], [-164, 1.2], [-168, 0.9], [-179, -1.0], [-192, 1.5], [-208, 3.0]])];
const K_K = [[64, w(5)], [50, w(4)], [44, -0.138], [32, -0.138], [25, w(9)], [0, w(9)], [-10, w(4)],
  [-15, w(9.5)], [-23, w(9.5)], [-28, w(6)], [-55, w(6)],             // Kingsley: the widest floor of the Experience stretch
  ...SH([[-40.5, w(5.5)], [-46, w(4)], [-57, w(10)], [-68, w(4.5)], [-76, w(5)], [-94, w(5)], [-102, w(3)], [-110, w(5)],
  [-118, w(3)], [-125, -0.098], [-136, -0.098], [-143, w(8)], [-155, w(13)], [-168, w(6)], [-179, w(8)], [-208, w(8)]])];
const B_K = [[64, 0.0005], [50, 0.0005], [44, 0.0034], [32, 0.0034], [25, 0.0005], ...SH([[-118, 0.0005], [-124, 0.001],
  [-144, 0.001], [-150, 0.0005], [-208, 0.0005]])];
// The centre line: one bend at each change of chapter, straight through both forks, the Orem basin and the page.
// hero + Orem straight | Kingsley sweeps right (toward the sun side) | earlier roles swing back | Education bowl straight |
// Projects swing left | papers gate, split, Skills and the page straight.
export const CX_K = [[64, 0], [-12, 0], [-53, 20], [-82, 8], [-100, 8], [-136, -8], [-244, -8]];

function knot(tab, z) {
  if (z >= tab[0][0]) return tab[0][1];
  const n = tab.length;
  if (z <= tab[n - 1][0]) return tab[n - 1][1];
  let i = 0;
  while (z < tab[i + 1][0]) i++;
  const a = tab[i], b = tab[i + 1];
  const t = (a[0] - z) / (a[0] - b[0]);
  return a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t);
}
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const F = (z) => knot(F_K, z);
export const cx = (z) => knot(CX_K, z);
export const cxSlope = (z) => (knot(CX_K, z - 0.05) - knot(CX_K, z + 0.05)) / -0.1;   // d cx / d z

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Box-Muller on a seeded stream.
export function gauss(rnd) {
  const a = Math.max(1e-9, rnd()), b = rnd();
  return Math.sqrt(-2 * Math.log(a)) * Math.cos(6.283185307 * b);
}

// Bumps in (u, z): [u, z, amplitude, sigma].
export const COURSE = [];                               // six coursework dimples round the education bowl
for (let i = 0; i < 6; i++) {
  const a = (i / 6) * Math.PI * 2 + 0.52;
  COURSE.push([Math.sin(a) * 6.5, -93 + Math.cos(a) * 6.5]);
}
export const POOLS = [];                                // six skills pools, in DOM order (row by row)
for (const z of [-186.5, -196.5]) for (const u of [-8, 0, 8]) POOLS.push([u, z]);
const BUMPS = [[-4, 10, -0.7, 2.6], [4, 4, -0.7, 2.6], [0, -3, -1.1, 3.0], [7.5, -98, 0.9, 2.0]];
for (const c of COURSE) BUMPS.push([c[0], c[1], -0.45, 1.3]);
for (const p of POOLS) BUMPS.push([p[0], p[1], -0.7, 2.5]);
const HILLS = [];                                       // upland hills; masked out of the valley so the forks stay fair
{
  const r = mulberry32(7411);
  for (let i = 0; i < 15; i++) {
    const side = i % 2 ? 1 : -1;
    HILLS.push([side * (16 + r() * 10), 60 - (i + r()) * 20.5, 1 + r() * 3, 6 + r() * 6]);
  }
  // shoulders: one on the inside of each bend, so each bend hides the next chapter until the visitor rounds it
  HILLS.push([-28, -44, 8, 7], [22, -74, 6, 8], [-22, -118, 6, 8]);
}

export function energy(x, z) { return energyRaw(x, z, true); }
// The terms that depend on z only, kept for the last z asked (a grid row asks for the same z 201 times): the same numbers,
// computed once per row instead of once per point (S-6 start-up cut).
const ROW = { z: NaN, c: 0, k: 0, b: 0, tilt: 0, sn: 1, f: 0 };
function row(z) {
  if (z !== ROW.z) {
    const sl = cxSlope(z);
    ROW.z = z; ROW.c = cx(z); ROW.k = knot(K_K, z); ROW.b = knot(B_K, z); ROW.f = F(z);
    ROW.tilt = 0.003 * sstep(-152, -154, z) * (1 - sstep(-174, -176, z)); ROW.sn = Math.sqrt(1 + sl * sl);
  }
  return ROW;
}
function energyRaw(x, z, masked) {
  const R = row(z), u = x - R.c;
  const k = R.k, b = R.b, tilt = R.tilt;
  const un = u / R.sn;                                     // across the valley, square to its line (graft from B)
  const u2 = un * un;
  let W = k * u2 + b * u2 * u2 + tilt * u;
  if (W > 0) W = 7 * Math.tanh(W / 7);
  let E = R.f + W;
  for (let i = 0; i < BUMPS.length; i++) {
    const q = BUMPS[i], du = u - q[0], dz = z - q[1], s2 = q[3] * q[3], d2 = du * du + dz * dz;
    if (d2 < 12 * s2) E += q[2] * Math.exp(-d2 / (2 * s2));
  }
  const au = Math.abs(u);
  if (au > 9) {
    const hm = sstep(9, 15, au);
    for (let i = 0; i < HILLS.length; i++) {
      const q = HILLS[i], du = u - q[0], dz = z - q[1], s2 = q[3] * q[3], d2 = du * du + dz * dz;
      if (d2 < 12 * s2) E += hm * q[2] * Math.exp(-d2 / (2 * s2));
    }
  }
  if (!masked) return E;
  const m = sstep(20, 28, au);
  return E + (-3 - E) * m;
}

// The land the eye sees (resume-v2): the open land (no side mask), and past the uplands a country that keeps going,
// hills growing with the distance from the valley until the fog takes them. Defined for any (x, z): the far-land mesh
// (scene.js buildFarLand) and the ribbon's look both read it, so they meet without a seam.
export function energyLook(x, z) {
  const zc = z > Z0 ? Z0 : z < Z1 ? Z1 : z;
  const past = Math.max(0, Z1 - z), u = x - row(zc).c, d = Math.abs(u) + Math.max(0, z - Z0) * 0.6 + past * 0.6;
  let E = energyRaw(x, zc, false);   // past the page the floor climbs out of the valley
  let g = sstep(24, 110, d);
  // a pass where the sun goes down (as the sky's far ranges have): the ranges on the sun's line stay low
  // centred between the sun lines from the hero eye (0, 63) and the page eye (-10, -200); 0.158 = tan 9 degrees
  const xs = -0.158 * z - 16, ws = 30 + 0.25 * Math.max(0, -z - 40);
  g *= 1 - 0.5 * Math.exp(-((x - xs) * (x - xs)) / (ws * ws)) * sstep(-100, -300, z);
  if (g > 0) {
    // ridged noise in world x, z: long ranges across the view, finer spurs; amplitude grows away from the valley
    const n1 = 1 - Math.abs(Math.sin(x * 0.041 + z * 0.013 + 1.3) * Math.cos(z * 0.033 - x * 0.007 - 0.7));
    const n2 = 1 - Math.abs(Math.sin(x * 0.093 - z * 0.061 + 2.1));
    const n3 = Math.sin(x * 0.21 + 0.4) * Math.sin(z * 0.17 + 1.9);
    E += g * (10 + 26 * n1 * n1 + 5 * n2 * n1 * (1 - sstep(80, 200, d)) + 1.6 * n3 * (1 - sstep(60, 140, d))) * (0.55 + 0.45 * sstep(60, 220, d));
  }
  // far from the corridor everything settles to the plain (y -3) under the fog, so the far mesh never shows its rim;
  // the sky's own far ranges carry the skyline from there
  const dc = Math.max(Math.abs(u), past, z - Z0);
  const sink = sstep(200, 330, dc);
  return E + (-3 - E) * sink;
}

// Sampled once; mesh, physics, pointer ray and the top-bar line all read this. Ribbon: (i, j) -> (u, z), x = u + cx(z).
// E is the physics (masked) energy, L the look height; gx, gz are WORLD gradients: dE/dx = dE/du,
// dE/dz|x = dE/dz|u - cx'(z) dE/du.
export function buildGrid() {
  const E = new Float32Array(NX * NZ), L = new Float32Array(NX * NZ), gx = new Float32Array(NX * NZ), gz = new Float32Array(NX * NZ);
  const CXJ = new Float32Array(NZ), SJ = new Float32Array(NZ);
  for (let j = 0; j < NZ; j++) {
    const z = Z0 - j * DZ, c = cx(z);
    CXJ[j] = c; SJ[j] = cxSlope(z);
    // |u| <= 20: the look equals the physics exactly (no side mask, no ranges, no settle there), so it is copied (S-6 start-up cut)
    for (let i = 0; i < NX; i++) { const x = X0 + i * DX + c, o = j * NX + i; E[o] = energy(x, z); L[o] = Math.abs(X0 + i * DX) <= 20 ? E[o] : energyLook(x, z); }
  }
  for (let j = 0; j < NZ; j++) {
    const ja = Math.max(0, j - 1), jb = Math.min(NZ - 1, j + 1);
    for (let i = 0; i < NX; i++) {
      const ia = Math.max(0, i - 1), ib = Math.min(NX - 1, i + 1);
      const gu = (E[j * NX + ib] - E[j * NX + ia]) / ((ib - ia) * DX);
      const gzu = (E[jb * NX + i] - E[ja * NX + i]) / (-(jb - ja) * DZ);   // z falls as j rises
      gx[j * NX + i] = gu;
      gz[j * NX + i] = gzu - SJ[j] * gu;
    }
  }
  const bil = (A, x, z) => {
    let fz = (Z0 - z) / DZ;
    fz = fz < 0 ? 0 : fz > NZ - 1.001 ? NZ - 1.001 : fz;
    const j = fz | 0, tz = fz - j, c = CXJ[j] + (CXJ[j + 1] - CXJ[j]) * tz;
    let fx = (x - c - X0) / DX;
    fx = fx < 0 ? 0 : fx > NX - 1.001 ? NX - 1.001 : fx;
    const i = fx | 0, tx = fx - i, o = j * NX + i;
    return (A[o] * (1 - tx) + A[o + 1] * tx) * (1 - tz) + (A[o + NX] * (1 - tx) + A[o + NX + 1] * tx) * tz;
  };
  return {
    E, L, gx, gz, NX, NZ, DX, DZ, CXJ,
    height: (x, z) => bil(E, x, z),
    look: (x, z) => bil(L, x, z),
    gradX: (x, z) => bil(gx, x, z),
    gradZ: (x, z) => bil(gz, x, z),
  };
}

// The trajectory: uniform Catmull-Rom through (u, z), z strictly falling.
const SHU = (tab) => tab.map(([u, z]) => [u, z <= -21.7 ? z - 36 : z]);   // the same shift for (u, z) rows
const TRAJ = [[0, 58], [0, 50], [-4.5, 40], [-4.2, 32], [-1, 22], [0, 16], [-4, 10], [4, 4], [0, -3], [0, -10],
  [0, -15], [0, -20], [0, -25.5], [0, -31], [0, -35.5], [0, -40], [0, -44.5], [0, -49], [0, -55],          // Kingsley
  ...SHU([[0, -25.5], [0, -33], [0, -40.5], [0, -46], [0, -57], [0, -68], [0, -76], [0, -85], [0, -94], [0, -102], [0, -110], [0, -118],
  [-3, -124], [-7, -134], [-4.5, -143], [0, -150], [0, -160], [0, -168], [0, -176], [0, -178.7]])];   // ends at the foot of the page
export const TRAJ_Z0 = 58, TRAJ_Z1 = -212;

function cr(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}
// Returns { n, x, y, z } Float32Arrays, z falling; y = E + lift.
export function buildTrajectory(grid, per = 24, lift = 0.09) {
  const segs = TRAJ.length - 1, n = segs * per + 1;
  const x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n);
  for (let s = 0; s < segs; s++) {
    const p0 = TRAJ[Math.max(0, s - 1)], p1 = TRAJ[s], p2 = TRAJ[s + 1], p3 = TRAJ[Math.min(segs, s + 2)];
    for (let k = 0; k < per + (s === segs - 1 ? 1 : 0); k++) {
      const t = k / per, o = s * per + k;
      const zz = p1[1] + (p2[1] - p1[1]) * t;             // z linear in t keeps it monotone
      x[o] = cr(p0[0], p1[0], p2[0], p3[0], t) + cx(zz);
      z[o] = zz;
      y[o] = grid.height(x[o], zz) + lift;
    }
  }
  return { n, x, y, z };
}
// Point on the trajectory at a given z (out: [x, y, z]).
export function trajAt(tr, zq, out) {
  let lo = 0, hi = tr.n - 1;
  if (zq >= tr.z[0]) { out[0] = tr.x[0]; out[1] = tr.y[0]; out[2] = tr.z[0]; return out; }
  if (zq <= tr.z[hi]) { out[0] = tr.x[hi]; out[1] = tr.y[hi]; out[2] = tr.z[hi]; return out; }
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tr.z[m] >= zq) lo = m; else hi = m; }
  const t = (tr.z[lo] - zq) / (tr.z[lo] - tr.z[hi]);
  out[0] = tr.x[lo] + (tr.x[hi] - tr.x[lo]) * t;
  out[1] = tr.y[lo] + (tr.y[hi] - tr.y[lo]) * t;
  out[2] = zq;
  return out;
}

// Spark emitters [u, z, forward speed]; the active one is the last the head has passed.
export const EMITTERS = [[0, 50, 1.5], [0, -10, 2], [0, -26, 2.4], [0, -35.5, 2.4], [0, -44.5, 2.4], [0, -57, 1.0], [0, -82, 2], [0, -104, 2], [0, -138, 2], [0, -179, 2], [0, -204, 2]];
export const PAPERS_EM = EMITTERS.findIndex((e) => e[1] === -138);   // the papers-fork emitter (index 4 before resume-v2; find it by name, never by index)
export const SADDLES = [[0, -138], [0, -154]];           // the two consecutive transition states (amber rings)
export const SLAB = { u: 0, z: -215 };
