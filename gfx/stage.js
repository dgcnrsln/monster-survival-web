/* Sahne: renderer, gökyüzü ışığı, gölge, ışık havuzu ve sinematik son işlemler */
import * as THREE from 'three';
export const SUN_DIR = new THREE.Vector3(-0.62, 0.56, -0.42).normalize();
export const TIERS = [
  { name: 'DÜŞÜK', pr: 0.8, samples: 2, shadow: 1024, spot: 256, ao: false, bloom: true, lod: true, grass: 0.25, aniso: 2 },
  { name: 'ORTA', pr: 1, samples: 2, shadow: 2048, spot: 512, ao: false, bloom: true, lod: true, grass: 0.6, aniso: 4 },
  { name: 'YÜKSEK', pr: 1.25, samples: 4, shadow: 3072, spot: 1024, ao: true, bloom: true, lod: false, grass: 1, aniso: 8 },
  { name: 'ULTRA', pr: 1.75, samples: 4, shadow: 4096, spot: 2048, ao: true, bloom: true, lod: false, grass: 1, aniso: 16 },
];
export function createStage(canvas, sky) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false });
  if (!renderer.capabilities.isWebGL2) throw new Error('WebGL2 yok');
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = false;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0.018, 0.02, 0.024); scene.fog = new THREE.Fog(new THREE.Color(0.075, 0.072, 0.074), 40, 92);
  const camera = new THREE.PerspectiveCamera(36, 1, 4, 160);
  const sun = new THREE.DirectionalLight(0xffbd8a, 4.1); sun.castShadow = true; scene.add(sun, sun.target); const sc = sun.shadow.camera; sc.left = -31; sc.right = 31; sc.top = 27; sc.bottom = -27; sc.near = 1; sc.far = 130; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; sun.shadow.radius = 2.4;
  const fill = new THREE.HemisphereLight(0x7f93b4, 0x4a3a2c, 0.75); scene.add(fill);
  const torch = new THREE.SpotLight(0xfff0d8, 0, 30, 0.46, 0.75, 1.1); torch.castShadow = true; torch.shadow.camera.near = 0.6; torch.shadow.camera.far = 30; torch.shadow.bias = -0.002; torch.shadow.normalBias = 0.03; scene.add(torch, torch.target);
  // Işık sayısı ve gölge düzeni hep sabit: değişirse bütün gölgelendiriciler yeniden derlenir ve oyun donar
  const lamps = Array.from({ length: 6 }, () => { const l = new THREE.PointLight(0xffffff, 0, 10, 1.6); l.position.set(0, -50, 0); scene.add(l); return l; });
  /* gökyüzünden çevre ışığı: kapalı hava + ufuktaki akşam kızıllığı */
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { a: { value: sky.day }, b: { value: sky.over }, sun: { value: SUN_DIR } }, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0); }',
    fragmentShader: `uniform sampler2D a, b; uniform vec3 sun; varying vec3 vP; vec3 dec(vec3 c){ c = pow(c, vec3(2.2)); return c / max(1.0 - c, 0.004); } void main(){ vec3 d = normalize(vP); float el = asin(clamp(d.y, 0.0, 1.0)) / 1.5707963; vec2 uv = vec2(fract(atan(d.x, -d.z) / 6.2831853 + 0.5), clamp(el, 0.003, 0.997)); vec3 c = dec(textureLod(b, uv, 0.0).rgb) * vec3(0.62,0.74,0.95) * 0.5 + min(dec(textureLod(a, uv, 0.0).rgb), vec3(9.0)) * vec3(1.0,0.72,0.5) * 0.28;
      float s = max(dot(d, normalize(vec3(sun.x, 0.22, sun.z))), 0.0); c += vec3(1.0,0.45,0.18) * pow(s, 5.0) * 1.6; vec3 g = vec3(0.10,0.082,0.066) * 0.7; c = mix(g, c, smoothstep(-0.04, 0.05, d.y)); gl_FragColor = vec4(c, 1.0); }` });
  { const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat); m.frustumCulled = false; s.add(m); const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(s, 0.01, 0.1, 100).texture; p.dispose(); }

  /* son işlem */
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.BufferGeometry()); quad.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3)); quad.frustumCulled = false;
  const pass = (fs, uniforms) => new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 uv_; void main(){ uv_ = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 uv_;\n' + fs });
  const draw = (m, rt) => { quad.material = m; renderer.setRenderTarget(rt); renderer.render(quad, quadCam); }, hf = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false };
  let main = null, aoA = null, aoB = null, bl = [], q = TIERS[2], scale = 1, W = 1, H = 1; const v2 = () => ({ value: new THREE.Vector2() });
  const aoMat = pass(`uniform sampler2D dep; uniform vec4 pj; uniform vec2 nf, px; float lz(vec2 u){ float d = texture2D(dep, u).x; return nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); } vec3 vp(vec2 u){ float z = lz(u); return vec3((u * 2.0 - 1.0) * pj.xy * z, -z); }
    void main(){ vec3 p = vp(uv_); vec3 r = vp(uv_ + vec2(px.x, 0.0)) - p, l = p - vp(uv_ - vec2(px.x, 0.0)), t = vp(uv_ + vec2(0.0, px.y)) - p, b = p - vp(uv_ - vec2(0.0, px.y)); vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
      float rn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853, occ = 0.0; vec2 rad = vec2(1.0) / (pj.xy * -p.z) * 0.5;
      for (int i = 0; i < 14; i++) { float k = (float(i) + 0.5) / 14.0, a = rn + float(i) * 2.3999632; vec3 s = vp(uv_ + vec2(cos(a), sin(a)) * rad * k) - p; float d2 = dot(s, s); occ += max(0.0, dot(s, n) - 0.03 - 0.0012 * -p.z) / (d2 + 0.02) * smoothstep(1.7, 0.2, d2) * 0.5; }
      gl_FragColor = vec4(clamp(1.0 - occ / 14.0 * 3.4, 0.0, 1.0), -p.z / 100.0, 0.0, 1.0); }`, { dep: { value: null }, pj: { value: new THREE.Vector4() }, nf: v2(), px: v2() });
  const aoBlur = pass('uniform sampler2D t; uniform vec2 d; void main(){ vec2 c = texture2D(t, uv_).xy; float s = c.x, w = 1.0; for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 v = texture2D(t, uv_ + d * float(i)).xy; float k = exp(-abs(v.y - c.y) * 220.0) * exp(-float(i * i) * 0.12); s += v.x * k; w += k; } gl_FragColor = vec4(s / w, c.y, 0.0, 1.0); }', { t: { value: null }, d: v2() });
  const down = pass(`uniform sampler2D t; uniform vec2 px; uniform float first; vec3 s(float x, float y){ vec3 c = texture2D(t, uv_ + vec2(x, y) * px).rgb; return first > 0.5 ? min(max(c, 0.0), vec3(18.0)) : c; } void main(){ vec3 c = s(0.0,0.0) * 0.25 + (s(-1.0,-1.0) + s(1.0,-1.0) + s(-1.0,1.0) + s(1.0,1.0)) * 0.125 + (s(-2.0,0.0) + s(2.0,0.0) + s(0.0,-2.0) + s(0.0,2.0)) * 0.0625; if (first > 0.5) { float l = max(c.r, max(c.g, c.b)); c *= max(l - 0.85, 0.0) / max(l, 1e-3); } gl_FragColor = vec4(c, 1.0); }`, { t: { value: null }, px: v2(), first: { value: 0 } });
  const up = pass('uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3(0.0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += texture2D(t, uv_ + vec2(float(x), float(y)) * px).rgb * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0); gl_FragColor = vec4(c / 16.0, 1.0); }', { t: { value: null }, px: v2() }); up.blending = THREE.AdditiveBlending; up.transparent = true;
  const fin = pass(`uniform sampler2D t, ao, bloom; uniform float useAO, useBloom, exposure, time, asp, hurt, ca;
    vec3 aces(vec3 v){ const mat3 A = mat3(0.59719,0.07600,0.02840,0.35458,0.90834,0.13383,0.04823,0.01566,0.83777); const mat3 B = mat3(1.60475,-0.10208,-0.00327,-0.53108,1.10813,-0.07276,-0.07367,-0.00605,1.07602); v = A * v; vec3 a = v * (v + 0.0245786) - 0.000090537, b = v * (0.983729 * v + 0.4329510) + 0.238081; return clamp(B * (a / b), 0.0, 1.0); }
    void main(){ vec2 q0 = uv_ - 0.5; vec2 o = q0 * dot(q0, q0) * (0.004 + ca * 0.03); vec3 c = vec3(texture2D(t, uv_ - o).r, texture2D(t, uv_).g, texture2D(t, uv_ + o).b); if (useAO > 0.5) c *= mix(0.12, 1.0, texture2D(ao, uv_).x);
      if (useBloom > 0.5) c += texture2D(bloom, uv_).rgb * 0.11; vec2 q = q0 * vec2(mix(1.0, asp, 0.35), 1.0); c *= exposure * (1.0 - dot(q, q) * 0.95); c = aces(c); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, 0.93 - hurt * 0.45); c *= mix(vec3(0.93, 1.0, 1.08), vec3(1.05, 1.0, 0.92), smoothstep(0.05, 0.6, l)); c = mix(c, c * c * (3.0 - 2.0 * c), 0.2);
      c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); c += (fract(sin(dot(gl_FragCoord.xy + fract(time) * 91.7, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.024; gl_FragColor = vec4(c, 1.0); }`, { t: { value: null }, ao: { value: null }, bloom: { value: null }, useAO: { value: 0 }, useBloom: { value: 0 }, exposure: { value: 1.35 }, time: { value: 0 }, asp: { value: 1 }, hurt: { value: 0 }, ca: { value: 0 } });
  function alloc() {
    for (const r of [main, aoA, aoB, ...bl]) { r?.depthTexture?.dispose(); r?.dispose(); } const pr = Math.min(window.devicePixelRatio || 1, q.pr) * scale, w = Math.max(2, Math.round(W * pr)), h = Math.max(2, Math.round(H * pr)); renderer.setPixelRatio(1); renderer.setSize(w, h, false);
    main = new THREE.WebGLRenderTarget(w, h, { ...hf, depthBuffer: true, samples: q.samples }); if (q.ao) { main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); aoA = new THREE.WebGLRenderTarget(w >> 1, h >> 1, { ...hf }); aoB = aoA.clone(); } else aoA = aoB = null;
    bl = []; if (q.bloom) for (let i = 0, a = w >> 1, b = h >> 1; i < 6 && a > 8 && b > 8; i++, a >>= 1, b >>= 1) bl.push(new THREE.WebGLRenderTarget(a, b, { ...hf }));
  }
  const on = [];
  function setTier(t, s = 1) {
    q = t; scale = s; if (sun.shadow.mapSize.x !== q.shadow) { sun.shadow.mapSize.set(q.shadow, q.shadow); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    if (torch.shadow.mapSize.x !== q.spot) { torch.shadow.mapSize.set(q.spot, q.spot); torch.shadow.map?.dispose(); torch.shadow.map = null; }
    alloc(); on.forEach((f) => f(q));
  }
  function render() {
    renderer.info.reset(); renderer.setRenderTarget(main); renderer.clear(); renderer.render(scene, camera);
    if (q.ao) { const u = aoMat.uniforms, t = Math.tan(camera.fov * Math.PI / 360); u.dep.value = main.depthTexture; u.pj.value.set(t * camera.aspect, t, 0, 0); u.nf.value.set(camera.near, camera.far); u.px.value.set(1 / main.width, 1 / main.height); draw(aoMat, aoA); aoBlur.uniforms.t.value = aoA.texture; aoBlur.uniforms.d.value.set(1 / aoA.width, 0); draw(aoBlur, aoB); aoBlur.uniforms.t.value = aoB.texture; aoBlur.uniforms.d.value.set(0, 1 / aoA.height); draw(aoBlur, aoA); }
    if (bl.length) { let src = main; bl.forEach((r, i) => { down.uniforms.t.value = src.texture; down.uniforms.px.value.set(1 / src.width, 1 / src.height); down.uniforms.first.value = i ? 0 : 1; draw(down, r); src = r; }); renderer.autoClear = false; for (let i = bl.length - 1; i > 0; i--) { up.uniforms.t.value = bl[i].texture; up.uniforms.px.value.set(1 / bl[i].width, 1 / bl[i].height); draw(up, bl[i - 1]); } renderer.autoClear = true; }
    const f = fin.uniforms; f.t.value = main.texture; f.ao.value = aoA?.texture ?? null; f.bloom.value = bl[0]?.texture ?? null; f.useAO.value = q.ao ? 1 : 0; f.useBloom.value = bl.length ? 1 : 0; f.asp.value = camera.aspect; draw(fin, null);
  }
  /* bütün malzemeleri yükleme ekranındayken derle */
  const warm = async () => { renderer.setRenderTarget(main); renderer.compile(scene, camera); renderer.setRenderTarget(null); };
  return { warm, renderer, scene, camera, sun, fill, torch, post: fin.uniforms, setTier, render, onTier: (f) => on.push(f), get tier() { return q; }, get lamps() { return lamps; }, resize(w, h) { W = w; H = h; camera.aspect = w / h; camera.updateProjectionMatrix(); alloc(); }, placeSun(x, z) { const s = 62 / Math.min(q.shadow, 4096); x = Math.round(x / s) * s; z = Math.round(z / s) * s; sun.target.position.set(x, 0, z); sun.position.copy(SUN_DIR).multiplyScalar(70).add(sun.target.position); } };
}
export function autoQuality(stage, onChange) {
  const steps = [[3, 1], [2, 1], [2, 0.8], [1, 1], [1, 0.8], [0, 1], [0, 0.75]]; let i = 1, acc = 0, n = 0, cool = 3, on = true;
  const apply = () => { stage.setTier(TIERS[steps[i][0]], steps[i][1]); onChange?.(); };
  return { set(m) { on = m === 'auto'; i = on ? 1 : steps.findIndex((s) => s[0] === +m); acc = n = 0; cool = 3; apply(); }, tick(dt) { if (!on || document.hidden || dt > 0.25) { acc = n = 0; return; } if ((cool -= dt) > 0) return; acc += dt; n++; if (acc > 2.5) { const f = n / acc; acc = n = 0; if (f < 48 && i < steps.length - 1) { i = Math.min(steps.length - 1, i + (f < 28 ? 2 : 1)); cool = 3; apply(); } } } };
}
