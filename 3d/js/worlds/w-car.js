// TurboGrid (OBJECTS 3.15): the car claims its block. Its own wedge car (the subject) turns one tight lap on its block
// (p 0..0.7); a wall of light rises round the block behind its tail; the nine cells then light in turn (0.73..0.95).
export const ID = 'car', CARD = 'D7b';
export const PLACE = { at: { du: 2.6, dz: -5.5, h: 2.2 }, scale: 0.84, tilt: 0.34, bob: 0.04, sway: 0.05, win: { D7b: [0.9, { du: 1.2, dz: 5.5, h: -0.1 }] } };
export const BBOX = [-2.22, -1.1, -2.22, 2.22, 0.7, 2.22];
export function make({ THREE: T, Builder, M, BOX, island, extrude, lin, sm, PAL }, { lite }) {
  const b = new Builder(), e = new Builder(false), cb = new Builder(), { cyan, pink, amber, violet } = PAL, lines = [], PI = Math.PI;
  const V = (c, k) => c.clone().multiplyScalar(k), R = 2.36, sq = (a) => 0.92 / (Math.cos(a) ** 4 + Math.sin(a) ** 4) ** 0.25;
  island(b, { shape: 'square', R, depth: 1.0, seed: 9, NS: 80, top: (r, a) => -0.3 * sm((r / (R * sq(a)) - 0.86) / 0.14), topCol: lin('#352b7c'), topLine: 0.5 });
  // the block: nine plates, each with an edge-lit pane that appears as the cell is claimed
  const B = 1.66, C = 2 * B / 3, pane = new T.PlaneGeometry(1, 1, 4, 4).rotateX(-PI / 2), tile = lin('#6558c4');
  [[0, 2], [1, 2], [2, 2], [2, 1], [2, 0], [1, 0], [0, 0], [0, 1], [1, 1]].forEach(([i, j], n) => {
    const x = -B + C * (i + 0.5), z = -B + C * (j + 0.5), on = 0.73 + 0.024 * n, c = pink.clone().lerp(violet, n % 2 ? 0.65 : 0.5);
    b.add(BOX, M(x, 0.02, z, C * 0.92, 0.04, C * 0.92), tile);
    e.add(pane, M(x, 0.045, z, C * 0.92, 1, C * 0.92), (px, py, pz, o) => o.copy(c).multiplyScalar(0.05 + 1.2 * Math.max(Math.abs(px), Math.abs(pz)) ** 3), { on: on - 0.03, gen: on * 10 - 0.97 });
  });
  for (let k = -1.5; k <= 1.5; k++) { const v = k * C; lines.push([v, 0.05, -B, v, 0.05, B, cyan, 0.4, 0], [-B, 0.05, v, B, 0.05, v, cyan, 0.4, 0]); }
  // the car (x forward): wedge body, cabin, lit glass, headlight bar, tail strip, sills, wing, wheels
  const lo = lin('#5443c4'), hi = lin('#c4b8ff'), cab = lin('#3d3198'), self = { gen: -30 };
  cb.add(extrude([[-0.95, 0.1], [0.95, 0.1], [0.98, 0.16], [0.9, 0.22], [0.3, 0.31], [-0.7, 0.37], [-0.96, 0.34]], 0.72, 0.06), null, (x, y, z, c) => c.copy(lo).lerp(hi, Math.min(1, Math.max(0, (y - 0.1) / 0.27))));
  cb.add(extrude([[0.34, 0.3], [-0.02, 0.5], [-0.52, 0.52], [-0.78, 0.37]], 0.56, 0.03), null, cab);
  cb.add(extrude([[0.26, 0.33], [-0.02, 0.47], [-0.5, 0.49], [-0.7, 0.38]], 0.64), null, V(cyan, 0.7), self);
  cb.add(BOX, M(0.16, 0.42, 0, 0.36, 0.012, 0.5, 0, 0, -0.507), V(cyan, 0.55), self);
  cb.add(BOX, M(0.99, 0.19, 0, 0.04, 0.045, 0.66), V(amber, 0.8), self);
  cb.add(BOX, M(-0.99, 0.31, 0, 0.04, 0.04, 0.74), V(pink, 0.9), self);
  for (const z of [-0.41, 0.41]) cb.add(BOX, M(0.05, 0.14, z * 1.04, 1.35, 0.03, 0.03), V(cyan, 0.5), self);
  for (const z of [-0.413, 0.413]) cb.add(BOX, M(-0.2, 0.36, z, 1.0, 0.016, 0.016, 0, 0, -0.06), V(pink, 0.6), self);
  cb.add(BOX, M(-0.86, 0.47, 0, 0.2, 0.03, 0.8), cab); for (const z of [-0.25, 0.25]) cb.add(BOX, M(-0.84, 0.41, z, 0.06, 0.1, 0.04), cab);
  const wheel = new T.CylinderGeometry(0.16, 0.16, 0.13, 16).rotateX(PI / 2), hub = new T.TorusGeometry(0.1, 0.016, 5, 16);
  for (const x of [-0.6, 0.6]) for (const z of [-0.36, 0.36]) { cb.add(wheel, M(x, 0.16, z), lin('#1a1236')); cb.add(hub, M(x, 0.16, z * 1.19), V(cyan, 0.25), self); }
  // the lap: the car's centre runs a circle of radius RHO, nose along it; TH0 is the hero heading (a 3/4 view toward the eye)
  const RHO = 0.8, TH0 = -0.5, LAP = 0.7, N = 40, H = 0.3, W = 1.82, A0 = TH0 - 0.98;
  const carM = new T.Matrix4(), qq = new T.Quaternion(), pos = new T.Vector3(), one = new T.Vector3(1.2, 1.2, 1.2), UP = new T.Vector3(0, 1, 0), v = new T.Vector3();
  const A = [0, 0, 0], D = [0, 0, 0], tc = new T.Color();
  let f = 0, th = 0;
  const wp = (i, o) => { const a = A0 + 2 * PI * i / N, s = Math.sin(a), c = Math.cos(a), m = W / (s ** 6 + c ** 6) ** (1 / 6); o[0] = s * m; o[2] = c * m; };
  return { b, e, mb: cb, lines, genK: 10, light: cyan, lightK: (p) => 0.4 + 0.6 * sm(p), gap: 0.08, poolR: 1.9, selfK: 1.8, off: 0.4, emisK: lite ? 1.1 : 1.7,
    rim: lin('#21d4fd'), rimDusk: lin('#b621fe'), lineC: V(PAL.strata, 0.5),
    moverAt(t, p) {
      f = sm(p / LAP); th = TH0 + 2 * PI * f;
      return carM.compose(pos.set(RHO * Math.sin(th), 0, RHO * Math.cos(th)), qq.setFromAxisAngle(UP, th), one);
    },
    frame(t, p, still, o) {
      const k = sm(p / 0.08), cl = sm((p - 0.94) / 0.06), idle = still ? 1 : 0.85 + 0.15 * Math.sin(t * 1.3);
      tc.copy(violet).lerp(pink, 0.5 + 0.5 * cl);
      for (let i = 0; i < N; i++) {
        const g = Math.min(1, f * N - i) * k; if (g <= 0) break;
        wp(i, A); wp(i + 1, D);
        if (i % 2 < 1) o.line(A[0], 0.04, A[2], A[0], H, A[2], pink, 0.22 * g); o.line(A[0], H, A[2], D[0], H, D[2], pink, (0.6 + 0.3 * cl) * g); o.line(A[0], H / 2, A[2], D[0], H / 2, D[2], pink, 0.25 * g);
        o.wide(A[0], 0.05, A[2], D[0], 0.05, D[2], tc, (0.4 + 0.25 * cl) * g);
      }
      const mv = sm(f / 0.05) * (1 - sm((f - 0.9) / 0.1)), tl = (j, zz, o2) => { const a = th - 0.14 * j, s = Math.sin(a), c = Math.cos(a); o2[0] = (RHO + zz) * s - 1.2 * c; o2[2] = (RHO + zz) * c + 1.2 * s; };
      if (mv > 0.01) { wp(f * N, A); o.glow(A[0], H / 2, A[2], 0.25, pink, 1.4 * mv); }
      if (mv > 0.01) for (const zz of [-0.36, 0.36]) for (let j = 0; j < 6; j++) { tl(j, zz, A); tl(j + 1, zz, D); o.wide(A[0], 0.37, A[2], D[0], 0.37, D[2], pink, 0.5 * mv * (1 - j / 6)); }
      const put = (x, y, z, sz, c, kk) => { v.set(x, y, z).applyMatrix4(carM); o.glow(v.x, v.y, v.z, sz, c, kk); };
      for (const z of [-1, 1]) { put(1.0, 0.19, 0.27 * z, 0.12, amber, 1.5 * k); put(-1.0, 0.31, 0.3 * z, 0.09, pink, 1.3 * k); put(0, 0.03, 0.5 * z, 0.5, cyan, 0.3 * k * idle); }
      put(1.5, 0.03, 0, 0.6, amber, 0.3 * k * idle); put(2.0, 0.03, 0, 0.9, amber, 0.16 * k * idle);
      put(0, 0.02, 0, 1.0, cyan, 0.35 * k * idle);
    } };
}
