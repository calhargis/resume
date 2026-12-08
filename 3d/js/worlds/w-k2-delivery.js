// Kingsley, application delivery (OBJECTS 3.6): one release, two sides. A phone tower over a small plaza (residents, cyan)
// and an office with a wall of consoles (internal tools, pink), joined by a bridge with the release pad at its crown.
// p: packets leave the pad for each side in turn; each arrival lights a feature on the phone or a console; the bridge last.
export const ID = 'k2', CARD = 'K2';
export const PLACE = { at: { du: -3.2, dz: -9, h: 2.0 }, scale: 1.25, tilt: 0.1, face: 'K2', bob: 0.05, sway: 0.06, win: { K2: [0.97, { du: -1.0, dz: 1.5, h: -0.1 }] } };
export const BBOX = [[-2.3, -0.3, -0.88, -0.54, 0.12, 0.88], [0.54, -0.3, -0.88, 2.3, 0.12, 0.88], [-2.04, -0.72, -0.62, -0.8, -0.3, 0.62], [0.8, -0.72, -0.62, 2.04, -0.3, 0.62], [-1.95, 0, -0.5, -0.95, 1.8, 0.25], [0.7, 0, -0.55, 2.2, 0.82, 0.45], [-0.75, 0, -0.25, 0.75, 0.7, 0.25]];
export function make({ THREE, Builder, M, BOX, island, slab, figure, lin, sm, fract, alongPoly, PAL }, { lite }) {
  const T = THREE, b = new Builder(), e = new Builder(false), PI = Math.PI, Q = new T.Matrix4(), C = PAL.cyan, K = PAL.pink, A = PAL.amber;
  const pane = new T.PlaneGeometry(1, 1), wall = lin('#372c78'), dark = lin('#251b58'), XP = 1.42;
  for (const s of [-1, 1]) island({ add: (g, m, c, o) => b.add(g, M(s * XP, 0, 0), c, o) }, { R: 0.88, depth: 0.62, seed: s + 4, NS: 56, top: (r) => 0.1 * (1 - (r / 0.88) ** 2), topCol: lin('#4a3f9c'), topLine: 0.3 });
  // the bridge: an arch of deck pieces, a lit lane on top, the release pad at the crown
  const NB = 10, by = (u) => 0.08 + 0.5 * Math.sin(PI * u), bx = (u) => -0.75 + 1.5 * u, lines = [];
  for (let i = 0; i < NB; i++) {
    const u0 = i / NB, u1 = (i + 1) / NB, x0 = bx(u0), x1 = bx(u1), y0 = by(u0), y1 = by(u1), rz = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0) + 0.01;
    b.add(BOX, M((x0 + x1) / 2, (y0 + y1) / 2 - 0.06, 0, L, 0.13, 0.4, 0, 0, rz), wall);
    e.add(pane, Q.multiplyMatrices(M((x0 + x1) / 2, (y0 + y1) / 2 + 0.008, 0, 1, 1, 1, 0, 0, rz), M(0, 0, 0, L, 0.14, 1, -PI / 2)), PAL.violet, { on: 0.9 });
    for (const z of [-0.2, 0.2]) lines.push([x0, y0 + 0.01, z, x1, y1 + 0.01, z, PAL.violet, 0.6, 0.92]);
  }
  b.add(BOX, M(0, by(0.5) + 0.02, 0, 0.42, 0.05, 0.42), dark);
  e.add(pane, M(0, by(0.5) + 0.047, 0, 0.3, 0.3, 1, -PI / 2), A, { on: 0.06 });
  // the phone tower on the residents' island
  const Hp = M(-XP - 0.05, 0.92, -0.15, 1, 1, 1, 0, 0.12, 0), S = (x, y, w, h, c, on, z = 0.076) => e.add(pane, Q.multiplyMatrices(Hp, M(x, y, z, w, h, 1)), c, { on });
  b.add(slab(0.94, 1.76, 0.14, 0.16), Hp, lin('#5a4ea8')); b.add(slab(0.86, 1.68, 0.15, 0.12), Hp, dark);
  S(0, 0, 0.76, 1.56, lin('#141c46'), 0, 0.078); S(0, 0.72, 0.2, 0.05, lin('#05040f'), 0, 0.08); S(0, -0.7, 0.24, 0.03, C.clone().multiplyScalar(0.6), 0.02, 0.08);
  const tiles = [], cons = [], NP = 10, pk = [];
  for (let k = 0; k < 5; k++) tiles.push([0.48 - k * 0.25]);
  for (let k = 0; k < NP; k++) pk.push({ side: k % 2, i: k >> 1, p0: 0.12 + 0.058 * k });
  for (const q of pk) q.p1 = q.p0 + 0.1;
  for (let k = 0; k < 12; k++) { const i = Math.floor(k * 5 / 12), col = k % 3, row = Math.floor(k / 3), q = pk[2 * i]; S(-0.23 + 0.23 * col, 0.45 - 0.3 * row, 0.17, 0.17, (col + row) % 2 ? C : A.clone().multiplyScalar(0.8), q.p1 + 0.01 * (k % 3), 0.08); }
  pk.filter((q) => !q.side).forEach((q) => { tiles[q.i][0] = 0.45 - 0.3 * Math.floor(Math.ceil(q.i * 12 / 5) / 3); tiles[q.i].push(q); });
  for (const [x, z, s] of [[-1.0, 0.38, 0.2], [-1.2, 0.55, 0.18], [-1.85, 0.42, 0.19]]) figure(b, x, 0.07, z, s, lin('#2a2266'));
  // the office with a wall of consoles on the internal side
  const OX = XP + 0.05, OZ = -0.05;
  b.add(BOX, M(OX, 0.36, OZ, 1.36, 0.74, 0.9), wall); b.add(BOX, M(OX, 0.76, OZ, 1.46, 0.07, 1.0), lin('#5a4ea8'));
  e.add(pane, M(OX, 0.8, OZ + 0.503, 1.44, 0.025, 1), K, { on: 0.95 });
  e.add(pane, M(OX, 0.62, OZ + 0.453, 1.24, 0.1, 1), K.clone().multiplyScalar(0.45), { on: 0.02 });
  pk.filter((q) => q.side).forEach((q) => { for (let r = 0; r < 2; r++) e.add(pane, M(OX - 0.5 + 0.25 * q.i, 0.18 + 0.2 * r, OZ + 0.453, 0.22, 0.17, 1), K.clone().multiplyScalar(r ? 0.7 : 1.0), { on: q.p1 + 0.02 * r, seed: q.i === 3 && r ? 0.95 : 0 }); cons.push(q); });
  const cone = new T.ConeGeometry(0.1, 0.34, 7), tree = lin('#173a4c');
  [[-2.0, -0.4], [-0.9, -0.45], [2.0, 0.45], [0.8, 0.5]].forEach(([x, z]) => b.add(cone, M(x, 0.17, z), tree, { gen: -20 }));
  const ph = new T.Vector3(0, 0, 0.2).applyMatrix4(Hp), pad = [0, by(0.5) + 0.1, 0], P = [0, 0, 0], P2 = [0, 0, 0];
  const route = (q) => { const sg = q.side ? 1 : -1, end = [sg * 0.75, 0.14, 0];
    return q.side ? [pad, ...[0.6, 0.8].map((u) => [bx(u), by(u) + 0.08, 0]), end, [OX - 0.5 + 0.25 * q.i, 0.35, OZ + 0.5]]
      : [pad, ...[0.4, 0.2].map((u) => [bx(u), by(u) + 0.08, 0]), end, [-XP + 0.05, 0.1, 0.2], new T.Vector3(0, tiles[q.i][0], 0.12).applyMatrix4(Hp).toArray()]; };
  for (const q of pk) q.r = route(q);
  return { b, e, lines, light: A, lightK: (p) => 0.4 + 0.6 * sm(p), poolR: 2.3, aura: [A, 0.1, [1.1, 0.75, 0.7], 0.55], auraK: (p) => 0.35 + 0.65 * sm((p - 0.7) / 0.3), gap: 0.12, emisK: lite ? 1.1 : 1.9,
    warm: PAL.violet.clone().multiplyScalar(0.1), warmF: 5, rimK: 1.0, rim: PAL.rimViolet, rimDusk: PAL.rimBlue, lineC: PAL.strata.clone().multiplyScalar(0.55),
    frame(t, p, still, o) {
      for (const q of pk) {
        const f = (p - q.p0) / (q.p1 - q.p0), c = q.side ? K : C;
        if (f > 0 && f < 1) { alongPoly(q.r, f, P); o.glow(P[0], P[1], P[2], 0.12, c, 1.4, 0.8); alongPoly(q.r, Math.max(0, f - 0.18), P2); o.line(P2[0], P2[1], P2[2], P[0], P[1], P[2], c, 0.8); }
        if (f > -0.4 && f < 0.3) o.glow(pad[0], pad[1], pad[2], 0.16, A, 0.9 * Math.sin(PI * (f + 0.4) / 0.7), 0.8);
      }
      const hk = (lite ? 0.3 : 0.7) * sm(p / 0.8);
      o.glow(ph.x, ph.y, ph.z, 0.75, C, hk, 1); o.glow(OX, 0.3, OZ + 0.6, 0.6, K, hk, 1);
      const lw = sm((p - 0.88) / 0.12);
      if (lw > 0.01) for (let i = 0; i < 10; i++) o.wide(bx(i / 10), by(i / 10) + 0.03, 0, bx((i + 1) / 10), by((i + 1) / 10) + 0.03, 0, PAL.violet, 0.35 * lw);
      if (!still && p > 0.98) {
        const n = Math.floor(t / 2.5), f = fract(t / 2.5), q = pk[(n % 2) + 2 * (n % 5)];
        alongPoly(q.r, f, P); o.glow(P[0], P[1], P[2], 0.07, q.side ? K : C, 1.1 * Math.sin(PI * f), 0.8);
      }
    } };
}
