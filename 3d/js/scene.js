// Scene objects and shaders: terrain ("ink porcelain") and the far land round it, sky with the eclipse sun, apron,
// trajectory, instanced line segments (trails, bundles, arcs), glow points (sparks, head, pool dots), pins, page slab.
import * as THREE from 'three';
import { X0, X1, Z0, Z1, NX, NZ, F, cx, SADDLES, SLAB, energyLook } from './surface.mjs';

const lin = (hex) => new THREE.Color(hex);              // sRGB hex -> linear working colour
export const COL = {
  night: lin('#0D0221'), text: lin('#FFF6FF'), muted: lin('#CABEE4'), cyan: lin('#21D4FD'), pink: lin('#FF2E63'),
  amber: lin('#FFD86B'), violet: lin('#B621FE'), coral: lin('#FF9A6B'), fog: lin('#1E0C42'), sun: lin('#FFB98A'),
};
export const SUN_AZ = 9 * Math.PI / 180;                // right of -Z
export function sunDir(elevRad, out) {
  const c = Math.cos(elevRad);
  return out.set(Math.sin(SUN_AZ) * c, Math.sin(elevRad), -Math.cos(SUN_AZ) * c);
}

export const SUN_U = { value: new THREE.Vector3(0, 0.07, -1) };   // shared sun direction
const FOG_GLSL = /* glsl */`
  uniform vec3 uFogCol; uniform float uFogDen;
  vec3 applyFog(vec3 c, float d) { float f = 1.0 - exp(-d * d * uFogDen * uFogDen); return mix(c, uFogCol, f); }
`;
const OUT_GLSL = /* glsl */`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;
const fogU = (den) => ({ uFogCol: { value: COL.fog }, uFogDen: { value: den } });
// The land never shows where it ends: the far land (buildFarLand) runs on round the ribbon to the horizon, and the
// terrain shader hazes distant ground toward the horizon's colour (aerial perspective, uHazeC).
const HAZE_GLSL = /* glsl */`
  uniform vec3 uHazeC;
`;
const hazeU = () => ({ uHazeC: { value: COL.coral } });
// The sky behind a direction d without the sun: its gradient, the horizon haze, the plain under the horizon (skyBase) and the
// three far ranges (skyRanges). buildSky draws the sun between the two; the terrain fades its farthest land into
// skyRanges(skyBase(..)), so the far land joins the sky's ranges with no band, no silhouette and no gap (resume-v2 S-1).
const SKYC = { zen: lin('#070111'), mid: lin('#130533'), hor: lin('#24104A') };
const SKY_GLSL = /* glsl */`
  vec3 skyPlain(float el, float toward, vec3 fogC, vec3 s2) {    // the glow on the plain falls off twice as fast under the horizon
    return fogC * 1.12 + s2 * exp(-abs(el) / (el < 0.0 ? 1.3 : 2.6)) * (0.035 + 0.04 * pow(toward, 1.33)); }
  vec3 skyBase(float el, float toward, vec3 fogC, vec3 zen, vec3 mid, vec3 hor, vec3 s1, vec3 s2) {
    vec3 col = mix(hor, mid, smoothstep(0.0, 25.0, el)); col = mix(col, zen, smoothstep(25.0, 70.0, el));
    col += s1 * 0.16 * exp(-abs(el) / 1.6) * (0.35 + 0.65 * toward);   // sun-side warmth and the coral haze band on the horizon
    col += s2 * 0.05 * exp(-max(el, 0.0) / 9.0) * toward;
    return mix(col, skyPlain(el, toward, fogC, s2), smoothstep(0.25, -0.25, el));   // below the horizon: the plain
  }
  // far ranges: three silhouettes by azimuth, lighter with distance, with a pass where the sun goes down
  vec3 skyRanges(vec3 col, vec3 d, float el, float toward, float ew, vec3 sun, vec3 fogC, vec3 hor, vec3 s1, vec3 s2) {
    float az = atan(d.x, -d.z), saz = atan(sun.x, -sun.z);
    float pass = 1.0 - 0.8 * exp(-pow((az - saz) / 0.16, 2.0));
    float pass3 = 1.0 - exp(-pow((az - saz) / 0.26, 2.0));
    float m3 = (3.6 + 2.6 * (0.5 + 0.5 * sin(az * 2.9 + 2.2)) + 1.1 * sin(az * 7.3 + 5.0) + 0.45 * sin(az * 19.0 + 0.7)) * (0.06 + 0.94 * pass3) + 0.35;
    float foot = smoothstep(-1.4, 0.6, el);                  // the feet melt into the plain over two degrees
    float m1 = (1.1 + 1.5 * (0.5 + 0.5 * sin(az * 7.0 + 1.0)) + 0.8 * sin(az * 17.0 + 2.0) + 0.35 * sin(az * 41.0)) * pass + 0.25;
    float m2 = (2.4 + 2.2 * (0.5 + 0.5 * sin(az * 4.3 + 4.0)) + 1.0 * sin(az * 11.0 + 0.5) + 0.4 * sin(az * 29.0 + 1.0)) * (0.25 + 0.75 * pass) + 0.3;
    vec3 plain = skyPlain(el, toward, fogC, s2);
    col = mix(col, mix(plain, mix(fogC, hor, 0.8) * 1.2 + s1 * 0.06 * toward, foot), (1.0 - smoothstep(m3 - ew, m3 + ew, el)) * 0.5);
    col = mix(col, mix(plain, mix(fogC, hor, 0.55) * 1.05 + s1 * 0.035 * toward, foot), (1.0 - smoothstep(m2 - ew, m2 + ew, el)) * 0.8);
    return mix(col, mix(plain, fogC * 0.8, foot), 1.0 - smoothstep(m1 - ew, m1 + ew, el));
  }
