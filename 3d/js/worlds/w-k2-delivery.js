// Kingsley, application delivery (OBJECTS 3.6): one release, two sides. A desktop monitor with its dashboard and the staff
// (pink) and a phone with its app and the residents (cyan) on two islands; the release, an amber package, over the bridge
// between them. p: the package lights (.15); packets carry it to the staff (.24 to .56), then to the residents (.52 to .84); the lanes last.
export const ID = 'k2', CARD = 'K2';
export const PLACE = { at: { du: 5.6, dz: 1.8, h: 1.8 }, scale: 0.95, tilt: 0.1, face: 'K2', bob: 0.05, sway: 0.05, win: { K2: [0.95, { du: 0.9, dz: 0.7, h: 0.1 }] } };
export const BBOX = [[-2.12, -0.3, -0.5, -0.32, 0.12, 0.5], [-2, -0.3, -0.7, -0.44, 0.12, 0.7], [-1.8, -0.3, -0.9, -0.64, 0.12, 0.9], [0.32, -0.3, -0.9, 2.12, 0.12, 0.9], [-2.02, -0.8, -0.8, -0.42, -0.3, 0.8], [0.42, -0.8, -0.8, 2.02, -0.3, 0.8], [0.7, 0.1, -0.3, 1.75, 2.07, 0.05], [-1.94, 0.1, -0.27, -0.38, 1.44, 0.07], [-1.9, 0, 0.35, -0.6, 0.45, 0.8], [0.55, 0, 0.35, 1.9, 0.45, 0.8], [-0.66, 0, -0.22, 0.66, 0.92, 0.22]];
export function make({ THREE, Builder, M, BOX, island, slab, figure, lin, sm, fract, alongPoly, PAL }, { lite }) {
  const T = THREE, b = new Builder(), e = new Builder(false), PI = Math.PI, C = PAL.cyan, K = PAL.pink, A = PAL.amber;
  const pane = new T.PlaneGeometry(1, 1), wall = lin('#40348c'), dark = lin('#1c1448'), pale = lin('#7868d6'), XP = 1.22;
  const Q = (a, c) => new T.Matrix4().multiplyMatrices(a, c), k = (c, f) => c.clone().multiplyScalar(f), L = (s, i) => (s ? 0.34 : 0.62) + 0.055 * i;
  const S = (m, x, y, w, h, c, on, z, seed = 0) => e.add(pane, Q(m, M(x, y, z, w, h, 1)), c, { on, seed });
  for (const s of [-1, 1]) island({ add: (g, m, c, o) => b.add(g, M(s * XP, 0, 0), c, o) }, { R: 0.9, depth: 0.7, seed: s + 4, NS: 44, top: (r) => 0.1 * (1 - (r / 0.9) ** 2), topCol: lin('#5e50b8'), topLine: 1 });
  for (const s of [-1, 1]) e.add(new T.TorusGeometry(0.84, 0.014, 4, 44), M(s * XP, 0.03, 0, 1, 1, 1, PI / 2), k(s > 0 ? C : K, 0.6), { on: L(s < 0, 0) });
  // the bridge: an arch of deck pieces with a lane to each side, the package over its crown
  const NB = 8, bx = (u) => -0.66 + 1.32 * u, by = (u) => 0.06 + 0.4 * Math.sin(PI * u), top = by(0.5);
  for (let i = 0; i < NB; i++) {
    const x0 = bx(i / NB), x1 = bx((i + 1) / NB), y0 = by(i / NB), y1 = by((i + 1) / NB), rz = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0) + 0.01, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    b.add(BOX, M(mx, my - 0.06, 0, len, 0.13, 0.42, 0, 0, rz), wall);
    e.add(pane, Q(M(mx, my + 0.008, 0, 1, 1, 1, 0, 0, rz), M(0, 0, 0, len, 0.24, 1, -PI / 2)), k(i < NB / 2 ? K : C, 0.7), { on: 0.86 });
  }
  b.add(BOX, M(0, top + 0.01, 0, 0.46, 0.05, 0.44), dark);
  e.add(BOX, M(0, top + 0.3, 0, 0.26, 0.26, 0.26, 0, 0.6), k(A, 0.75), { on: 0.15 });
  for (const r of [0.6, 0.6 + PI / 2]) b.add(BOX, M(0, top + 0.3, 0, 0.28, 0.28, 0.06, 0, r), dark);
  // the phone and its app on the residents' island
  const Hp = M(XP, 1.12, -0.1, 1, 1, 1, 0, -0.14), Hm = M(0.06 - XP, 0.93, -0.1, 0.92, 0.92, 1, 0, 0.14);
  b.add(slab(1, 1.9, 0.14, 0.17), Hp, pale); b.add(slab(0.92, 1.82, 0.15, 0.13), Hp, dark);
  S(Hp, 0, 0, 0.82, 1.7, lin('#141c46'), 0, 0.078); S(Hp, 0, 0.78, 0.22, 0.05, lin('#05040f'), 0, 0.08); S(Hp, 0, -0.76, 0.26, 0.03, k(C, 0.6), 0.1, 0.08);
  for (let i = 0; i < 12; i++) S(Hp, -0.25 + 0.25 * (i % 3), 0.5 - 0.31 * (i / 3 | 0), 0.19, 0.19, i % 5 === 2 ? A : k(C, 0.7), L(0, i * 5 / 12 | 0), 0.08, i === 7 ? 0.95 : 0);
  // the monitor and its dashboard on the staff's island
  b.add(slab(1.66, 1.06, 0.1, 0.09), Hm, pale); b.add(slab(1.58, 0.98, 0.11, 0.06), Hm, dark);
  b.add(BOX, M(-XP, 0.3, -0.14, 0.16, 0.36, 0.06), pale); b.add(slab(0.7, 0.34, 0.06, 0.1), M(-XP, 0.13, -0.1, 1, 1, 1, PI / 2), pale);
  S(Hm, 0, 0, 1.5, 0.9, lin('#1d1244'), 0, 0.057);
  const cells = [[-0.63, 0, 0.14, 0.78, 0, 0.4], [-0.3, 0.27, 0.3, 0.2, 0], [0.05, 0.27, 0.3, 0.2, 1, 0], [0.4, 0.27, 0.3, 0.2, 2]];
  [0.2, 0.32, 0.26, 0.42, 0.36].forEach((h, j) => cells.push([-0.41 + 0.09 * j, h / 2 - 0.39, 0.06, h, 3, j === 3 ? 0 : 0.9], [0.36 - 0.03 * (j % 2), 0.08 - 0.1 * j, 0.42 - 0.06 * (j % 2), 0.06, 4, 0.65]));
  for (const [x, y, w, h, i, c = 0.9] of cells) S(Hm, x, y, w, h, c ? k(K, c) : A, L(1, i), 0.06, x === 0.4 ? 0.95 : 0);
  for (const [x, z, s] of [[-0.52, 0.5, 0], [0.02, 0.66, 0], [0.52, 0.48, 0], [-0.32, 0.6, 1], [0.3, 0.62, 1]]) figure(b, (s ? -XP : XP) + x, 0.07, z, 0.34, k(s ? K : C, 0.3), { gen: -30, on: L(s, 0) });
  // the packets: from the package down a lane to the part of the screen each lights
  const pad = [0, top + 0.3, 0], P = [0, 0, 0], P2 = [0, 0, 0], pk = [], V3 = (m, x, y) => new T.Vector3(x, y, 0.12).applyMatrix4(m), ph = V3(Hp, 0, 0), mo = V3(Hm, 0, 0);
  for (let n = 0; n < 10; n++) { const s = n % 2, i = n >> 1, sg = s ? -1 : 1, u = 0.5 + 0.25 * sg;
    pk.push({ s, p1: L(s, i), r: [pad, [bx(u), by(u) + 0.08, 0], [sg * 0.7, 0.14, 0], [sg * (XP - 0.2), 0.2, 0.35], (s ? V3(Hm, -0.5 + 0.25 * i, 0.2 - 0.1 * i) : V3(Hp, 0, 0.5 - 0.25 * i)).toArray()] }); }
  return { b, e, light: A, lightK: (p) => 0.5 + 0.8 * sm(p), poolR: 2.2, aura: [A, 0.1, [1.1, 0.75, 0.7], 0.6], auraK: (p) => 0.35 + 0.65 * sm((p - 0.7) / 0.3), gap: 0.045, emisK: lite ? 1.05 : 1.9,
    warm: k(PAL.violet, 0.22), warmF: 4, rimK: 1.3, rim: PAL.rimViolet, rimDusk: PAL.rimBlue, lineC: PAL.strata,
    frame(t, p, still, o) {
      for (const q of pk) {
        const f = (p - q.p1) / 0.1 + 1, c = q.s ? K : C;
        if (f > 0 && f < 1) { alongPoly(q.r, f, P); o.glow(P[0], P[1], P[2], 0.24, A, 1.5, 0.8); alongPoly(q.r, Math.max(0, f - 0.3), P2); o.line(P2[0], P2[1], P2[2], P[0], P[1], P[2], c, 0.9); o.wide(P2[0], P2[1], P2[2], P[0], P[1], P[2], c, 0.45); }
        if (f > -0.4 && f < 0.3) o.glow(pad[0], pad[1], pad[2], 0.2, A, 0.9 * Math.sin(PI * (f + 0.4) / 0.7), 0.8);
      }
      const hk = (lite ? 0.3 : 0.7) * sm(p / 0.8), lw = 0.4 * sm((p - 0.86) / 0.12);
      o.glow(ph.x, ph.y, ph.z, 0.8, C, hk, 1); o.glow(mo.x, mo.y, mo.z, 0.75, K, hk, 1);
      if (lw > 0.01) for (let i = 0; i < NB; i++) o.wide(bx(i / NB), by(i / NB) + 0.03, 0, bx((i + 1) / NB), by((i + 1) / NB) + 0.03, 0, i < NB / 2 ? K : C, lw);
      if (!still && p > 0.98) {
        const n = Math.floor(t / 2.5), f = fract(t / 2.5), q = pk[(n % 2) + 2 * (n % 5)];
        alongPoly(q.r, f, P); o.glow(P[0], P[1], P[2], 0.08, q.s ? K : C, 1.1 * Math.sin(PI * f), 0.8);
      }
    } };
}
