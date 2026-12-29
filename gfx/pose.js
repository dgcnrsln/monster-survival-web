/* İskelet pozu: yerel dönüşlerden kemik matrisleri + iki kemikli IK. Model uzayı: +X ön, +Y yukarı, +Z sağ. */
const S = Math, TAU = S.PI * 2;
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), lerp = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export class Rig {
  constructor(def) {
    this.name = def.name; this.n = def.bones.length; this.par = def.bones.map((b) => b[1]); this.r = def.bones.map((b) => [b[2], b[3], b[4]]); this.i = {}; def.bones.forEach((b, i) => { this.i[b[0]] = i; });
    this.e = new Float32Array(this.n * 3); this.R = new Float32Array(this.n * 9); this.T = new Float32Array(this.n * 3); this.off = [0, 0, 0]; this.kids = def.bones.map((_, i) => { const L = []; for (let k = i + 1; k < this.n; k++) { let p = k; while (p > i) p = def.bones[p][1]; if (p === i) L.push(k); } return L; });
  }
  reset() { this.e.fill(0); this.off[0] = this.off[1] = this.off[2] = 0; }
  /* x: yana yatma, y: dönme, z: öne(-)/arkaya(+) eğilme */
  rot(b, x, y, z) { const i = this.i[b]; if (i === undefined) return; this.e[i * 3] += x; this.e[i * 3 + 1] += y; this.e[i * 3 + 2] += z; }
  _fk(i) {
    const { e, R, T, r } = this, p = this.par[i], o = i * 9, a = e[i * 3], b = e[i * 3 + 1], c = e[i * 3 + 2], sa = S.sin(a), ca = S.cos(a), sb = S.sin(b), cb = S.cos(b), sc = S.sin(c), cc = S.cos(c);
    // L = Ry * Rz * Rx
    const l0 = cb * cc, l1 = -cb * sc * ca + sb * sa, l2 = cb * sc * sa + sb * ca, l3 = sc, l4 = cc * ca, l5 = -cc * sa, l6 = -sb * cc, l7 = sb * sc * ca + cb * sa, l8 = -sb * sc * sa + cb * ca;
    if (p < 0) { R[o] = l0; R[o + 1] = l1; R[o + 2] = l2; R[o + 3] = l3; R[o + 4] = l4; R[o + 5] = l5; R[o + 6] = l6; R[o + 7] = l7; R[o + 8] = l8; for (let k = 0; k < 3; k++) T[i * 3 + k] = r[i][k] + this.off[k]; return; }
    const q = p * 9, d0 = r[i][0] - r[p][0], d1 = r[i][1] - r[p][1], d2 = r[i][2] - r[p][2];
    for (let k = 0; k < 3; k++) { const x = R[q + k * 3], y = R[q + k * 3 + 1], z = R[q + k * 3 + 2]; R[o + k * 3] = x * l0 + y * l3 + z * l6; R[o + k * 3 + 1] = x * l1 + y * l4 + z * l7; R[o + k * 3 + 2] = x * l2 + y * l5 + z * l8; T[i * 3 + k] = T[p * 3 + k] + x * d0 + y * d1 + z * d2; }
  }
  fk() { for (let i = 0; i < this.n; i++) this._fk(i); }
  pos(b) { const i = this.i[b] * 3; return [this.T[i], this.T[i + 1], this.T[i + 2]]; }
  /* A-B-C zinciri: C'yi hedefe götür. pole: dirsek/diz yönü. keep: uç kemiğin kendi dönüşü (3x3 kimlik=dik) */
  ik(A, B, C, t, pole, endPitch = 0, endYaw = 0, follow = false) {
    const ia = this.i[A], ib = this.i[B], ic = this.i[C], { r, T, R } = this, ra = r[ia], rb = r[ib], rc = r[ic];
    const L1 = S.hypot(rb[0] - ra[0], rb[1] - ra[1], rb[2] - ra[2]), L2 = S.hypot(rc[0] - rb[0], rc[1] - rb[1], rc[2] - rb[2]);
    const a = [T[ia * 3], T[ia * 3 + 1], T[ia * 3 + 2]]; let d = [t[0] - a[0], t[1] - a[1], t[2] - a[2]], l = S.hypot(...d) || 1e-4; const m = (L1 + L2) * 0.998; d = d.map((q) => q / l); if (l > m) l = m; const mn = S.abs(L1 - L2) * 1.02 + 0.01; if (l < mn) l = mn;
    const x = (L1 * L1 - L2 * L2 + l * l) / (2 * l), h = S.sqrt(S.max(0, L1 * L1 - x * x)); let pd = pole[0] * d[0] + pole[1] * d[1] + pole[2] * d[2], n = [pole[0] - d[0] * pd, pole[1] - d[1] * pd, pole[2] - d[2] * pd], nl = S.hypot(...n) || 1; n = n.map((q) => q / nl);
    const k = [0, 1, 2].map((i) => a[i] + d[i] * x + n[i] * h), c = [0, 1, 2].map((i) => a[i] + d[i] * l);
    this._aim(ia, ra, rb, a, k, pole); for (let q = 0; q < 3; q++) T[ib * 3 + q] = k[q]; this._aim(ib, rb, rc, k, c, pole); for (let q = 0; q < 3; q++) T[ic * 3 + q] = c[q];
    if (follow) for (let q = 0; q < 9; q++) R[ic * 9 + q] = R[ib * 9 + q];
    else { const cy = S.cos(endYaw), sy = S.sin(endYaw), cp = S.cos(endPitch), sp = S.sin(endPitch), o = ic * 9; R[o] = cy * cp; R[o + 1] = -cy * sp; R[o + 2] = sy; R[o + 3] = sp; R[o + 4] = cp; R[o + 5] = 0; R[o + 6] = -sy * cp; R[o + 7] = sy * sp; R[o + 8] = cy; }
    for (const q of this.kids[ic]) this._fk(q); return c;
  }
  _aim(i, r0, r1, p0, p1, pole) {
    const f = (a, b) => { let x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = S.hypot(...x) || 1; x = x.map((q) => q / l); let z = [x[1] * pole[2] - x[2] * pole[1], x[2] * pole[0] - x[0] * pole[2], x[0] * pole[1] - x[1] * pole[0]]; l = S.hypot(...z) || 1; z = z.map((q) => q / l); return [x, [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], z]; };
    const A = f(r0, r1), B = f(p0, p1), o = i * 9; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) this.R[o + a * 3 + b] = B[0][a] * A[0][b] + B[1][a] * A[1][b] + B[2][a] * A[2][b];
  }
  /* kök dönüşüm (m: 12'lik satır-ana 3x4) ile dokuya yaz */
  write(out, at, m) {
    const { R, T, r } = this;
    for (let i = 0; i < this.n; i++) { const o = i * 9, q = r[i], a = at + i * 12; const tx = T[i * 3] - (R[o] * q[0] + R[o + 1] * q[1] + R[o + 2] * q[2]), ty = T[i * 3 + 1] - (R[o + 3] * q[0] + R[o + 4] * q[1] + R[o + 5] * q[2]), tz = T[i * 3 + 2] - (R[o + 6] * q[0] + R[o + 7] * q[1] + R[o + 8] * q[2]);
      for (let k = 0; k < 3; k++) { const x = m[k * 4], y = m[k * 4 + 1], z = m[k * 4 + 2]; out[a + k * 4] = x * R[o] + y * R[o + 3] + z * R[o + 6]; out[a + k * 4 + 1] = x * R[o + 1] + y * R[o + 4] + z * R[o + 7]; out[a + k * 4 + 2] = x * R[o + 2] + y * R[o + 5] + z * R[o + 8]; out[a + k * 4 + 3] = x * tx + y * ty + z * tz + m[k * 4 + 3]; } }
  }
}
/* kök: konum, yön, ölçek, devrilme (fx,fz yönüne f radyan) */
export function rootMat(m, x, y, z, yaw, s, fall = 0, fa = 0, sy = s) {
  const c = S.cos(yaw), n = S.sin(yaw); let a = [c, 0, -n, 0, 1, 0, n, 0, c]; // yaw: oyun açısı
  if (fall) { const ux = -S.sin(fa), uz = S.cos(fa), C = S.cos(-fall), N = S.sin(-fall), k = 1 - C, r = [C + ux * ux * k, -uz * N, ux * uz * k, uz * N, C, -ux * N, ux * uz * k, ux * N, C + uz * uz * k], q = a; a = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) a.push(r[i * 3] * q[j] + r[i * 3 + 1] * q[3 + j] + r[i * 3 + 2] * q[6 + j]); }
  for (let i = 0; i < 3; i++) { m[i * 4] = a[i * 3] * s; m[i * 4 + 1] = a[i * 3 + 1] * sy; m[i * 4 + 2] = a[i * 3 + 2] * s; } m[3] = x; m[7] = y; m[11] = z; return m;
}
/* adım: ayak yerdeyken gövdeye göre geriye kayar -> yerde sabit kalır */
const step = (ph, A, H) => { let p = ph / TAU; p -= S.floor(p); if (p < 0.5) return [A * (1 - 4 * p), 0, 0]; const q = (p - 0.5) * 2; return [A * (-1 + 2 * smooth(q)), S.sin(q * S.PI) * H, q]; };

