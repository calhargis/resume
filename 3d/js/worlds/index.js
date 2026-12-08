// The worlds registry (OBJECTS 4b). Each w-*.js exports ID, CARD, PLACE, BBOX, make(kit, { lite }); STUB = the old emblem draws.
import { Lines, Glows } from '../scene.js';
import * as kit from './kit.js';
import * as orem from './w-orem.js';
import * as front from './w-front.js';
import * as back from './w-back.js';
import * as data from './w-data.js';
import * as kingsley from './w-kingsley.js';
import * as k2 from './w-k2-delivery.js';
import * as k3 from './w-k3-backend.js';
import * as k4 from './w-k4-deposit.js';
import * as jobnimbus from './w-jobnimbus.js';
import * as tree from './w-tree.js';
import * as byura from './w-byura.js';
import * as cap from './w-cap.js';
import * as screen from './w-screen.js';
import * as eeper from './w-eeper.js';
import * as car from './w-car.js';
import * as github from './w-github.js';
const { THREE: T, sm } = kit;

export const ALL = [orem, front, back, data, kingsley, k2, k3, k4, jobnimbus, tree, byura, cap, screen, eeper, car, github];
export const WORLDS = ALL.filter((w) => !w.STUB);
const BY = Object.fromEntries(WORLDS.map((w) => [w.ID, w]));
export const hasWorld = (id) => !!BY[id];
export const WORLD_BBOX = Object.fromEntries(WORLDS.map((w) => [w.ID, w.BBOX]));
export function worldDef(id) {
  const w = BY[id], P = w.PLACE;
  return { id, card: w.CARD, face: P.face || w.CARD, world: true, at: P.at, scale: P.scale, tilt: P.tilt ?? 0.2, bob: P.bob ?? 0.05, sway: P.sway ?? 0.08 };
}
export const withWorlds = (list) => [...list.map((d) => (BY[d.id] ? worldDef(d.id) : d)), ...WORLDS.filter((w) => !list.some((d) => d.id === w.ID)).map((w) => worldDef(w.ID))];
export function withWindows(WIN) {
  for (const w of WORLDS) {
    const win = w.PLACE.win; if (!win) continue;
    for (const k in WIN) WIN[k] = WIN[k].filter((it) => (Array.isArray(it) ? it[0] : it) !== w.ID);
    for (const k in win) (WIN[k] = WIN[k] || []).push([w.ID, ...win[k]]);
  }
  return WIN;
}
// The pace (FIXES-W3 5.3; WORLDS-GUIDE.md), one for all 16 cards, in scroll px of the page's scroll map: the story spans
// min(span x height, scroll from the card before) and ends at the key; fades in over fade x height as the world before
// fades out; gone by half way to a heading key (at least fade x height after its own key).
export const PACE = { span: 0.3, fade: 0.07 };
export function pace(ys, keys, vh, zAt) {
  const ix = Object.fromEntries(keys.map((k, i) => [k.id, i])), cards = new Set(ALL.map((w) => w.CARD)), out = {};
  const L = ALL.map((w) => ix[w.CARD]).filter((i) => i != null).sort((a, b) => a - b), S = PACE.span * vh, F = PACE.fade * vh;
  const yS = L.map((i, n) => ys[i] - Math.min(S, n ? ys[i] - ys[L[n - 1]] : S));
  L.forEach((i, n) => {
    let yE = n + 1 < L.length ? yS[n + 1] + F : ys[ys.length - 1], j = i + 1;
    while (j < keys.length && cards.has(keys[j].id)) j++;
    if (j < keys.length) yE = Math.min(yE, ys[i] + Math.max(F, (ys[j] - ys[i]) / 2));
    const kz = keys[i].z, a = zAt(yS[n]), b = zAt(yE - F);
    out[keys[i].id] = [a - kz, a - zAt(yS[n] + F), b - kz, b - zAt(yE)];
  });
  return out;
}
export const progress = (kz, [a], headZ) => sm((kz + a - headZ) / a);
export const winProgress = (travel, reduced) => (reduced ? 1 : sm((travel - 0.12) / 0.4));

