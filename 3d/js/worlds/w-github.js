// More on GitHub (round C): a handful of small builds on a bench of rock, on one line of commits. Game blocks wired to a
// board with an LED (the plugin that drives hardware), a watch with a brick game, a window with this site's sun. p builds each in turn.
export const ID = 'github', CARD = 'D7c';
export const PLACE = { at: { du: 1.82, dz: -1.6, h: 1.45 }, scale: 1.04, tilt: 0.12, bob: 0.05, sway: 0.05, win: { D7c: [1.04, { du: 0.55, dz: 0, h: 0.36 }] } };
export const BBOX = [[-1.6, -0.85, -0.85, 1.71, 0.23, 0.88], [-1.53, 0.2, -0.5, 1.68, 1.3, 0.7], [-1.4, 1.3, -0.6, 0.5, 1.66, 0.4]];
export function make({ THREE: T, Builder, M, BOX, island, slab, tube, lin, sm, clamp, PAL }, { lite }) {
  const b = new Builder(), e = new Builder(false), { cyan, amber, muted, text } = PAL, vio = lin('#7a52ff'), R = 1.6, GK = 10, PI = Math.PI;
  const at = (P, ...a) => P.clone().multiply(M(...a)), dk = lin('#2c2466'), hi = lin('#5a4a9a'), up = (x, y) => y + 0.5, P3 = (m, x, y, z) => new T.Vector3(x, y, z).applyMatrix4(m);
  const top = island(b, { shape: (a) => (1 + 0.05 * Math.sin(3 * a + 1) + 0.03 * Math.sin(5 * a)) / (Math.abs(Math.cos(a)) ** 3 + Math.abs(Math.sin(a) / 0.52) ** 3) ** 0.333, R, depth: 0.75, seed: 15, top: (r) => 0.16 * (1 - (r / R) ** 2), topCol: lin('#4a3c94'), topLine: 1 }), ty = (x, z) => top(Math.hypot(x, z));
  // 1. the block build: big blocks stack up one by one, askew; the last one hovers over its place
  const bx = -1.0, v = 0.46, d = v / 2 + 0.005;
  [[-0.25, 0.39, 0.12, 0.1, vio], [0.25, 0.39, 0.05, -0.15, amber], [0, 0.86, 0.08, 0.35, vio], [0.04, 1.4, 0.08, 0.8, amber]].forEach(([x, y, z, ry, c], i) => {
    const g = 1.2 + i * 0.7, C = M(bx + x, y, z, 1, 1, 1, 0, ry), o = { on: (g + 1) / GK, gen: g }, k = c.clone().multiplyScalar(0.5);
    b.add(BOX, at(C, 0, 0, 0, v, v, v), lin('#343a94'), { gen: g, along: up });
    for (const sx of [-1, 1]) e.add(BOX, at(C, sx * d, 0, 0, 0.02, 0.32, 0.32), k, o);
    e.add(BOX, at(C, 0, 0, d, 0.32, 0.32, 0.02), k, o); e.add(BOX, at(C, 0, d, 0, 0.32, 0.02, 0.32), c.clone().multiplyScalar(0.72), o);
  });
  // the board it drives: a chip and an LED
  b.add(BOX, M(-0.42, 0.17, 0.46, 0.56, 0.05, 0.36, 0, 0.2), lin('#1d4a6a')); b.add(BOX, M(-0.5, 0.21, 0.44, 0.2, 0.05, 0.2, 0, 0.2), lin('#14122e'));
  e.add(new T.SphereGeometry(0.08, 10, 8), M(-0.27, 0.25, 0.5), cyan, { on: 0.44 });
  // the wire from the blocks to the LED: it comes with the third block and lights when the stack is done
  e.add(tube([[-0.8, 0.9, 0.3], [-0.5, 1.02, 0.5], [-0.24, 0.7, 0.56], [-0.27, 0.3, 0.5]].map((q) => new T.Vector3(...q)), 0.028, 0.028, 14), null, cyan, { gen: 2.45, on: 0.42 });
  // 2. the watch on its strap, leaning back; a brick game on its face
  const W = M(0.04, 0.96, -0.15, 1, 1, 1, -0.3);
  b.add(slab(0.44, 1.5, 0.06, 0.14), at(W, 0, -0.12, -0.07), dk);
  b.add(new T.CylinderGeometry(0.47, 0.47, 0.14, 28), at(W, 0, 0, 0, 1, 1, 1, PI / 2), hi); b.add(BOX, at(W, 0.5, 0.1, 0, 0.08, 0.13, 0.1), hi);
  e.add(new T.CircleGeometry(0.39, 28), at(W, 0, 0, 0.075), lin('#16286a'), { on: 0.5 });
  // a 4 x 5 well of bricks: the rows at the bottom are full, one brick falls
  for (let k = 0; k < 20; k++) { const c = k % 4, r = k >> 2, f = '1111110110010000'[k] === '1'; if (f || k === 18) e.add(BOX, at(W, -0.195 + c * 0.13, -0.21 + r * 0.105, 0.08, 0.11, 0.085, 0.01), k === 18 ? text : (c + r) % 3 ? vio : amber, { on: 0.54 + r * 0.03 }); }
  // 3. the window with this site: a bar, contour lines, the sun
  const S = M(1.04, 0.78, -0.05, 1, 1, 1, -0.22, -0.2);
  b.add(slab(1.18, 0.84, 0.06, 0.07), S, dk); b.add(BOX, M(1.06, 0.25, -0.2, 0.14, 0.4, 0.06, 0.3), dk);
  e.add(BOX, at(S, 0, 0, 0.035, 1.08, 0.74, 0.01), lin('#22185c'), { on: 0.74 }); e.add(BOX, at(S, 0, 0.33, 0.042, 1.08, 0.07, 0.01), muted.clone().multiplyScalar(0.35), { on: 0.76 });
  for (let k = 0; k < 3; k++) e.add(BOX, at(S, -0.05 + 0.09 * k, -0.13 - 0.09 * k, 0.042, 0.88 - 0.18 * k, 0.02, 0.01), lin('#8a6be0'), { on: 0.8 + 0.04 * k });
  e.add(new T.CircleGeometry(0.2, 24, 0, PI), at(S, 0.16, -0.06, 0.045), amber, { on: 0.93 });
  const sun = P3(S, 0.16, 0.03, 0.08), lines = [], ZL = 0.7, DOT = [[-1.0, 0.1], [0.04, 0.48], [1.04, 0.72]];
  return { b, e, lines, light: amber, lightK: (p) => 0.35 + 0.65 * sm(p), gap: 0.1, genK: GK, off: 0.1, emisK: lite ? 0.7 : 1.9, rimK: 0.6, poolR: 1.9, warm: lin('#5a4a2a'), warmF: 3,
    rim: PAL.rimViolet, rimDusk: PAL.rimViolet, lineC: PAL.strata.clone().multiplyScalar(0.5),
    aura: [lin('#7a8bff'), lite ? 0.04 : 0.07, [1.8, 0.9, 0.9], 0.7], auraK: (p) => sm(p),
    frame(t, p, still, o) {
      const L = lite ? 0.35 : 1, x1 = -1.45 + 2.9 * clamp(p / 0.8, 0, 1);
      // the line of commits along the front of the bench; a commit under each build
      for (let i = 0; i < 10; i++) { const a = -1.45 + 0.29 * i, c = Math.min(x1, a + 0.29); if (c > a) { o.line(a, ty(a, ZL) + 0.02, ZL, c, ty(c, ZL) + 0.02, ZL, cyan, 0.9); o.wide(a, ty(a, ZL) + 0.02, ZL, c, ty(c, ZL) + 0.02, ZL, cyan, lite ? 0.12 : 0.3); } }
      for (const [x, on] of DOT) o.glow(x, ty(x, ZL) + 0.04, ZL, 0.3, amber, L * 1.1 * sm((p - on) / 0.05));
      if (p < 0.8) o.glow(x1, ty(x1, ZL) + 0.04, ZL, 0.16, text, L * 1.2);
      o.glow(-0.27, 0.27, 0.5, 0.34, cyan, L * sm((p - 0.44) / 0.05) * (still ? 1 : 0.75 + 0.25 * Math.sin(t * 1.6)));
      const q = P3(W, 0.065, 0.21 - (still ? 0 : 0.105 * (Math.floor(t / 1.2) % 3)), 0.09);   // the falling brick
      o.glow(q.x, q.y, q.z, 0.14, text, L * 1.1 * sm((p - 0.62) / 0.05));
      o.glow(sun.x, sun.y, sun.z, 0.8, amber, L * 0.9 * sm((p - 0.93) / 0.06));
      o.glow(bx, 0.8, 0.2, 1.1, vio, L * 0.28 * sm((p - 0.15) / 0.3)); o.glow(0.04, 0.96, 0, 1.0, PAL.rimBlue, L * 0.4 * sm((p - 0.5) / 0.1));
    } };
}
