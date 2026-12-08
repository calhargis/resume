// More on GitHub (round D): one branch graph carries three small builds. The main line runs along the front of a dark rock;
// three branches leave it, each carries a build (game blocks wired to an LED, a watch with a brick game, a window with this
// site's sun) and merges back. p runs the work along the main line: fork, build, merge, three times; the last merge lands at the key.
export const ID = 'github', CARD = 'D7c';
export const PLACE = { at: { du: 1.69, dz: -1.6, h: 1.3771 }, scale: 0.99, tilt: 0.12, bob: 0.05, sway: 0.05, win: { D7c: [1.04, { du: 0.6, dz: 0, h: 0.36 }] } };
export const BBOX = [[-1.6, -0.85, -0.85, 1.75, 0.23, 0.88], [-1.55, 0.07, 0.1, 1.88, 0.7, 0.44], [-1.61, 0.57, -0.31, -0.38, 2, 0.36], [-0.4, 0.7, -0.4, 0.7, 2.08, 0.42], [0.6, 0.5, -0.2, 1.79, 1.45, 0.46]];
export function make({ THREE: T, Builder, M, BOX, island, slab, tube, lin, sm, clamp, PAL }, { lite }) {
  const b = new Builder(), e = new Builder(false), { cyan, amber, pink, muted, text } = PAL, vio = lin('#7a52ff'), R = 1.6, GK = 10, PI = Math.PI, Z = 0.3, Y = 0.22;
  const at = (P, ...a) => P.clone().multiply(M(...a)), dk = lin('#2c2466'), hi = lin('#5a4a9a'), up = (x, y) => y + 0.5, P3 = (m, x, y, z) => new T.Vector3(x, y, z).applyMatrix4(m);
  island(b, { shape: (a) => (1 + 0.05 * Math.sin(3 * a + 1) + 0.03 * Math.sin(5 * a)) / (Math.abs(Math.cos(a)) ** 3 + Math.abs(Math.sin(a) / 0.52) ** 3) ** 0.333, R, depth: 0.75, seed: 15, top: (r) => 0.16 * (1 - (r / R) ** 2), topCol: lin('#4a3c94'), topLine: 1 });
  // the graph: lanes are lit tubes, commits are rings; pa(x) = the p at which the work on the main line reaches x
  const lane = (q, c, on, r = 0.044) => e.add(tube(q.map(([x, y]) => new T.Vector3(x, y, Z)), r, r, q.length * 5, 5), null, c, { on });
  const node = (x, y, c, on, r = 0.14) => { e.add(new T.RingGeometry(r * 0.58, r, 20), M(x, y, Z + 0.075), c, { on }); b.add(new T.CircleGeometry(r * 0.7, 12), M(x, y, Z + 0.065), lin('#0a0620')); };
  const pa = (x) => 0.1 + (x + 1.76) / 4, wh = lin('#8f86c9');
  lane([[-1.5, Y], [1.76, Y]], wh, 0.08, 0.05);
  // fork x, lane from, lane to, merge x, lane y, colour
  for (const [f, a, c, m, y, col] of [[-1.36, -1.24, -0.54, -0.35, 0.54, cyan], [-0.7, -0.29, 0.58, 0.95, 0.9, pink], [0.6, 0.8, 1.5, 1.69, 0.54, amber]]) {
    lane([[f, Y], [a, y], [(a + c) / 2, y], [c, y]], col, pa(f)); lane([[c, y], [m, Y]], col, pa(m) - 0.04);
    node(f, Y, wh, pa(f)); node(a + 0.17, y, col, pa(f) + 0.03, 0.12); if (f > -1) node(c - 0.17, y, col, pa(m) - 0.06, 0.12); node(m, Y, m > 1.5 ? amber : wh, pa(m), m > 1.5 ? 0.18 : 0.14);
  }
  // 1. the block build: big blocks stack up one by one, askew; the last one hovers over its place
  const A = M(-1.12, 0.57, Z - 0.3, 0.95, 0.95, 0.95), v = 0.46, d = v / 2 + 0.005;
  [[-0.25, 0.23, 0.04, 0.1, vio], [0.25, 0.23, 0, -0.15, cyan], [0, 0.7, 0, 0.35, vio], [0.04, 1.24, 0, 0.8, cyan]].forEach(([x, y, z, ry, c], i) => {
    const g = 1.2 + i * 0.7, C = at(A, x, y, z, 1, 1, 1, 0, ry), o = { on: (g + 1) / GK, gen: g }, k = c.clone().multiplyScalar(0.5);
    b.add(BOX, at(C, 0, 0, 0, v, v, v), lin('#343a94'), { gen: g, along: up });
    for (const sx of [-1, 1]) e.add(BOX, at(C, sx * d, 0, 0, 0.02, 0.32, 0.32), k, o);
    e.add(BOX, at(C, 0, 0, d, 0.32, 0.32, 0.02), k, o); e.add(BOX, at(C, 0, d, 0, 0.32, 0.02, 0.32), c.clone().multiplyScalar(0.72), o);
  });
  // the hardware it drives: a chip with an LED at the end of the lane, and the wire to it
  b.add(BOX, at(A, 0.6, 0.06, 0.2, 0.28, 0.1, 0.28), lin('#1d4a6a'));
  e.add(new T.SphereGeometry(0.08, 10, 8), at(A, 0.6, 0.17, 0.22), cyan, { on: 0.41 });
  e.add(tube([[0.2, 0.85, 0.26], [0.48, 0.98, 0.3], [0.66, 0.7, 0.28], [0.6, 0.2, 0.22]].map((q) => new T.Vector3(...q)), 0.022, 0.022, 14), A, cyan, { gen: 2.45, on: 0.39 });
  const led = P3(A, 0.6, 0.19, 0.24);
  // 2. the watch on its strap, leaning back; a brick game on its face
  const W = M(0.15, 1.6, Z - 0.16, 1, 1, 1, -0.3);
  b.add(slab(0.44, 1.2, 0.06, 0.14), at(W, 0, -0.1, -0.07), dk);
  b.add(new T.CylinderGeometry(0.47, 0.47, 0.14, 28), at(W, 0, 0, 0, 1, 1, 1, PI / 2), hi); b.add(BOX, at(W, 0.5, 0.1, 0, 0.08, 0.13, 0.1), hi);
  e.add(new T.CircleGeometry(0.39, 28), at(W, 0, 0, 0.075), lin('#16286a'), { on: 0.5 });
  // a 4 x 5 well of bricks: the rows at the bottom are full, one brick falls
  for (let k = 0; k < 20; k++) { const c = k % 4, r = k >> 2, f = '1111110110010000'[k] === '1'; if (f || k === 18) e.add(BOX, at(W, -0.195 + c * 0.13, -0.21 + r * 0.105, 0.08, 0.11, 0.085, 0.01), k === 18 ? text : (c + r) % 3 ? vio : pink, { on: 0.54 + r * 0.03 }); }
  // 3. the window with this site: a bar, contour lines, the sun
  const S = M(1.2, 1.0, Z - 0.1, 1, 1, 1, -0.22, -0.2);
  b.add(slab(1.18, 0.84, 0.06, 0.07), S, dk);
  e.add(BOX, at(S, 0, 0, 0.035, 1.08, 0.74, 0.01), lin('#22185c'), { on: 0.74 }); e.add(BOX, at(S, 0, 0.33, 0.042, 1.08, 0.07, 0.01), muted.clone().multiplyScalar(0.35), { on: 0.76 });
  for (let k = 0; k < 3; k++) e.add(BOX, at(S, -0.05 + 0.09 * k, -0.13 - 0.09 * k, 0.042, 0.88 - 0.18 * k, 0.02, 0.01), lin('#8a6be0'), { on: 0.8 + 0.04 * k });
  e.add(new T.CircleGeometry(0.2, 24, 0, PI), at(S, 0.16, -0.06, 0.045), amber, { on: 0.93 });
  const sun = P3(S, 0.16, 0.03, 0.08);
  return { b, e, lines: [], light: amber, lightK: (p) => 0.35 + 0.65 * sm(p), gap: 0.1, genK: GK, off: 0.1, emisK: lite ? 1 : 1.9, rimK: 0.6, poolR: 1.9, warm: lin('#5a4a2a'), warmF: 3,
    rim: PAL.rimViolet, rimDusk: PAL.rimViolet, lineC: PAL.strata.clone().multiplyScalar(0.5),
    aura: [lin('#7a8bff'), lite ? 0.04 : 0.07, [1.8, 1.1, 0.9], 0.9], auraK: (p) => sm(p),
    frame(t, p, still, o) {
      const L = lite ? 0.35 : 1, x1 = Math.max(-1.5, -1.76 + 4 * clamp(p - 0.1, 0, 0.86));
      // the work runs along the main line with p; at the key a small pulse runs it again on the clock
      if (p < 0.96 || !still) o.glow(p < 0.96 ? x1 : -1.5 + 3.19 * ((t / 6) % 1), Y, Z + 0.08, p < 0.96 ? 0.2 : 0.13, text, L * 1.2);
      o.glow(1.69, Y, Z + 0.05, 0.6, amber, L * sm((p - 0.96) / 0.04));   // the last merge
      o.glow(led.x, led.y, led.z, 0.34, cyan, L * sm((p - 0.41) / 0.04));
      const q = P3(W, 0.065, 0.21 - (still ? 0 : 0.105 * (Math.floor(t / 1.2) % 3)), 0.09);   // the falling brick
      o.glow(q.x, q.y, q.z, 0.14, text, L * 1.1 * sm((p - 0.62) / 0.05));
      o.glow(sun.x, sun.y, sun.z, 0.8, amber, L * 0.9 * sm((p - 0.93) / 0.06));
    } };
}