`;

// ---------- terrain ----------
// Bakes per vertex: aRel (height over the valley floor), aAO (openness), aHor (tangent of the terrain horizon toward the sun).
export function buildTerrain(grid, { step = 1, aoDirs = 12, fogDen, blend = true }) {
  const nx = (NX - 1) / step + 1, nz = (NZ - 1) / step + 1, n = nx * nz;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  const rel = new Float32Array(n), ao = new Float32Array(n), hor = new Float32Array(n);
  const sx = Math.sin(SUN_AZ), sz = -Math.cos(SUN_AZ);
  const radii = [0.9, 2.2, 4.5];
  // A ribbon along the winding centre line; heights are the LOOK land (grid.L: open uplands that run on).
  const L = grid.L, CXJ = grid.CXJ;
  for (let j = 0; j < nz; j++) {
    const gj = j * step, z = Z0 - gj * grid.DZ, f = F(z);
    const ja = Math.max(0, gj - 1), jb = Math.min(NZ - 1, gj + 1), slope = (CXJ[jb] - CXJ[ja]) / (-(jb - ja) * grid.DZ);
    for (let i = 0; i < nx; i++) {
      const gi = i * step, x = X0 + gi * grid.DX + CXJ[gj], o = j * nx + i, go = gj * NX + gi;
      const e = L[go];
      const ia = Math.max(0, gi - 1), ib = Math.min(NX - 1, gi + 1);
      const gu = (L[gj * NX + ib] - L[gj * NX + ia]) / ((ib - ia) * grid.DX);
      const gx = gu, gz = (L[jb * NX + gi] - L[ja * NX + gi]) / (-(jb - ja) * grid.DZ) - slope * gu;
      pos[o * 3] = x; pos[o * 3 + 1] = e; pos[o * 3 + 2] = z;
      const il = 1 / Math.hypot(gx, 1, gz);
      nor[o * 3] = -gx * il; nor[o * 3 + 1] = il; nor[o * 3 + 2] = -gz * il;
      rel[o] = e - f;
      let occ = 0;
      for (let d = 0; d < aoDirs; d++) {
        const a = (d / aoDirs) * 6.2831853, dx = Math.cos(a), dz = Math.sin(a);
        let m = 0;
        for (let r = 0; r < 3; r++) { const s = (grid.look(x + dx * radii[r], z + dz * radii[r]) - e) / radii[r]; if (s > m) m = s; }
        occ += m / (1 + m);
      }
      ao[o] = Math.max(0, 1 - 1.9 * occ / aoDirs);
      let h = -1;
      for (let k = 1; k <= 48; k++) { const t = k * 0.5, s = (grid.look(x + sx * t, z + sz * t) - e) / t; if (s > h) h = s; }
      hor[o] = h;
    }
  }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
  let q = 0;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    idx[q++] = a; idx[q++] = b; idx[q++] = c; idx[q++] = b; idx[q++] = d; idx[q++] = c;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('aRel', new THREE.BufferAttribute(rel, 1));
  geo.setAttribute('aAO', new THREE.BufferAttribute(ao, 1));
  geo.setAttribute('aHor', new THREE.BufferAttribute(hor, 1));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 8, (Z0 + Z1) / 2), 150);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uSun: SUN_U, uSunTan: { value: 0.07 }, uSunCol: { value: lin('#FF6F7C') }, uGlint: { value: COL.sun },
      uSheen: { value: lin('#5A3A9A') }, uSunK: { value: 0.2 },
      uHead: { value: new THREE.Vector3() }, uSad: { value: new THREE.Vector4(SADDLES[0][0] + cx(SADDLES[0][1]), SADDLES[0][1], SADDLES[1][0] + cx(SADDLES[1][1]), SADDLES[1][1]) },   // world x: the saddles are (u, z)
      uRing: { value: 0 }, uPool: { value: new THREE.Vector3(0, 0, 0) }, uLineK: { value: step > 1 ? 0.5 : 1 }, uMinor: { value: step > 1 ? 0.18 : 0.26 },
      uSlab: { value: new THREE.Vector3(SLAB.u + cx(SLAB.z), SLAB.z, 0) }, uPaper: { value: lin('#FFF6FF') },
      c0: { value: lin('#0A0220') }, c1: { value: lin('#1B0A3F') }, c2: { value: lin('#3A1552') },
      uFill: { value: lin('#2A1A6E') }, uLine: { value: COL.muted }, uCyan: { value: COL.cyan }, uAmber: { value: COL.amber },
      uWL: { value: [new THREE.Vector4(0, 0, 1, 0), new THREE.Vector4(0, 0, 1, 0)] }, uWC: { value: [new THREE.Color(), new THREE.Color()] },   // two world light pools (x, z, radius, k): worlds/index.js
      ...fogU(fogDen), ...hazeU(), uZen: { value: SKYC.zen }, uMid: { value: SKYC.mid }, uHor: { value: SKYC.hor }, uPink: { value: COL.pink },
    },
    transparent: blend,                                    // alpha is 1; the mesh draws first among the blended objects (renderOrder -1, the far land -2)
    vertexShader: /* glsl */`
      attribute float aRel; attribute float aAO; attribute float aHor;
      varying vec3 vW; varying vec3 vN; varying float vRel; varying float vAO; varying float vHor;
      void main() { vW = position; vN = normal; vRel = aRel; vAO = aAO; vHor = aHor;
        gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform vec3 uSun, uSunCol, uGlint, uSheen, uHead, uPool, uSlab, uPaper, c0, c1, c2, uFill, uLine, uCyan, uAmber;
      uniform float uSunTan, uRing, uLineK, uMinor, uSunK; uniform vec4 uSad; uniform vec3 uZen, uMid, uHor, uPink; uniform vec4 uWL[2]; uniform vec3 uWC[2];
      varying vec3 vW; varying vec3 vN; varying float vRel; varying float vAO; varying float vHor;
      ${FOG_GLSL}
      ${HAZE_GLSL}
      ${SKY_GLSL}
      // a line of constant screen width w (px); it fades out as lines crowd (fwidth between f0 and f1 periods per px)
      float contour(float f, float w, float f0, float f1) { float fw = fwidth(f); float d = abs(fract(f - 0.5) - 0.5) / max(fw, 1e-5);
        return (1.0 - smoothstep(w - 0.5, w + 0.5, d)) * (1.0 - smoothstep(f0, f1, fw)); }
      void main() {
        vec3 N = normalize(vN); vec3 V = cameraPosition - vW; float dist = length(V); V /= dist;
        float ao = vAO;
        vec3 base = mix(c0, c1, smoothstep(0.0, 2.0, vRel)); base = mix(base, c2, smoothstep(2.0, 7.0, vRel));
        float sh = smoothstep(vHor - 0.035, vHor + 0.035, uSunTan);
        float nl = dot(N, uSun);
        float wrap = clamp((nl + 0.22) / 1.22, 0.0, 1.0);
        float nv = max(dot(N, V), 0.0);
        vec3 col = base * (0.35 + 1.1 * ao) + uFill * ao * (0.16 + 0.34 * N.y);
        col += uSunCol * wrap * sh * uSunK;                                    // low sun: rose light, long shadows
        col += uSheen * pow(1.0 - nv, 3.0) * (0.25 + 0.75 * ao) * 0.5;          // porcelain sheen at grazing angles
        // GGX glint of the low sun: glossy on the floors, matte on the slopes
        float rough = mix(0.46, 0.9, smoothstep(0.02, 0.4, 1.0 - N.y));
        vec3 H = normalize(uSun + V); float nh = max(dot(N, H), 0.0); float a2 = rough * rough * rough * rough;
        float dd = nh * nh * (a2 - 1.0) + 1.0; float D = a2 / (3.14159 * dd * dd);
        float fres = 0.04 + 0.96 * pow(1.0 - max(dot(V, H), 0.0), 5.0);
        col += uGlint * min(D * fres, 3.0) * max(nl, 0.0) * (0.12 + 0.88 * sh) * 0.3;
        // iso-energy contours every 0.25, every fifth one heavier
        float h = vW.y;
        float minor = contour(h / 0.25, 0.5, 0.09, 0.20) * uMinor;
        float major = contour(h / 1.25, 0.7, 0.30, 0.50) * 0.6;
        float line = max(minor, major) * uLineK * (1.0 - smoothstep(90.0, 135.0, dist));   // far contours fade: no stair-steps at the valley head
        vec3 lc = uLine * (0.36 + 0.5 * sh * wrap + 0.3 * ao);
        float nearHead = 1.0 - smoothstep(1.0, 3.0, distance(vW.xz, uHead.xz));
        lc = mix(lc, uCyan * 1.1, nearHead);
        // one amber ring on each of the two saddles
        float r1 = distance(vW.xz, uSad.xy), r2 = distance(vW.xz, uSad.zw);
        float fw = fwidth(r1) + 1e-4;
        float ring = (1.0 - smoothstep(0.0, 1.3 * fw + 0.016, abs(r1 - 1.5))) + (1.0 - smoothstep(0.0, 1.3 * fw + 0.016, abs(r2 - 1.5)));
        // active skills pool: a cyan wash
        vec2 pd = vW.xz - uPool.xy; float pool = uPool.z * exp(-dot(pd, pd) / 4.0);
        col = mix(col, lc, line);
        col = mix(col, uCyan * 0.5, pool * 0.34); col += uCyan * pool * 0.3 * line;   // a cyan floor, no hot core
        col = mix(col, uAmber * 1.15, clamp(ring, 0.0, 1.0) * uRing);
        // a small world over the land darks the ground under it a little and pours its light on it, most on the contour lines
        for (int i = 0; i < 2; i++) { vec2 wd = vW.xz - uWL[i].xy; float wr = uWL[i].z; float wk = uWL[i].w;
          float wq = dot(wd, wd) / (wr * wr);
          col *= 1.0 - 0.4 * wk * exp(-wq * 3.0);
          col += uWC[i] * wk * exp(-wq) * (0.22 + 2.2 * line); }
        // the page: a long shadow away from the low sun, a dark contact line at its foot, and paper light on the ground beside it
        vec2 sq = vW.xz - uSlab.xy; vec2 sd = -normalize(uSun.xz);
        float al = dot(sq, sd), ac = abs(dot(sq, vec2(-sd.y, sd.x)));
        float shadow = (1.0 - smoothstep(1.7, 2.7, ac)) * smoothstep(-0.25, 0.15, al) * (1.0 - smoothstep(1.5, 10.0, al));
        col *= 1.0 - uSlab.z * (0.62 * shadow + 0.3 * exp(-(al * al * 2.0 + max(ac - 2.0, 0.0) * 3.0)));
        col += uPaper * uSlab.z * 0.05 * exp(-dot(sq, sq) / 30.0) * (1.0 - shadow);
        // a faint mirror streak of the page on the glossy floor at its foot
        col += uPaper * vec3(0.72, 0.64, 0.95) * uSlab.z * 0.3 * (1.0 - smoothstep(1.8, 2.2, ac)) * smoothstep(0.0, 0.12, al) * (1.0 - smoothstep(0.12, 1.6, al));
        col = applyFog(col, dist);
        // aerial perspective on the far land: distant ranges go to the horizon's haze (warmer toward the sun), not to black
        float tw = pow(max(dot(normalize(-V.xz), normalize(uSun.xz)), 0.0), 6.0);
        vec3 airC = uFogCol * 1.25 + uHazeC * (0.025 + 0.09 * tw);
        col = mix(col, airC, smoothstep(110.0, 420.0, dist) * 0.92);
        // the farthest land takes the colour of the sky behind it (the sky's own law, without the sun): it melts into the far
        // ranges, so the coarse far grid never shows a pale band or a saw-tooth line against them
        float far = smoothstep(140.0, 340.0, dist);   // from 140: the sun-pass corridor seen from D8 reads as a range, not a notch (S-2)
        if (far > 0.0) {
          vec3 d = -V; float el = degrees(asin(clamp(d.y, -1.0, 1.0)));
          vec3 sky = skyRanges(skyBase(el, tw, uFogCol, uZen, uMid, uHor, uHazeC, uPink), d, el, tw, fwidth(el) * 1.2, uSun, uFogCol, uHor, uHazeC, uPink);
          col = mix(col, sky, far);
        }
        gl_FragColor = vec4(col, 1.0);
        ${OUT_GLSL}
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false; mesh.renderOrder = -1;
  return { mesh, mat };
}

// ---------- far land ----------
// A coarse world grid round the ribbon, drawn with the terrain's own material: the uplands run on and grow into
// ranges with the distance from the valley until the fog takes them. Under the ribbon's middle it sinks out of sight;
// near the ribbon's edge it sits 1.5 (inside) to 0.3 (at the edge, fading out by |u| 46) below the look height.
export function buildFarLand(mat, { spacing = 5, x0 = -340, x1 = 360, z0 = 230, z1 = -600 } = {}) {
  const t0 = performance.now();
  z0 = Z1 + spacing * Math.ceil((z0 - Z1) / spacing);   // a row of the far land lies exactly on the ribbon's far end (z = Z1): no crack behind it
  const nx = Math.round((x1 - x0) / spacing) + 1, nz = Math.round((z0 - z1) / spacing) + 1, n = nx * nz;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), rel = new Float32Array(n), ao = new Float32Array(n), hor = new Float32Array(n);
  const sx = Math.sin(SUN_AZ), sz = -Math.cos(SUN_AZ);
  const sst = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const H = (x, z) => {
    const zc = z > Z0 ? Z0 : z < Z1 ? Z1 : z, au = Math.abs(x - cx(zc));
    const inZ = sst(Z1 + 0.5, Z1 + spacing, z) * (1 - sst(Z0 - spacing, Z0 - 0.5, z));   // only where the ribbon lies over it (the end row itself is not sunk): past its ends the far land IS the land
    // deep under the ribbon's middle, but no deeper than 1.5 within two cells of its edge: a cell that spans the edge
    // (|u| 40) then dips at most about 1.1 (5-unit cells) or 1.6 (8-unit cells) beside it, not 6 to 13 (work/scene/joincheck.mjs)
    return energyLook(x, z) - (30 * (1 - sst(36 - 2 * spacing, 40 - 2 * spacing, au)) + (0.3 + 1.2 * (1 - sst(38, 40, au))) * (1 - sst(40, 46, au))) * inZ;
  };
  for (let j = 0; j < nz; j++) {
    const z = z0 - j * spacing, f = F(Math.max(Z1, Math.min(Z0, z)));
    for (let i = 0; i < nx; i++) {
      // position from H (lowered under the ribbon); shading (normal, height over the floor, horizon) from the land itself,
      // so the lowered strip beside the ribbon's edge is lit like the ribbon, not shadowed by its own offset
      const x = x0 + i * spacing, o = j * nx + i, e = energyLook(x, z);
      const gx = (energyLook(x + 1, z) - energyLook(x - 1, z)) / 2, gz = (energyLook(x, z + 1) - energyLook(x, z - 1)) / 2;
      pos[o * 3] = x; pos[o * 3 + 1] = H(x, z); pos[o * 3 + 2] = z;
      const il = 1 / Math.hypot(gx, 1, gz);
      nor[o * 3] = -gx * il; nor[o * 3 + 1] = il; nor[o * 3 + 2] = -gz * il;
      rel[o] = e - f; ao[o] = 0.92;
      let h = -1;
      for (let k = 1; k <= 8; k++) { const t = k * k * 3.75, s = (energyLook(x + sx * t, z + sz * t) - e) / t; if (s > h) h = s; }   // 8 samples to 240 units (was 20 at 0.6 k^2: S-6 start-up cut)
      hor[o] = h;
    }
  }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
  let q = 0;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    idx[q++] = a; idx[q++] = b; idx[q++] = c; idx[q++] = b; idx[q++] = d; idx[q++] = c;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('aRel', new THREE.BufferAttribute(rel, 1));
  geo.setAttribute('aAO', new THREE.BufferAttribute(ao, 1));
  geo.setAttribute('aHor', new THREE.BufferAttribute(hor, 1));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false; mesh.renderOrder = -2;
  if (typeof window !== 'undefined') window.__farLand = { verts: n, ms: Math.round(performance.now() - t0) };
  return mesh;
}

