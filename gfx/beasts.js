/* Yaratık çizimi: her tür tek çizim çağrısı (kemik matrisleri dokuda), PBR deri malzemesi */
import * as THREE from 'three';
import { Rig, POSE } from './pose.js';

const lin = (h) => new THREE.Color(h);
/* A: ana deri, B: ikincil (zırh/bez/zar), H: kemik/boynuz, G: ışıyan */
export const LOOK = {
  soldier: { p: [['#6b6a50', '#34382a', '#17191b', '#a87c60']], rough: [0.88, 0.82, 0.5, 0.6], metal: [0, 0, 0.35, 0], em: [0], camo: 1, detail: [5, 0.5] },
  walker: { p: [['#8f8a72', '#4b3f34', '#cdbf9b', '#ff4a1c']], rough: [0.55, 0.85, 0.5, 0.3], metal: [0, 0, 0, 0], em: [5], veins: 0.55, detail: [3.2, 0.9] },
  runner: { p: [['#6e3026', '#2a120e', '#d6c6a4', '#ffb02e']], rough: [0.38, 0.5, 0.45, 0.3], metal: [0, 0, 0, 0], em: [6], veins: 0.7, detail: [3.6, 1.1] },
  brute: { p: [['#735448', '#5d6166', '#cbb993', '#ff7a18']], rough: [0.55, 0.44, 0.5, 0.3], metal: [0, 0.85, 0, 0], em: [6], veins: 0.5, detail: [2.2, 1.0] },
  flyer: { p: [['#3d2a35', '#5e2f38', '#c9b48e', '#ff2440']], rough: [0.45, 0.5, 0.45, 0.25], metal: [0, 0, 0, 0], em: [5], veins: 0.8, detail: [4, 0.8] },
  bomber: { p: [['#8d8052', '#6b4b34', '#cfc09a', '#ff7d1a']], rough: [0.42, 0.4, 0.5, 0.25], metal: [0, 0, 0, 0], em: [1.6], pulse: 1, veins: 0.8, detail: [2.6, 1.0] },
  spitter: { p: [['#5d6b3c', '#2a321d', '#cfc39c', '#a9dc2c']], rough: [0.4, 0.45, 0.5, 0.2], metal: [0, 0, 0, 0], em: [0.75], pulse: 0.5, veins: 0.6, detail: [3.2, 1.0] },
  splitter: { p: [['#4d6e68', '#1b3536', '#cfd8c4', '#52e8d2']], rough: [0.22, 0.3, 0.4, 0.2], metal: [0, 0, 0, 0], em: [0.7], pulse: 0.6, veins: 1, detail: [2.4, 0.9] },
  mini: { p: [['#567a72', '#1d3a39', '#cfd8c4', '#5cf0da']], rough: [0.22, 0.3, 0.4, 0.2], metal: [0, 0, 0, 0], em: [0.8], pulse: 0.6, veins: 1, detail: [2.2, 0.8] },
  leaper: { p: [['#54404f', '#1d1722', '#c4b18c', '#7dff3c']], rough: [0.45, 0.25, 0.32, 0.25], metal: [0, 0.15, 0, 0], em: [5], veins: 0.6, detail: [3.4, 1.0] },
  behemoth: { p: [['#7d4a3e', '#a07058', '#d8c7a2', '#ffc21f'], ['#5b4272', '#8d5fb4', '#c8dfe6', '#3ff0ff']], rough: [0.46, 0.36, 0.45, 0.3], metal: [0, 0, 0, 0], em: [6], veins: 0.8, detail: [2.4, 1.1] },
  colossus: { p: [['#3b3a3a', '#6a6e72', '#8d8a80', '#ff5a10'], ['#3f3226', '#8a7440', '#b09a6a', '#ff1f14']], rough: [0.8, 0.4, 0.5, 0.4], metal: [0.1, 0.9, 0.6, 0], em: [4.2], pulse: 0.5, veins: 0, detail: [2.0, 1.1] },
  plague: { p: [['#6c7640', '#44502a', '#cfc79a', '#a8e030'], ['#3a6c6a', '#23484a', '#cfd8c4', '#38ecc8']], rough: [0.32, 0.36, 0.5, 0.18], metal: [0, 0, 0, 0], em: [0.65], pulse: 0.7, veins: 1, detail: [2.2, 1.1] },
  skyterror: { p: [['#4a3f4c', '#7a3a34', '#cbb890', '#ffa51f'], ['#23343f', '#2f6c7a', '#cfe4ea', '#ff3a3a']], rough: [0.42, 0.5, 0.42, 0.3], metal: [0, 0, 0, 0], em: [6], veins: 0.9, detail: [2.8, 1.0] },
  hydra: { p: [['#3a525c', '#5e3d48', '#d6cba6', '#ff5e8a'], ['#5a2f3a', '#8a5a2c', '#e0d2aa', '#ffb12a']], rough: [0.26, 0.35, 0.45, 0.25], metal: [0, 0, 0, 0], em: [1.5], pulse: 0.6, veins: 0.7, detail: [2.4, 1.1] },
  apex: { p: [['#3d3040', '#1f1a26', '#cdbb98', '#b14bff'], ['#4a2c28', '#1c1110', '#e2cba0', '#ff5514']], rough: [0.4, 0.26, 0.34, 0.25], metal: [0, 0.15, 0, 0], em: [5], pulse: 0.5, veins: 0.7, detail: [2.6, 1.1] },
};

