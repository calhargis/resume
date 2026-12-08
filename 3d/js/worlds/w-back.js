// Backend (OBJECTS 3.3): the gear between the braces. Two tall curly braces carved from the island's rock stand as arches,
// a large porcelain gear between them. p sends mixed request sparks in through the left brace; the gear turns one tooth
// per 0.1 of p and its teeth light round; the sparks leave through the right brace as one sorted line (small to large)
// and drop toward the light pool. Clock: the gear keeps a very slow turn.
export const ID = 'back', CARD = 'D2b';
export const PLACE = { at: { du: 0.8, dz: -1.5, h: 1.9 }, scale: 1.15, tilt: 0.14, bob: 0.05, sway: 0.05, win: { D2b: [0.9, { du: 0.8, dz: 5.5, h: 0.2 }] } };
export const BBOX = [[-2.05, -1.05, -2.05, 2.05, 0.3, 2.05], [-2.0, 0, -0.45, 2.0, 2.85, 0.45]];
export function make({ THREE, Builder, M, BOX, island, tube, gear, lathe, lin, sm, clamp, alongPoly, PAL }, { lite }) {
  const b = new Builder(), mb = new Builder(), V = (x, y, z) => new THREE.Vector3(x, y, z), C = PAL.cyan, A = PAL.amber, P = PAL.pink;
  island(b, { R: 2.05, depth: 0.95, seed: 4, topCol: lin('#2b2266') });
  const rock = (x, y) => lin('#6a4cb8').lerp(lin('#1c1048'), clamp(1 - y / 2.8, 0, 1) * 0.6), GY = 1.5, GR = 1.0, lines = [];
  for (const s of [-1, 1]) {
    const xb = s * 1.52, half = [V(xb - s * 0.4, 2.84, 0), V(xb - s * 0.1, 2.66, 0), V(xb - s * 0.02, 2.2, 0), V(xb + s * 0.04, 1.8, 0), V(xb + s * 0.32, 1.55, 0)];
    for (const u of [0, 1]) {
      const pts = half.map((v) => (u ? V(v.x, 2 * 1.55 - v.y, 0) : v));
      if (u) pts[0].y = 0.06;
      b.add(tube(pts, 0.08, 0.17, 16, 8), null, rock);
      const cv = new THREE.CatmullRomCurve3(pts).getPoints(10);
      for (let k = 0; k < 10; k++) lines.push([cv[k].x, cv[k].y, 0.16, cv[k + 1].x, cv[k + 1].y, 0.16, C, 0.55, s < 0 ? 0.12 + 0.02 * k : 0.62 + 0.02 * k]);
    }
    b.add(new THREE.SphereGeometry(0.2, 10, 6), M(xb - s * 0.4, 0.02, 0, 1.2, 0.5, 1), lin('#2a1a60'), { line: 1 });
  }
  b.add(lathe([[0.5, 0], [0.42, 0.14], [0.16, 0.24], [0.13, GY]], 20), M(0, 0, -0.3), lin('#3a2c7c'));
  // the gear (the mover): ring, spokes, hub; each tooth tip self-lit cyan as the gear turns, the hub amber last
  for (const s of [-1, 1]) lines.push([s * 1.12, 0.012, 0.05, s * 0.5, 0.012, -0.2, C, 0.6, s < 0 ? 0.15 : 0.66]);
  const N = 12, por = lin('#a494f0'), g = gear(N, GR, 0.26, 0.2), Q = g.attributes.position, NN = g.attributes.normal;
  for (let i = 0; i < Q.count; i += 3) {             // the gear's caps: one winding and a flat normal (some came out flipped: holes)
    const z = Q.getZ(i); if (Math.abs(Q.getZ(i + 1) - z) + Math.abs(Q.getZ(i + 2) - z) > 1e-5) continue;
    const ax = Q.getX(i + 1) - Q.getX(i), ay = Q.getY(i + 1) - Q.getY(i), bx = Q.getX(i + 2) - Q.getX(i), by = Q.getY(i + 2) - Q.getY(i);
    if ((ax * by - ay * bx) * z < 0) { const x = Q.getX(i + 1), y = Q.getY(i + 1); Q.setXYZ(i + 1, Q.getX(i + 2), Q.getY(i + 2), z); Q.setXYZ(i + 2, x, y, z); }
    for (let k = 0; k < 3; k++) NN.setXYZ(i + k, 0, 0, Math.sign(z));
  }
  mb.add(g, null, por, { gen: -20 });
  mb.add(new THREE.CylinderGeometry(0.28, 0.28, 0.34, 18), M(0, 0, 0, 1, 1, 1, Math.PI / 2), lin('#3c2f82'), { gen: -20 });
  mb.add(new THREE.CylinderGeometry(0.13, 0.13, 0.36, 18), M(0, 0, 0, 1, 1, 1, Math.PI / 2), A.clone().multiplyScalar(0.8), { gen: -30, on: 0.9 });
  for (let k = 0; k < N; k++) {
    const a = ((k * 4 + 0.5) / (N * 4)) * 2 * Math.PI, w = (2 * Math.PI * GR) / (N * 4);
    mb.add(BOX, M(Math.cos(a) * (GR + 0.005), Math.sin(a) * (GR + 0.005), 0, 0.04, w * 1.25, 0.28, 0, 0, a), C.clone().multiplyScalar(0.7), { gen: -30, on: 0.14 + 0.06 * ((N - k + 6) % N) });
    mb.add(BOX, M(Math.cos(a) * GR * 0.9, Math.sin(a) * GR * 0.9, 0.136, GR * 0.2, w * 0.9, 0.01, 0, 0, a), C.clone().multiplyScalar(0.3), { gen: -30, on: 0.14 + 0.06 * ((N - k + 6) % N) });
  }
  for (let k = 0; k < 24; k++) { const a = -(k / 24) * 2 * Math.PI + Math.PI / 2; mb.add(BOX, M(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.136, 0.12, 0.14, 0.01, 0, 0, a), C.clone().multiplyScalar(0.55), { gen: -30, on: 0.12 + 0.031 * k }); }
  const IN = [[-2.45, 2.3, 0.5], [-2.0, 1.75, 0.3], [-1.45, 1.55, 0.15], [-0.85, GY, 0.1]], OUT = [[0.85, GY, 0.1], [1.45, 1.55, 0.15], [2.05, 1.55, 0.3], [2.3, 0.9, 0.45], [2.25, -0.2, 0.55]];
  const MIX = [P, A, C, lin('#b48cff')], q = [0, 0, 0], m = new THREE.Matrix4();
  return { b, mb, lines, light: C, lightK: (p) => 0.2 + 0.8 * sm((p - 0.3) / 0.7), poolR: 1.6, gap: 0.16, selfK: lite ? 1.2 : 1.7,
    warm: C.clone().multiplyScalar(0.12), warmF: 2.5, rim: PAL.rimViolet, rimDusk: lin('#7ad8ff'), rimK: 0.55, aura: [lin('#40c8ff'), lite ? 0.05 : 0.075, [1.25, 1.25, 0.5], 1.5], auraK: (p) => sm((p - 0.15) / 0.85), lineC: PAL.strata.clone().multiplyScalar(0.55),
    moverAt: (t, p, still) => m.copy(M(0, GY, 0.02, 1, 1, 1, 0, 0, -(p * 10 * 2 * Math.PI) / N - (still ? 0 : t * 0.05))),
    frame(t, p, still, o) {
      for (let i = 0; i < 10; i++) {
        const f = p * 1.7 - 0.12 - i * 0.075; if (f <= 0 || f >= 1) continue;
        alongPoly(IN, f, q); const j = Math.sin(i * 7.3) * 0.18 * (1 - f);
        o.glow(q[0], q[1] + j, q[2], 0.1 + 0.07 * Math.abs(Math.sin(i * 3.1)), MIX[i % 4], 1.3 * sm(f / 0.1) * sm((1 - f) / 0.12), 0.9);
      }
      const g = sm((p - 0.35) / 0.65);
      for (let i = 0; i < 8 && g > 0.01; i++) {
        alongPoly(OUT, g * (0.78 - i * 0.085), q);
        o.glow(q[0], q[1], q[2], 0.08 + 0.014 * (7 - i), C, 1.3 * sm(g * 6 - i * 0.4), 0.9);
      }
      o.glow(-1.2, 1.55, 0.15, 0.16, A, 0.9 * sm((p - 0.1) / 0.1), 0.9); o.glow(1.2, 1.55, 0.15, 0.16, C, 1.1 * sm((p - 0.45) / 0.1), 0.9);
      o.glow(0, GY, 0.25, 0.22, A, 1.2 * sm((p - 0.88) / 0.1), 1.0);
    } };
}