// ---------- sky + sun ----------
export function buildSky(fogDen) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, depthWrite: false, depthTest: false,
    uniforms: {
      uSun: SUN_U, uRad: { value: 3.75 * Math.PI / 180 }, uTime: { value: 0 }, uArc: { value: 1 },
      zen: { value: SKYC.zen }, mid: { value: SKYC.mid }, hor: { value: SKYC.hor },
      s0: { value: COL.amber }, s1: { value: COL.coral }, s2: { value: COL.pink }, s3: { value: COL.violet },
      ...fogU(fogDen),
    },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      // A full-screen triangle; the ray direction is linear in clip space, so every pixel gets an exact direction.
      void main() { vec3 v = vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.0);
        vDir = transpose(mat3(viewMatrix)) * v; gl_Position = vec4(position.xy, 1.0, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform vec3 uSun, zen, mid, hor, s0, s1, s2, s3, uFogCol; uniform float uRad, uTime, uFogDen, uArc;
      varying vec3 vDir;
      ${SKY_GLSL}
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec3 d = normalize(vDir);
        float el = degrees(asin(clamp(d.y, -1.0, 1.0)));
        float toward = pow(max(dot(normalize(d.xz), normalize(uSun.xz)), 0.0), 6.0);
        // gradient, haze band and, below the horizon, the plain (fog with a faint pink glow; the apron uses the same law)
        vec3 col = skyBase(el, toward, uFogCol, zen, mid, hor, s1, s2);
        // the eclipse sun: striped disc, as the live site's .scene__sun
        vec3 sx = normalize(cross(vec3(0.0, 1.0, 0.0), uSun)); vec3 sy = cross(uSun, sx);
        vec2 p = vec2(dot(d, sx), dot(d, sy)) / sin(uRad);
        float r = length(p) * step(0.0, dot(d, uSun)) + 9.0 * step(dot(d, uSun), 0.0);
        float v = 0.5 - 0.5 * p.y;                               // 0 top .. 1 bottom
        vec3 sc = mix(s0, s1, smoothstep(0.0, 0.28, v)); sc = mix(sc, s2, smoothstep(0.28, 0.6, v)); sc = mix(sc, s3, smoothstep(0.6, 1.0, v));
        float lw = (v - 0.34) / 0.66;                            // 0..1 down the lower 66%
        float ph = (v + uTime * 0.165 / 6.0) / 0.165, pw = fwidth(ph) * 0.75, fp = fract(ph);
        float bar = smoothstep(0.5 - pw, 0.5 + pw, fp) * (1.0 - smoothstep(1.0 - pw, 1.0, fp)) + (1.0 - smoothstep(0.0, pw, fp)) * 0.5;   // antialiased slits
        float mask = smoothstep(0.0, 0.32, lw) * (1.0 - 0.38 * smoothstep(0.52, 0.68, lw) - 0.32 * smoothstep(0.68, 0.84, lw) - 0.3 * smoothstep(0.84, 1.0, lw));
        float slit = bar * mask * step(0.0, lw);
        float aa = fwidth(r) * 1.5;
        float disc = 1.0 - smoothstep(1.0 - aa, 1.0, r);
        float vis = smoothstep(-1.0, 0.3, el);
        col += (s1 * 0.30 + s2 * 0.18) * exp(-max(r - 1.0, 0.0) * 1.1) * vis * (1.0 - disc);      // corona
        col = mix(col, sc * 1.18, disc * (1.0 - slit) * vis);
        // thin pink arc pair, the brand mark's spinner arc
        float ang = atan(p.y, p.x) + uTime * 0.05;
        float arc = smoothstep(0.80, 0.93, abs(cos(ang)));
        float ringd = abs(r - 1.8);
        col += s2 * 0.9 * arc * (1.0 - smoothstep(0.0, aa + 0.012, ringd)) * vis * 0.35 * uArc;   // uArc: 0 while the disc is cut by the frame
        col = skyRanges(col, d, el, toward, fwidth(el) * 1.2, uSun, uFogCol, hor, s1, s2);   // far ranges (SKY_GLSL)
        col += (hash(gl_FragCoord.xy) - 0.5) / 255.0 * 1.5;      // dither: no banding in the dark gradient
        gl_FragColor = vec4(col, 1.0);
        ${OUT_GLSL}
      }`,
  });
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new THREE.Mesh(tri, mat);
  mesh.frustumCulled = false; mesh.renderOrder = -10;
  return { mesh, mat };
}

// ---------- apron ----------
export function buildBackdrop(fogDen) {
  const g = new THREE.Group();
  const fogMat = (hex) => new THREE.ShaderMaterial({
    uniforms: { uCol: { value: lin(hex) }, uHaze: { value: COL.pink }, uSun: SUN_U, ...fogU(fogDen), ...hazeU() },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uCol, uHaze, uSun; varying vec3 vW; ${FOG_GLSL} ${HAZE_GLSL}
      void main(){ vec3 v = vW - cameraPosition; float d = length(v); v /= d;
        vec3 col = applyFog(uCol, d) * 1.12;
        float toward = pow(max(dot(normalize(v.xz), normalize(uSun.xz)), 0.0), 8.0);
        float ae = degrees(asin(v.y)); col += uHaze * exp(-abs(ae) / (ae < 0.0 ? 1.3 : 2.6)) * (0.035 + 0.12 * toward);   // the plain picks up the horizon glow (skyPlain's falloff, but its own 0.12 term and toward pow(.., 8) with no ^1.33)
        gl_FragColor = vec4(col,1.0); ${OUT_GLSL} }`,
  });
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800).rotateX(-Math.PI / 2), fogMat('#150736'));
  apron.position.set(0, -3.02, -72);
  g.add(apron);
  // the far land (buildFarLand) runs on over the apron; the sky's far ranges close the view
  return g;
}