/* Deri ayrıntısı: RG = eğim, B = yükseklik, A = iri leke. Döşenebilir. */
export function detailTexture(N = 256) {
  const H = new Float32Array(N * N), B = new Float32Array(N * N), hash = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const vn = (u, v, f, s) => { const x = u * f, y = v * f, X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, k = (i, j) => hash((X + i) % f, (Y + j) % f, s), S = (t) => t * t * (3 - 2 * t), A = k(0, 0) + (k(1, 0) - k(0, 0)) * S(a), C = k(0, 1) + (k(1, 1) - k(0, 1)) * S(a); return A + (C - A) * S(b); };
  const cell = (u, v, f, s) => { const x = u * f, y = v * f, X = Math.floor(x), Y = Math.floor(y); let d1 = 9, d2 = 9; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = (X + i + f) % f, cy = (Y + j + f) % f, px = X + i + hash(cx, cy, s), py = Y + j + hash(cx, cy, s + 1), d = Math.hypot(px - x, py - y); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return d2 - d1; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, wu = u + (vn(u, v, 6, 9) - 0.5) * 0.06, wv = v + (vn(u, v, 6, 19) - 0.5) * 0.06, c1 = Math.min(1, cell((wu + 1) % 1, (wv + 1) % 1, 14, 3) * 2.6), c2 = Math.min(1, cell((wu + 1) % 1, (wv + 1) % 1, 34, 5) * 2.4), w = Math.abs(vn(u, v, 10, 31) - 0.5) * 2; H[y * N + x] = c1 * 0.5 + c2 * 0.28 + w * 0.35 + vn(u, v, 64, 7) * 0.12; B[y * N + x] = vn(u, v, 4, 41) * 0.5 + vn(u, v, 9, 43) * 0.3 + vn(u, v, 21, 47) * 0.2; }
  const d = new Uint8Array(N * N * 4), g = (x, y) => H[((y + N) % N) * N + (x + N) % N];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; d[i] = 128 + Math.max(-127, Math.min(127, (g(x - 1, y) - g(x + 1, y)) * 150)); d[i + 1] = 128 + Math.max(-127, Math.min(127, (g(x, y - 1) - g(x, y + 1)) * 150)); d[i + 2] = Math.min(255, H[y * N + x] * 205); d[i + 3] = B[y * N + x] * 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export async function loadCreatures(url) { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); let b = await r.arrayBuffer(); const h = new Uint8Array(b, 0, 2); if (h[0] === 0x1f && h[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); return parseCreatures(b); }
export function parseCreatures(buf) {
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o = 4 + n, out = {};
  for (const h of head) { const V = h.V; h.arr = { position: [new Int16Array(buf, o + h.pos, V * 4), true], normal: [new Int8Array(buf, o + h.nor, V * 4), true], si: [new Uint8Array(buf, o + h.si, V * 4), false], sw: [new Uint8Array(buf, o + h.sw, V * 4), true], mt: [new Uint8Array(buf, o + h.m, V * 4), true], ex: [new Uint8Array(buf, o + h.x, V * 4), true] }; h.index = new Uint16Array(buf, o + h.idx, h.T * 3); out[h.name] = h; }
  return out;
}

const SKIN_PARS = `
attribute vec4 si; attribute vec4 sw; uniform highp sampler2D boneT; uniform float posS, NB;
mat4 bm(int b){ int r = gl_InstanceID; vec4 a = texelFetch(boneT, ivec2(b*3, r), 0), c = texelFetch(boneT, ivec2(b*3+1, r), 0), d = texelFetch(boneT, ivec2(b*3+2, r), 0); return mat4(a.x,c.x,d.x,0., a.y,c.y,d.y,0., a.z,c.z,d.z,0., a.w,c.w,d.w,1.); }
mat4 skinM(){ return bm(int(si.x))*sw.x + bm(int(si.y))*sw.y + (sw.z > 0. ? bm(int(si.z))*sw.z : mat4(0.)) + (sw.w > 0. ? bm(int(si.w))*sw.w : mat4(0.)); }`;

export const G = { time: { value: 0 }, detail: { value: null } };

function material(name, U) {
  const L = LOOK[name], m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  const pal = []; for (const p of [L.p[0], L.p[1] || L.p[0]]) for (const c of p) pal.push(lin(c));
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { pal: { value: pal }, vR: { value: new THREE.Vector4(...L.rough) }, vMe: { value: new THREE.Vector4(...L.metal) }, uE: { value: new THREE.Vector4(L.em[0], L.pulse || 0, L.veins || 0, L.camo || 0) }, uD: { value: new THREE.Vector2(...L.detail) }, detailT: G.detail, gt: G.time });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SKIN_PARS + '\nattribute vec4 mt; attribute vec4 ex; varying vec4 vMt; varying vec4 vEx, vFx, vFy; varying vec3 vP0, vN0; varying mat3 vSk; mat4 SM;')
      .replace('#include <beginnormal_vertex>', 'SM = skinM(); vec3 objectNormal = mat3(SM) * normal; vMt = mt; vEx = ex; vFx = texelFetch(boneT, ivec2(int(NB)*3, gl_InstanceID), 0); vFy = texelFetch(boneT, ivec2(int(NB)*3+1, gl_InstanceID), 0); vP0 = position * posS; vN0 = normal; vSk = mat3(viewMatrix) * mat3(SM);')
      .replace('#include <begin_vertex>', 'vec3 transformed = (SM * vec4(position * posS, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D detailT; uniform vec3 pal[8]; uniform vec4 vR, vMe, uE; uniform vec2 uD; uniform float gt; varying vec4 vMt; varying vec4 vEx, vFx, vFy; varying vec3 vP0, vN0; varying mat3 vSk; vec4 dA, dB; vec3 dG; float gGlow;
      void triD(){ vec3 w = pow(abs(normalize(vN0)), vec3(4.0)); w /= w.x + w.y + w.z; vec3 p = vP0 * uD.x; vec4 a = texture2D(detailT, p.zy), b = texture2D(detailT, p.xz + 0.37), c = texture2D(detailT, p.xy + 0.71); dA = a * w.x + b * w.y + c * w.z; dB = texture2D(detailT, p.zy * 0.23 + 0.1) * w.x + texture2D(detailT, p.xz * 0.23) * w.y + texture2D(detailT, p.xy * 0.23 + 0.5) * w.z;
        dG = vec3(0.0, a.y - 0.5, a.x - 0.5) * w.x + vec3(b.x - 0.5, 0.0, b.y - 0.5) * w.y + vec3(c.x - 0.5, c.y - 0.5, 0.0) * w.z; }`)
      .replace('#include <color_fragment>', `triD(); vec4 M = vMt / max(dot(vMt, vec4(1.0)), 0.01); int po = int(vFx.w + 0.5) * 4; float ds = vFx.z;
        if (ds > 0.0) { float q = dA.b * 0.55 + dB.a * 0.75 - 0.12; if (q < ds) discard; }
        vec3 cA = pal[po], cB = pal[po+1], cH = pal[po+2], cG = pal[po+3]; float cav = smoothstep(0.1, 0.75, dA.b), blot = dB.a;
        if (uE.w > 0.5) { float n1 = texture2D(detailT, vP0.xy * 0.9 + vP0.z * 0.5).a, n2 = texture2D(detailT, vP0.zy * 1.3 + 0.4).a; vec3 cm = cA; cm = mix(cm, vec3(0.062,0.066,0.034), smoothstep(0.5, 0.53, n1)); cm = mix(cm, vec3(0.085,0.05,0.026), smoothstep(0.56, 0.59, n2)); cA = cm; cB *= 0.8 + 0.4 * n1; }
        else { cA = mix(cA * vec3(0.52,0.42,0.40), cA * 1.18, smoothstep(0.25, 0.7, blot)); float vn = 1.0 - smoothstep(0.0, 0.07, abs(texture2D(detailT, vP0.zy * 0.55 + vP0.x * 0.3).a - 0.5)); cA = mix(cA, cA * vec3(0.55, 0.28, 0.32), vn * uE.z * 0.55); cB = mix(cB, cB * vec3(0.6, 0.42, 0.4), smoothstep(0.55, 0.3, blot) * step(vMe.y, 0.5)); if (vMe.y > 0.5) { float ru = smoothstep(0.5, 0.68, blot + (dA.b - 0.5) * 0.3); cB = mix(cB, vec3(0.13, 0.052, 0.02), ru); M.y *= 1.0; gGlow = ru; } cH = mix(cH * vec3(0.42,0.3,0.2), cH, smoothstep(0.2, 0.75, vEx.x * 0.7 + blot * 0.5)); }
        vec3 col = cA * M.x + cB * M.y + cH * M.z + cG * M.w * (uE.x > 0.0 ? 0.42 : 1.0); col *= mix(0.55, 1.08, cav); col = mix(col, vec3(0.075, 0.007, 0.006), vEx.y * 0.93); col *= mix(vec3(0.6, 0.45, 0.42), vec3(1.0), smoothstep(0.2, 0.95, vEx.x));
        col = mix(col, vec3(0.012, 0.010, 0.009), vFx.y * 0.8); col = mix(col, vec3(0.05, 0.006, 0.005), smoothstep(0.62, 0.45, blot + (1.0 - vFy.x) * 0.0) * vFy.y * (1.0 - M.w)); diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = dot(M, vR); roughnessFactor = clamp(roughnessFactor + (0.5 - dA.b) * 0.22 + (dB.a - 0.5) * 0.25 + (vMe.y > 0.5 ? gGlow * M.y * 0.4 : 0.0), 0.12, 1.0); roughnessFactor = mix(roughnessFactor, 0.16, vEx.y);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = dot(M, vMe) * (1.0 - vEx.y) * (vMe.y > 0.5 ? 1.0 - gGlow * M.y : 1.0);')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + vSk * dG * uD.y * (1.0 - M.w) / max(length(vSk[0]), 1e-4));')
      .replace('#include <emissivemap_fragment>', `float pu = 1.0 + uE.y * (0.5 * sin(gt * 5.0 + vP0.x * 6.0 + vFy.z) + vFy.w * 3.0); float gm = uE.x > 3.5 ? 1.0 : mix(0.12, 1.15, smoothstep(0.38, 0.68, dB.a)) * smoothstep(0.02, 0.5, dA.b + 0.15) * (0.45 + 0.75 * pow(saturate(dot(normal, normalize(vViewPosition))), 1.5)); totalEmissiveRadiance = cG * M.w * uE.x * gm * pu * (1.0 - vFx.y * 0.8) * vFy.x; float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
        totalEmissiveRadiance += vec3(1.0, 0.82, 0.62) * vFx.x * 0.65 * (0.35 + rim); totalEmissiveRadiance += vec3(1.0, 0.24, 0.03) * vFx.y * smoothstep(0.52, 0.72, dA.b + sin(gt * 9.0 + vP0.y * 14.0) * 0.12) * 1.6; if (ds > 0.0) { float q = dA.b * 0.55 + dB.a * 0.75 - 0.12; totalEmissiveRadiance += vec3(1.0, 0.25, 0.04) * smoothstep(0.05, 0.0, q - ds) * vFy.w * 3.0; }`)
      .replace('#include <aomap_fragment>', 'float aoK = vEx.x; reflectedLight.indirectDiffuse *= aoK; reflectedLight.indirectSpecular *= aoK * aoK; reflectedLight.directDiffuse *= mix(0.6, 1.0, aoK); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(0.10, 0.028, 0.02) * (1.0 - dot(M, vMe)) * step(uE.w, 0.5) * rim * 2.0;');
  };
  m.customProgramCacheKey = () => 'beast'; return m;
}

