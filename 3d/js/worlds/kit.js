// The worlds kit (OBJECTS 4c): merge builder, island, materials, shape helpers, palette. Every w-*.js uses only this.
import * as THREE from 'three';
import { COL } from '../scene.js';
export { THREE };
const T = THREE, PI = Math.PI, F = (a, n) => new T.Float32BufferAttribute(a, n), V2 = (p) => p.map(([x, y]) => new T.Vector2(x, y));
export const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const fract = (x) => x - Math.floor(x);
export const lin = (hex) => new T.Color(hex);
export const PAL = { ...COL, rimRose: lin('#ff8a7a'), rimBlue: lin('#6a7bff'), rimViolet: lin('#8a7bff'), strata: lin('#9a86d8') };
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const DITHER = 'if (fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) > uVis) discard;';

export class Builder {
  constructor(normals = true) { this.n = normals; this.P = []; this.N = []; this.C = []; this.X = []; this.I = []; }
  add(geo, m, col, { on = -1, gen = -10, along = null, line = 0, seed = 0 } = {}) {
    const g = geo.clone(), A = g.attributes;
    if (this.n && !A.normal) g.computeVertexNormals();
    const o = A.position.array.slice(), u = A.aU, b = this.P.length / 3, c = new T.Color();
    if (m) g.applyMatrix4(m);
    const p = g.attributes.position.array, nn = this.n && g.attributes.normal.array, nv = p.length / 3;
    for (let i = 0, j = 0; i < nv; i++, j += 3) {
      this.P.push(p[j], p[j + 1], p[j + 2]); if (nn) this.N.push(nn[j], nn[j + 1], nn[j + 2]);
      const k = typeof col === 'function' ? col(o[j], o[j + 1], o[j + 2], c) : col;
      this.C.push(k.r, k.g, k.b);
      this.X.push(on, gen, u ? u.array[i] : along ? along(o[j], o[j + 1], o[j + 2]) : 0, line || seed);
    }
    if (g.index) for (const k of g.index.array) this.I.push(b + k); else for (let i = 0; i < nv; i++) this.I.push(b + i);
    return this;
  }
  build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', F(this.P, 3)); if (this.n) g.setAttribute('normal', F(this.N, 3));
    g.setAttribute('color', F(this.C, 3)); g.setAttribute('aX', F(this.X, 4)); g.setIndex(this.I);
    g.boundingSphere = new T.Sphere(new T.Vector3(), 10);
    return g;
  }
  get tris() { return this.I.length / 3; }
}