// ---------- trajectory ----------
// A tube of light: its on-screen width is held between uMin and uMax pixels (the radius follows the distance),
// it fades out over the units nearest the eye, and the part behind the head is bright enough for the bloom.
export function buildTrajectory3D(tr, fogDen, { minPx = 1.6, maxPx = 4 } = {}) {
  const pts = [];
  for (let i = 0; i < tr.n; i += 2) pts.push(new THREE.Vector3(tr.x[i], tr.y[i], tr.z[i]));
  const curve = new THREE.CatmullRomCurve3(pts);
  const R = 0.05;
  const geo = new THREE.TubeGeometry(curve, 640, R, 6, false);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uCol: { value: COL.cyan }, uHeadZ: { value: 56 }, uDrawZ: { value: -999 }, uPx: { value: 0.001 }, uMin: { value: minPx }, uMax: { value: maxPx }, uAhead: { value: 1 }, uHot: { value: 2.3 }, ...fogU(fogDen) },
    vertexShader: `uniform float uPx, uMin, uMax; varying vec3 vW; varying float vD; varying float vF;
      void main(){ vec3 c = position - normal * ${R.toFixed(3)}; float d = max(0.01, -(viewMatrix * vec4(c, 1.0)).z);
        float r = clamp(${R.toFixed(3)}, d * uPx * uMin * 0.5, d * uPx * uMax * 0.5);
        vW = c + normal * r; vD = d; vF = max(dot(normal, normalize(cameraPosition - vW)), 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: `uniform vec3 uCol; uniform float uHeadZ, uDrawZ, uAhead, uHot; varying vec3 vW; varying float vD; varying float vF; ${FOG_GLSL}
      void main(){ if (vW.z < uDrawZ) discard;
        float behind = smoothstep(uHeadZ - 0.6, uHeadZ + 0.6, vW.z);
        vec3 col = uCol * mix(1.2, uHot, behind) * mix(0.5, 1.45, vF * vF);   // round: a bright spine, dark flanks
        col = applyFog(col, distance(cameraPosition, vW) * 0.6);
        gl_FragColor = vec4(col, smoothstep(1.6, 7.5, vD) * mix(uAhead, 1.0, behind)); ${OUT_GLSL} }`,
  });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 2;
  return { mesh, mat };
}

// ---------- instanced line segments ----------
// One quad per segment, widened in screen space. Instance data: a (xyz), b (xyz), colour, alpha.
export class Lines {
  // solid (0..1): how much a line covers what is behind it. 0 = purely additive. With solid > 0 a stack of lines
  // converges to colour / solid instead of adding up without limit (the papers bundle shares one neck).
  constructor(capacity, { width = 1.6, additive = true, reveal = false, solid = 0 } = {}) {
    this.capacity = capacity; this.count = 0;
    this.a = new Float32Array(capacity * 3); this.b = new Float32Array(capacity * 3);
    this.c = new Float32Array(capacity * 4);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    this.aA = new THREE.InstancedBufferAttribute(this.a, 3); this.aB = new THREE.InstancedBufferAttribute(this.b, 3);
    this.aC = new THREE.InstancedBufferAttribute(this.c, 4);
    g.setAttribute('aA', this.aA); g.setAttribute('aB', this.aB); g.setAttribute('aC', this.aC);
    g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: solid > 0 ? THREE.CustomBlending : additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      blendSrc: solid > 0 ? THREE.OneFactor : THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uRes: { value: new THREE.Vector2(1, 1) }, uWidth: { value: width }, uRevealZ: { value: -999 }, uGain: { value: 1 } },
      vertexShader: /* glsl */`
        attribute vec3 aA; attribute vec3 aB; attribute vec4 aC;
        uniform vec2 uRes; uniform float uWidth, uRevealZ;
        varying vec4 vC; varying float vSide;
        void main() {
          vec4 va = modelViewMatrix * vec4(aA, 1.0), vb = modelViewMatrix * vec4(aB, 1.0);
          float nz = -0.1;
          vC = aC; vSide = position.y;
          ${reveal ? 'vC.a *= smoothstep(uRevealZ, uRevealZ + 4.0, aB.z);' : ''}
          if (va.z > nz && vb.z > nz) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          if (va.z > nz) va = mix(vb, va, (nz - vb.z) / (va.z - vb.z));
          if (vb.z > nz) vb = mix(va, vb, (nz - va.z) / (vb.z - va.z));
          vec4 ca = projectionMatrix * va, cb = projectionMatrix * vb;
          vec2 dir = (cb.xy / cb.w - ca.xy / ca.w) * uRes;
          float l = length(dir); dir = l > 1e-5 ? dir / l : vec2(1.0, 0.0);
          vec4 c = mix(ca, cb, position.x);
          c.xy += vec2(-dir.y, dir.x) * position.y * (uWidth + 1.0) / uRes * c.w;
          gl_Position = c;
        }`,
      fragmentShader: /* glsl */`
        uniform float uWidth, uGain; varying vec4 vC; varying float vSide;
        void main() {
          float e = 1.0 - smoothstep(uWidth / (uWidth + 1.0) - 0.35, 1.0, abs(vSide));
          gl_FragColor = vec4(vC.rgb * uGain, vC.a * e);
          if (gl_FragColor.a < 0.003) discard;
          ${solid > 0 ? `gl_FragColor = vec4(gl_FragColor.rgb * gl_FragColor.a, gl_FragColor.a * ${solid.toFixed(3)});` : ''}
          ${OUT_GLSL}
        }`,
    });
    this.geo = g;
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false;
  }
  reset() { this.count = 0; }
  seg(ax, ay, az, bx, by, bz, col, alpha) {
    if (this.count >= this.capacity) return;
    const i = this.count++, o = i * 3, p = i * 4;
    this.a[o] = ax; this.a[o + 1] = ay; this.a[o + 2] = az; this.b[o] = bx; this.b[o + 1] = by; this.b[o + 2] = bz;
    this.c[p] = col.r; this.c[p + 1] = col.g; this.c[p + 2] = col.b; this.c[p + 3] = alpha;
  }
  commit() { this.geo.instanceCount = this.count; this.aA.needsUpdate = this.aB.needsUpdate = this.aC.needsUpdate = true; }
}

// ---------- glow points: sparks, trajectory head, pool dots ----------
export class Glows {
  constructor(capacity) {
    this.capacity = capacity; this.count = 0;
    this.p = new Float32Array(capacity * 4); this.c = new Float32Array(capacity * 4);     // xyz + size, rgb + halo
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    this.aP = new THREE.InstancedBufferAttribute(this.p, 4); this.aC = new THREE.InstancedBufferAttribute(this.c, 4);
    g.setAttribute('aP', this.aP); g.setAttribute('aC', this.aC); g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      // premultiplied: the core covers what is behind it (alpha 1), the halo only adds (alpha 0).
      // Sparks that rest in one pool therefore keep their class colour instead of adding up to white.
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uPx: { value: 0.001 }, uHalo: { value: 1 }, uScale: { value: 1 }, uCore: { value: 3.5 } },   // uCore: largest core radius, px
      vertexShader: /* glsl */`
        attribute vec4 aP; attribute vec4 aC; uniform float uPx, uScale; varying vec2 vUv; varying vec4 vC; varying float vS;
        void main() { vec4 mv = viewMatrix * vec4(aP.xyz, 1.0);
          float s = clamp(aP.w * uScale, -mv.z * uPx * 2.6 * uScale, -mv.z * uPx * 26.0);   // between ~2.6 and 26 px
          mv.xy += position.xy * s; vUv = position.xy; vC = aC; vC.rgb *= mix(0.5, 1.0, smoothstep(5.0, 16.0, -mv.z));   // beside the eye a spark is large: dimmed, so it stays in its colour
          vS = s / max(1e-6, -mv.z * uPx); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: /* glsl */`
        uniform float uHalo, uCore; varying vec2 vUv; varying vec4 vC; varying float vS;
        void main() { float r = length(vUv);
          float cr = min(0.24, uCore / vS), aa = max(0.06, 0.8 / vS);
          float core = 1.0 - smoothstep(cr - aa, cr + aa, r);
          float halo = exp(-r * r * 7.0) * (1.0 - smoothstep(0.7, 1.0, r)) * vC.a * uHalo;
          float lit = clamp(max(vC.r, max(vC.g, vC.b)) * 4.0, 0.0, 1.0);        // a spark that has faded out covers nothing
          gl_FragColor = vec4(vC.rgb * (core * 1.25 + 0.75 * halo * halo * (1.0 - core)), core * lit);
          ${OUT_GLSL} }`,
    });
    this.geo = g;
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  reset() { this.count = 0; }
  add(x, y, z, size, col, k, halo) {
    if (this.count >= this.capacity) return;
    const o = this.count++ * 4;
    this.p[o] = x; this.p[o + 1] = y; this.p[o + 2] = z; this.p[o + 3] = size;
    this.c[o] = col.r * k; this.c[o + 1] = col.g * k; this.c[o + 2] = col.b * k; this.c[o + 3] = halo;
  }
  commit() { this.geo.instanceCount = this.count; this.aP.needsUpdate = this.aC.needsUpdate = true; }
}