/* Bir yaratık türünün bütün örnekleri */
export class Herd {
  constructor(defs, name, cap, scene, { lod = false } = {}) {
    const d = defs[name], lo = defs[name + '_lo'] || d; this.name = name; this.def = d; this.rig = new Rig(d); this.meta = d.meta; this.J = d.meta.j; this.pose = POSE[d.rig]; this.cap = cap; this.n = 0; const NB = d.bones.length; this.stride = (NB * 3 + 2) * 4; this.NB = NB;
    this.data = new Float32Array(this.stride * cap); this.tex = new THREE.DataTexture(this.data, NB * 3 + 2, cap, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true;
    const U = (h) => ({ boneT: { value: this.tex }, posS: { value: h.sc }, NB: { value: NB } });
    const geo = (h) => { const g = new THREE.InstancedBufferGeometry(); for (const k in h.arr) { const [a, n] = h.arr[k]; const ib = new THREE.InterleavedBuffer(a, 4); g.setAttribute(k, new THREE.InterleavedBufferAttribute(ib, k === 'position' || k === 'normal' ? 3 : 4, 0, n)); } g.setIndex(new THREE.BufferAttribute(h.index, 1)); g.instanceCount = 0; return g; };
    const mk = (h) => { const M = new THREE.Mesh(geo(h), material(name, U(h))); M.frustumCulled = false; M.receiveShadow = true; scene.add(M); return M; };
    this.hi = mk(d); this.lo = lo === d ? this.hi : mk(lo);
    // gölgeyi hafif model atar
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); const u = U(lo); dm.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SKIN_PARS).replace('#include <begin_vertex>', 'vec3 transformed = (skinM() * vec4(position * posS, 1.0)).xyz;'); }; dm.customProgramCacheKey = () => 'beastD';
    this.sh = new THREE.Mesh(this.lo.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); this.sh.customDepthMaterial = dm; this.sh.frustumCulled = false; this.sh.castShadow = true; this.sh.material.visible = true; this.sh.layers.set(0); scene.add(this.sh);
    this.sh.onBeforeRender = () => {}; { const mb = this.sh.material; mb.onBeforeCompile = (s) => { s.vertexShader = 'void main(){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }'; s.fragmentShader = 'void main(){ gl_FragColor = vec4(0.0); }'; }; }
    this.useLo = lod; this.M = new Float32Array(12);
  }
  begin() { this.n = 0; }
  /* st: poz durumu, m: kök matris, fx: {flash,burn,dis,pal,glow,blood,seed,pulse} */
  push(st, m, fx) { if (this.n >= this.cap) return; const R = this.rig, a = this.n++ * this.stride; R.reset(); this.pose(R, this.J, this.meta, st); if (st.after) st.after(R); R.write(this.data, a, m); const k = a + this.NB * 12, D = this.data; D[k] = fx.flash || 0; D[k + 1] = fx.burn || 0; D[k + 2] = fx.dis || 0; D[k + 3] = fx.pal || 0; D[k + 4] = fx.glow ?? 1; D[k + 5] = fx.blood || 0; D[k + 6] = fx.seed || 0; D[k + 7] = fx.pulse || 0; }
  end() { const n = this.n, L = this.useLo; this.hi.geometry.instanceCount = L ? 0 : n; this.hi.visible = !L && n > 0; if (this.lo !== this.hi) { this.lo.visible = L && n > 0; } this.lo.geometry.instanceCount = n; this.sh.visible = n > 0; if (n) this.tex.needsUpdate = true; }
}
