// JobNimbus (OBJECTS 3.9, round D): the lens finds the bugs. A magnifying glass sweeps a field of code rows. Each bug it passes
// lights red (found), then turns cyan inside a ring (fixed). At the key it rests over the last one, which shows large in its glass.
export const ID = 'jobnimbus', CARD = 'D4b';
export const PLACE = { at: { du: 0.3, dz: -3, h: 4.8 }, scale: 1.1, tilt: 0.2, bob: 0.05, sway: 0.08, win: { D3: [1.75, { du: 3, dz: 9, h: -0.5 }] } };
export const BBOX = [[-1.6, -1.05, -1.6, 1.6, 0.16, 1.6], [-1.93, 0.15, -1.18, 1.88, 1.83, 1.7]];
export function make({ THREE, Builder, M, BOX, island, rodM, lin, sm, PAL }) {
  const T = THREE, b = new Builder(), e = new Builder(false), mb = new Builder(), { cyan, amber } = PAL, R = 1.55, V = (x, y, z) => new T.Vector3(x, y, z);
  island(b, { shape: 'disc', R, depth: 0.95, seed: 10, topCol: lin('#33297c') });
  const X0 = -0.9, X1 = 0.3, LY = 1.08, TL = -0.95;
  const sOf = (p) => sm((p - 0.12) / 0.8), pOf = (s) => 0.12 + 0.8 * (0.5 - Math.sin(Math.asin(1 - 2 * s) / 3));
  const sAt = (x) => Math.min(0.85, Math.max(0.1, (x - 0.3 - X0) / (X1 - X0)));
  // code rows, dim until the lens has passed
  const pane = new T.PlaneGeometry(1, 1), row = lin('#5a56b0'), rowC = lin('#3f8fb0');
  let sd = 3; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
  for (let r = 0; r < 8; r++) {
    const z = -1.05 + r * 0.3, half = Math.sqrt(R * R * 0.78 - z * z);
    let x = -half + 0.12 + 0.18 * Math.floor(rnd() * 3);
    while (x < half - 0.25) {
      const w = Math.min(half - 0.1 - x, 0.2 + rnd() * 0.55);
      e.add(pane, M(x + w / 2, 0.012, z, w, 0.07, 1, -Math.PI / 2), rnd() > 0.75 ? rowC : row, { on: pOf(sAt(x + w / 2)) });
      x += w + 0.09 + rnd() * 0.08;
    }
  }
  // a bug in the XY plane (head to +y), placed by G; legs and antennae are rods (big) or lines
  const lines = [], sph = new T.SphereGeometry(1, 12, 8), cyl = new T.CylinderGeometry(1, 1, 1, 6), dot = new T.CircleGeometry(1, 9), ink = lin('#150f30'), red = lin('#ff3b5c'), pale = lin('#a79cf2'), LEG = [];
  for (const s of [-1, 1]) {
    for (const [y, ky, fy] of [[0.14, 0.1, 0.32], [-0.1, 0.02, -0.02], [-0.34, -0.12, -0.36]]) LEG.push([s * 0.26, y, s * 0.47, y + ky], [s * 0.47, y + ky, s * 0.6, y + fy]);
    LEG.push([s * 0.07, 0.44, s * 0.24, 0.72]);
  }
  const bug = (G, big, o, o2) => {
    const at = (x, y, z, sx, sy, sz) => G.clone().multiply(M(x, y, z, sx, sy, sz)), g = { gen: o.gen ?? -10 };
    e.add(sph, at(0, -0.1, 0.05, 0.3, 0.43, 0.13), red, o);
    if (o2) e.add(sph, at(0, -0.1, 0.05, 0.31, 0.44, 0.14), cyan, o2);
    for (const x of big ? [-0.15, 0.15] : []) for (const y of [0.08, -0.3]) e.add(dot, at(x, y, 0.19, 0.07, 0.07, 1), ink, g);
    e.add(sph, at(0, 0.37, 0.04, 0.18, 0.13, 0.1), lin('#8d80f0'), g);
    e.add(BOX, at(0, -0.1, 0.19, 0.04, 0.74, 0.02), ink, g);
    for (const [x0, y0, x1, y1] of LEG) {
      const u = V(x0, y0, 0.03).applyMatrix4(G), v = V(x1, y1, 0.03).applyMatrix4(G);
      big ? e.add(cyl, rodM(u, v, 0.036), pale, g) : lines.push([u.x, u.y, u.z, v.x, v.y, v.z, pale, 0.9, 0]);
    }
  };
  // five bugs to find and fix; LAST is found at the key
  const LAST = [0.3, 0.32, 0.99], bugs = [[-0.85, 0.25], [-0.4, -0.55], [-0.3, 0.75], [0.85, -0.35], [1.02, 0.45]].map(([x, z]) => [x, z, sAt(x)]).concat([LAST]);
  bugs.forEach(([x, z, s], i) => bug(M(x, 0.02, z, 0.42, 0.42, 0.42, -Math.PI / 2, 0, i * 1.9 + 0.6), 0, { on: pOf(s - 0.08) }, s < 0.9 && { gen: pOf(s + 0.03) - 0.97, on: pOf(s + 0.03) }));
  // the lens (the mover): rim, glass with code lines, handle
  const rim = lin('#8475d6'), hd = -0.62, hx = Math.cos(hd), hy = Math.sin(hd), RR = 0.95, g0 = lin('#0d1240'), g1 = lin('#24348c');
  mb.add(new T.TorusGeometry(RR, 0.095, 10, 48), null, rim);
  mb.add(new T.TorusGeometry(RR - 0.09, 0.035, 5, 40), null, cyan, { gen: -30, on: 0.08 });
  mb.add(new T.CircleGeometry(RR - 0.1, 40), M(0, 0, -0.02), (x, y, z, c) => c.copy(g0).lerp(g1, sm((y - x) / 1.6 + 0.3)));
  for (const [y, w] of [[0.36, 0.8], [0.02, 1.2], [-0.34, 0.7]]) mb.add(pane, M(-0.08, y, 0, w, 0.1, 1), g1, { gen: -30 });
  const rod = (r0, r1, a, l, col, o) => mb.add(new T.CylinderGeometry(r1, r0, l, 12), M(hx * (a + l / 2), hy * (a + l / 2), 0, 1, 1, 1, 0, 0, hd + Math.PI / 2), col, o);
  rod(0.12, 0.12, RR + 0.05, 0.14, amber.clone().multiplyScalar(0.55), { gen: -30, on: 0.1 });
  rod(0.06, 0.075, RR + 0.17, 0.26, rim); rod(0.085, 0.1, RR + 0.43, 0.6, lin('#4a3c96')); rod(0.1, 0.1, RR + 0.66, 0.05, amber.clone().multiplyScalar(0.7), { gen: -30, on: 0.1 }); rod(0.1, 0.06, RR + 1.03, 0.07, rim);
  const lensM = (t, p, still) => {
    const s = sOf(p), rock = still ? 0 : 0.045 * Math.sin(t * 0.8) * (0.4 + 0.6 * s);
    return M(X0 + (X1 - X0) * s, LY + (still ? 0 : 0.03 * Math.sin(t * 1.1) * (p < 0.86)), 0.28 * Math.sin(s * 5.2 + 0.4), 1, 1, 1, TL, 0.2 - 0.65 * s, rock);
  };
  bug(lensM(0, 1, true).multiply(M(-0.02, -0.03, 0.02, 0.9, 0.9, 0.9, 0, 0, 0.5)), 1, { gen: -0.11, on: 0.86 });   // LAST, large in the glass
  const P = new T.Vector3(), Q = new T.Vector3();
  return { b, e, mb, lines, light: cyan, lightK: (p) => 0.3 + 0.7 * sm(p), gap: 0.12, poolR: 2.0, off: 0.14, emisK: 1.7, selfK: 1.7, genK: 1,
    rim: PAL.rimRose, rimDusk: PAL.rimBlue, lineC: PAL.strata.clone().multiplyScalar(0.5),
    moverAt: lensM,
    frame(t, p, still, o) {
      const s = sOf(p), m = lensM(t, p, still), big = sm((p - 0.86) / 0.08);
      for (const [x, z, sb] of bugs) {
        const f = sm((s - sb + 0.08) / 0.05), k = sm((s - sb - 0.03) / 0.05);
        if (f > 0.01 && k < 0.99) o.glow(x, 0.15, z, 0.3, red, 0.9 * f * (1 - k), 0.8);
        if (k < 0.01) continue;
        for (let j = 0; j < 12; j++) { const a = j * 0.5236, c = 0.3 * (2 - k); o.line(x + Math.cos(a) * c, 0.02, z + Math.sin(a) * c, x + Math.cos(a + 0.5236) * c, 0.02, z + Math.sin(a + 0.5236) * c, cyan, 0.5 * k); }
      }
      P.set(0, 0, 0.1).applyMatrix4(m);
      o.glow(P.x, P.y, P.z, 0.85, red, 0.3 * big, 0.5);
      for (const a of [-2.3, -0.9]) { P.set(Math.cos(a) * RR, Math.sin(a) * RR, 0).applyMatrix4(m); o.line(LAST[0], 0.1, LAST[1], P.x, P.y, P.z, red, 0.45 * big); }
      for (let k = 0; k < 3; k++) {
        const a0 = 1.75 + k * 0.22, a1 = a0 + 0.22, r = RR * 0.74;
        P.set(Math.cos(a0) * r, Math.sin(a0) * r, 0.02).applyMatrix4(m); Q.set(Math.cos(a1) * r, Math.sin(a1) * r, 0.02).applyMatrix4(m);
        o.wide(P.x, P.y, P.z, Q.x, Q.y, Q.z, cyan, 0.2);
      }
    } };
}