// ---------- pins: a thin post and a base ring per card ----------
// Light, not solid: additive, at most 2 CSS px wide on screen at any distance (the radius follows the distance, as the
// trajectory tube does), and faded to 15% within 8 units of the eye, so a pin beside the camera is never a pole.
export function buildPins(pins, grid) {
  const n = pins.length, dummy = new THREE.Object3D();
  const pinMat = (R) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uPx: { value: 0.001 } },                   // world units per CSS px at distance 1
    vertexShader: `uniform float uPx; varying vec3 vC;
      void main(){ vec3 c = position - normal * ${R.toFixed(3)}; vec4 wc = instanceMatrix * vec4(c, 1.0);
        float d = max(0.01, -(viewMatrix * wc).z);
        float r = min(${R.toFixed(3)}, d * uPx);            // radius of at most 1 px
        vC = instanceColor * mix(0.15, 1.0, smoothstep(8.0, 16.0, d));
        gl_Position = projectionMatrix * viewMatrix * vec4(wc.xyz + normal * r, 1.0); }`,
    fragmentShader: `varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0); ${OUT_GLSL} }`,
  });
  const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.028, 0.028, 1, 6, 1, true).translate(0, 0.5, 0), pinMat(0.028), n);
  const ring = new THREE.InstancedMesh(new THREE.TorusGeometry(0.5, 0.02, 6, 64).rotateX(Math.PI / 2), pinMat(0.02), n);
  pins.forEach((p, i) => {
    const y = grid.height(p.x, p.z);
    dummy.position.set(p.x, y, p.z); dummy.scale.set(1, p.h, 1); dummy.updateMatrix(); post.setMatrixAt(i, dummy.matrix);
    dummy.position.y = y + 0.08; dummy.scale.set(p.r, 1, p.r); dummy.updateMatrix(); ring.setMatrixAt(i, dummy.matrix);
  });
  const rest = COL.muted.clone().multiplyScalar(0.3), act = COL.amber.clone().multiplyScalar(1.7);
  const setActive = (set) => {
    for (let i = 0; i < n; i++) { const c = set.has(i) ? act : rest; post.setColorAt(i, c); ring.setColorAt(i, c); }
    post.instanceColor.needsUpdate = true; ring.instanceColor.needsUpdate = true;
  };
  setActive(new Set());
  post.frustumCulled = ring.frustumCulled = false;
  const setPx = (px) => { post.material.uniforms.uPx.value = px; ring.material.uniforms.uPx.value = px; };
  return { post, ring, setActive, setPx };
}

