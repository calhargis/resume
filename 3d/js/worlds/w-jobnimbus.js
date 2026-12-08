// JobNimbus (OBJECTS 3.9): the lens finds the bugs. A magnifying glass sweeps a field of code rows; each red bug it passes turns cyan.
export const ID = 'jobnimbus', CARD = 'D4b';
export const PLACE = { at: { du: 0.3, dz: -3, h: 4.8 }, scale: 1.1, tilt: 0.2, bob: 0.05, sway: 0.08, win: { D3: [1.55, { du: 2, dz: 9, h: -1 }] } };
export const BBOX = [[-1.6, -1.05, -1.6, 1.6, 0.1, 1.6], [-1.9, 0.2, -0.85, 1.82, 1.7, 1.7]];
export function make({ THREE, Builder, M, island, lin, sm, PAL }) {
  const T = THREE, b = new Builder(), e = new Builder(false), mb = new Builder(), { cyan, pink, amber } = PAL, R = 1.55;
  island(b, { shape: 'disc', R, depth: 0.95, seed: 10, topCol: lin('#33297c') });
  // the lens path over the field: x runs -1.05 .. 0.55 with s; z swings
  const X0 = -0.9, X1 = 0.3, LY = 1.08, TL = -0.95;
  const at = (s) => [X0 + (X1 - X0) * s, 0.28 * Math.sin(s * 5.2 + 0.4)];
  const sOf = (p) => sm((p - 0.12) / 0.8), pOf = (s) => 0.12 + 0.8 * (0.5 - Math.sin(Math.asin(1 - 2 * s) / 3));
  const sAt = (x) => Math.min(1, Math.max(0, (x - 0.3 - X0) / (X1 - X0)));
  // code rows: flat dashes, dim until the lens has passed
  const pane = new T.PlaneGeometry(1, 1), row = lin('#8c86ff'), rowC = lin('#64d8ff');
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
  // the bugs: dark bodies; their backs glow red, then cyan once the lens has passed
  const bugs = [], lines = [], body = new T.SphereGeometry(1, 10, 6), ink = lin('#1a1238');
  [[-0.7, 0.2], [-0.38, -0.32], [-0.1, 0.36], [0.14, -0.12], [0.42, 0.4], [0.66, -0.42], [0.92, 0.1]].forEach(([x, z], k) => {
    const s = Math.min(0.9, sAt(x) + 0.04), ry = k * 1.7;
    b.add(body, M(x, 0.06, z, 0.14, 0.08, 0.19, 0, ry), ink); b.add(body, M(x + Math.sin(ry) * 0.19, 0.05, z + Math.cos(ry) * 0.19, 0.075, 0.06, 0.075), ink);
    for (const sg of [-1, 1]) for (const f of [-0.08, 0, 0.08]) {
      const c = Math.cos(ry), sn = Math.sin(ry), lx = sg * 0.1, lz = f, ox = lx * c + lz * sn, oz = -lx * sn + lz * c;
      lines.push([x + ox * 0.8, 0.05, z + oz * 0.8, x + ox * 2.4, 0.01, z + oz * 2.4 + f * 0.5, PAL.muted, 0.55, 0]);
    }
    bugs.push([x, z, s]);
  });
  // the lens (the mover): rim, a cyan inner ring, collar, tapered handle, grip
  const rim = lin('#8475d6'), dark = lin('#2a1f5e'), hd = -0.62, hx = Math.cos(hd), hy = Math.sin(hd), RR = 0.95;
  mb.add(new T.TorusGeometry(RR, 0.095, 10, 48), null, rim);
  mb.add(new T.TorusGeometry(RR - 0.09, 0.035, 6, 48), null, cyan, { gen: -30, on: 0.08 });
  const rod = (r0, r1, a, l, col, o) => mb.add(new T.CylinderGeometry(r1, r0, l, 12), M(hx * (a + l / 2), hy * (a + l / 2), 0, 1, 1, 1, 0, 0, hd + Math.PI / 2), col, o);
  rod(0.12, 0.12, RR + 0.05, 0.14, amber.clone().multiplyScalar(0.55), { gen: -30, on: 0.1 });
  rod(0.06, 0.075, RR + 0.17, 0.26, rim); rod(0.085, 0.1, RR + 0.43, 0.6, lin('#4a3c96')); rod(0.1, 0.1, RR + 0.66, 0.05, amber.clone().multiplyScalar(0.7), { gen: -30, on: 0.1 }); rod(0.1, 0.06, RR + 1.03, 0.07, rim);
  const lensM = (t, p, still) => {
    const s = sOf(p), [x, z] = at(s), rock = still ? 0 : 0.045 * Math.sin(t * 0.8) * (0.4 + 0.6 * s);
    return M(x, LY + (still ? 0 : 0.03 * Math.sin(t * 1.1)), z, 1, 1, 1, TL, 0.2 - 0.65 * s, rock);
  };
  const red = lin('#ff3b5c'), P = new T.Vector3(), Q = new T.Vector3();
  return { b, e, mb, lines, light: cyan, lightK: (p) => 0.3 + 0.7 * sm(p), gap: 0.12, poolR: 2.0, off: 0.14, emisK: 1.7, selfK: 1.7,
    rim: PAL.rimRose, rimDusk: PAL.rimBlue, lineC: PAL.strata.clone().multiplyScalar(0.5),
    moverAt: lensM,
    frame(t, p, still, o) {
      const s = sOf(p), m = lensM(t, p, still);
      for (const [x, z, sb] of bugs) {
        const k = sm((s - sb) / 0.05);
        if (k < 0.99) o.glow(x, 0.2, z, 0.36, red, 1.3 * (1 - k), 0.8);
        if (k < 0.01) continue;
        o.glow(x, 0.2, z, 0.3, cyan, 0.85 * k, 0.8);
        for (let j = 0; j < 12; j++) { const a = j * 0.5236, c = 0.27 * (2 - k); o.line(x + Math.cos(a) * c, 0.02, z + Math.sin(a) * c, x + Math.cos(a + 0.5236) * c, 0.02, z + Math.sin(a + 0.5236) * c, cyan, 0.5 * k); }
      }
      P.set(0, 0, 0).applyMatrix4(m);
      o.glow(P.x, P.y, P.z, 0.85, cyan, 0.2 + 0.12 * sm(p), 0.5);
      const fx = P.x, fz = P.z - 0.12, fk = sm(p / 0.15);
      o.glow(fx, 0.03, fz, 0.3, PAL.text, 0.55 * fk, 0.5);
      for (let k = 0; k < 3; k++) {
        const a0 = 1.75 + k * 0.22, a1 = a0 + 0.22, r = RR * 0.74;
        P.set(Math.cos(a0) * r, Math.sin(a0) * r, 0.02).applyMatrix4(m); Q.set(Math.cos(a1) * r, Math.sin(a1) * r, 0.02).applyMatrix4(m);
        o.wide(P.x, P.y, P.z, Q.x, Q.y, Q.z, cyan, 0.2);
      }
    } };
}
