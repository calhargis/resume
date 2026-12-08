// BYU degree (OBJECTS 3.12): the caps fly. A large mortarboard over a lamp-lit campus quad with a clock tower; six caps fly up.
export const ID = 'cap', CARD = 'D5b';
export const PLACE = { at: { du: -2.2, dz: 7, h: 1.6994 }, scale: 1.65, tilt: 0.12, bob: 0.05, sway: 0.06, win: { D5b: [1.15, { du: -2.5, dz: -4, h: 0.15 }] } };
export const BBOX = [[-1.3, -0.61, -1.3, 1.3, 0.2, 1.3], [-1.66, 0.2, -1.5, 1.55, 1.77, 1.5]];
export function make({ THREE, Builder, M, BOX, island, lin, sm, PAL }, { lite }) {
  const T = THREE, b = new Builder(), e = new Builder(false), mb = new Builder(), { amber, violet } = PAL, Q = Math.PI / 4;
  island(b, { shape: 'square', R: 1.3, depth: 0.5, seed: 12, topCol: lin('#2c2468') });
  const X = (x, y, z, w, h, d, c, o) => b.add(BOX, M(x, y, z, w, h, d), c, o), st = lin('#433683'), roof = lin('#2a1f5e');
  // the small quad: a cross of paths and a ring path (lit), lamps, trees; the clock tower and a hall at the back
  const pane = new T.PlaneGeometry(1, 1), F = (x, z, w, d, c, o) => e.add(pane, M(x, 0.012, z, w, d, 1, -Math.PI / 2), c, o);
  const path = lin('#ffcf7a').multiplyScalar(0.55), E = 0.98;
  for (const s of [-1, 1]) { F(s * 0.5, 0.05, 0.75, 0.06, path, { on: 0.2 + 0.1 * (s + 1) }); F(0.05, s * 0.5, 0.06, 0.75, path, { on: 0.25 + 0.1 * (s + 1) }); }
  for (const s of [-1, 1]) { F(s * E, 0, 0.045, 1.95, path, { on: 0.35 }); F(0, s * E, 1.95, 0.045, path, { on: 0.4 }); }
  const lamps = [], post = new T.CylinderGeometry(0.012, 0.016, 1, 5);
  [[-E, E], [E, E], [-E, -E], [E, -E], [-E, 0.3], [E, 0.3], [0.3, E], [-0.3, E]].forEach(([x, z], k) => {
    b.add(post, M(x, 0.14, z, 1, 0.28, 1), lin('#5a4a9a')); lamps.push([x, 0.3, z, 0.08 + 0.06 * k]);
  });
  const cone = new T.ConeGeometry(0.1, 0.3, 8);
  [[-0.74, 0.74], [0.74, 0.74], [0.74, -0.25], [-0.28, 0.8], [0.28, 0.8]].forEach(([x, z]) => b.add(cone, M(x, 0.15, z), lin('#1a4a5a'), { gen: -20 }));
  X(-0.82, 0.66, -0.82, 0.34, 1.32, 0.34, st); b.add(new T.ConeGeometry(0.28, 0.34, 4), M(-0.82, 1.49, -0.82, 1, 1, 1, 0, Q), roof);
  e.add(new T.CircleGeometry(0.115, 20), M(-0.82, 1.14, -0.645), amber.clone().multiplyScalar(0.8), { on: 0.5 });
  X(0.45, 0.25, -0.9, 1.05, 0.5, 0.36, st); X(0.45, 0.52, -0.9, 1.11, 0.05, 0.42, roof); X(0, 0.15, 0.05, 1.0, 0.3, 1.0, st); X(0, 0.31, 0.05, 1.07, 0.04, 1.07, roof);
  for (let k = 0; k < 10; k++) e.add(pane, M(0.05 + (k % 5) * 0.2, 0.17 + 0.18 * (k > 4), -0.715, 0.08, 0.1), amber, { on: 0.4 + 0.03 * k });
  for (let k = 0; k < 8; k++) { const f = (k % 4) * 0.24 - 0.36, sd = k > 3 ? 1 : 0; e.add(pane, M(sd ? 0.506 : f, 0.15, sd ? f + 0.05 : 0.556, 0.1, 0.13, 1, 0, sd * Math.PI / 2), amber, { on: 0.3 + 0.03 * k }); }
  for (let k = 0; k < 3; k++) e.add(pane, M(-0.82, 0.35 + k * 0.25, -0.645, 0.08, 0.13), amber, { on: 0.42 + 0.04 * k });
  // the big mortarboard over the quad: skull, board (a diamond tilted toward the eye), button
  const BY = 0.8, RX = 0.32, brd = lin('#6656c8');
  b.add(new T.CylinderGeometry(0.5, 0.56, 0.4, 28, 1, true), M(0, BY - 0.25 * Math.cos(RX), -0.25 * Math.sin(RX), 1, 1, 1, RX), lin('#2a2068'));
  b.add(BOX, M(0, BY, 0, 1.9, 0.07, 1.9, RX, Q), brd);
  b.add(new T.CylinderGeometry(0.07, 0.07, 0.05, 12), M(0, BY + 0.06, 0, 1, 1, 1, RX), amber, { gen: -30, on: 0.55 });
  const lines = [], cs = Math.cos(RX), sn = Math.sin(RX), Pt = (x, z, y = 0.04) => [x, BY + y * cs - z * sn, z * cs + y * sn];
  const C4 = [[0, 1.343], [1.343, 0], [0, -1.343], [-1.343, 0]].map(([x, z]) => Pt(x, z));
  for (let k = 0; k < 4; k++) lines.push([...C4[k], ...C4[(k + 1) % 4], amber, 0.75, 0]);
  const tie = Pt(0.93, 0.38), btn = Pt(0, 0, 0.09);
  lines.push([...btn, ...tie, amber, 0.8, 0]);
  // six small caps (the mover): they rise from the quad and hang in the air
  const cap = lin('#a08ef0'), caps = [];
  for (let k = 0; k < 6; k++) {
    const a = k * 1.047 + 0.4, r = 1.25 + 0.12 * (k % 2), x = Math.cos(a) * r, z = Math.sin(a) * r * 0.85, y = 0.25 * Math.sin(k * 2.3), rx = 0.3 * Math.sin(k * 1.7), rz = 0.3 * Math.cos(k * 2.1);
    caps.push([x, y, z]); mb.add(BOX, M(x, y, z, 0.56, 0.03, 0.56, rx, Q + k, rz), cap); mb.add(new T.CylinderGeometry(0.11, 0.13, 0.1, 10), M(x, y - 0.06, z, 1, 1, 1, rx, 0, rz), lin('#2a2068'));
    mb.add(BOX, M(x, y + 0.025, z, 0.05, 0.03, 0.05, rx, 0, rz), amber, { gen: -30, on: 0.8 });
  }
  const P = new T.Vector3(), mv = (t, p) => { const k = sm((p - 0.62) / 0.34), s = k < 0.002 ? 1e-4 : 0.62 + 0.38 * k; return M(0, 0.12 + 1.3 * k, 0, s, s, s, 0, 0.9 * (1 - k)); };
  return { b, e, mb, lines, light: amber, lightK: (p) => 0.25 + 0.75 * sm(p / 0.7), gap: 0.1, poolR: 1.7, emisK: lite ? 1.0 : 1.6, selfK: 1.6,
    rim: PAL.rimViolet, rimDusk: PAL.rimRose, lineC: PAL.strata.clone().multiplyScalar(0.5), warm: amber.clone().multiplyScalar(0.12), warmF: 4,
    moverAt: mv,
    frame(t, p, still, o) {
      for (const l of lamps) { const k = sm((p - l[3]) / 0.06); if (k > 0.01) o.glow(l[0], l[1], l[2], 0.13, amber, (lite ? 0.7 : 1.15) * k); }
      const ek = sm((p - 0.55) / 0.15);
      if (ek > 0.01) { for (let k = 0; k < 4; k++) o.wide(...C4[k], ...C4[(k + 1) % 4], amber, (lite ? 0.12 : 0.2) * ek); o.glow(...btn, 1.3, amber, 0.3 * ek, 0.5); }
      const sw = still ? 0 : 0.07 * Math.sin(t * 1.3), end = [tie[0] + sw, tie[1] - 0.48, tie[2] + 0.05];
      const tk = 1; o.line(...tie, ...end, amber, 0.85 * tk);
      o.glow(...end, 0.11, amber, (lite ? 0.6 : 1.1) * tk, 0.9);
      const ck = sm((p - 0.62) / 0.34); if (ck < 0.01) return; const m = mv(t, p);
      for (const [x, y, z] of caps) { P.set(x, y - 0.08, z).applyMatrix4(m); o.line(x * 0.35, 0.35, z * 0.35, P.x, P.y, P.z, amber, 0.9 * ck * (1 - ck)); }
      o.glow(-0.82, 1.14, -0.63, 0.2, amber, (lite ? 0.3 : 0.5) * sm((p - 0.5) / 0.1), 0.9);
    } };
}