/* s: {t, ph (adım fazı), A (adım yarı boyu, model birimi), mv (0-1 hareket), mx,mz (yerel hareket yönü), at (saldırı 1→0), wind, ...} */
export const POSE = {
  biped(R, J, M, s) {
    const g = s.mv, h = M.hunch || 0.2, heavy = M.heavy ? 0.6 : 1, H = 0.13 * (M.fat ? 0.6 : 1), sw = S.sin(s.ph), b2 = S.cos(s.ph * 2), at = smooth(s.at), wd = s.wind || 0, br = S.sin(s.t * 1.7 + s.seed), cr = s.crouch || 0, air = s.air || 0;
    R.off[1] = -0.035 * g - 0.02 * g * b2 - cr * 0.26 + br * 0.004; R.off[2] = -sw * 0.03 * g * (M.fat ? 2 : 1); R.off[0] = -wd * 0.06 + at * 0.1;
    R.rot('pelvis', sw * 0.05 * g * (M.fat ? 2 : 1), sw * 0.12 * g, -0.04 * g - cr * 0.3 - air * 0.35); R.rot('spine', -sw * 0.05 * g, -sw * 0.1 * g, -0.05 * g + br * 0.015 + wd * 0.16 - at * 0.22); R.rot('chest', 0, -sw * 0.14 * g + (s.tw || 0), -0.04 * g + br * 0.02 + wd * 0.2 - at * 0.28);
    R.rot('neck', S.sin(s.t * 1.1 + s.seed) * 0.05, sw * 0.1 * g, 0.06 * g + at * 0.25 - wd * 0.05 + cr * 0.25 + air * 0.3); R.rot('head', S.sin(s.t * 0.8 + s.seed * 3) * 0.1, S.sin(s.t * 0.63 + s.seed) * 0.12 * (1 - g), 0.05 * g + at * 0.12 + (s.roar || 0) * 0.35); R.rot('jaw', 0, 0, -0.1 - S.max(0, S.sin(s.t * 2.3 + s.seed)) * 0.12 - at * 0.5 - (s.roar || 0) * 0.6 - wd * 0.2);
    R.rot('tail1', 0, S.sin(s.t * 2 + s.seed) * 0.25 + sw * 0.15, 0.1 + S.sin(s.t * 1.3) * 0.08); R.rot('tail2', 0, S.sin(s.t * 2 + s.seed - 0.9) * 0.4, 0.15);
    for (const [n, q] of [['L', -1], ['R', 1]]) { R.rot('x1' + n, q * (S.sin(s.t * 1.8 + q) * 0.12 - wd * 0.35 + at * 0.2), q * at * 0.5, -wd * 0.2 - at * 0.5); R.rot('x2' + n, q * S.sin(s.t * 2.1 + 1) * 0.12, 0, wd * 0.5 - at * 0.9); }
    R.fk();
    for (const [n, q, o] of [['L', -1, 0], ['R', 1, S.PI]]) {
      const [f, l, sg] = step(s.ph + o, s.A, H * g), a = J.ankle, w = air; let x = a[0] + f * s.mx * g, y = a[1] + l, z = (a[2] + f * s.mz * g * q) * q; if (w) { x = lerp(x, a[0] - 0.3, w); y = lerp(y, a[1] + 0.32, w); }
      R.ik('thigh' + n, 'shin' + n, 'foot' + n, [x, y, z], [1, 0, q * 0.12], -sg * (1 - sg) * 2.2 * g - w * 0.9, 0);
      const sh = J.sh, wr = J.wr, len = 0.98 * (S.hypot(J.el[0] - sh[0], J.el[1] - sh[1], J.el[2] - sh[2]) + S.hypot(wr[0] - J.el[0], wr[1] - J.el[1], wr[2] - J.el[2])); let T, pole = [-0.6, -0.2, q * 0.7];
      const as = -sw * q, kn = M.arms;
      if (kn === 'reach') { const r = clamp(s.near || 0, 0, 1), sd = s.seed % 1 > 0.5 ? q : -q; T = [wr[0] + as * 0.16 * g + r * 0.32 + at * 0.24, wr[1] + r * (0.42 + S.sin(s.t * 3 + q) * 0.05) + (sd > 0 ? 0.1 : 0) - at * 0.12 + wd * 0.2, wr[2] - r * 0.12 - at * 0.1]; }
      else if (kn === 'ape') { const up = wd; T = [wr[0] + as * 0.24 * g * heavy - up * 0.15 + at * 0.3, wr[1] + S.max(0, as) * 0.08 * g + up * (len * 1.35) - at * 0.25 * (1 - up), wr[2] + up * 0.02 - at * 0.12]; if (up > 0.02) pole = [-0.3, 0.2 * up, q]; }
      else if (kn === 'waddle') T = [wr[0] + as * 0.06 + (s.near || 0) * 0.1, wr[1] + S.sin(s.t * 6 + q) * 0.05 * (1 + wd * 2) + wd * 0.35, wr[2] + 0.04 + wd * 0.1];
      else if (kn === 'blade') { const c = cr + wd * 0.9; T = [wr[0] + as * 0.06 * g - c * 0.24 + at * 0.42 + air * 0.3, wr[1] + br * 0.02 + c * 0.42 - at * 0.22, wr[2] + c * 0.14 - at * 0.2]; pole = [-0.8, -0.3, q * 0.8]; }
      else T = [wr[0] + as * 0.05 + at * 0.2, wr[1] + br * 0.015 + at * 0.1, wr[2]];
      R.ik('arm' + n, 'fore' + n, 'hand' + n, [T[0] + R.off[0] * 0.6, T[1] + R.off[1] * 0.8, T[2] * q + R.off[2]], pole, 0, 0, true);
    }
  },
  quad(R, J, M, s) {
    const g = s.mv, w = S.sin(s.ph), at = smooth(s.at), hop = M.blob ? 1 : 0; R.off[1] = S.abs(S.sin(s.ph)) * 0.05 * g - 0.02 + S.sin(s.t * 3 + s.seed) * 0.006; R.off[0] = at * 0.1;
    R.rot('hips', 0, w * 0.06 * g, S.sin(s.ph) * 0.12 * g + at * 0.1); R.rot('chest', 0, -w * 0.08 * g, -S.sin(s.ph) * 0.2 * g + at * 0.15); R.rot('neck', 0, S.sin(s.t * 1.4 + s.seed) * 0.1, S.sin(s.ph - 0.6) * 0.12 * g - at * 0.3); R.rot('head', S.sin(s.t + s.seed) * 0.08, 0, 0.05 + at * 0.2); R.rot('jaw', 0, 0, -0.12 - S.max(0, S.sin(s.t * 4 + s.seed)) * 0.15 - at * 0.6);
    R.rot('tail1', 0, S.sin(s.t * 5 + s.seed) * 0.3, 0.15); R.rot('tail2', 0, S.sin(s.t * 5 + s.seed - 1) * 0.45, 0.2); R.fk();
    for (const [k, q, o] of [['fL', -1, 0], ['fR', 1, 0.9], ['bL', -1, S.PI + 0.4], ['bR', 1, S.PI + 1.3]]) { const f = k[0], a = J[f + '2'], [x, l] = step(s.ph + o, s.A, 0.17 * g); R.ik('u' + k, 'l' + k, 'p' + k, [a[0] + x * s.mx * g + (f === 'f' ? at * 0.18 : 0), a[1] + l + (f === 'f' ? at * 0.14 : 0), (a[2] + x * s.mz * g * q) * q], [f === 'f' ? -1 : 1, M.blob ? 1.4 : 0.15, q * (M.blob ? 0.8 : 0.35)], -l * 3); }
  },
  flyer(R, J, M, s) {
    const d = s.dive || 0, f = S.sin(s.t * lerp(15, 6, d) + s.seed), f2 = S.sin(s.t * lerp(15, 6, d) + s.seed - 0.9); R.off[1] = -f * 0.05 * (1 - d); R.rot('chest', 0, 0, 0.28 - s.mv * 0.35 - d * 0.55); R.rot('abd', 0, S.sin(s.t * 3) * 0.12, -0.25 + d * 0.3 + S.sin(s.t * 4 + s.seed) * 0.12); R.rot('abd2', 0, S.sin(s.t * 3 - 0.8) * 0.2, -0.5 + d * 0.6 - smooth(s.at) * 0.9); R.rot('neck', 0, 0, 0.05); R.rot('head', 0, S.sin(s.t * 2.2 + s.seed) * 0.15, d * 0.35); R.rot('jaw', 0, 0, -0.15 - d * 0.5 - s.at * 0.4);
    for (const [n, q] of [['L', -1], ['R', 1]]) { R.rot('w1' + n, -q * (f * 0.62 * (1 - d) + 0.14 + d * 0.25), q * d * 0.6, 0); R.rot('w2' + n, -q * (f2 * 0.5 * (1 - d) - 0.1), q * d * 0.5, 0); R.rot('leg0' + n, 0, 0, S.sin(s.t * 5 + q) * 0.15 + d * 0.7); R.rot('leg1' + n, 0, 0, -0.4 + S.sin(s.t * 5 + q + 1) * 0.15); } R.fk();
  },
  wyvern(R, J, M, s) {
    const g = s.wind || 0, at = smooth(s.at), up = s.up || 0, T = s.t * (up ? 7 : 4.6), f = S.sin(T), f2 = S.sin(T - 0.7), f3 = S.sin(T - 1.4), L = s.land || 0; R.off[1] = -f * 0.07 * (1 - L);
    R.rot('chest', 0, 0, 0.12 + g * 0.35 - at * 0.35 + up * 0.35 - (s.stoop || 0) * 0.9); R.rot('hips', 0, 0, -0.12 - up * 0.2); ['t1', 't2', 't3'].forEach((b, i) => R.rot(b, 0, S.sin(s.t * 1.6 - i * 0.8) * 0.2, S.sin(T - 1 - i * 0.6) * 0.1)); R.rot('n1', 0, S.sin(s.t * 0.9) * 0.12, 0.22 + g * 0.3 - at * 0.45); R.rot('n2', 0, S.sin(s.t * 0.9 - 0.5) * 0.12, 0.05 + g * 0.15 - at * 0.1); R.rot('head', 0, 0, -0.35 - g * 0.3 + at * 0.35 + (s.roar || 0) * 0.4); R.rot('jaw', 0, 0, -0.12 - at * 0.5 - (s.roar || 0) * 0.55 - g * 0.15);
    for (const [n, q] of [['L', -1], ['R', 1]]) { R.rot('w1' + n, -q * (f * 0.5 + 0.12 + g * 0.3), 0, 0); R.rot('w2' + n, -q * (f2 * 0.36 - 0.08), 0, 0); R.rot('w3' + n, -q * (f3 * 0.42 - 0.1), 0, 0); R.rot('th' + n, 0, 0, -0.35 + S.sin(s.t * 2 + q) * 0.08 + at * 0.7 + (s.stoop || 0)); R.rot('sh' + n, 0, 0, -0.5 + at * 0.4); } R.fk();
  },
  crawler(R, J, M, s) {
    const g = s.mv, wd = s.wind || 0, at = smooth(s.at), br = S.sin(s.t * 1.6); R.off[1] = br * 0.02 - at * 0.06 + wd * 0.06; R.rot('body', S.sin(s.ph) * 0.03 * g, S.sin(s.ph) * 0.04 * g, wd * 0.22 - at * 0.2); R.rot('sac', br * 0.03, S.sin(s.t * 1.1) * 0.05, br * 0.05 - wd * 0.2 + at * 0.2); R.rot('sac2', 0, S.sin(s.t * 1.1 - 0.8) * 0.09, S.sin(s.t * 1.6 - 0.8) * 0.06 - wd * 0.15 + at * 0.35); R.rot('chest', 0, 0, wd * 0.25 - at * 0.35); R.rot('neck', 0, S.sin(s.t * 0.9) * 0.15, wd * 0.25 - at * 0.35); R.rot('head', S.sin(s.t * 1.3) * 0.08, S.sin(s.t * 0.7) * 0.15, -0.2 + wd * 0.1 + at * 0.35 + (s.roar || 0) * 0.35); R.rot('jaw', 0, 0, -0.12 - S.max(0, S.sin(s.t * 3)) * 0.1 - wd * 0.3 - at * 0.5 - (s.roar || 0) * 0.5);
    for (const [n, q] of [['L', -1], ['R', 1]]) { for (let i = 0; i < 4; i++) { const p = s.ph + i * 1.7 + (q > 0 ? S.PI : 0), [x, l] = step(p, 0.13, 0.12 * g), b = 'l' + i + n; R.rot(b + 'a', -q * l * 1.4 - q * R.off[1] * 1.2, -q * x * 1.9 * g * q, 0); R.rot(b + 'b', q * l * 0.7, 0, 0); } R.rot('claw' + n, 0, q * (S.sin(s.t * 1.9 + q) * 0.15 - wd * 0.5 + at * 0.3), 0.15 + wd * 0.5 - at * 0.6); R.rot('claw2' + n, 0, q * (0.1 + wd * 0.3), S.sin(s.t * 2.3 + q) * 0.15 - at * 0.5); } R.fk();
  },
  hydra(R, J, M, s) {
    const wd = s.wind || 0, at = smooth(s.at), t = s.t; R.off[1] = S.sin(t * 1.4) * 0.02 - at * 0.05; R.rot('body', S.sin(t * 0.9) * 0.03, 0, wd * 0.14 - at * 0.16);
    for (let q = 0; q < 3; q++) { const o = q * 2.1; ['a', 'b', 'c'].forEach((k, i) => R.rot('n' + q + k, S.sin(t * 1.1 + o - i * 0.6) * 0.1, S.sin(t * 0.8 + o - i * 0.7) * 0.2, S.sin(t * 1.3 + o - i * 0.8) * 0.13 + wd * (i ? 0.12 : 0.28) - at * (i ? 0.3 : 0.34))); R.rot('h' + q, 0, S.sin(t * 1.7 + o) * 0.2, -0.25 - wd * 0.35 + at * 0.6 + (s.roar || 0) * 0.3); R.rot('j' + q, 0, 0, -0.15 - S.max(0, S.sin(t * 2.6 + o)) * 0.2 - at * 0.5 - (s.roar || 0) * 0.5); }
    for (let i = 0; i < 8; i++) { const a = 0.4 + i / 8 * TAU, ax = S.sin(a), az = -S.cos(a), p = t * 2.4 + i * 1.3; for (let k = 0; k < 4; k++) { const lift = (S.sin(p - k * 0.9) * 0.16 * (0.5 + s.mv) + wd * (k < 2 ? 0.45 : 0.25) - at * 0.12 * (k ? 1 : -1)) * (k ? 1 : 0.6), b = 'a' + i + k; R.rot(b, ax * -lift, S.sin(p * 0.7 - k) * 0.2, az * -lift); } } R.fk();
  },
  /* asker: eller silahı kavrar, ayaklar hareket yönüne adım atar, gövde nişana döner */
  soldier(R, J, M, s) {
    const g = s.mv, sw = S.sin(s.ph), b2 = S.cos(s.ph * 2), br = S.sin(s.t * 1.9), rc = s.recoil || 0, D = s.dash || 0, G = s.gun; R.off[1] = -0.055 - 0.02 * g * b2 - D * 0.2 + br * 0.004; R.off[0] = -rc * 0.02; const hy = s.hip || 0;
    R.rot('pelvis', sw * 0.03 * g, 0.28 + hy + sw * 0.06 * g, -0.05 - g * 0.05 - D * 0.25); R.rot('spine', 0, -hy * 0.4 + 0.02, -0.06 - D * 0.15 + rc * 0.02); R.rot('chest', 0, -hy * 0.6 + 0.12 - sw * 0.03 * g, -0.1 + br * 0.012 + rc * 0.05); R.rot('neck', 0, -0.24, 0.1); R.rot('head', 0.1, -0.16, 0.05 + D * 0.3 - (s.reload || 0) * 0.35); R.fk();
    for (const [n, q, o] of [['L', -1, 0], ['R', 1, S.PI]]) { const [f, l, sg] = step(s.ph + o, s.A, 0.15 * g), a = J.ankle, st = (q < 0 ? 0.13 : -0.11) * (1 - g * 0.7); R.ik('thigh' + n, 'shin' + n, 'foot' + n, [a[0] + st + f * s.mx * g, a[1] + l, (a[2] + 0.03) * q + f * s.mz * g], [1, 0, q * 0.25], -sg * (1 - sg) * 2.4 * g, q > 0 ? -0.35 : 0.05); }
    const rl = s.reload || 0, gx = G.x - rc * 0.055, gy = G.y + R.off[1] - rl * 0.1 + br * 0.004, gz = G.z, pt = rl * 0.35 + rc * 0.03; s.gunOut = [gx, gy, gz, pt];
    const w = (p) => [gx + p[0] * S.cos(pt) - p[1] * S.sin(pt), gy + p[0] * S.sin(pt) + p[1] * S.cos(pt), gz + p[2]]; R.ik('armR', 'foreR', 'handR', w(G.grip), [-0.5, -0.6, 0.8], 0, 0, true); const m = rl > 0 ? S.sin(rl * S.PI * 1) : 0; let L = w(G.fore); if (rl) L = [lerp(L[0], 0.16, m), lerp(L[1], 1.14, m), lerp(L[2], -0.05, m)]; R.ik('armL', 'foreL', 'handL', L, [-0.1, -1, -0.55], 0, 0, true);
  },
};
