// The potential energy surface. No three.js import: Node (tools/check-sim.mjs) runs this file too.
// Travel runs along -Z from z = 64 to z = -208. u = x - cx(z) is the distance from the valley centre.

export const X0 = -36, X1 = 36, Z0 = 64, Z1 = -208;
export const NX = 201, NZ = 757;                       // physics grid = full-tier mesh vertices
const DX = (X1 - X0) / (NX - 1), DZ = (Z0 - Z1) / (NZ - 1);

const w = (hw) => 2 / (hw * hw);                        // half-width -> k
// Knot tables, z descending. Smoothstep between knots, so every F knot is a well floor or a saddle.
const F_K = [[64, 21.0], [58, 20.6], [50, 21.2], [44, 20.2], [32, 18.6], [24, 16.0], [16, 15.0], [0, 14.6], [-10, 15.6],
  [-18, 12.8], [-21.75, 13.1], [-25.5, 12.0], [-29.25, 12.3], [-33, 11.2], [-36.75, 11.5], [-40.5, 10.4], [-46, 11.4],
  [-57, 8.6], [-68, 9.8], [-76, 7.6], [-80.5, 7.9], [-85, 6.8], [-89.5, 7.1], [-94, 6.0], [-102, 7.6], [-110, 4.6], [-118, 5.0],
  [-126, 4.8], [-134, 4.6], [-143, 3.8], [-148, 1.4], [-164, 1.2], [-168, 0.9], [-179, -1.0], [-192, 1.5], [-208, 3.0]];
const K_K = [[64, w(5)], [50, w(4)], [44, -0.138], [32, -0.138], [25, w(9)], [0, w(9)], [-10, w(4)], [-18, w(5.5)],
  [-40.5, w(5.5)], [-46, w(4)], [-57, w(10)], [-68, w(4.5)], [-76, w(5)], [-94, w(5)], [-102, w(3)], [-110, w(5)],
  [-118, w(3)], [-125, -0.098], [-136, -0.098], [-143, w(8)], [-155, w(13)], [-168, w(6)], [-179, w(8)], [-208, w(8)]];
const B_K = [[64, 0.0005], [50, 0.0005], [44, 0.0034], [32, 0.0034], [25, 0.0005], [-118, 0.0005], [-124, 0.001],
  [-144, 0.001], [-150, 0.0005], [-208, 0.0005]];
const CX_K = [[64, 0], [26, 0], [4, 3], [-28, -5], [-57, 3], [-85, -4], [-100, 0], [-208, 0]];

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
  COURSE.push([Math.sin(a) * 6.5, -57 + Math.cos(a) * 6.5]);
}
export const POOLS = [];                                // six skills pools, in DOM order (row by row)
for (const z of [-150.5, -160.5]) for (const u of [-8, 0, 8]) POOLS.push([u, z]);
const BUMPS = [[-4, 10, -0.7, 2.6], [4, 4, -0.7, 2.6], [0, -3, -1.1, 3.0], [7.5, -62, 0.9, 2.0]];
for (const c of COURSE) BUMPS.push([c[0], c[1], -0.45, 1.3]);
for (const p of POOLS) BUMPS.push([p[0], p[1], -0.7, 2.5]);
const HILLS = [];                                       // upland hills; masked out of the valley so the forks stay fair
{
  const r = mulberry32(7411);
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1;
    HILLS.push([side * (16 + r() * 10), 60 - (i + r()) * 21.5, 1 + r() * 3, 6 + r() * 6]);
  }
}

// The land without the side mask: the uplands run on to the grid's edge. Only the look uses it (scene.js lifts the
// outer ground to it while the camera looks down on the last third of the valley); the physics reads energy().
export function energyOpen(x, z) { return energyRaw(x, z, false); }
export function energy(x, z) { return energyRaw(x, z, true); }
function energyRaw(x, z, masked) {
  const u = x - cx(z);
  const k = knot(K_K, z), b = knot(B_K, z);
  const tilt = 0.003 * sstep(-116, -118, z) * (1 - sstep(-138, -140, z));
  const u2 = u * u;
  let W = k * u2 + b * u2 * u2 + tilt * u;
  if (W > 0) W = 7 * Math.tanh(W / 7);
  let E = F(z) + W;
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

// Sampled once; mesh, physics, pointer ray and the top-bar line all read this.
export function buildGrid() {
  const E = new Float32Array(NX * NZ), gx = new Float32Array(NX * NZ), gz = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) {
    const z = Z0 - j * DZ;
    for (let i = 0; i < NX; i++) E[j * NX + i] = energy(X0 + i * DX, z);
  }
  for (let j = 0; j < NZ; j++) {
    const ja = Math.max(0, j - 1), jb = Math.min(NZ - 1, j + 1);
    for (let i = 0; i < NX; i++) {
      const ia = Math.max(0, i - 1), ib = Math.min(NX - 1, i + 1);
      gx[j * NX + i] = (E[j * NX + ib] - E[j * NX + ia]) / ((ib - ia) * DX);
      gz[j * NX + i] = (E[jb * NX + i] - E[ja * NX + i]) / (-(jb - ja) * DZ);   // z falls as j rises
    }
  }
  const bil = (A, x, z) => {
    let fx = (x - X0) / DX, fz = (Z0 - z) / DZ;
    fx = fx < 0 ? 0 : fx > NX - 1.001 ? NX - 1.001 : fx;
    fz = fz < 0 ? 0 : fz > NZ - 1.001 ? NZ - 1.001 : fz;
    const i = fx | 0, j = fz | 0, tx = fx - i, tz = fz - j, o = j * NX + i;
    return (A[o] * (1 - tx) + A[o + 1] * tx) * (1 - tz) + (A[o + NX] * (1 - tx) + A[o + NX + 1] * tx) * tz;
  };
  return {
    E, gx, gz, NX, NZ, DX, DZ,
    height: (x, z) => bil(E, x, z),
    gradX: (x, z) => bil(gx, x, z),
    gradZ: (x, z) => bil(gz, x, z),
  };
}

// The trajectory: uniform Catmull-Rom through (u, z), z strictly falling.
const TRAJ = [[0, 58], [0, 50], [-4.5, 40], [-4.2, 32], [-1, 22], [0, 16], [-4, 10], [4, 4], [0, -3], [0, -10], [0, -18],
  [0, -25.5], [0, -33], [0, -40.5], [0, -46], [0, -57], [0, -68], [0, -76], [0, -85], [0, -94], [0, -102], [0, -110], [0, -118],
  [-3, -124], [-7, -134], [-4.5, -143], [0, -150], [0, -160], [0, -168], [0, -176], [0, -178.7]];   // ends at the foot of the page
export const TRAJ_Z0 = 58, TRAJ_Z1 = -176;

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
export const EMITTERS = [[0, 50, 1.5], [0, -10, 2], [0, -46, 2], [0, -68, 2], [0, -102, 2], [0, -143, 2], [0, -168, 2]];
export const SADDLES = [[0, -102], [0, -118]];           // the two consecutive transition states (amber rings)
export const SLAB = { u: 0, z: -179 };