// ---------- the page: a white slab with a pictogram of the resume (no text) ----------
// It stands at the end of the valley, is turned 7 degrees, leans back 3 degrees, takes the scene fog, and rises when the head nears it
// (show 0..1). Its shadow and contact line are drawn by the terrain shader (uSlab).
export function buildSlab(grid, eye, fogDen) {
  const x = SLAB.u + cx(SLAB.z), z = SLAB.z, y0 = grid.height(x, z) + 0.16;   // the bowl rises to the sides: the foot stays clear of it
  const mat = new THREE.ShaderMaterial({
    uniforms: { uPaper: { value: lin('#FFF6FF') }, uInk: { value: lin('#2A1A6E') }, uRim: { value: COL.coral }, uShade: { value: lin('#B9A8E8') }, uCyan: { value: COL.cyan }, uGlow: { value: 0.75 }, ...fogU(fogDen) },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vW; void main(){ vUv = uv; vN = normal; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`uniform vec3 uPaper, uInk, uRim, uShade, uCyan; uniform float uGlow; varying vec2 vUv; varying vec3 vN; varying vec3 vW; ${FOG_GLSL}
      float bar(vec2 uv, float y, float h, float x0, float x1) { vec2 a = smoothstep(vec2(x0, y) - 0.004, vec2(x0, y) + 0.004, uv) * (1.0 - smoothstep(vec2(x1, y + h) - 0.004, vec2(x1, y + h) + 0.004, uv)); return a.x * a.y; }
      void main(){ vec3 col;
        if (vN.z > 0.5) { vec2 uv = vec2(vUv.x, 1.0 - vUv.y);                           // uv.y: 0 at the top
          // paper lit from behind and above: bright at the top, in the valley's shade from the middle down
          col = mix(uPaper, uShade, smoothstep(0.0, 0.55, uv.y)) * uGlow * mix(1.0, 0.78, smoothstep(0.5, 1.0, uv.y));
          col += uRim * 0.2 * smoothstep(0.45, 0.0, uv.y);                              // the sun behind it warms the upper sheet
          float head = bar(uv, 0.085, 0.04, 0.11, 0.56);
          float ink = bar(uv, 0.15, 0.012, 0.11, 0.44);
          float ws[9]; ws[0]=0.86; ws[1]=0.80; ws[2]=0.66; ws[3]=0.84; ws[4]=0.74; ws[5]=0.52; ws[6]=0.82; ws[7]=0.70; ws[8]=0.40;
          for (int i = 0; i < 9; i++) { float y = 0.24 + float(i) * 0.068 + floor(float(i) / 3.0) * 0.045; ink += bar(uv, y, 0.014, 0.11, ws[i]); }
          col = mix(col, uInk, clamp(ink, 0.0, 1.0) * 0.45);
          col = mix(col, uCyan * 0.8, head * 0.7);                                      // the name line
          float edge = max(smoothstep(0.972, 0.992, vUv.y), smoothstep(0.978, 0.994, vUv.x));
          col = mix(col, uRim * 2.4, edge);                                             // the sun wraps the top and the sun-side edge (above the bloom threshold)
        } else if (vN.y > 0.5 || vN.x > 0.5) col = uRim * 2.4;                          // top and sun-side faces: rim light
        else col = mix(uShade, uInk, 0.35) * 0.8;                                       // the far side shows the thickness
        col = applyFog(col, distance(cameraPosition, vW) * 0.75);
        gl_FragColor = vec4(col, 1.0); ${OUT_GLSL} }`,
  });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(4.25, 5.5, 0.13).translate(0, 2.75, 0), mat);
  slab.position.set(x, y0, z);
  slab.lookAt(eye.x, y0, eye.z);
  slab.rotateY(-7 * Math.PI / 180);                       // turned a little: the sun-side edge shows its thickness
  slab.rotateX(-3 * Math.PI / 180);
  // show: 0 hidden .. 1 standing. The page rises out of the ground.
  const setShow = (k) => { slab.visible = k > 0.002; slab.scale.y = Math.max(0.002, k); };
  setShow(0);
  return { slab, mat, setShow };
}
