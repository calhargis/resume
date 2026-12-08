// Data and hosting (OBJECTS 3.4): the silos fill. A stack of three database drums beside a server tower on a square plate.
// p fills the drums from the bottom, level by level, with cyan light (0.1 to 0.7); then the bridge from the stack to the
// tower lights and the tower's LED rows come on, row by row (0.7 to 1). Clock: a few LEDs rest dark now and then.
export const ID = 'data', CARD = 'D2c';
export const PLACE = { at: { du: 2, dz: -3, h: 3.4 }, scale: 1.55, tilt: 0.16, bob: 0.05, sway: 0.06, win: { D2c: [1.0, { du: -5.5, dz: 4.4, h: -0.32 }] } };
export const BBOX = [[-2.0, -1.0, -2.0, 2.0, 0.3, 2.0], [-1.45, 0, -0.65, 1.92, 2.6, 0.92]];
export function make({ THREE, Builder, M, BOX, island, lin, sm, fract, alongPoly, PAL }, { lite }) {
  const b = new Builder(), e = new Builder(false), C = PAL.cyan, A = PAL.amber, T = THREE;
  island(b, { shape: 'square', R: 2.1, depth: 0.9, seed: 6, topCol: lin('#2a2366') });
  const DX = -0.72, DZ = 0.15, R = 0.62, H = 0.5, S = 5, rim = lin('#6b5cc0'), glass = lin('#1a1342'), slice = new T.CylinderGeometry(R + 0.006, R + 0.006, H / S - 0.004, 28, 1, true);
  b.add(new T.CylinderGeometry(R + 0.1, R + 0.14, 0.1, 28), M(DX, 0.05, DZ), rim);
  for (let k = 0; k < 3; k++) {
    const y0 = 0.12 + k * (H + 0.08);
    b.add(new T.CylinderGeometry(R, R, H, 28), M(DX, y0 + H / 2, DZ), glass, { gen: -20 });
    b.add(new T.CylinderGeometry(R + 0.04, R + 0.04, 0.07, 28), M(DX, y0 + H + 0.035, DZ), rim);
    e.add(new T.TorusGeometry(R + 0.045, 0.014, 4, 32), M(DX, y0 + H + 0.072, DZ, 1, 1, 1, Math.PI / 2), C.clone().multiplyScalar(0.95), { on: 0.1 + (k + 1) * S * (0.58 / (3 * S)) - 0.02 });
    for (const f of [0.34, 0.67]) b.add(new T.CylinderGeometry(R + 0.016, R + 0.016, 0.018, 28), M(DX, y0 + f * H, DZ), lin('#241a5a'));
    for (let j = 0; j < S; j++) e.add(slice, M(DX, y0 + (j + 0.5) * (H / S), DZ), C.clone().multiplyScalar(0.19 + 0.018 * j), { on: 0.1 + (k * S + j) * (0.58 / (3 * S)) });
  }
  const top = 0.12 + 3 * (H + 0.08);
  e.add(new T.CircleGeometry(R * 0.82, 28), M(DX, top + 0.005, DZ, 1, 1, 1, -Math.PI / 2), C.clone().multiplyScalar(0.42), { on: 0.68 });
  // the tower: a dark body, a cap, LED rows on its face; rows light bottom to top after the bridge
  const TX = 0.95, TZ = -0.05, TW = 0.9, TH = 2.5, body = lin('#2c2370');
  let sd = 0; const rnd = () => fract(Math.sin(++sd * 78.233) * 43758.5);
  const rack = (x, z, w, h, d, n, on0) => {
    const f = z + d / 2 + 0.003;
    b.add(BOX, M(x, h / 2, z, w, h, d), body); b.add(BOX, M(x, h + 0.04, z, w + 0.08, 0.08, d + 0.08), rim); b.add(BOX, M(x, 0.04, z, w + 0.12, 0.08, d + 0.12), rim);
    for (let r = 0; r < n; r++) {
      const y = 0.32 + r * 0.24, on = on0 + r * 0.026, m = Math.round((w - 0.4) / 0.1);
      b.add(BOX, M(x, y - 0.1, f, w - 0.12, 0.012, 0.01), lin('#4a3c98'));
      for (let c = 0; c < m; c++) { const s = rnd(); e.add(BOX, M(x - w / 2 + 0.15 + c * 0.1, y, f, 0.055, 0.05, 0.004), (s > 0.75 ? C : A).clone().multiplyScalar(0.85), { on, seed: s }); }
      e.add(BOX, M(x + w / 2 - 0.18, y, f, 0.16, 0.03, 0.004), C.clone().multiplyScalar(0.35), { on });
    }
  };
  rack(TX, TZ, TW, TH, 0.8, 9, 0.74); rack(1.58, 0.62, 0.62, 1.25, 0.5, 4, 0.8);
  // the bridge: an arched rib from the top drum to the tower, its lane lit at 0.7
  const BR = [[DX + R, 1.45, DZ], [0.0, 1.75, 0.05], [TX - TW / 2, 1.55, 0.05]].map((a) => new T.Vector3(...a));
  const cv = new T.CatmullRomCurve3(BR), pts = cv.getPoints(10), lines = [];
  b.add(new T.TubeGeometry(cv, 10, 0.06, 6), null, rim);
  for (let k = 0; k < 10; k++) lines.push([pts[k].x, pts[k].y + 0.07, pts[k].z, pts[k + 1].x, pts[k + 1].y + 0.07, pts[k + 1].z, C, 0.8, 0.7 + 0.004 * k]);
  for (const [ax, az, bx, bz] of [[TX, TZ + 0.5, 1.4, 1.5], [DX, DZ + 0.75, -1.2, 1.55]]) lines.push([ax, 0.012, az, bx, 0.012, bz, C, 0.45, 0.85]);
  const q = [0, 0, 0], path = pts.map((v) => [v.x, v.y + 0.07, v.z]);
  return { b, e, lines, light: C, lightK: (p) => 0.2 + 0.8 * sm(p / 0.8), poolR: 1.7, gap: 0.15, emisK: lite ? 1.4 : 1.9,
    warm: C.clone().multiplyScalar(0.14), warmF: 2.2, rim: PAL.rimViolet, rimDusk: lin('#7ad8ff'), rimK: 0.55, aura: [lin('#40c8ff'), lite ? 0.05 : 0.07, [2.3, 1.7, 1.5], 1.1], auraK: (p) => sm((p - 0.1) / 0.6), lineC: PAL.strata.clone().multiplyScalar(0.55),
    frame(t, p, still, o) {
      const f = sm((p - 0.1) / 0.58) * 3, lv = Math.min(2, Math.floor(f)), y = 0.12 + lv * (H + 0.08) + (f - lv) * H;
      if (p > 0.1 && p < 0.7) o.glow(DX, y, DZ + R * 0.6, 0.35, C, 0.8, 0.6);
      const w = sm((p - 0.7) / 0.08); for (let k = 0; k < 10 && w > 0.01; k++) o.wide(path[k][0], path[k][1], path[k][2], path[k + 1][0], path[k + 1][1], path[k + 1][2], C, 0.28 * w);
      const g = sm((p - 0.68) / 0.26);
      for (let k = 0; k < 3 && g > 0.01; k++) { alongPoly(path, Math.min(1, g * 1.3 - k * 0.15), q); o.glow(q[0], q[1], q[2] + 0.05, 0.1, C, 1.3 * sm((g * 1.3 - k * 0.15) * 5) * (1 - sm((g - 0.85) / 0.15)), 0.9); }
      o.glow(TX, TH + 0.12, TZ, 0.14, A, 1.1 * sm((p - 0.95) / 0.05), 1.0);
    } };
}
