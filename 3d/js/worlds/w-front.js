// Frontend (OBJECTS 3.2): the page assembles. A browser window stands like a building front on a two-step terrace, a code
// panel on its left and a phone on its right. p types the code (0.1 to 0.3), then drops the page's layout tiles in from the
// top (header, hero, three cards, list), each landing with a flash; last the phone's narrow screen fills with the same
// layout. Clock: a cursor blinks in the search bar.
export const ID = 'front', CARD = 'D2a';
export const PLACE = { at: { du: 6, dz: -10, h: 4.6 }, scale: 1.55, tilt: 0.16, bob: 0.05, sway: 0.06, win: { D2b: [1.0, { du: -5.5, dz: 1.5, h: -1.7 }] } };
export const BBOX = [[-2.1, -1.25, -2.1, 2.1, 0.56, 2.1], [-1.78, 0.3, -0.65, 1.78, 2.87, -0.45], [-1.95, 0.0, 0.3, 1.75, 1.7, 1.03]];
export function make({ THREE, Builder, M, BOX, island, slab, lin, sm, PAL }, { lite }) {
  const b = new Builder(), e = new Builder(false), Z = -0.55, DY = 0.25, F = Z + 0.072, P = PAL.pink, C = PAL.cyan, A = PAL.amber, V = lin('#b48cff'), W = PAL.text;
  island(b, { shape: 'terrace', R: 2.1, depth: 1.15, H: 0.18, seed: 3, topCol: lin('#2a2264') });
  const dark = lin('#2a2160'), frame = lin('#3d3184'), glass = lin('#120c30');
  b.add(BOX, M(0, 0.15 + DY / 2, Z, 3.6, 0.3 + DY, 0.42), dark);
  e.add(BOX, M(0, 0.27 + DY, Z + 0.212, 3.5, 0.025, 0.004), P.clone().multiplyScalar(0.9), { on: 0.32 });
  b.add(slab(3.56, 2.32, 0.14, 0.1), M(0, 1.46 + DY, Z), frame);
  b.add(BOX, M(0, 1.37 + DY, F - 0.004, 3.3, 1.86, 0.01), glass, { gen: -20 });
  const tiles = [], X = (x0, y0, x1, y1, c, k, on) => e.add(BOX, M((x0 + x1) / 2, (y0 + y1) / 2 + DY, F, x1 - x0, y1 - y0, 0.004), c.clone().multiplyScalar(k), { on }),
    T = (x0, y0, x1, y1, c, on, k) => { X(x0, y0, x1, y1, c, k, on); tiles.push([x0, y0 + DY, x1, y1 + DY, c, on]); };
  [P, A, C].forEach((c, k) => X(-1.62 + 0.12 * k, 2.43, -1.56 + 0.12 * k, 2.49, c, 0.7, 0.06));
  X(-0.9, 2.41, 1.0, 2.51, V, 0.22, 0.08);
  T(-1.6, 2.09, 1.6, 2.23, A, 0.32, 0.12); X(-1.52, 2.12, -1.4, 2.2, A, 0.85, 0.33);
  for (let k = 0; k < 4; k++) X(0.55 + 0.27 * k, 2.15, 0.73 + 0.27 * k, 2.17, W, 0.35, 0.34);
  T(-1.6, 1.5, 0.3, 2.0, P.clone().lerp(V, 0.45), 0.4, 0.2); X(-1.45, 1.82, -0.2, 1.9, P, 0.95, 0.42); X(-1.45, 1.71, -0.55, 1.74, W, 0.45, 0.43); X(-1.45, 1.65, -0.8, 1.675, W, 0.35, 0.43); X(-1.45, 1.56, -1.0, 1.63, A, 0.8, 0.44);
  T(0.4, 1.5, 1.6, 2.0, C.clone().lerp(V, 0.4), 0.47, 0.18); X(0.5, 1.6, 1.5, 1.62, C, 0.6, 0.49);
  e.add(new THREE.CircleGeometry(0.12, 20), M(1.0, 1.78 + DY, F + 0.004), A.clone().multiplyScalar(0.85), { on: 0.49 });
  for (let k = 0; k < 3; k++) {
    const x = -1.6 + k * 1.1, c = [P, C, A][k], on = 0.55 + 0.06 * k;
    T(x, 0.98, x + 1.0, 1.4, V, on, 0.14); X(x + 0.08, 1.3, x + 0.4, 1.34, c, 0.9, on + 0.02);
    X(x + 0.08, 1.18, x + 0.85, 1.2, W, 0.4, on + 0.02); X(x + 0.08, 1.1, x + 0.62, 1.12, W, 0.4, on + 0.02);
  }
  for (let k = 0; k < 3; k++) { const y = 0.76 - 0.15 * k, on = 0.73 + 0.04 * k; T(-1.6, y, 1.6, y + 0.1, V, on, 0.08); X(-1.52, y + 0.03, -1.46, y + 0.07, C, 0.85, on + 0.01); X(-1.36, y + 0.04, 0.9 - 0.5 * k, y + 0.06, W, 0.4, on + 0.01); }
  // two small devices in front, each a slab on a foot, turned toward the eye: the code panel (left) and the phone (right)
  const dev = (px, pz, ry, w, h, y) => {
    const sn = Math.sin(ry), cs = Math.cos(ry);
    b.add(BOX, M(px, 0.05, pz, w + 0.2, 0.1, 0.4, 0, ry), dark);
    b.add(slab(w, h, 0.1, 0.08), M(px, y, pz, 1, 1, 1, 0, ry), frame);
    b.add(BOX, M(px + 0.051 * sn, y, pz + 0.051 * cs, w - 0.12, h - 0.14, 0.005, 0, ry), glass, { gen: -20 });
    return (x, yy, ww, hh, c, on, k) => e.add(BOX, M(px + x * cs + 0.056 * sn, yy, pz - x * sn + 0.056 * cs, ww, hh, 0.004, 0, ry), c.clone().multiplyScalar(k), { on });
  };
  const cd = dev(-1.4, 0.8, 0.36, 1.0, 0.8, 0.52);
  [[0, 0.5, P, 0.22, C], [1, 0.36, C, 0.3, A], [1, 0.22, V, 0.4, A], [2, 0.3, P, 0.2, C], [1, 0.16, C, 0.34, V], [0, 0.12, P, 0, 0]].forEach(([ind, l1, c1, l2, c2], k) => {
    const y = 0.78 - k * 0.09, x0 = -0.36 + ind * 0.08, on = 0.1 + k * 0.035;
    cd(x0 + l1 / 2, y, l1, 0.035, c1, on, 0.85); if (l2) cd(x0 + l1 + 0.04 + l2 / 2, y, l2, 0.035, c2, on + 0.015, 0.7);
  });
  const ph = dev(1.35, 0.72, -0.32, 0.74, 1.36, 0.8);
  ph(0, 1.33, 0.56, 0.08, A, 0.84, 0.15); ph(-0.2, 1.33, 0.08, 0.05, A, 0.85, 0.85);
  ph(0, 1.1, 0.56, 0.3, P.clone().lerp(V, 0.45), 0.87, 0.22); ph(-0.06, 1.16, 0.4, 0.06, P, 0.88, 0.95); ph(-0.12, 1.02, 0.28, 0.05, A, 0.89, 0.8);
  [0.8, 0.58].forEach((y, k) => { ph(0, y, 0.56, 0.18, V, 0.91 + 0.03 * k, 0.16); ph(-0.12, y + 0.04, 0.28, 0.035, [C, A][k], 0.92 + 0.03 * k, 0.9); });
  ph(-0.04, 0.38, 0.46, 0.04, W, 0.97, 0.35);
  return { b, e, light: P, lightK: (p) => 0.25 + 0.75 * sm(p), poolR: 1.8, gap: 0.16, emisK: lite ? 1.3 : 1.9,
    warm: P.clone().multiplyScalar(0.22), warmF: 3, rim: PAL.rimViolet, rimDusk: lin('#d08aff'), rimK: 0.5, aura: [lin('#d070ff'), lite ? 0.05 : 0.075, [2.6, 1.6, 1.2], 1.45], auraK: (p) => sm((p - 0.35) / 0.5), lineC: PAL.strata.clone().multiplyScalar(0.5),
    frame(t, p, still, o) {
      for (const [x0, y0, x1, y1, c, on] of tiles) {
        const d = sm((p - on + 0.09) / 0.09), f = p - on;
        if (d > 0.01 && d < 0.999) { const y = (1 - d) * 0.8, a = 0.95 * d; o.line(x0, y0 + y, F + 0.02, x1, y0 + y, F + 0.02, c, a); o.line(x0, y1 + y, F + 0.02, x1, y1 + y, F + 0.02, c, a); }
        if (f > 0 && f < 0.08) o.glow((x0 + x1) / 2, (y0 + y1) / 2, F + 0.05, 0.25 + 0.3 * (x1 - x0), c, 1.5 * (1 - f / 0.08), 0.8);
      }
      const k = sm((p - 0.08) / 0.06) * (still || Math.sin(t * 3.2) > -0.2 ? 1 : 0.1);
      if (k > 0.01) o.glow(0.2, 2.46 + DY, F + 0.03, 0.08, C, 1.2 * k, 1.0);
    } };
}