export function buildWorlds({ terrain, lite = false, reduced = false }) {
  const t0 = performance.now(), group = new T.Group(), K = (a, b) => (lite ? a : b), V = (value) => ({ value });
  const lines = new Lines(768, { width: K(2, 1.6) }), wide = new Lines(256, { width: K(11, 9) }), glows = new Glows(160), GU = glows.mat.uniforms;
  GU.uScale.value = K(1.5, 1); GU.uHalo.value = K(1.3, 1); GU.uCore.value = K(2, 3.5);
  lines.mesh.renderOrder = wide.mesh.renderOrder = 4;
  group.add(lines.mesh, wide.mesh, glows.mesh);
  const W = {}, stats = { tris: 0, bytes: 0 };
  for (const mod of WORLDS) {
    const t1 = performance.now(), w = mod.make(kit, { lite }), c = (x) => x.clone();
    const U = { uVis: V(1), uP: V(1), uGenK: V(w.genK || 0), uRimK: V(0.7), uGap: V(w.gap || 0.15), uSelfK: V((w.selfK || 1.6) * K(1.2, 1)),
      uRim: V(c(w.rim)), uRimDusk: V(c(w.rimDusk || w.rim)), uLineC: V(c(w.lineC)), uWarm: V(w.warm ? c(w.warm) : new T.Color(0, 0, 0)), uWarmF: V(w.warmF || 4) };
    const EU = { uVis: U.uVis, uP: U.uP, uGenK: U.uGenK, uT: V(0), uK: V((w.emisK || 1.9) * K(1.15, 1)), uOff: V(w.off ?? 0.05) };
    const g = new T.Group(); g.matrixAutoUpdate = false; g.visible = false;
    g.add(new T.Mesh(w.b.build(), kit.bodyMaterial(U)));
    if (w.e) g.add(new T.Mesh(w.e.build(), kit.emisMaterial(EU)));
    if (w.mb) { w.mover = new T.Mesh(w.mb.build(), kit.bodyMaterial(U)); w.mover.matrixAutoUpdate = false; g.add(w.mover); }
    if (w.aura) {
      const [col, k, s, y] = w.aura, am = new T.Mesh(new T.SphereGeometry(1, 24, 12), kit.glowMaterial(col, k * K(1.3, 1)));
      am.position.set(0, y, 0); am.scale.set(...s); am.renderOrder = 2; g.add(am); w.auraM = am;
    }
    let by = 0, calls = 0, tris = 0;
    g.traverse((o) => { if (!o.isMesh) return; const G = o.geometry; o.frustumCulled = false; calls++; tris += G.index.count / 3; by += G.index.array.byteLength; for (const k in G.attributes) by += G.attributes[k].array.byteLength; });
    stats.tris += tris; stats.bytes += by; stats[mod.ID] = { tris, bytes: by, calls, ms: +(performance.now() - t1).toFixed(1) };
    Object.assign(w, { g, U, EU, rimK0: w.rimK ?? 0.7 });
    W[mod.ID] = w; group.add(g);
  }
  stats.ms = +(performance.now() - t0).toFixed(1);
  const va = new T.Vector3(), vb = new T.Vector3();
  let slot = 0, drew = false, Mx = null, vis = 1, sc = 1;
  const o = {
    glow(x, y, z, size, c, k, h = 0.9) { va.set(x, y, z).applyMatrix4(Mx); glows.add(va.x, va.y, va.z, size * sc, c, Math.min(1.6, k * vis), h); },
    line(ax, ay, az, bx, by, bz, c, a, L = lines) { va.set(ax, ay, az).applyMatrix4(Mx); vb.set(bx, by, bz).applyMatrix4(Mx); L.seg(va.x, va.y, va.z, vb.x, vb.y, vb.z, c, Math.min(0.95, a * vis)); },
    wide(ax, ay, az, bx, by, bz, c, a) { o.line(ax, ay, az, bx, by, bz, c, a, wide); },
  };
  function begin() {
    for (const id in W) W[id].g.visible = false;
    lines.reset(); wide.reset(); glows.reset(); slot = 0; drew = false;
    if (terrain) for (let i = 0; i < 2; i++) terrain.uWL.value[i].w = 0;
  }
  function draw(id, M, v, p, t, ka) {
    const w = W[id]; if (!w) return;
    const e = M.elements; drew = true; Mx = M; vis = v; sc = Math.hypot(e[0], e[1], e[2]); if (reduced) t = 0;
    w.g.visible = true; w.g.matrix.copy(M); w.g.matrixWorldNeedsUpdate = true;
    w.U.uVis.value = Math.min(1, v * 1.15); w.U.uP.value = p; w.EU.uT.value = t; w.U.uRimK.value = K(1.25, 1) * w.rimK0 * (1 + 0.5 * ka);
    for (const l of w.lines || []) {
      const on = l[8] ? sm((p - l[8]) / 0.1) : 1;
      if (on > 0.01) o.line(l[0], l[1], l[2], l[3], l[4], l[5], l[6], l[7] * (1 + 0.3 * ka) * on);
    }
    if (w.auraM) w.auraM.material.uniforms.uVis.value = v * w.auraK(p);
    if (w.mover) { w.mover.matrix.copy(w.moverAt(t, p, reduced)); w.mover.matrixWorldNeedsUpdate = true; }
    if (w.frame) w.frame(t, p, reduced, o, ka);
    if (terrain && slot < 2) {
      const L = terrain.uWL.value[slot], C = terrain.uWC.value[slot++];
      va.set(0, 0, 0).applyMatrix4(M);
      L.set(va.x, va.z, (w.poolR || 1.7) * sc + 1.0, 0.65 * w.lightK(p) * v);
      C.copy(w.light);
    }
  }
  function end() { lines.commit(); wide.commit(); glows.commit(); lines.mesh.visible = wide.mesh.visible = glows.mesh.visible = drew; group.visible = drew; return drew; }
  function setRes(wPx, hPx, px) { lines.mat.uniforms.uRes.value.set(wPx, hPx); wide.mat.uniforms.uRes.value.set(wPx, hPx); if (px != null) GU.uPx.value = px; }
  const api = { group, begin, draw, end, setRes, stats, has: (id) => !!W[id] };
  if (new URLSearchParams(location.search).has('dev')) window.__worlds = api;
  return api;
}
