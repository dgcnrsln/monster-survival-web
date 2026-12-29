/* SDF heykel aracı: kemikli yaratıkları yumuşak birleşen hacimlerden örer (surface nets), deri ağırlığı ve AO hesaplar.
   Eksenler: +X ön, +Y yukarı, +Z sağ. Birim: metre. */
const S = Math;
export const v = (x, y, z) => [x, y, z];
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = S.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mz = (p, s) => [p[0], p[1], p[2] * s];

/* gürültü */
const h3 = (x, y, z) => { let n = S.imul(x, 374761393) ^ S.imul(y, 668265263) ^ S.imul(z, 2147483647 ^ 0x5bd1e995); n = S.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y, z) {
  const X = S.floor(x), Y = S.floor(y), Z = S.floor(z); x -= X; y -= Y; z -= Z;
  const f = (t) => t * t * (3 - 2 * t), u = f(x), w = f(y), q = f(z), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h3(X, Y, Z), h3(X + 1, Y, Z), u), L(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), u), w),
    L(L(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), u), L(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), u), w), q) * 2 - 1;
}
const MAT = { A: 0, B: 1, H: 2, G: 3 };

export class Creature {
  constructor(name, o) { this.name = name; this.cell = o.cell; this.k = o.k ?? 0.03; this.skin = o.skin ?? 0.03; this.rig = o.rig; this.noise = o.noise || []; this.bones = []; this.bi = {}; this.prims = []; this.extra = []; this.meta = o.meta || {}; }
  bone(n, parent, p) { this.bi[n] = this.bones.length; this.bones.push({ n, p: parent == null ? -1 : this.bi[parent], r: p }); if (parent != null && this.bi[parent] === undefined) throw new Error(this.name + ': ' + parent); return n; }
  _b(n) { const i = this.bi[n]; if (i === undefined) throw new Error(this.name + ' kemik yok: ' + n); return i; }
  _add(b, m, o, lo, hi, d) { this.prims.push({ b: this._b(b), m: MAT[m[0]] ?? 0, sub: !!o.sub, k: o.k ?? this.k, soft: o.soft, dark: o.dark || 0, noSkin: o.noSkin, lo, hi, d }); }
  /* konik kapsül */
  cap(b, p, q, ra, rb, m = 'A', o = {}) {
    const ab = add(q, p, -1), l2 = dot(ab, ab) || 1e-9, R = S.max(ra, rb);
    this._add(b, m, o, [0, 1, 2].map((i) => S.min(p[i], q[i]) - R), [0, 1, 2].map((i) => S.max(p[i], q[i]) + R), (x, y, z) => {
      const X = x - p[0], Y = y - p[1], Z = z - p[2]; let t = (X * ab[0] + Y * ab[1] + Z * ab[2]) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      return S.hypot(X - ab[0] * t, Y - ab[1] * t, Z - ab[2] * t) - (ra + (rb - ra) * t);
    });
  }
  _rot(e) { const [a, b, c] = e || [0, 0, 0], ca = S.cos(a), sa = S.sin(a), cb = S.cos(b), sb = S.sin(b), cc = S.cos(c), sc = S.sin(c); // ters dönüş için transpoz: Rz*Ry*Rx
    const m = [cc * cb, cc * sb * sa - sc * ca, cc * sb * ca + sc * sa, sc * cb, sc * sb * sa + cc * ca, sc * sb * ca - cc * sa, -sb, cb * sa, cb * ca];
    return (x, y, z) => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z]; }
  ell(b, c, r, m = 'A', o = {}) {
    const R = S.max(...r), rot = o.rot ? this._rot(o.rot) : null, mn = S.min(...r);
    this._add(b, m, o, c.map((q) => q - R), c.map((q) => q + R), (x, y, z) => {
      let X = x - c[0], Y = y - c[1], Z = z - c[2]; if (rot) [X, Y, Z] = rot(X, Y, Z);
      const k0 = S.hypot(X / r[0], Y / r[1], Z / r[2]), k1 = S.hypot(X / (r[0] * r[0]), Y / (r[1] * r[1]), Z / (r[2] * r[2])); return k1 < 1e-6 ? -mn : k0 * (k0 - 1) / k1;
    });
  }
  box(b, c, h, rd, m = 'B', o = {}) {
    const R = S.hypot(...h), rot = o.rot ? this._rot(o.rot) : null;
    this._add(b, m, { k: 0.006, ...o }, c.map((q) => q - R), c.map((q) => q + R), (x, y, z) => {
      let X = x - c[0], Y = y - c[1], Z = z - c[2]; if (rot) [X, Y, Z] = rot(X, Y, Z);
      X = S.abs(X) - h[0] + rd; Y = S.abs(Y) - h[1] + rd; Z = S.abs(Z) - h[2] + rd;
      return S.hypot(S.max(X, 0), S.max(Y, 0), S.max(Z, 0)) + S.min(S.max(X, Y, Z), 0) - rd;
    });
  }
  /* keskin parçalar: diş, pençe, boynuz, diken (kıvrımlı koni) */
  horn(b, pts, r, m = 'H', o = {}) { this.extra.push({ t: 'horn', b: this._b(b), pts, r, m: MAT[m], n: o.n || 6, seg: o.seg || (pts.length > 2 ? 6 : 1), dark: o.dark || 0 }); }
  eye(b, c, r, m = 'G') { this.extra.push({ t: 'eye', b: this._b(b), c, r, m: MAT[m] }); }
  /* zar (kanat): f(u,v) -> {p, w:[[kemik,ağırlık]..], m} */
  sheet(f, nu, nv, m = 'B', th = 0.004) { this.extra.push({ t: 'sheet', f, nu, nv, m: MAT[m], th }); }

  build() {
    const c = this.cell, pad = c * 4 + this.k, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const p of this.prims) if (!p.sub) for (let i = 0; i < 3; i++) { lo[i] = S.min(lo[i], p.lo[i] - pad); hi[i] = S.max(hi[i], p.hi[i] + pad); }
    const n = lo.map((l, i) => S.ceil((hi[i] - l) / c) + 1), N = n[0] * n[1] * n[2], sx = 1, sy = n[0], sz = n[0] * n[1];
    const D = new Float32Array(N).fill(0.25);
    for (const p of this.prims) {
      const mg = p.k + (p.sub ? c * 2 : 0.09) + c, a = p.lo.map((q, i) => S.max(0, S.floor((q - mg - lo[i]) / c))), b = p.hi.map((q, i) => S.min(n[i] - 1, S.ceil((q + mg - lo[i]) / c)));
      for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0]; x <= b[0]; x++) {
        const i = x + y * sy + z * sz, d = p.d(lo[0] + x * c, lo[1] + y * c, lo[2] + z * c), e = D[i], k = p.k;
        if (p.sub) { const h = S.max(k - S.abs(e + d), 0) / k; D[i] = S.max(e, -d) + h * h * k * 0.25; }
        else { const h = S.max(k - S.abs(e - d), 0) / k; D[i] = S.min(e, d) - h * h * k * 0.25; }
      }
    }
    if (this.noise.length) for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) {
      const i = x + y * sy + z * sz; if (S.abs(D[i]) > 0.09) continue; const X = lo[0] + x * c, Y = lo[1] + y * c, Z = lo[2] + z * c;
      for (const [f, a, t, st] of this.noise) { const q = st || [1, 1, 1], w = noise(X * f * q[0] + 7, Y * f * q[1] + 3, Z * f * q[2] + 11); D[i] += a * (t === 'ridge' ? S.abs(w) * 2 - 0.6 : t === 'wart' ? -S.max(0, w - 0.35) * 2.2 : w); }
    }
    const samp = (p) => { let X = (p[0] - lo[0]) / c, Y = (p[1] - lo[1]) / c, Z = (p[2] - lo[2]) / c; X = S.min(S.max(X, 0), n[0] - 1.001); Y = S.min(S.max(Y, 0), n[1] - 1.001); Z = S.min(S.max(Z, 0), n[2] - 1.001);
      const x = X | 0, y = Y | 0, z = Z | 0, i = x + y * sy + z * sz, u = X - x, w = Y - y, q = Z - z, L = (a, b, t) => a + (b - a) * t;
      return L(L(L(D[i], D[i + 1], u), L(D[i + sy], D[i + sy + 1], u), w), L(L(D[i + sz], D[i + sz + 1], u), L(D[i + sy + sz], D[i + sy + sz + 1], u), w), q); };
    /* surface nets */
    const vid = new Int32Array(N).fill(-1), P = [], I = [];
    const cor = [0, 1, sy, sy + 1, sz, sz + 1, sy + sz, sy + sz + 1], ed = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) ed.push([a, a | b]);
    for (let z = 0; z < n[2] - 1; z++) for (let y = 0; y < n[1] - 1; y++) for (let x = 0; x < n[0] - 1; x++) {
      const i = x + y * sy + z * sz; let s = 0; for (let k = 0; k < 8; k++) if (D[i + cor[k]] < 0) s++; if (!s || s === 8) continue;
      let X = 0, Y = 0, Z = 0, m = 0; for (const [a, b] of ed) { const da = D[i + cor[a]], db = D[i + cor[b]]; if ((da < 0) === (db < 0)) continue; const t = da / (da - db); X += (a & 1) + ((b & 1) - (a & 1)) * t; Y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; Z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; m++; }
      vid[i] = P.length; P.push([lo[0] + (x + X / m) * c, lo[1] + (y + Y / m) * c, lo[2] + (z + Z / m) * c]);
    }
    for (let z = 1; z < n[2] - 1; z++) for (let y = 1; y < n[1] - 1; y++) for (let x = 1; x < n[0] - 1; x++) {
      const i = x + y * sy + z * sz, s = D[i] < 0;
      for (const [d, a, b] of [[sx, sy, sz], [sy, sz, sx], [sz, sx, sy]]) { if ((D[i + d] < 0) === s) continue; const q = [vid[i], vid[i - a], vid[i - a - b], vid[i - b]]; if (q.some((e) => e < 0)) continue; if (s) q.reverse(); I.push(q[0], q[2], q[1], q[0], q[3], q[2]); }
    }
    const out = { p: [], n: [], si: [], sw: [], m: [], x: [], i: I }, e = c * 0.9;
    for (const p of P) {
      const g = norm([samp([p[0] + e, p[1], p[2]]) - samp([p[0] - e, p[1], p[2]]), samp([p[0], p[1] + e, p[2]]) - samp([p[0], p[1] - e, p[2]]), samp([p[0], p[1], p[2] + e]) - samp([p[0], p[1], p[2] - e])]);
      let ao = 0, w = 1; for (const h of [0.03, 0.07, 0.13, 0.22]) { ao += w * S.max(0, h - samp(add(p, g, h))) / h; w *= 0.7; }
      ao = S.max(0.12, 1 - ao * 0.42);
      const bw = new Map(), mw = [0, 0, 0, 0]; let dark = 0, mt = 1e-9, best = 1e9; const ds = this.prims.map((q) => { if (p[0] < q.lo[0] - 0.2 || p[0] > q.hi[0] + 0.2 || p[1] < q.lo[1] - 0.2 || p[1] > q.hi[1] + 0.2 || p[2] < q.lo[2] - 0.2 || p[2] > q.hi[2] + 0.2) return 9; const d = q.d(...p); if (!q.sub && d < best) best = d; return d; });
      this.prims.forEach((q, k) => { const d = ds[k]; if (d > 8) return; if (q.sub) { if (q.dark) dark = S.max(dark, q.dark * S.exp(-S.max(0, S.abs(d) - 0.004) / 0.012)); return; }
        const r = d - best; if (r > 0.16) return; const a = S.exp(-r / (q.soft ?? 0.009)); mw[q.m] += a; mt += a; if (q.dark) dark = S.max(dark, q.dark * a); if (!q.noSkin) { const s = S.exp(-r / this.skin); if (s > 0.01) bw.set(q.b, S.max(bw.get(q.b) || 0, s)); } });
      this._push(out, p, g, bw, mw.map((q) => q / mt), ao, dark);
    }
    for (const x of this.extra) this['_' + x.t](out, x);
    return out;
  }
  _push(o, p, n, bw, m, ao, dark) { let L = [...bw.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4); if (!L.length) L = [[0, 1]]; const t = L.reduce((s, q) => s + q[1], 0); while (L.length < 4) L.push([0, 0]);
    const w = L.map((q) => S.round(q[1] / t * 255)); w[0] += 255 - w[0] - w[1] - w[2] - w[3]; o.p.push(p); o.n.push(n); o.si.push(L.map((q) => q[0])); o.sw.push(w); o.m.push(m.map((q) => S.round(q * 255))); o.x.push([S.round(ao * 255), S.round(S.min(1, dark) * 255)]); return o.p.length - 1; }
  _horn(o, x) {
    const cat = (t) => { const P = x.pts; if (P.length === 2) return mix(P[0], P[1], t); if (P.length === 3) return mix(mix(P[0], P[1], t), mix(P[1], P[2], t), t); const a = mix(P[0], P[1], t), b = mix(P[1], P[2], t), c = mix(P[2], P[3], t); return mix(mix(a, b, t), mix(b, c, t), t); };
    const m = [0, 0, 0, 0]; m[x.m] = 1; const bw = new Map([[x.b, 1]]), rings = []; let up = [0.13, 0.9, 0.4];
    for (let s = 0; s <= x.seg; s++) { const t = s / x.seg * 0.94, p = cat(t), d = norm(add(cat(S.min(1, t + 0.05)), cat(S.max(0, t - 0.05)), -1)), a = norm(cross(d, up)), b = cross(d, a), r = x.r * S.pow(1 - t, 0.8), R = [];
      for (let k = 0; k < x.n; k++) { const q = k / x.n * 6.2831853, dir = add(add([0, 0, 0], a, S.cos(q)), b, S.sin(q)); R.push(this._push(o, add(p, dir, r), dir, bw, m, 0.55 + 0.45 * t, x.dark)); } rings.push(R); }
    const tip = this._push(o, cat(1), norm(add(cat(1), cat(0.95), -1)), bw, m, 1, x.dark);
    for (let s = 0; s < x.seg; s++) for (let k = 0; k < x.n; k++) { const a = rings[s][k], b = rings[s][(k + 1) % x.n], c = rings[s + 1][k], d = rings[s + 1][(k + 1) % x.n]; o.i.push(a, b, c, b, d, c); }
    const L = rings[x.seg]; for (let k = 0; k < x.n; k++) o.i.push(L[k], L[(k + 1) % x.n], tip);
  }
  _eye(o, x) { const m = [0, 0, 0, 0]; m[x.m] = 1; const bw = new Map([[x.b, 1]]), G = []; for (let a = 0; a <= 5; a++) { const R = []; for (let k = 0; k < 8; k++) { const t = a / 5 * S.PI, q = k / 8 * 6.2831853, d = [S.sin(t) * S.cos(q), S.cos(t), S.sin(t) * S.sin(q)]; R.push(this._push(o, add(x.c, d, x.r), d, bw, m, 1, 0)); } G.push(R); }
    for (let a = 0; a < 5; a++) for (let k = 0; k < 8; k++) { const p = G[a][k], q = G[a][(k + 1) % 8], r = G[a + 1][k], s = G[a + 1][(k + 1) % 8]; o.i.push(p, q, r, q, s, r); } }
  _sheet(o, x) {
    const g = [], P = []; for (let a = 0; a <= x.nu; a++) for (let b = 0; b <= x.nv; b++) P.push(x.f(a / x.nu, b / x.nv)); const at = (a, b) => P[S.min(x.nu, S.max(0, a)) * (x.nv + 1) + S.min(x.nv, S.max(0, b))];
    for (const s of [1, -1]) { const base = []; for (let a = 0; a <= x.nu; a++) for (let b = 0; b <= x.nv; b++) { const q = at(a, b), n = norm(cross(add(at(a + 1, b).p, at(a - 1, b).p, -1), add(at(a, b + 1).p, at(a, b - 1).p, -1))), N = n.map((e) => e * s), m = q.mat || (() => { const r = [0, 0, 0, 0]; r[x.m] = 1; return r; })(); base.push(this._push(o, add(q.p, N, x.th), N, new Map(q.w.map(([k, w]) => [this._b(k), w])), m, q.ao ?? 0.9, 0)); }
      for (let a = 0; a < x.nu; a++) for (let b = 0; b < x.nv; b++) { const i = a * (x.nv + 1) + b, p = base[i], q = base[i + 1], r = base[i + x.nv + 1], t = base[i + x.nv + 2]; if (s > 0) o.i.push(p, r, q, q, r, t); else o.i.push(p, q, r, q, t, r); } }
  }
}