const _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _s = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
export const M = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
export function rodM(a, b, r = 1) {
  const d = new T.Vector3().subVectors(b, a), len = d.length();
  return new T.Matrix4().compose(a.clone().addScaledVector(d, 0.5), new T.Quaternion().setFromUnitVectors(UP, d.normalize()), new T.Vector3(r, len, r));
}
export const BOX = new T.BoxGeometry(1, 1, 1);
export const lathe = (pts, n = 24) => new T.LatheGeometry(V2(pts), n);
const ext = (s, depth, o = {}) => new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 4, ...o }).translate(0, 0, -depth / 2);
export const extrude = (pts, depth, bv = 0) => ext(new T.Shape(V2(pts)), depth, bv ? { bevelEnabled: true, bevelThickness: bv, bevelSize: bv * 0.8, bevelSegments: 2 } : {});
export function slab(w, h, d, r) {
  const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r;
  [[x, y], [-x, y], [-x, -y], [x, -y]].forEach(([a, b], k) => s.absarc(a, b, r, k * PI / 2, (k + 1) * PI / 2));
  return ext(s, d, { curveSegments: 3 });
}
export function gear(teeth, r, depth, tooth = 0.18) {
  const s = new T.Shape(), n = teeth * 4;
  for (let k = 0; k < n; k++) { const a = (k / n) * 2 * PI, q = k % 4 < 2 ? r : r * (1 - tooth); s[k ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  s.holes.push(new T.Path().absarc(0, 0, r * 0.35, 0, 2 * PI, true));
  return ext(s, depth, { curveSegments: 8 });
}
export function tube(path, r0, r1 = r0, seg = 10, rad = 6) {
  const cv = new T.CatmullRomCurve3(path), pos = [], u = [], idx = [], fr = cv.computeFrenetFrames(seg, false);
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, P = cv.getPointAt(t), r = r0 + (r1 - r0) * t, N = fr.normals[i], B = fr.binormals[i];
    for (let j = 0; j <= rad; j++) { const a = (j / rad) * 2 * PI, c = r * Math.cos(a), s = r * Math.sin(a); pos.push(P.x + c * N.x + s * B.x, P.y + c * N.y + s * B.y, P.z + c * N.z + s * B.z); u.push(t); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', F(pos, 3)); g.setAttribute('aU', F(u, 1)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const HEAD = new T.IcosahedronGeometry(1, 1), SHOULDERS = lathe([[0, 0], [0.95, 0], [1, 0.25], [0.8, 0.62], [0.32, 0.8], [0, 0.82]], 9);
export function figure(b, x, y, z, s, col, opts, headCol = col) {
  b.add(SHOULDERS, M(x, y, z, s * 0.42, s * 0.5, s * 0.3), col, opts);
  b.add(HEAD, M(x, y + s * 0.64, z, s * 0.22, s * 0.25, s * 0.22), headCol, opts);
}
export function house(b, x, z, w, d, h, ry, col, roofCol = col, opts) {
  b.add(BOX, M(x, h / 2, z, w, h, d, 0, ry), col, opts);
  b.add(extrude([[-w / 2 - 0.02, 0], [w / 2 + 0.02, 0], [0, w * 0.45]], d + 0.04), M(x, h, z, 1, 1, 1, 0, ry), roofCol, opts);
}
export function alongPoly(path, f, out) {
  const L = (a, c) => Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  let len = 0; for (let i = 1; i < path.length; i++) len += L(path[i - 1], path[i]);
  let d = clamp(f, 0, 1) * len;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], c = path[i], l = L(a, c);
    if (d <= l || i === path.length - 1) { const u = l > 0 ? Math.min(1, d / l) : 0; for (let k = 0; k < 3; k++) out[k] = a[k] + (c[k] - a[k]) * u; return out; }
    d -= l;
  }
  return out;
}

const SHAPES = { square: (a) => 0.92 / (Math.abs(Math.cos(a)) ** 4 + Math.abs(Math.sin(a)) ** 4) ** 0.25, ridge: (a) => 1 / Math.hypot(Math.cos(a), Math.sin(a) / 0.42) };
const TOPS = {
  mound: (H, R) => (r) => H * (1 - (r / R) ** 2),
  terrace: (H, R) => (r) => H * (r < 0.42 * R ? 2 : r < 0.72 * R ? 1 : 0),
  cliff: (H, R) => (r, a) => H * Math.max(0, Math.sin(a)) * (r / R) ** 2,
};
const SIDE_HI = lin('#3a2470'), SIDE_LO = lin('#0e0626');
export const sideCol = (depth) => (x, y, z, c) => c.copy(SIDE_HI).lerp(SIDE_LO, clamp(-y / depth, 0, 1) ** 0.7);
export function island(b, { shape = 'disc', R, depth, H = 0.3, top, seed = 1, topCol, sideCol: sc, topLine = 0, topOpts = {}, NS = 72 }) {
  const sh = typeof shape === 'function' ? shape : SHAPES[shape] || (() => 1), tp = top || (TOPS[shape] ? TOPS[shape](H, R) : () => 0);
  const nz = (a, k) => 0.5 * Math.sin(3 * a + seed + k * 1.7) + 0.3 * Math.sin(7 * a - seed * 2 + k) + 0.2 * Math.sin(13 * a + k * 3.1 + seed);
  const grid = (rows, f) => {
    const pos = [], idx = [];
    for (let i = 0; i < rows; i++) for (let j = 0; j <= NS; j++) pos.push(...f(i, (j / NS) * 2 * PI));
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j, c = a + NS + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', F(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  const NT = 7, ND = 9, lipY = (a) => tp(R * sh(a), a);
  b.add(grid(NT + 1, (i, a) => { const r = R * sh(a) * (i / NT); return [Math.cos(a) * r, tp(r, a), -Math.sin(a) * r]; }), null, topCol, { line: topLine, ...topOpts });
  b.add(grid(ND + 2, (i, a) => {
    const rr = R * sh(a);
    if (i === 0) return [Math.cos(a) * rr, lipY(a), -Math.sin(a) * rr];
    const t = (i - 1) / ND, rad = i === ND + 1 ? 0 : rr * (1 - t ** 1.35) * (1 + 0.09 * nz(a, i) * Math.min(1, t * 4)) * (i === 1 ? 0.99 : 1);
    return [Math.cos(a) * rad, i === ND + 1 ? -depth - 0.1 : lipY(a) * (1 - t) - 0.1 - depth * t + 0.12 * depth * nz(a * 2, i + 5) * t * (1 - t), -Math.sin(a) * rad];
  }), null, sc || sideCol(depth), { line: 1 });
  return tp;
}

export function bodyMaterial(U) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, color: new T.Color(0.3, 0.3, 0.3), roughness: 0.85, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    const C = '#include <common>', V = 'varying vec4 vX; varying vec3 vLocal; varying vec3 vON;';
    sh.vertexShader = sh.vertexShader.replace(C, `${C}\nattribute vec4 aX; ${V}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvX = aX; vLocal = transformed; vON = normal;');
    sh.fragmentShader = sh.fragmentShader.replace(C, `${C}\nuniform float uVis, uP, uGenK, uRimK, uGap, uWarmF, uSelfK; uniform vec3 uRim, uLineC, uRimDusk, uWarm; ${V}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if (vX.y > -5.0 && vX.z > clamp(uP * uGenK - vX.y, 0.0, 1.0) + 0.002) discard;
${DITHER}`)
      .replace('#include <emissivemap_fragment>', `
float up = smoothstep(0.45, 0.9, normalize(vON).y), self = step(vX.y, -25.0);
float rimF = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.4) * (1.0 - 0.88 * up);
float lf = vLocal.y / uGap; float fw = fwidth(lf); float ld = abs(fract(lf - 0.5) - 0.5) / max(fw, 1e-5);
float cl = (1.0 - smoothstep(0.35, 1.35, ld)) * (1.0 - smoothstep(0.18, 0.4, fw)) * vX.w * (1.0 - self);
totalEmissiveRadiance = mix(uRim, uRimDusk, uP) * rimF * uRimK + uLineC * cl
 + uWarm * uP * exp(-max(vLocal.y, 0.0) * uWarmF) * step(0.0, vLocal.y) * step(-15.0, vX.y) * (1.0 - abs(normalize(vON).y))
 + vColor.rgb * uSelfK * self * smoothstep(vX.x, vX.x + 0.05, uP);`);
  };
  return m;
}
export function emisMaterial(U, add = false) {
  return new T.ShaderMaterial({ uniforms: U, transparent: add, depthWrite: !add, blending: add ? T.AdditiveBlending : T.NormalBlending,
    vertexShader: 'attribute vec4 aX; attribute vec3 color; varying vec4 vX; varying vec3 vC; void main() { vX = aX; vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uVis, uP, uT, uK, uOff, uGenK; varying vec4 vX; varying vec3 vC;
void main() { ${DITHER}
if (vX.y > -5.0 && uP * uGenK < vX.y + 0.97) discard;
float on = smoothstep(vX.x, vX.x + 0.05, uP) * (1.0 - 0.9 * step(0.88, vX.w) * step(0.62, fract(uT * 0.11 + vX.w * 13.7)));
gl_FragColor = vec4(vC * mix(uOff, uK, on), 1.0);${OUT}}` });
}
export function glowMaterial(col, k) {
  return new T.ShaderMaterial({ uniforms: { uCol: { value: col.clone() }, uK: { value: k }, uVis: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform vec3 uCol; uniform float uK, uVis; varying vec3 vN; varying vec3 vV;
void main() { gl_FragColor = vec4(uCol * pow(abs(dot(normalize(vN), normalize(vV))), 2.2) * uK * uVis, 1.0);${OUT}}` });
}
