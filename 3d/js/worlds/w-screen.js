// Conference (OBJECTS 3.13): the talk. A speaker at a lectern before a tall screen; three lit tiers of listeners face it.
// p: the speaker and the tiers light row by row (0.12..0.5), the bars of the chart rise cell by cell (0.5..0.96), the
// trend line and the speaker's pointer land on the last bar at the key. Clock: the bar tops breathe.
export const ID = 'screen', CARD = 'D5c';
export const PLACE = { at: { du: -9.5, dz: -2.5, h: 2.45 }, scale: 1.72, tilt: 0.16, bob: 0.04, sway: 0.06, win: { D5c: [1.0, { du: 0, dz: 0, h: 0 }] } };
export const BBOX = [[-1.89, -0.43, -1.89, 1.89, 0.52, 1.89], [-1.6, -0.86, -1.6, 1.6, -0.43, 1.6], [-1.5, 0.5, -1.25, 1.7, 2.0, -0.41]];
export function make({ THREE, Builder, M, BOX, island, extrude, slab, rodM, figure, lin, sm, PAL }, { lite }) {
  const T = THREE, b = new Builder(), e = new Builder(false), V = (x, y, z) => new T.Vector3(x, y, z), A = PAL.amber, C = PAL.cyan, P = PAL.pink;
  // the ground: a mound of the land's rock with strata, its rim falling away under the last tier
  island(b, { shape: (a) => 0.97 + 0.03 * Math.sin(3 * a + 1) + 0.02 * Math.sin(5 * a), R: 1.85, depth: 0.75, seed: 13, top: (r) => -0.2 * sm((r - 1.35) / 0.55), topCol: lin('#2c2a7c'), topLine: 1 });
  const SZ = -0.7, A0 = -1.2, A1 = 1.2, stepC = lin('#4a48c8').multiplyScalar(0.3), SL = { gen: -30 }, dark = lin('#1b1648'), L = [], ln = (a, c2, col, al, on) => L.push([...a, ...c2, col, al, on]);
  const arc = (r, k, n) => { const a = A0 + (A1 - A0) * k / n; return [Math.sin(a) * r, -Math.cos(a) * r]; };
  const sector = (r0, r1, n = 16) => { const p = []; for (let k = 0; k <= n; k++) p.push(arc(r1, k, n)); for (let k = n; k >= 0; k--) p.push(arc(r0, k, n)); return p; };
  const seats = [];
  for (const rr of [1.3, 1.82]) for (let k = 0; k < 24; k++) { const u = k * Math.PI / 12, v = u + Math.PI / 12; ln([Math.cos(u) * rr, 0.012, Math.sin(u) * rr], [Math.cos(v) * rr, 0.012, Math.sin(v) * rr], PAL.strata, 0.3); }   // the land's contours on the disc
  [[0.62, 1.02, 0.05, 4], [1.02, 1.42, 0.11, 5], [1.42, 1.82, 0.17, 6]].forEach(([r0, r1, h, n], i) => {
    b.add(extrude(sector(r0, r1), h), M(0, h / 2, SZ, 1, 1, 1, -Math.PI / 2), stepC, SL);
    for (let k = 0; k < 8; k++) { const p = arc(r1, k, 8), q = arc(r1, k + 1, 8); ln([p[0], h + 0.01, SZ - p[1]], [q[0], h + 0.01, SZ - q[1]], A, 0.4, 0.13 + 0.11 * i); }
    for (let k = 0; k < n; k++) { const a = (k - (n - 1) / 2) * (1.8 / n), r = (r0 + r1) / 2; seats.push([Math.sin(a) * r, h, SZ + Math.cos(a) * r, 0.15 + 0.11 * i + 0.1 * k / n]); }
  });
  for (const [x, y, z, on] of seats) figure(e, x, y, z, 0.27, A.clone().multiplyScalar(0.22), { on }, A.clone().multiplyScalar(0.45));
  b.add(BOX, M(0, 0.04, SZ - 0.1, 3.0, 0.08, 0.6), stepC, SL);
  const SP = [-1.2, 0.5, SZ + 0.14];
  b.add(BOX, M(SP[0], 0.28, SP[2] + 0.06, 0.26, 0.42, 0.2), dark);
  figure(e, ...SP, 0.5, A.clone().multiplyScalar(0.55), { on: 0.12 }, A.clone().multiplyScalar(0.8));
  const sx = 0.1, sy = 1.22, sz = -1.05, W = 3.0, H = 1.4, rod = new T.CylinderGeometry(1, 1, 1, 6);
  b.add(slab(W + 0.16, H + 0.16, 0.08, 0.05), M(sx, sy, sz - 0.02), dark);
  for (const s of [-1.15, 1.15]) b.add(rod, rodM(V(sx + s, sy - H / 2, sz - 0.05), V(sx + s, 0, sz - 0.05), 0.04), dark);
  const pane = new T.PlaneGeometry(1, 1), Z = sz + 0.025;
  e.add(pane, M(sx, sy, Z, W, H, 1), lin('#121a52'), { on: 0.08 });
  const bars = [0.36, 0.58, 0.82, 1.06], BC = [C, lin('#4f9dff'), lin('#a07bff'), P], base = sy - H / 2 + 0.14, tops = [];
  bars.forEach((h, i) => {
    const n = Math.round(h / 0.115), x = sx - 0.6 + i * 0.6, c = BC[i].clone().multiplyScalar(0.85);
    for (let j = 0; j < n; j++) e.add(pane, M(x, base + 0.058 + j * 0.115, Z + 0.005, 0.42, 0.09, 1), c, { on: 0.5 + 0.115 * (i + (j + 1) / n) - 0.005 });
    tops.push([x, base + n * 0.115, 0.5 + 0.115 * (i + 1), c]);
  });
  const tr = tops.map(([x, y]) => [x, y + 0.09, Z + 0.012]), PJ = [0, 0.2, 1.3];
  b.add(BOX, M(0, 0.1, 1.33, 0.22, 0.14, 0.22), dark);
  const xl = sx - W / 2, xr = sx + W / 2, yb = sy - H / 2, yt = sy + H / 2;
  ln([xl, yb, Z], [xr, yb, Z], C, 0.45, 0.1); ln([xl, yt, Z], [xr, yt, Z], C, 0.45, 0.1); ln([xl, yb, Z], [xl, yt, Z], C, 0.45, 0.1); ln([xr, yb, Z], [xr, yt, Z], C, 0.45, 0.1);
  ln([sx - 0.95, base, Z + 0.01], [sx + 1.4, base, Z + 0.01], PAL.text, 0.4, 0.45); ln([sx - 0.95, base, Z + 0.01], [sx - 0.95, yt - 0.12, Z + 0.01], PAL.text, 0.3, 0.45);
  return { b, e, lines: L, light: A, lightK: (p) => 0.35 + 0.65 * sm(p / 0.7), poolR: 2.3, gap: 0.12, emisK: lite ? 1.1 : 1.9, rimK: 0.4,
    rim: PAL.rimViolet, rimDusk: lin('#5b7cff'), lineC: PAL.strata.clone().multiplyScalar(0.5), warm: A.clone().multiplyScalar(0.1), warmF: 3,
    aura: [lin('#3d6bff'), lite ? 0.05 : 0.09, [2.1, 1.2, 1.0], 1.25], auraK: (p) => 0.3 + 0.7 * sm((p - 0.4) / 0.6),
    frame(t, p, still, o) {
      o.glow(...PJ, 0.1, C, 1.2 * sm((p - 0.06) / 0.08), 1.0);
      o.glow(SP[0], SP[1] + 0.3, SP[2] + 0.1, 0.3, A, 0.45 * sm((p - 0.1) / 0.1), 1.0);
      for (let k = 1; k < 4; k++) { const f = sm((p - 0.9 - 0.02 * k) / 0.03); if (f > 0.01) { const a = tr[k - 1], c = tr[k]; o.line(a[0], a[1], a[2], a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f, a[2], A, 0.9); } }
      for (const [x, y, z, on] of seats) { const k = sm((p - on) / 0.05); if (k > 0.01) o.glow(x, y + 0.19, z, 0.1, A, 0.35 * k, 1.0); }
      const bk = 0.07 * sm((p - 0.06) / 0.1);
      for (const s of [-1, 1]) o.wide(...PJ, sx + s, sy - 0.3, Z + 0.02, C, bk);
      const f = sm((p - 0.96) / 0.04), q = tr[3];
      if (f > 0.01) o.glow(q[0], q[1], q[2] + 0.02, 0.13, A, 1.2 * f, 1.0);
      tops.forEach(([x, y, on, c], i) => { const k = sm((p - on) / 0.06); if (k > 0.01) o.glow(x, y + 0.02, Z + 0.03, 0.16, c, k * (still ? 0.8 : 0.65 + 0.3 * Math.sin(t * 1.4 + i * 1.3)), 1.0); });
    } };
}
