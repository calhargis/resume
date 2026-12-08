// Kingsley (OBJECTS 3.5): the managed community. Eight gabled homes round a green and a path ring, the management office
// at the back. p: residents move in round the ring (a light walks from the office to each door, the home lights), the office last.
export const ID = 'kingsley', CARD = 'D4a';
export const PLACE = { at: { du: 2.2, dz: -7.5, h: 3.2 }, scale: 1.4, tilt: 0.2, bob: 0.05, sway: 0.08, win: { D4a: [1.2, { du: -5.8, dz: -3, h: -0.65 }] } };
export const BBOX = [[-2.02, -0.3, -2.02, 2.02, 0.4, 2.02], [-1.2, -0.9, -1.2, 1.2, -0.3, 1.2], [-1.9, 0.2, -1.9, 1.9, 0.95, 1.9], [-0.62, 0.3, -1.7, 0.62, 1.72, -1.0], [-1.63, -0.49, -1.54, 1.61, -0.3, 1.64]];
export function make({ THREE, Builder, M, BOX, island, extrude, lin, sm, fract, PAL }, { lite }) {
  const T = THREE, b = new Builder(), e = new Builder(false), R = 2.02, A = PAL.amber, PI = Math.PI;
  const green = lin('#1d4a5c'), path = lin('#4a3c8a'), grd = lin('#3a4590');
  const top = island(b, { shape: 'mound', R, depth: 0.8, H: 0.32, seed: 6, NS: 64, topLine: 0.4,
    topCol: (x, y, z, c) => { const r = Math.hypot(x, z); return c.copy(r < 0.82 ? green : r < 1.0 ? path : grd); } });
  const wall = lin('#372c78'), roof = lin('#251b58'), warm = lin('#FFC35C'), door = lin('#FFD98A'), cool = lin('#9ad8ff');
  const pane = new T.PlaneGeometry(1, 1), H = new T.Matrix4(), Q = new T.Matrix4();
  const homes = [], lines = [], RR = 1.52, NH = 8;
  // one gabled building; its door faces local +z; windows on every face (fn of face, returns [u, y, w, h, colour, on])
  const bld = (x, z, ry, w, d, h, on, n, big) => {
    const y = top(Math.hypot(x, z)) - 0.06; H.copy(M(x, y, z, 1, 1, 1, 0, ry));
    b.add(BOX, Q.multiplyMatrices(H, M(0, h / 2, 0, w, h, d)), wall);
    b.add(extrude([[-w / 2 - 0.04, 0], [w / 2 + 0.04, 0], [0, w * (big ? 0.34 : 0.5)]], d + 0.08), Q.multiplyMatrices(H, M(0, h, 0)), roof);
    const W = (u, v, s, ww, hh, c, o) => e.add(pane, Q.multiplyMatrices(H, s < 2 ? M(u, v, s ? d / 2 + 0.004 : -d / 2 - 0.004, ww, hh, 1, 0, s ? 0 : PI) : M(s === 2 ? w / 2 + 0.004 : -w / 2 - 0.004, v, u, ww, hh, 1, 0, s === 2 ? PI / 2 : -PI / 2)), c, o);
    const rows = Math.max(1, Math.round((h - 0.12) / 0.22)), cols = Math.max(2, Math.round(w / 0.2));
    for (let s = 0; s < 4; s++) for (let r = 0; r < rows; r++) for (let k = 0; k < (s < 2 ? cols : 1); k++) {
      const u = s < 2 ? ((k + 0.5) / cols - 0.5) * w * 0.8 : 0, sd = fract(Math.sin((n * 7 + s * 3 + r * 13 + k) * 91.7) * 437.5);
      if (s === 1 && r === 0 && Math.abs(u) < w * 0.25) continue;
      W(u, 0.15 + r * 0.22 + (s < 2 ? 0 : 0.02), s, s < 2 ? w * 0.8 / cols * 0.55 : d * 0.38, 0.1, sd > 0.9 ? cool : warm, { on: on + 0.02 * r + 0.01 * k, seed: sd });
    }
    W(0, big ? 0.15 : 0.1, 1, big ? 0.44 : 0.11, big ? 0.26 : 0.19, door, { on: on + (big ? 0.08 : 0.03) });
    return y;
  };
  // the office at the back, facing the eye over the green
  const oy = bld(0, -1.35, 0, 1.15, 0.62, 0.96, 0.8, 99, 1);
  e.add(pane, M(0, oy + 0.335, -1.35 + 0.315, 0.95, 0.03, 1), A, { on: 0.9 });
  const ring = [];
  for (let k = 0; k < NH; k++) {
    const th = PI + (k + 1) * 2 * PI / (NH + 1), s = k === 3 || k === 4 ? 0.72 : k === 2 || k === 5 ? 0.86 : 1;
    const x = Math.sin(th) * RR, z = Math.cos(th) * RR, on = 0.16 + 0.082 * k;
    const y = bld(x, z, th + PI, 0.58 * s, 0.48 * s, 0.44 * s, on, k, 0);
    if (k === 0 || k === 6) b.add(BOX, M(x * 1.06 + Math.cos(th) * 0.1, y + 0.6 * s, z * 1.06 - Math.sin(th) * 0.1, 0.06, 0.16, 0.06), roof);
    homes.push({ th, x, y, z, on, s, cx: x * 1.06 + Math.cos(th) * 0.1, cz: z * 1.06 - Math.sin(th) * 0.1 });
    const dx = Math.sin(th) * 0.91, dz = Math.cos(th) * 0.91;
    lines.push([dx, top(0.91) + 0.012, dz, x * 0.86, top(1.27) + 0.012, z * 0.86, A, 0.5, on - 0.02]);
  }
  // the lit path ring: 27 segments light round from the office, ahead of the homes
  const seg = new T.PlaneGeometry(1, 1), NR = 27;
  for (let k = 0; k < NR; k++) {
    const a = PI + (k + 0.5) * 2 * PI / NR, r = 0.91;
    e.add(seg, Q.multiplyMatrices(M(Math.sin(a) * r, top(r) + 0.008, Math.cos(a) * r, 1, 1, 1, 0, a), M(0, 0, 0, 0.2, 0.045, 1, -PI / 2)), A, { on: 0.12 + 0.68 * k / NR });
    ring.push([Math.sin(a) * r, top(r) + 0.03, Math.cos(a) * r]);
  }
  const cone = new T.ConeGeometry(0.11, 0.38, 7), dark = lin('#173a4c');
  [[0.35, 0.2], [-0.4, -0.1], [0.05, -0.45], [1.72, -0.55], [-1.75, -0.5], [1.12, 1.4], [-1.15, 1.38]].forEach(([x, z], k) =>
    b.add(cone, M(x, top(Math.hypot(x, z)) + 0.17, z, 1 + 0.2 * (k % 2), 1, 1), dark, { gen: -20 }));
  const P = [0, 0, 0];
  return { b, e, lines, light: A, lightK: (p) => 0.25 + 0.75 * sm(p), poolR: 1.9, gap: 0.12, emisK: lite ? 1.1 : 1.9,
    warm: A.clone().multiplyScalar(0.12), warmF: 6, rimK: 0.55, rim: PAL.rimRose, rimDusk: PAL.rimViolet,
    aura: [A, 0.07, [2.4, 0.9, 2.4], 0.45], auraK: (p) => sm((p - 0.2) / 0.8), lineC: PAL.strata.clone().multiplyScalar(0.55),
    frame(t, p, still, o) {
      for (const h of homes) {            // the resident walks from the office door round the ring to the home
        const f = (p - h.on + 0.09) / 0.09;
        if (f > 0 && f < 1) {
          const a = PI + f * (h.th - PI), a2 = a - 0.3 * Math.sign(h.th - PI) * Math.min(1, f * 4), r = 0.91, y = top(r) + 0.05;
          o.glow(Math.sin(a) * r, y, Math.cos(a) * r, 0.11, A, 1.3 * Math.sin(PI * f), 0.8); o.line(Math.sin(a2) * r, y, Math.cos(a2) * r, Math.sin(a) * r, y, Math.cos(a) * r, A, 0.7);
        }
        if (p > h.on && (h === homes[0] || h === homes[6])) {
          const k = sm((p - h.on) / 0.1) * (still ? 0.7 : 0.55 + 0.35 * Math.sin(t * 1.3 + h.th * 3));
          o.glow(h.cx, h.y + 0.72 * h.s, h.cz, 0.07, A, k, 0.7);
        }
      }
      o.glow(0, oy + 0.2, -1.35 + 0.42, 0.14, A, 1.2 * sm((p - 0.88) / 0.1), 0.9);
    } };
}
