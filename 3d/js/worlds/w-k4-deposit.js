// Kingsley deposit: the paper check turns into the coin (p .13), it rolls into the vault, which locks (.45)
// while the ring of held deposits fills; the vault opens (.55), the coin rolls home (.86), the porch turns cyan.
export const ID = 'k4', CARD = 'K4';
export const PLACE = { at: { du: -3, dz: 0.1, h: 3 }, scale: 0.96, tilt: 0.14, bob: 0.05, sway: 0.05, win: { K4: [1.05, { du: -0.9, dz: 0.4, h: 0 }] } };
export const BBOX = [[-2.05, -1, -0.86, 2.05, 0.1, 0.86], [-1.95, 0, -0.54, 0.05, 1.2, 0.52], [0.57, 0, -0.91, 2, 1.54, 0.62], [2, 0, -0.6, 2.32, 1.25, 0.42]];
export function make({ THREE, Builder, M, BOX, island, extrude, lathe, house, lin, sm, fract, PAL }, { lite }) {
  const T = THREE, b = new Builder(), e = new Builder(false), mb = new Builder(), PI = Math.PI, C = Math.cos, S = Math.sin, { amber, cyan, violet, muted } = PAL;
  const A = (k) => amber.clone().multiplyScalar(k), G = (k) => lin('#ff9c1c').multiplyScalar(k), MM = (a, c) => new T.Matrix4().multiplyMatrices(a, c), V = (x, y, z, m) => new T.Vector3(x, y, z).applyMatrix4(m);
  const R = 2.05, LZ = 0.36, X0 = -0.5, X1 = 0.92, RC = 0.55, pane = new T.PlaneGeometry(1, 1), roof = lin('#2e2470'), rock = lin('#3a2b7a');
  island(b, { shape: 'ridge', R, depth: 0.85, seed: 6, top: (r) => 0.05 * (1 - (r / R) ** 2), topCol: lin('#5446ac'), topLine: 0.4 });
  // the home
  const Mh = M(-1.42, 0, -0.08, 1, 1, 1, 0, 0.3), H = (x, y, z, sx, sy, sz = 1) => MM(Mh, M(x, y, z, sx, sy, sz));
  house(b, -1.42, -0.08, 0.86, 0.6, 0.6, 0.3, lin('#5a4ca6'), roof);
  b.add(BOX, H(0.12, 0.03, 0.37, 0.34, 0.05, 0.18), roof);
  e.add(pane, H(0.12, 0.2, 0.302, 0.16, 0.3), A(0.95), { on: 0.08 });
  for (const x of [-0.22, 0.34]) e.add(pane, H(x, 0.36, 0.302, 0.14, 0.13), amber, { on: 0.1 });
  const porch = V(0.12, 0.44, 0.36, Mh), step = V(0.12, 0.07, 0.38, Mh);
  // the vault
  const Mf = M(1.4, 0.02, -0.12, 1, 1, 1, 0, -0.62), D = MM(Mf, M(0, 0.56, 0.36)), DM = (x, y, z, sx, sy, sz, rz = 0) => MM(D, M(x, y, z, sx, sy, sz, 0, 0, rz));
  const RK = extrude([[-0.75, 0], [0.8, 0], [0.76, 0.5], [0.55, 0.92], [0.22, 1.24], [-0.25, 1.17], [-0.6, 0.86], [-0.78, 0.4]], 0.6);
  b.add(RK, MM(Mf, M(0, 0, 0.03, 1, 1.18, 1)), rock, { line: 1 }); b.add(RK, MM(Mf, M(0.1, 0, -0.35, 0.7, 0.94, 1)), rock, { line: 1 });
  b.add(new T.TorusGeometry(0.47, 0.05, 8, 40), MM(Mf, M(0, 0.56, 0.34)), lin('#2a2068'));
  b.add(lathe([[0, 0], [0.42, 0], [0.42, 0.1], [0, 0.12]], 32), MM(D, M(0, 0, 0, 1, 1, 1, PI / 2)), lin('#5a4caa'));
  e.add(new T.TorusGeometry(0.4, 0.018, 6, 40), DM(0, 0, 0.1, 1, 1, 1), A(0.7), { on: 0.2 });
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3, c = C(a), d = S(a); e.add(BOX, DM(0.13 * c, 0.13 * d, 0.15, 0.2, 0.04, 0.035, a), A(0.6), { on: 0.2 }); }
  const bolts = [], ring = [], door = V(0, 0.56, 0.5, Mf), mv = new T.Matrix4(), pc = new T.Color(), SL = { gen: -30, on: 0.1 }, tor = (r, w) => new T.TorusGeometry(r, w, 6, 36);
  for (let i = 0; i < 12; i++) { const c = 0.31 * C(i * PI / 6), d = 0.31 * S(i * PI / 6); b.add(BOX, DM(c, d, 0.125, 0.035, 0.035, 0.03), lin('#8a7ad8')); bolts.push(V(c, d, 0.15, D)); }
  for (let i = 0; i <= 40; i++) ring.push(V(-0.56 * S(i / 20 * PI), 0.56 + 0.56 * C(i / 20 * PI), 0.37, Mf));
  // the coin (the mover)
  mb.add(new T.CylinderGeometry(1, 1, 0.18, 32), M(0, 0, 0, 1, 1, 1, PI / 2), G(0.3), SL); mb.add(tor(0.94, 0.07), null, G(0.95), SL); mb.add(tor(0.62, 0.035), M(0, 0, 0.1), G(0.75), SL);
  for (let a = 0; a < 6; a += PI / 4) mb.add(BOX, M(0.78 * C(a), 0.78 * S(a), 0.1, 0.16, 0.05, 0.03, 0, 0, a), G(0.85), SL);
  const la = lite ? 0.55 : 1, lines = [];
  for (const z of [LZ - 0.13, LZ + 0.13]) lines.push([-1, 0.06, z, X1, 0.06, z, violet, 0.5, 0.12]);
  e.add(pane, M(-0.03, 0.052, LZ, 2, 0.2, 1, -PI / 2), lin('#4d3898'), { on: 0.14 });
  // the coin by p: [x, y, z, size, roll]
  const at = (p) => {
    const back = p > 0.5, x = back ? X1 - (X1 - X0) * sm((p - 0.62) / 0.24) : X0 + (X1 - X0) * sm((p - 0.19) / 0.19);
    const g = back ? sm((p - 0.56) / 0.05) : sm((p - 0.12) / 0.07) * (1 - sm((p - 0.4) / 0.05)), m = back ? 1 - sm((p - 0.56) / 0.07) : sm((p - 0.36) / 0.06);
    return [x + (door.x - x) * m, 0.07 + RC * g + (door.y - 0.07 - RC) * m, LZ + 0.05 + (door.z - LZ - 0.05) * m, g || 0.001, -x / RC];
  };
  return { b, e, mb, lines, light: amber, lightK: (p) => 0.4 + 0.6 * sm((p - 0.15) / 0.7), poolR: 2.2, gap: 0.24, emisK: lite ? 0.9 : 2.8, selfK: lite ? 2 : 3,
    warm: A(0.2), warmF: 3, rim: PAL.rimViolet, rimDusk: PAL.rimBlue, lineC: PAL.strata.clone().multiplyScalar(0.5),
    moverAt(t, p) { const [x, y, z, g, r] = at(p); return mv.copy(M(x, y, z, RC * g, RC * g, RC * g, 0, 0, r)); },
    frame(t, p, still, o) {
      const s = 1 - sm((p - 0.13) / 0.08), h = 0.1 * s, [x, y, z, g] = at(p), q = p > 0.5, col = q ? cyan : amber;
      if (s > 0.01) for (const d of [-h, h, 0]) o.line(step.x - 0.16, step.y, step.z + d, step.x + 0.16, step.y, step.z + d, muted, d ? 0.8 : 0.5 * s);
      if (g > 0.01) o.glow(x, y, z + 0.1, RC * g * 1.3, col, (lite ? 0.2 : 0.45) * g, 1);
      for (const d of [-0.04, 0.04]) o[q ? 'wide' : 'line'](q ? x : X0, 0.07, LZ + d, q ? X1 : x, 0.07, LZ + d, col, la * (q ? sm((p - 0.58) / 0.05) : 1 - sm((p - 0.4) / 0.06)) * sm((p - 0.18) / 0.04));
      o.glow(porch.x, porch.y, porch.z, 0.4, pc.copy(amber).lerp(cyan, sm((p - 0.9) / 0.08)), (lite ? 0.8 : 1.8) * sm((p - 0.06) / 0.06), 1);
      const lk = sm((p - 0.43) / 0.04) - sm((p - 0.5) / 0.03) + sm((p - 0.88) / 0.05), f = sm((p - 0.45) / 0.1);
      if (lk > 0.01) for (const v of bolts) o.glow(v.x, v.y, v.z, 0.05, cyan, 1.1 * lk, 0.8);
      o.glow(door.x, door.y, door.z - 0.3, 0.9, amber, (lite ? 0.14 : 0.32) * f, 1);
      for (let i = 0; i < 40 * f; i++) { const a = ring[i], c = ring[i + 1]; o.line(a.x, a.y, a.z, c.x, c.y, c.z, amber, 0.95 * la); }
      const od = sm((p - 0.33) / 0.05) - sm((p - 0.43) / 0.05) + sm((p - 0.52) / 0.05) - sm((p - 0.63) / 0.05); let Q;
      if (od > 0) for (let i = 0; i < 25; i++) { const a = i * PI / 12, d = 0.42 + 0.42 * C(a), P = V(d * C(0.8 * od) - 0.42, 0.42 * S(a), 0.14 + d * S(0.8 * od), D); if (Q) o.wide(Q.x, Q.y, Q.z, P.x, P.y, P.z, col, od); Q = P; }
      if (still || p < 0.92) return;
      for (let i = 0; i < 4; i++) { const u = fract(t / 7 + i / 4), d = i % 2 ? u : 1 - u;
        o.glow(X0 + 0.15 + (X1 - X0 - 0.3) * d, 0.12, LZ + (i % 2 ? 0.07 : -0.07), 0.05, i % 2 ? cyan : amber, sm((p - 0.92) / 0.06) * S(PI * u), 0.8); }
    } };
}