/* Paketleyici: [u32 json uzunluğu][json][veri] — konum i16, normal i8, deri u8 */
export function pack(list) {
  const chunks = []; let off = 0; const head = [];
  const push = (ta) => { const b = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength), pad = (4 - b.length % 4) % 4; chunks.push(b, Buffer.alloc(pad)); const o = off; off += b.length + pad; return o; };
  for (const [c, g] of list) {
    const V = g.p.length; if (V > 65535) throw new Error(c.name + ' çok büyük: ' + V); let mx = 0; for (const p of g.p) for (const q of p) mx = S.max(mx, S.abs(q)); const sc = mx * 1.001;
    const pos = new Int16Array(V * 4), nor = new Int8Array(V * 4), si = new Uint8Array(V * 4), sw = new Uint8Array(V * 4), m = new Uint8Array(V * 4), x = new Uint8Array(V * 4);
    for (let i = 0; i < V; i++) { for (let k = 0; k < 3; k++) { pos[i * 4 + k] = S.round(g.p[i][k] / sc * 32767); nor[i * 4 + k] = S.round((g.n[i][k] || 0) * 127); } for (let k = 0; k < 4; k++) { si[i * 4 + k] = g.si[i][k]; sw[i * 4 + k] = g.sw[i][k]; m[i * 4 + k] = g.m[i][k]; } x[i * 4] = g.x[i][0]; x[i * 4 + 1] = g.x[i][1]; }
    head.push({ name: c.name, rig: c.rig, meta: c.meta, V, T: g.i.length / 3, sc, bones: c.bones.map((b) => [b.n, b.p, ...b.r.map((q) => +q.toFixed(4))]), pos: push(pos), nor: push(nor), si: push(si), sw: push(sw), m: push(m), x: push(x), idx: push(new Uint16Array(g.i)) });
  }
  let j = Buffer.from(JSON.stringify(head)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const L = Buffer.alloc(4); L.writeUInt32LE(j.length); return Buffer.concat([L, j, ...chunks]);
}
