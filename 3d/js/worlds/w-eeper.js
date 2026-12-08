// eeper: a baby monitor. The island is a crescent moon on its back; in its curve a crib with a sleeping child, a camera
// whose view cone lies on the crib, a screen with the live picture. p: cone and signal on, the screen lights, sleep bars fill, night turns
// to dawn, the wake light at p 1. Clock: sleep lights, the lens.
export const ID = 'eeper', CARD = 'D7a';
export const PLACE = { at: { du: 3.5, dz: -13, h: 0.52 }, scale: 1.66, tilt: 0.1, bob: 0.05, sway: 0.06, win: { D6: [1.08, { du: -1, dz: 8.5, h: 0.1 }] } };
export const BBOX = [[-2.15, 0.9, -0.75, 2.15, 1.7, 0.75], [-1.75, 0.4, -0.75, 1.75, 0.9, 0.75], [-1.2, 0, -0.75, 1.2, 0.4, 0.75], [-2.15, 1.7, -0.75, -0.9, 3.25, 0.87], [0.9, 1.7, -0.75, 2.15, 3.25, 0.75], [-0.9, 1.7, -0.6, 0.9, 3.25, 0.6]];
export function make({ THREE, Builder, M, BOX, extrude, rodM, slab, lin, sm, PAL }, { lite }) {
  const T = THREE, b = new Builder(), e = new Builder(false), V = (x, y, z) => new T.Vector3(x, y, z), A = PAL.amber, C = PAL.cyan;
  const R = 2.05, r = 1.8, cy = 0.9, Y0 = 2.15, pts = [], n = 40;
  const hy = (R * R - r * r + cy * cy) / (2 * cy), hx = Math.sqrt(R * R - hy * hy);
  const a0 = Math.atan2(hy, hx), a1 = Math.PI - a0, b0 = Math.atan2(hy - cy, hx), b1 = Math.PI - b0;
  for (let k = 0; k <= n; k++) { const a = a1 + (2 * Math.PI - (a1 - a0)) * k / n; pts.push([Math.cos(a) * R, Math.sin(a) * R + Y0]); }
  for (let k = n; k >= 0; k--) { const a = b1 + (2 * Math.PI - (b1 - b0)) * k / n; pts.push([Math.cos(a) * r, Math.sin(a) * r + cy + Y0]); }
  const deep = lin('#231a66'), hi = lin('#a595ff').multiplyScalar(1.5);
  b.add(extrude(pts.reverse(), 1.3, 0.1), null, (x, y, z, c) => c.copy(deep).lerp(hi, sm((y - 0.3) / 2.9)), { line: 1 });
  const F = cy + Y0 - r, wood = lin('#6f64cc'), dk = lin('#1c1648'), sph = new T.SphereGeometry(1, 14, 10), cyl = new T.CylinderGeometry(1, 1, 1, 8), pane = new T.PlaneGeometry(1, 1), disc = new T.CircleGeometry(1, 20), SL = { gen: -30 };
  const cw = 2.3, cd = 0.66, y0 = F - 0.1, mt = y0 + 0.58;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const h = sz < 0 ? 1.38 : 0.9;
    b.add(BOX, M(sx * cw / 2, y0 + h / 2, sz * cd / 2, 0.1, h, 0.1), wood, SL);
    if (sx > 0) b.add(BOX, M(0, y0 + h - 0.05, sz * cd / 2, cw, 0.07, 0.07), wood, SL);
    for (let k = 1; k < 8 && sx > 0; k++) b.add(BOX, M(cw * (k / 8 - 0.5), (mt + y0 + h) / 2, sz * cd / 2, 0.04, y0 + h - mt, 0.04), wood, SL);
  }
  b.add(BOX, M(0, mt - 0.07, 0, cw, 0.14, cd), A.clone().multiplyScalar(0.1), SL);
  const HX = -0.38, HY = mt + 0.23;
  b.add(sph, M(HX, HY, 0, 0.23, 0.23, 0.23), A.clone().multiplyScalar(0.7), SL);
  b.add(sph, M(0.42, mt + 0.14, 0, 0.6, 0.2, 0.28), A.clone().multiplyScalar(0.5), SL);
  const cam = V(1.4, F + 1.66, 0.15), dir = V(-cam.x, mt - cam.y, 0).normalize(), L = cam.clone().addScaledVector(dir, 0.72);
  b.add(cyl, rodM(V(1.78, 2.8, 0), cam, 0.05), dk);
  b.add(cyl, rodM(cam.clone().addScaledVector(dir, -0.15), L, 0.21), wood, SL);
  b.add(cyl, rodM(cam.clone().addScaledVector(dir, 0.5), L, 0.245), dk);
  const sw = 1.1, sh = 0.78, S = M(-1.12, F + 1.48, 0.42, 1.24, 1.24, 1, 0, 0.3, 0.05), at = (x, y, sx, sy, z = 0.045) => S.clone().multiply(M(x, y, z, sx, sy, 1)), on = { on: 0.2 }, cb = C.clone().multiplyScalar(0.7);
  b.add(cyl, rodM(V(-1.97, 2.84, 0.8), V(-1.58, 2.76, 0.8), 0.06), wood, SL);
  b.add(slab(sw, sh, 0.07, 0.07), S, lin('#3a2f86'));
  e.add(pane, at(0, 0, sw - 0.1, sh - 0.1, 0.04), lin('#16205a'), on);
  for (let k = 0; k < 6; k++) e.add(pane, at(-0.4 + k * 0.16, 0.12, 0.022, 0.3), cb, on);
  e.add(pane, at(0, 0.27, 0.86, 0.022), cb, on);
  e.add(disc, at(-0.24, 0.06, 0.13, 0.13, 0.05), A, on);
  e.add(disc, at(0.1, 0.01, 0.3, 0.1, 0.05), lin('#8f86e8'), on);
  for (let k = 0; k < 5; k++) e.add(pane, at(-0.36 + k * 0.13, -0.24 + 0.02 * (k % 3), 0.09, 0.07 + 0.04 * (k % 3)), cb, { on: 0.4 + 0.1 * k });
  e.add(disc, at(0.38, -0.2, 0.05, 0.05), lin('#ff7a5c'), { on: 0.93 });
  const stars = [[-2.5, 2.7], [-2.35, 3.6], [2.5, 3.2], [2.65, 2.3], [-1.2, 3.9], [1.3, 3.85]];
  const lt = new T.Color(), sc = new T.Color(), zc = PAL.text.clone().lerp(C, 0.4), rim = [], rimN = 24, K = lite ? 0.4 : 1;
  for (let k = 0; k <= rimN; k++) { const a = a1 + (2 * Math.PI - (a1 - a0)) * k / rimN; rim.push([Math.cos(a) * (R + 0.1), Math.sin(a) * (R + 0.1) + Y0, 0.8]); }
  return { b, e, light: lt, lightK: (p) => 0.55 + 0.45 * sm(p), poolR: 1.9, gap: 0.3, rimK: 0.8, emisK: lite ? 0.95 : 1.9, selfK: lite ? 0.85 : 1.5,
    rim: lin('#3fb0ff'), rimDusk: lin('#ffae5c'), lineC: lin('#9a8cf0').multiplyScalar(0.7), warm: A.clone().multiplyScalar(0.09), warmF: 0.7,
    aura: [lin('#96a8ff'), lite ? 0.1 : 0.25, [1.3, 1.3, 0.22], 1.93], auraK: (p) => 1 - 0.5 * sm((p - 0.3) / 0.6),
    frame(t, p, still, o) {
      const d = sm((p - 0.3) / 0.65), wake = sm((p - 0.88) / 0.1), w = sm((p - 0.12) / 0.12);
      lt.copy(C).lerp(A, d);
      for (let k = 0; k < rimN; k++) { const f = Math.abs(k / rimN - 0.5) * 2, a = rim[k], c = rim[k + 1], col = sc.copy(C).lerp(A, sm((d * 1.4 - (1 - f) * 0.4))); o.line(a[0], a[1], a[2], c[0], c[1], c[2], col, 0.35 + 0.4 * d); if (d > 0.02) o.wide(a[0], a[1], a[2], c[0], c[1], c[2], A, 0.2 * d * f); }
      for (const s of [-1, 1]) o.glow(s * (hx + 0.04), hy + Y0 + 0.1, 0.8, 0.2, A, 1.1 * K * d, 1.0);
      stars.forEach(([x, y], i) => { const k = 1 - sm((p - 0.35 - 0.08 * i) / 0.25); if (k > 0.01) o.glow(x, y, -0.3, 0.07, PAL.text, (still ? 0.8 : 0.65 + 0.25 * Math.sin(t * 0.9 + i * 2.1)) * k, 1.0); });
      for (let k = 0; k <= 8; k++) { const x = cw * (k / 8 - 0.5); k % 8 ? o.wide(L.x, L.y, L.z, x, mt, 0.3, C, 0.15 * K * w) : o.line(L.x, L.y, L.z, x, mt, 0.3, C, (0.2 + 0.6 * K) * w); }
      o.glow(L.x, L.y, L.z, 0.2, C, K * (still ? 1.2 : 0.9 + 0.4 * Math.max(0, Math.sin(t * 2.1))), 1.0);
      o.glow(-0.2, HY, 0.3, 0.9, A, 0.9 * K);
      for (let k = 0; k < 2 && w > 0.02; k++) {
        const rr = 0.24 + 0.12 * k, q = (j) => [cam.x + Math.cos(j * 0.24 + 0.9) * rr, cam.y + Math.sin(j * 0.24 + 0.9) * rr];
        for (let j = 0; j < 5; j++) { const u = q(j), v = q(j + 1); o.line(u[0], u[1], cam.z, v[0], v[1], cam.z, C, 0.7 * w); }
      }
      for (let k = 3 - Math.round(2.4 * sm((p - 0.2) / 0.65)); k-- && wake < 0.98;) {
        const f = still ? (k + 0.5) / 3 : (t + k) / 3 % 1;
        o.glow(HX + 0.3 * f + 0.1 * Math.sin(f * 6), HY + 0.2 + 0.95 * f, 0.4, 0.1 + 0.12 * f, zc, (1 - wake) * Math.sin(Math.PI * Math.min(1, f * 1.15)) * K, 1.0);
      }
    } };
}
