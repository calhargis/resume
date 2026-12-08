// FamilySearch (OBJECTS 3.10): the family tree grows. Four generations, 15 people (you, 2 parents, 4, 8), each a head on
export const ID = 'familysearch', CARD = 'D4c';
export const PLACE = { at: { du: 2, dz: -0.5, h: 2.6 }, scale: 1.0, tilt: 0.16, bob: 0.06, sway: 0.1, win: { D4c: [0.9, { du: 1.9, dz: 1.6, h: -0.6 }] } };
export const BBOX = [[-1.45, -1.1, -1.45, 1.45, 0.35, 1.45], [-0.3, 0.3, -0.3, 0.3, 1.45, 0.3], [-1.8, 1.45, -0.45, 1.8, 3.5, 0.45]];
export function make({ THREE, Builder, M, island, tube, figure, lin, sm, fract, alongPoly, PAL }, { lite }) {
  const b = new Builder(), e = new Builder(false), R = 1.45, D = 1.0, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const top = island(b, { shape: 'mound', R, depth: D, H: 0.3, seed: 5, NS: 64, topCol: lin('#3e4e96'), topLine: 0.5 });
  const bark = lin('#5a3f8e'), C = [PAL.amber, PAL.cyan, PAL.pink], S = [0.6, 0.52, 0.46, 0.42], RAD = [0.32, 0.15, 0.09, 0.055, 0.036];
  const foot = V(0, top(0) - 0.05, 0), people = [], leaves = [];
  const add = (g, x, y, z, side, from, path) => {
    const at = V(x, y, z), a = from.clone().add(V(0, g === 0 ? 0 : S[g - 1] * 0.25, 0)), mid = a.clone().lerp(at, 0.5).add(V((x - a.x) * -0.18, 0.12, 0));
    b.add(tube([a, mid, at.clone().add(V(0, -0.04, 0))], RAD[g], RAD[g + 1], 10, 7), null, bark, { gen: g });
    people.push({ at, g, side, from: a, mid }); const pth = [...path, at.toArray()];
    if (g === 3) { leaves.push(pth); return; }
    const dx = [0.86, 0.46, 0.245][g];
    [-1, 1].forEach((s, k) => { const cx = x + s * dx, n = people.length; add(g + 1, cx, [1.9, 2.55, 0][g] || 3.12 - 0.22 * (cx / 1.55) ** 2, 0.16 * Math.sin(n * 2.3 + 1), g === 0 ? 1 + k : side, at, pth); });
  };
  add(0, 0, 1.12, 0.04, 0, foot, [foot.toArray()]);
  const roots = [];
  for (let k = 0; k < 5; k++) {
    const a = k * 1.256 + 0.4, tip = V(Math.cos(a) * 0.8, top(0.8) - 0.03, Math.sin(a) * 0.8), mid = V(Math.cos(a) * 0.35, top(0.35) - 0.01, Math.sin(a) * 0.35);
    b.add(tube([tip, mid, foot.clone().add(V(0, 0.1, 0))], 0.01, 0.06, 8, 6), null, bark);
    roots.push([tip.toArray(), mid.toArray(), foot.toArray()]);
  }
  for (const n of people) {
    const c = C[n.side], s = S[n.g], o = { on: (n.g + 1) / 4.3 - 0.01, gen: n.g };
    figure(e, n.at.x, n.at.y, n.at.z, s, c.clone().multiplyScalar(0.75), o, c.clone().lerp(PAL.text, 0.1));
  }
  const stone = new THREE.IcosahedronGeometry(1, 0);
  for (let k = 0; k < 7; k++) { const a = k * 0.9 + 2.2, r = 1.05 + 0.2 * Math.sin(k * 2.1); b.add(stone, M(Math.cos(a) * r, top(r) + 0.02, Math.sin(a) * r, 0.07, 0.045, 0.06, 0, k), lin('#2e2a66')); }
  const P = [0, 0, 0];
  return { b, e, light: PAL.amber, lightK: (p) => 0.3 + 0.7 * sm(p), gap: 0.07, genK: 4.3, emisK: lite ? 0.85 : 2.0, rimK: 0.45, poolR: 1.4,
    aura: [lin('#b98aff'), lite ? 0.12 : 0.22, [3.0, 1.5, 1.4], 2.5], auraK: (p) => sm((p - 0.4) / 0.6),
    warm: PAL.amber.clone().multiplyScalar(0.18), warmF: 2.5, rim: PAL.rimViolet, rimDusk: lin('#b98aff'), lineC: lin('#8a7ad8').multiplyScalar(0.6),
    frame(t, p, still, o) {
      for (const n of people) {
        const k = sm((p - (n.g + 1) / 4.3 + 0.01) / 0.04);
        if (k > 0.01) o.glow(n.at.x, n.at.y + S[n.g] * 0.45, n.at.z - 0.05, S[n.g] * 1.3, C[n.side], (lite ? 0.3 : 0.55) * k, 1.0);
      }
      for (const n of people) {
        const k = Math.min(1, Math.max(0, p * 4.3 - n.g)); if (k < 0.02) continue;
        const c = C[n.side], a = n.from, m = n.mid, z = n.at, f = Math.min(1, k * 2), h = Math.max(0, k * 2 - 1);
        o.line(a.x, a.y, a.z + 0.03, a.x + (m.x - a.x) * f, a.y + (m.y - a.y) * f, a.z + (m.z - a.z) * f + 0.03, c, 0.55);
        if (h > 0) o.line(m.x, m.y, m.z + 0.03, m.x + (z.x - m.x) * h, m.y + (z.y - m.y) * h, m.z + (z.z - m.z) * h + 0.03, c, 0.55);
      }
      const grown = Math.min(4, Math.floor(p * 4.3 + 0.001));
      if (grown < 1) return;
      for (let k = 0; k < 3; k++) {
        const f = still ? 0.2 + 0.25 * k : fract(t / 4.2 + k / 3), leaf = leaves[(k * 3 + 2) % leaves.length].slice(0, grown + 1);
        alongPoly([...roots[k], ...leaf.slice(1)], f, P);
        o.glow(P[0], P[1] + 0.02, P[2] + 0.03, 0.09, PAL.amber, 1.4 * Math.sin(Math.PI * f), 0.9);
      }
    } };
}
