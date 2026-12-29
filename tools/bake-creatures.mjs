/* Bütün yaratıkları yontar ve assets/creatures.bin dosyasına yazar:  node tools/bake-creatures.mjs */
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { Creature, pack, add, mix, mz, v, noise } from './sculpt.mjs';
const L = [], SD = [[-1, 'L'], [1, 'R']];

/* Ortak iki bacaklı iskelet + kas yapısı. j: eklemler (sağ taraf), t: kalınlıklar */
function biped(c, j, t, o = {}) {
  c.meta.j = j;
  c.bone('pelvis', null, j.pelvis); c.bone('spine', 'pelvis', j.spine); c.bone('chest', 'spine', j.chest); c.bone('neck', 'chest', j.neck); c.bone('head', 'neck', j.head); c.bone('jaw', 'head', j.jaw || add(j.head, [0.02, -0.03, 0]));
  c.ell('pelvis', add(j.pelvis, [0, -0.01, 0]), t.pelvis, o.legM || 'A'); c.ell('spine', mix(j.spine, j.chest, 0.3), t.belly); c.ell('chest', add(j.chest, t.chestO || [0, 0.04, 0]), t.chest);
  c.cap('neck', add(j.neck, [-0.01, -0.05, 0]), j.head, t.neck, t.neck * 0.85);
  for (const [s, n] of SD) {
    const J = {}; for (const k in j) J[k] = mz(j[k], s); const as = (n === 'R' && t.armR) || 1; const T = { ...t, upper: t.upper * as, fore: t.fore * as, hand: t.hand * as };
    c.bone('arm' + n, 'chest', J.sh); c.bone('fore' + n, 'arm' + n, J.el); c.bone('hand' + n, 'fore' + n, J.wr); c.bone('thigh' + n, 'pelvis', J.hip); c.bone('shin' + n, 'thigh' + n, J.knee); c.bone('foot' + n, 'shin' + n, J.ankle);
    const AM = o.armM || 'A', LM = o.legM || 'A';
    // omuz kuşağı
    c.cap('chest', add(j.neck, [-0.03, -0.03, 0.03 * s]), J.sh, T.upper * 0.9, T.upper * 1.0, AM); // trapez
    c.ell('arm' + n, add(J.sh, [0, -T.upper * 0.3, T.upper * 0.35 * s]), [T.upper * 1.25, T.upper * 1.55, T.upper * 1.2], AM); // delt
    if (!o.noPec) c.ell('chest', add(mix(J.sh, j.chest, 0.45), [t.chest[0] * 0.55, 0, 0]), [T.upper * 1.1, T.upper * 1.3, t.chest[2] * 0.5], 'A');
    c.cap('arm' + n, J.sh, J.el, T.upper * 0.85, T.fore * 0.85, AM); c.cap('arm' + n, add(mix(J.sh, J.el, 0.3), [T.upper * 0.45, 0, 0]), add(mix(J.sh, J.el, 0.75), [T.upper * 0.35, 0, 0]), T.upper * 0.62, T.upper * 0.45, AM); c.cap('arm' + n, add(mix(J.sh, J.el, 0.25), [-T.upper * 0.45, 0, 0]), add(mix(J.sh, J.el, 0.7), [-T.upper * 0.4, 0, 0]), T.upper * 0.6, T.upper * 0.42, AM);
    c.cap('fore' + n, J.el, J.wr, T.fore * 0.9, T.fore * 0.55, AM); c.cap('fore' + n, add(mix(J.el, J.wr, 0.1), [0, 0, T.fore * 0.35 * s]), add(mix(J.el, J.wr, 0.5), [0, 0, T.fore * 0.2 * s]), T.fore * 0.85, T.fore * 0.6, AM);
    if (!o.noHand) {
      const hd = add(J.wr, J.el, -1), hl = Math.hypot(...hd), D = hd.map((q) => q / hl), h = T.hand, palm = add(J.wr, D, h * 0.9);
      c.ell('hand' + n, palm, [h * 0.8, h * 1.0, h * 0.62], o.handM || AM);
      const F = o.fingers ?? 4, fl = o.fingerL || 2.0;
      for (let f = 0; f < F; f++) { const u = F > 1 ? f / (F - 1) - 0.5 : 0, side = [h * 1.4 * u, 0, 0], a = add(add(palm, D, h * 0.5), side), b = add(add(a, D, h * fl * 0.55), [h * 0.5 * u, 0, -0.25 * h * s]), e = add(add(b, D, h * fl * 0.45), [0.1 * h, 0, -0.5 * h * s]); c.cap('hand' + n, a, b, h * 0.3, h * 0.25, o.handM || AM, { k: 0.012 }); c.cap('hand' + n, b, e, h * 0.25, h * 0.19, o.handM || AM, { k: 0.01 }); if (o.claw) c.horn('hand' + n, [e, add(add(e, D, h * o.claw * 0.6), [0, 0, -0.1 * h * s]), add(add(e, D, h * o.claw), [0.1 * h, 0, -0.55 * h * s])], h * 0.2); }
      c.cap('hand' + n, add(palm, [h * 0.6, 0, 0]), add(add(palm, D, h * 0.7), [h * 1.2, 0, -0.3 * h * s]), h * 0.32, h * 0.2, o.handM || AM, { k: 0.012 });
    }
    // bacak
    c.ell('pelvis', add(J.hip, [-t.thigh * 0.6, 0, 0]), [t.thigh * 1.1, t.thigh * 1.25, t.thigh * 1.0], LM);
    c.cap('thigh' + n, J.hip, J.knee, t.thigh * 0.95, t.calf * 0.9, LM); c.cap('thigh' + n, add(mix(J.hip, J.knee, 0.15), [t.thigh * 0.4, 0, 0.1 * t.thigh * s]), add(mix(J.hip, J.knee, 0.75), [t.thigh * 0.3, 0, 0]), t.thigh * 0.75, t.thigh * 0.42, LM); c.cap('thigh' + n, add(mix(J.hip, J.knee, 0.15), [-t.thigh * 0.4, 0, 0]), add(mix(J.hip, J.knee, 0.8), [-t.thigh * 0.3, 0, 0]), t.thigh * 0.7, t.thigh * 0.4, LM);
    c.ell('shin' + n, add(J.knee, [t.calf * 0.35, 0, 0]), [t.calf * 0.75, t.calf * 0.9, t.calf * 0.75], LM); c.cap('shin' + n, J.knee, J.ankle, t.calf * 0.85, t.ankle, LM); c.cap('shin' + n, add(mix(J.knee, J.ankle, 0.12), [-t.calf * 0.5, 0, 0]), add(mix(J.knee, J.ankle, 0.55), [-t.calf * 0.4, 0, 0]), t.calf * 0.8, t.calf * 0.5, LM);
    const fm = o.footM || LM; c.cap('foot' + n, J.ankle, add(J.toe, [-0.04, 0.01, 0]), t.ankle * 1.05, t.ankle * 0.8, fm); c.ell('foot' + n, add(J.ankle, [-t.ankle * 0.9, -t.ankle * 0.6, 0]), [t.ankle, t.ankle * 0.8, t.ankle * 0.8], fm);
    if (o.toes) for (let f = 0; f < 3; f++) { const q = add(J.toe, [0, 0, (f - 1) * t.ankle * 0.9]); c.cap('foot' + n, add(J.toe, [-0.05, 0, (f - 1) * t.ankle * 0.5]), q, t.ankle * 0.5, t.ankle * 0.4, fm, { k: 0.012 }); if (o.claw) c.horn('foot' + n, [q, add(q, [t.ankle * 0.8, 0.004, 0]), add(q, [t.ankle * 1.3, -t.ankle * 0.35, 0])], t.ankle * 0.32); }
  }
}
const teeth = (c, bone, ctr, rx, rz, y, n, len, r, dir, o = {}) => { for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * (o.arc || 2.4), p = [ctr[0] + Math.cos(a) * rx, y, ctr[2] + Math.sin(a) * rz], l = len * (0.7 + 0.6 * Math.abs(noise(i * 3.7, 1.3, n))) * (o.fang && (i === 1 || i === n - 2) ? 1.8 : 1); c.horn(bone, [p, add(p, [Math.cos(a) * l * 0.3, dir * l, Math.sin(a) * l * 0.1])], r, 'H', { n: 5 }); } };
const ribs = (c, bone, ctr, rx, ry, rz, n, y0, dy, r, m = 'A') => { for (const [s] of SD) for (let i = 0; i < n; i++) { const y = y0 - i * dy, w = Math.sqrt(Math.max(0.1, 1 - ((y - ctr[1]) / ry) ** 2)); let q = null; for (let k = 0; k <= 5; k++) { const a = 0.35 + k / 5 * 2.3, p = [ctr[0] + Math.cos(a) * rx * w, y - Math.cos(a) * 0.03, ctr[2] + Math.sin(a) * rz * w * s]; if (q) c.cap(bone, q, p, r, r, m, { k: 0.018 }); q = p; } } };
const LO = new Set(['soldier', 'walker', 'runner', 'brute', 'flyer', 'bomber', 'spitter', 'splitter', 'mini', 'leaper']);
const done = (c) => { const t = Date.now(), g = c.build(); L.push([c, g]); { const cell = c.cell; c.cell *= LO.has(c.name) ? 1.75 : 2.1; const l = c.build(); L.push([Object.assign(Object.create(Creature.prototype), c, { name: c.name + '_lo' }), l]); c.cell = cell; } console.log(c.name.padEnd(10), 'köşe', g.p.length, 'üçgen', g.i.length / 3, 'kemik', c.bones.length, (Date.now() - t) + 'ms'); };

/* ================= ASKER ================= */
{
  const c = new Creature('soldier', { cell: 0.0165, k: 0.022, skin: 0.016, rig: 'soldier', noise: [[26, 0.0035, 'ridge', [1, 0.45, 1]]] });
  biped(c, { pelvis: [0, 0.98, 0], spine: [0, 1.12, 0], chest: [0, 1.32, 0], neck: [0.02, 1.51, 0], head: [0.035, 1.6, 0], sh: [0, 1.45, 0.195], el: [-0.02, 1.17, 0.25], wr: [0.03, 0.92, 0.26], hip: [0, 0.94, 0.1], knee: [0.03, 0.51, 0.115], ankle: [-0.02, 0.1, 0.12], toe: [0.17, 0.04, 0.14] },
    { pelvis: [0.12, 0.11, 0.165], belly: [0.12, 0.17, 0.15], chest: [0.135, 0.19, 0.185], neck: 0.06, upper: 0.062, fore: 0.05, hand: 0.045, thigh: 0.095, calf: 0.066, ankle: 0.053 }, { handM: 'B', footM: 'B', fingers: 3, fingerL: 1.5 });
  // yüz
  c.ell('head', [0.05, 1.68, 0], [0.095, 0.115, 0.078], 'G'); c.ell('head', [0.1, 1.62, 0], [0.045, 0.045, 0.045], 'G'); c.horn('head', [[0.135, 1.68, 0], [0.165, 1.655, 0]], 0.018, 'G');
  c.box('head', [0.08, 1.625, 0], [0.075, 0.045, 0.075], 0.03, 'B'); // maske
  // miğfer
  c.ell('head', [0.03, 1.735, 0], [0.142, 0.112, 0.122], 'B'); c.box('head', [0.03, 1.72, 0], [0.135, 0.022, 0.118], 0.02, 'B'); c.box('head', [0.15, 1.735, 0], [0.03, 0.012, 0.07], 0.01, 'B');
  c.box('head', [0.155, 1.775, 0], [0.018, 0.024, 0.024], 0.006, 'H'); c.box('head', [0.125, 1.695, 0], [0.03, 0.03, 0.076], 0.014, 'H'); // gece görüş yuvası, gözlük
  for (const [s, n] of SD) { c.ell('head', [0.02, 1.665, 0.105 * s], [0.045, 0.05, 0.03], 'H'); c.box('head', [0.02, 1.75, 0.118 * s], [0.06, 0.012, 0.01], 0.005, 'H'); }
  // plaka yelek
  c.box('chest', [0.11, 1.32, 0], [0.045, 0.17, 0.135], 0.03, 'B'); c.box('chest', [-0.115, 1.32, 0], [0.04, 0.18, 0.14], 0.03, 'B'); c.box('chest', [0, 1.24, 0], [0.13, 0.085, 0.185], 0.04, 'B');
  for (const z of [-0.09, 0, 0.09]) { c.box('chest', [0.168, 1.235, z], [0.024, 0.066, 0.036], 0.01, 'B'); c.box('chest', [0.17, 1.292, z], [0.026, 0.014, 0.037], 0.006, 'H'); }
  c.box('chest', [0.16, 1.4, 0.06], [0.016, 0.03, 0.045], 0.008, 'H'); c.box('chest', [0.155, 1.41, -0.07], [0.018, 0.05, 0.022], 0.008, 'H'); c.horn('chest', [[0.155, 1.45, -0.07], [0.14, 1.52, -0.09]], 0.007, 'H');
  for (const [s, n] of SD) { c.cap('chest', [0.09, 1.47, 0.1 * s], [-0.1, 1.47, 0.1 * s], 0.026, 0.026, 'B', { k: 0.01 }); c.box('spine', [0.02, 1.08, 0.185 * s], [0.06, 0.06, 0.03], 0.014, 'B'); c.box('shin' + n, [0.095, 0.515, 0.116 * s], [0.022, 0.06, 0.05], 0.018, 'B'); c.cap('shin' + n, [-0.01, 0.13, 0.12 * s], [0.005, 0.27, 0.12 * s], 0.063, 0.064, 'B', { k: 0.008 }); c.box('foot' + n, [0.06, 0.02, 0.13 * s], [0.145, 0.02, 0.052], 0.012, 'H'); c.box('arm' + n, [-0.005, 1.35, 0.275 * s], [0.035, 0.035, 0.012], 0.006, 'B'); }
  c.box('pelvis', [0, 1.03, 0], [0.135, 0.025, 0.175], 0.015, 'B'); c.box('pelvis', [0.135, 1.03, 0], [0.012, 0.022, 0.03], 0.005, 'H'); c.box('thighR', [0, 0.79, 0.21], [0.05, 0.085, 0.022], 0.012, 'H'); c.box('thighL', [0.02, 0.8, -0.2], [0.055, 0.07, 0.02], 0.012, 'B');
  // sırt çantası, telsiz
  c.box('chest', [-0.215, 1.3, 0], [0.075, 0.19, 0.135], 0.035, 'B'); c.box('chest', [-0.29, 1.22, 0], [0.03, 0.09, 0.1], 0.02, 'B'); c.cap('chest', [-0.2, 1.505, -0.13], [-0.2, 1.505, 0.13], 0.045, 0.045, 'A', { k: 0.008 }); c.box('chest', [-0.21, 1.33, -0.155], [0.035, 0.08, 0.02], 0.008, 'H'); c.horn('chest', [[-0.22, 1.4, -0.16], [-0.24, 1.62, -0.17], [-0.28, 1.88, -0.17]], 0.007, 'H');
  done(c);
}

/* ================= GULYABANİ ================= */
{
  const c = new Creature('walker', { cell: 0.026, k: 0.028, skin: 0.022, rig: 'biped', noise: [[9, 0.008], [22, 0.007, 'ridge', [1, 0.5, 1]]], meta: { hunch: 0.35, arms: 'reach' } });
  biped(c, { pelvis: [-0.02, 0.92, 0], spine: [0, 1.08, 0], chest: [0.07, 1.29, 0], neck: [0.2, 1.47, 0], head: [0.3, 1.52, 0], jaw: [0.31, 1.5, 0], sh: [0.09, 1.42, 0.22], el: [0.1, 1.08, 0.33], wr: [0.24, 0.78, 0.31], hip: [-0.02, 0.88, 0.1], knee: [0.07, 0.49, 0.13], ankle: [-0.05, 0.09, 0.13], toe: [0.14, 0.03, 0.15] },
    { pelvis: [0.11, 0.11, 0.15], belly: [0.085, 0.15, 0.115], chest: [0.15, 0.19, 0.185], chestO: [0, 0.02, 0], neck: 0.052, upper: 0.058, fore: 0.05, hand: 0.055, thigh: 0.082, calf: 0.058, ankle: 0.042 }, { claw: 1.3, toes: true, fingerL: 2.6, legM: 'B' });
  ribs(c, 'chest', [0.07, 1.27, 0], 0.155, 0.2, 0.185, 5, 1.38, 0.055, 0.013);
  for (let i = 0; i < 8; i++) { const p = mix([-0.12, 0.98, 0], [0.1, 1.5, 0], i / 7), q = add(p, [-0.05 - Math.sin(i / 7 * 3.14) * 0.045, 0, 0]); c.ell(i < 3 ? 'spine' : 'chest', q, [0.024, 0.024, 0.022], 'A', { k: 0.03 }); c.horn(i < 3 ? 'spine' : 'chest', [q, add(q, [-0.07, 0.035, 0])], 0.017); }
  c.ell('head', [0.36, 1.585, 0], [0.13, 0.105, 0.088]); c.ell('head', [0.44, 1.54, 0], [0.07, 0.05, 0.062]); c.cap('jaw', [0.33, 1.49, 0.05], [0.47, 1.445, 0], 0.03, 0.034); c.cap('jaw', [0.33, 1.49, -0.05], [0.47, 1.445, 0], 0.03, 0.034);
  c.ell('head', [0.47, 1.49, 0], [0.09, 0.026, 0.05], 'B', { sub: true, dark: 1, k: 0.012 }); for (const [s] of SD) { c.ell('head', [0.445, 1.605, 0.042 * s], [0.032, 0.024, 0.024], 'B', { sub: true, dark: 0.9, k: 0.015 }); c.eye('head', [0.437, 1.602, 0.04 * s], 0.017); c.cap('head', [0.45, 1.635, 0.015 * s], [0.42, 1.645, 0.075 * s], 0.016, 0.014, 'A', { k: 0.015 }); c.ell('head', [0.33, 1.58, 0.088 * s], [0.02, 0.035, 0.014], 'A', { k: 0.01 }); }
  teeth(c, 'head', [0.44, 0, 0], 0.062, 0.05, 1.508, 9, 0.032, 0.009, -1, { fang: 1 }); teeth(c, 'jaw', [0.42, 0, 0], 0.062, 0.045, 1.468, 8, 0.03, 0.009, 1);
  // yırtık bez
  c.cap('pelvis', [0, 0.96, -0.12], [0, 0.96, 0.12], 0.105, 0.105, 'B'); 
  c.sheet((u, w) => { const a = u * 6.283, r = 0.15 + w * 0.05 + 0.02 * noise(Math.cos(a) * 3, w * 2, Math.sin(a) * 3), l = 0.24 + 0.16 * noise(Math.cos(a) * 4, 0, Math.sin(a) * 4), s = Math.sin(a), side = s > 0 ? 'thighR' : 'thighL'; return { p: [Math.cos(a) * r - 0.02, 0.97 - w * l, s * r * 1.12], w: [['pelvis', 1 - w * 0.7], [side, w * 0.7]] }; }, 22, 4, 'B', 0.005);
  done(c);
}

/* ================= SÜRÜNGEN (derisiz av köpeği) ================= */
function quadruped(c, j, t) {
  c.meta.j = j; c.bone('hips', null, j.hips); c.bone('chest', 'hips', j.chest); c.bone('neck', 'chest', j.neck); c.bone('head', 'neck', j.head); c.bone('jaw', 'head', j.jaw);
  c.ell('hips', j.hips, t.hips); c.cap('hips', j.hips, j.chest, t.waist, t.waist * 1.2); c.ell('chest', j.chest, t.chest); c.cap('neck', j.neck, j.head, t.neck, t.neck * 0.8); c.cap('chest', j.chest, j.neck, t.neck * 1.3, t.neck);
  for (const [s, n] of SD) for (const [f, par] of [['f', 'chest'], ['b', 'hips']]) {
    const A = mz(j[f + '0'], s), B = mz(j[f + '1'], s), C = mz(j[f + '2'], s), D = mz(j[f + '3'], s), N = f + n, T = t[f]; c.bone('u' + N, par, A); c.bone('l' + N, 'u' + N, B); c.bone('p' + N, 'l' + N, C);
    c.ell(par, A, [T * 1.5, T * 1.7, T * 1.1]); c.cap('u' + N, A, B, T * 1.15, T * 0.7); c.cap('u' + N, add(mix(A, B, 0.2), [T * 0.4, 0, 0]), mix(A, B, 0.75), T * 0.8, T * 0.5); c.cap('l' + N, B, C, T * 0.72, T * 0.42); c.cap('l' + N, add(mix(B, C, 0.1), [-T * 0.3, 0, 0]), mix(B, C, 0.5), T * 0.55, T * 0.35); c.cap('p' + N, C, D, T * 0.45, T * 0.42);
    for (let k = -1; k <= 1; k++) { const q = add(D, [0.04, -0.005, k * T * 0.7]); c.cap('p' + N, D, q, T * 0.35, T * 0.28, 'A', { k: 0.01 }); c.horn('p' + N, [q, add(q, [0.045, 0.01, 0]), add(q, [0.085, -0.025, 0])], T * 0.24); }
  }
}
{
  const c = new Creature('runner', { cell: 0.0215, k: 0.026, skin: 0.02, rig: 'quad', noise: [[12, 0.006], [30, 0.007, 'ridge', [0.35, 1, 1]]] });
  quadruped(c, { hips: [-0.32, 0.6, 0], chest: [0.16, 0.66, 0], neck: [0.34, 0.74, 0], head: [0.5, 0.76, 0], jaw: [0.52, 0.72, 0], f0: [0.2, 0.62, 0.15], f1: [0.08, 0.36, 0.23], f2: [0.2, 0.09, 0.22], f3: [0.27, 0.03, 0.22], b0: [-0.34, 0.58, 0.12], b1: [-0.18, 0.34, 0.2], b2: [-0.42, 0.13, 0.19], b3: [-0.34, 0.03, 0.2] },
    { hips: [0.14, 0.12, 0.12], waist: 0.075, chest: [0.2, 0.17, 0.145], neck: 0.072, f: 0.052, b: 0.06 });
  ribs(c, 'chest', [0.1, 0.66, 0], 0.001, 0.17, 0.001, 0, 0, 0, 0); for (const [s] of SD) for (let i = 0; i < 6; i++) { const x = 0.24 - i * 0.065; let q = null; for (let k = 0; k <= 4; k++) { const a = 0.3 + k / 4 * 2.1, r = 1 - i * 0.06, p = [x - k * 0.012, 0.66 + Math.cos(a) * 0.17 * r, Math.sin(a) * 0.148 * r * s]; if (q) c.cap('chest', q, p, 0.012, 0.011, 'H', { k: 0.014 }); q = p; } }
  c.ell('head', [0.58, 0.79, 0], [0.13, 0.075, 0.072]); c.cap('head', [0.6, 0.785, 0], [0.78, 0.755, 0], 0.062, 0.036); c.cap('jaw', [0.54, 0.73, 0], [0.76, 0.69, 0], 0.036, 0.024); c.ell('head', [0.7, 0.73, 0], [0.12, 0.018, 0.045], 'B', { sub: true, dark: 1, k: 0.012 });
  for (const [s] of SD) { c.ell('head', [0.65, 0.825, 0.05 * s], [0.03, 0.018, 0.018], 'B', { sub: true, dark: 0.8, k: 0.01 }); c.eye('head', [0.648, 0.82, 0.045 * s], 0.014); c.horn('head', [[0.5, 0.83, 0.055 * s], [0.42, 0.9, 0.09 * s], [0.32, 0.92, 0.1 * s]], 0.022); for (let i = 0; i < 6; i++) { const x = 0.63 + i * 0.03; c.horn('head', [[x, 0.745, 0.038 * s * (1 - i * 0.08)], [x + 0.006, 0.705 - (i === 4 ? 0.02 : 0), 0.042 * s * (1 - i * 0.08)]], 0.008, 'H', { n: 5 }); c.horn('jaw', [[x - 0.01, 0.7, 0.026 * s], [x - 0.006, 0.738, 0.032 * s]], 0.007, 'H', { n: 5 }); } }
  for (let i = 0; i < 9; i++) { const t = i / 8, x = -0.42 + t * 0.72, y = 0.71 + Math.sin(t * 3) * 0.1, h = 0.07 + Math.sin(t * 3.14) * 0.09; c.horn(t < 0.45 ? 'hips' : 'chest', [[x, y, 0], [x - 0.03, y + h * 0.6, 0], [x - 0.09, y + h, 0]], 0.02); }
  c.bone('tail1', 'hips', [-0.44, 0.62, 0]); c.bone('tail2', 'tail1', [-0.68, 0.6, 0]); c.cap('tail1', [-0.42, 0.62, 0], [-0.68, 0.6, 0], 0.045, 0.026); c.cap('tail2', [-0.68, 0.6, 0], [-0.95, 0.66, 0], 0.026, 0.013); c.horn('tail2', [[-0.93, 0.655, 0], [-1.02, 0.7, 0], [-1.08, 0.79, 0]], 0.018);
  done(c);
}

/* ================= ZIRHLI DEV ================= */
{
  const c = new Creature('brute', { cell: 0.03, k: 0.035, skin: 0.03, rig: 'biped', noise: [[6, 0.012], [16, 0.01, 'ridge', [1, 0.5, 1]]], meta: { hunch: 0.25, arms: 'ape' } });
  biped(c, { pelvis: [-0.08, 0.86, 0], spine: [-0.02, 1.02, 0], chest: [0.08, 1.3, 0], neck: [0.27, 1.52, 0], head: [0.37, 1.53, 0], jaw: [0.38, 1.49, 0], sh: [0.08, 1.48, 0.42], el: [0.12, 1.02, 0.6], wr: [0.28, 0.6, 0.55], hip: [-0.08, 0.8, 0.18], knee: [0.06, 0.45, 0.23], ankle: [-0.08, 0.12, 0.24], toe: [0.16, 0.05, 0.27] },
    { pelvis: [0.2, 0.17, 0.25], belly: [0.23, 0.24, 0.27], chest: [0.29, 0.29, 0.38], neck: 0.14, upper: 0.135, fore: 0.13, hand: 0.105, thigh: 0.155, calf: 0.115, ankle: 0.085 }, { claw: 0.6, toes: true, fingers: 3, fingerL: 1.5 });
  c.ell('head', [0.46, 1.58, 0], [0.14, 0.12, 0.115]); c.ell('head', [0.53, 1.51, 0], [0.09, 0.07, 0.09]); c.cap('jaw', [0.42, 1.44, 0], [0.56, 1.42, 0], 0.09, 0.07); c.ell('head', [0.6, 1.47, 0], [0.07, 0.02, 0.07], 'B', { sub: true, dark: 1, k: 0.012 });
  for (const [s, n] of SD) { c.eye('head', [0.565, 1.585, 0.05 * s], 0.017); c.horn('jaw', [[0.58, 1.45, 0.06 * s], [0.65, 1.47, 0.085 * s], [0.66, 1.6, 0.095 * s]], 0.024); 
    // çelik plakalar
    c.ell('arm' + n, [0.06, 1.55, 0.47 * s], [0.23, 0.15, 0.2], 'B', { k: 0.01, soft: 0.004 }); c.box('arm' + n, [0.08, 1.38, 0.6 * s], [0.17, 0.09, 0.045], 0.02, 'B', { rot: [0.35 * s, 0, 0], soft: 0.004 }); c.box('fore' + n, [0.2, 0.83, 0.68 * s], [0.12, 0.17, 0.04], 0.02, 'B', { rot: [0, 0, 0.35], soft: 0.004 }); c.box('shin' + n, [0.14, 0.33, 0.24 * s], [0.035, 0.14, 0.1], 0.02, 'B', { soft: 0.004 });
    for (let i = 0; i < 3; i++) c.horn('arm' + n, [[-0.04 + i * 0.1, 1.67, (0.46 + i * 0.01) * s], [-0.06 + i * 0.1, 1.76, 0.5 * s], [-0.1 + i * 0.1, 1.84, 0.56 * s]], 0.03, 'B'); }
  for (let i = 0; i < 4; i++) c.box(i < 1 ? 'spine' : 'chest', [-0.25 + i * 0.055, 1.12 + i * 0.145, 0], [0.05, 0.085, 0.25 - i * 0.02], 0.025, 'B', { rot: [0, 0, 0.35 + i * 0.12], soft: 0.004 });
  c.box('chest', [0.35, 1.32, 0], [0.04, 0.17, 0.23], 0.03, 'B', { rot: [0, 0, 0.12], soft: 0.004 }); c.box('head', [0.44, 1.68, 0], [0.14, 0.03, 0.1], 0.02, 'B', { rot: [0, 0, -0.15], soft: 0.004 }); c.box('head', [0.575, 1.65, 0], [0.025, 0.05, 0.1], 0.015, 'B', { soft: 0.004 });
  done(c);
}

/* ================= KANATLI ================= */
{
  const c = new Creature('flyer', { cell: 0.02, k: 0.022, skin: 0.02, rig: 'flyer', noise: [[14, 0.006], [30, 0.005, 'ridge']] });
  c.bone('chest', null, [0, 0, 0]); c.bone('abd', 'chest', [-0.14, -0.02, 0]); c.bone('abd2', 'abd', [-0.36, -0.06, 0]); c.bone('neck', 'chest', [0.16, 0.03, 0]); c.bone('head', 'neck', [0.28, 0.03, 0]); c.bone('jaw', 'head', [0.3, 0, 0]);
  c.ell('chest', [0, 0, 0], [0.19, 0.13, 0.13]); c.cap('abd', [-0.1, -0.02, 0], [-0.36, -0.06, 0], 0.095, 0.075); c.cap('abd2', [-0.36, -0.06, 0], [-0.62, -0.17, 0], 0.07, 0.028); c.horn('abd2', [[-0.6, -0.16, 0], [-0.7, -0.22, 0], [-0.7, -0.34, 0]], 0.028);
  c.cap('neck', [0.14, 0.03, 0], [0.28, 0.03, 0], 0.07, 0.055); c.ell('head', [0.35, 0.05, 0], [0.1, 0.07, 0.07]); c.cap('head', [0.36, 0.045, 0], [0.5, 0.02, 0], 0.05, 0.024); c.cap('jaw', [0.33, -0.005, 0], [0.48, -0.04, 0], 0.027, 0.014); c.ell('head', [0.44, -0.005, 0], [0.09, 0.012, 0.035], 'B', { sub: true, dark: 1, k: 0.01 });
  for (const [s, n] of SD) { c.eye('head', [0.4, 0.07, 0.052 * s], 0.026); c.horn('head', [[0.3, 0.1, 0.045 * s], [0.2, 0.17, 0.08 * s], [0.07, 0.19, 0.1 * s]], 0.022); for (let i = 0; i < 5; i++) c.horn('head', [[0.39 + i * 0.025, 0.012, 0.026 * s], [0.395 + i * 0.025, -0.03, 0.03 * s]], 0.007, 'H', { n: 5 });
    const W0 = [0.07, 0.07, 0.1 * s], W1 = [0.16, 0.12, 0.48 * s], W2 = [-0.02, 0.1, 1.0 * s]; c.bone('w1' + n, 'chest', W0); c.bone('w2' + n, 'w1' + n, W1); c.cap('w1' + n, W0, W1, 0.042, 0.026); c.cap('w2' + n, W1, W2, 0.026, 0.011); c.horn('w2' + n, [W1, add(W1, [0.07, 0.03, 0.01 * s]), add(W1, [0.12, -0.02, 0.02 * s])], 0.02);
    const fing = [[-0.42, 0.02, 0.86], [-0.52, 0.0, 0.55], [-0.4, -0.02, 0.22]].map((p) => mz(p, s)); fing.forEach((f, i) => c.cap(i < 2 ? 'w2' + n : 'w1' + n, i < 2 ? W1 : mix(W0, W1, 0.45), f, 0.013, 0.007, 'A', { k: 0.01 }));
    // zar: önder kenar -> parmak uçları
    c.sheet((u, w) => { const lead = u < 0.5 ? mix(W0, W1, u * 2) : mix(W1, W2, u * 2 - 1), T = [[-0.2, -0.02, 0.11 * s], fing[2], fing[1], fing[0], W2], q = u * 4, i = Math.min(3, q | 0), tr = mix(T[i], T[i + 1], q - i), sc = Math.sin((q - i) * 3.1416) * 0.09 * (i < 3 ? 1 : 0.5), tr2 = add(tr, add(lead, tr, -1), sc / 0.5 * 0.7), p = mix(lead, tr2, w), k = Math.max(0, Math.min(1, (u - 0.3) / 0.35)); p[1] += Math.sin(w * 3.14) * 0.03; return { p, w: [['w1' + n, 1 - k], ['w2' + n, k]], ao: 0.95 }; }, 16, 5, 'B', 0.003);
    for (let i = 0; i < 2; i++) { const b = 'leg' + i + n, a = [0.02 - i * 0.12, -0.09, 0.06 * s], k = add(a, [-0.05, -0.12, 0.07 * s]), e = add(k, [0.07, -0.13, -0.01 * s]); c.bone(b, 'chest', a); c.cap(b, a, k, 0.024, 0.016); c.cap(b, k, e, 0.016, 0.01); c.horn(b, [e, add(e, [0.04, -0.03, 0]), add(e, [0.04, -0.08, 0])], 0.011); } }
  for (let i = 0; i < 6; i++) { const x = 0.1 - i * 0.09; c.horn(i < 3 ? 'chest' : 'abd', [[x, 0.11 - i * 0.012, 0], [x - 0.05, 0.19 - i * 0.02, 0]], 0.016); }
  done(c);
}

/* ================= PATLAYAN ================= */
{
  const c = new Creature('bomber', { cell: 0.028, k: 0.035, skin: 0.03, rig: 'biped', noise: [[7, 0.012], [15, 0.016, 'wart']], meta: { hunch: 0.1, arms: 'waddle', fat: 1 } });
  biped(c, { pelvis: [-0.04, 0.66, 0], spine: [0, 0.8, 0], chest: [0.02, 1.08, 0], neck: [0.12, 1.33, 0], head: [0.17, 1.38, 0], jaw: [0.2, 1.36, 0], sh: [0, 1.24, 0.3], el: [0.04, 0.99, 0.48], wr: [0.15, 0.78, 0.5], hip: [-0.03, 0.6, 0.16], knee: [0.05, 0.36, 0.2], ankle: [-0.04, 0.09, 0.2], toe: [0.13, 0.04, 0.23] },
    { pelvis: [0.22, 0.18, 0.24], belly: [0.36, 0.33, 0.36], chest: [0.26, 0.24, 0.29], neck: 0.09, upper: 0.07, fore: 0.06, hand: 0.055, thigh: 0.12, calf: 0.085, ankle: 0.06 }, { claw: 0.7, toes: true, noPec: 1 });
  c.ell('spine', [0.12, 0.86, 0], [0.36, 0.34, 0.37]); c.ell('head', [0.23, 1.42, 0], [0.11, 0.1, 0.1]); c.ell('jaw', [0.27, 1.35, 0], [0.09, 0.05, 0.08]); c.ell('head', [0.32, 1.385, 0], [0.07, 0.024, 0.06], 'B', { sub: true, dark: 1, k: 0.01 });
  for (const [s] of SD) c.eye('head', [0.315, 1.455, 0.045 * s], 0.017);
  teeth(c, 'head', [0.25, 0, 0], 0.075, 0.065, 1.405, 7, 0.03, 0.01, -1);
  const pu = [[0.4, 0.98, 0.12, 0.1], [0.46, 0.78, -0.1, 0.11], [0.3, 0.7, 0.24, 0.085], [0.32, 1.02, -0.2, 0.09], [-0.24, 0.98, 0.12, 0.13], [-0.27, 0.86, -0.13, 0.11], [-0.2, 1.17, -0.08, 0.1], [0.05, 0.9, 0.37, 0.1], [0.02, 0.8, -0.37, 0.1], [-0.12, 1.24, 0.14, 0.08], [0.1, 1.12, 0.26, 0.07]];
  for (const [x, y, z, r] of pu) { c.ell(y > 1.05 ? 'chest' : 'spine', [x, y, z], [r, r, r], 'G', { k: 0.03, soft: 0.02 }); c.ell(y > 1.05 ? 'chest' : 'spine', [x * 0.93, y, z * 0.93], [r * 1.12, r * 1.12, r * 1.12], 'B', { k: 0.03, soft: 0.02 }); }
  done(c);
}

/* ================= TÜKÜRÜCÜ ================= */
{
  const c = new Creature('spitter', { cell: 0.025, k: 0.026, skin: 0.022, rig: 'biped', noise: [[11, 0.007], [26, 0.007, 'wart']], meta: { hunch: 0.4, arms: 'tuck', digi: 1 } });
  biped(c, { pelvis: [-0.12, 0.92, 0], spine: [-0.06, 1.05, 0], chest: [0.05, 1.25, 0], neck: [0.17, 1.42, 0], head: [0.3, 1.62, 0], jaw: [0.32, 1.58, 0], sh: [0.1, 1.32, 0.17], el: [0.06, 1.08, 0.27], wr: [0.26, 0.98, 0.22], hip: [-0.12, 0.88, 0.11], knee: [0.1, 0.62, 0.17], ankle: [-0.14, 0.3, 0.17], toe: [0.04, 0.03, 0.18] },
    { pelvis: [0.13, 0.12, 0.13], belly: [0.11, 0.16, 0.12], chest: [0.16, 0.17, 0.15], neck: 0.085, upper: 0.042, fore: 0.036, hand: 0.04, thigh: 0.085, calf: 0.055, ankle: 0.036 }, { claw: 1.5, toes: true, fingers: 3, fingerL: 2.4 });
  c.ell('neck', [0.29, 1.43, 0], [0.15, 0.16, 0.14], 'G', { k: 0.05, soft: 0.03 }); // asit kesesi
  c.ell('head', [0.35, 1.68, 0], [0.13, 0.075, 0.085]); c.cap('head', [0.4, 1.68, 0], [0.64, 1.64, 0], 0.072, 0.042); c.cap('jaw', [0.34, 1.6, 0], [0.6, 1.565, 0], 0.05, 0.028); c.ell('head', [0.54, 1.605, 0], [0.14, 0.02, 0.055], 'B', { sub: true, dark: 1, k: 0.012 });
  for (const [s] of SD) { c.eye('head', [0.42, 1.735, 0.066 * s], 0.026); c.ell('head', [0.4, 1.745, 0.06 * s], [0.045, 0.026, 0.025], 'A', { k: 0.012 }); for (let i = 0; i < 6; i++) { const x = 0.45 + i * 0.03; c.horn('head', [[x, 1.625, 0.045 * s], [x, 1.583, 0.05 * s]], 0.008, 'H', { n: 5 }); } for (let i = 0; i < 3; i++) c.horn('head', [[0.3 - i * 0.02, 1.7 - i * 0.05, 0.075 * s], [0.2 - i * 0.03, 1.76 - i * 0.05, 0.16 * s], [0.08, 1.77 - i * 0.07, 0.2 * s]], 0.018); }
  for (const [x, y, z, r] of [[-0.14, 1.28, 0.06, 0.075], [-0.12, 1.16, -0.07, 0.07], [-0.06, 1.4, -0.03, 0.055], [-0.17, 1.05, 0.05, 0.05]]) c.ell('chest', [x, y, z], [r, r, r], 'G', { k: 0.03, soft: 0.015 });
  c.bone('tail1', 'pelvis', [-0.22, 0.92, 0]); c.bone('tail2', 'tail1', [-0.52, 0.8, 0]); c.cap('tail1', [-0.2, 0.93, 0], [-0.52, 0.8, 0], 0.075, 0.042); c.cap('tail2', [-0.52, 0.8, 0], [-0.86, 0.78, 0], 0.042, 0.013);
  done(c);
}

/* ================= BÖLÜNEN / YAVRU ================= */
for (const [name, cell] of [['splitter', 0.027], ['mini', 0.045]]) {
  const c = new Creature(name, { cell, k: 0.06, skin: 0.045, rig: 'quad', noise: [[5, 0.02], [13, 0.014, 'wart']] });
  const j = { hips: [-0.2, 0.52, 0], chest: [0.12, 0.56, 0], neck: [0.26, 0.6, 0], head: [0.34, 0.6, 0], jaw: [0.36, 0.5, 0], f0: [0.18, 0.46, 0.22], f1: [0.34, 0.42, 0.44], f2: [0.4, 0.12, 0.5], f3: [0.46, 0.04, 0.52], b0: [-0.24, 0.44, 0.2], b1: [-0.36, 0.42, 0.43], b2: [-0.44, 0.12, 0.48], b3: [-0.44, 0.04, 0.5] };
  quadruped(c, j, { hips: [0.28, 0.24, 0.26], waist: 0.2, chest: [0.3, 0.27, 0.29], neck: 0.15, f: 0.07, b: 0.07 });
  c.ell('hips', [-0.12, 0.72, 0.1], [0.17, 0.15, 0.15]); c.ell('chest', [0.06, 0.78, -0.1], [0.18, 0.16, 0.16]);
  // üç yüz: bölünmeye hazır gövde
  for (const [x, y, z, r, b] of [[0.42, 0.6, 0, 0.15, 'head'], [0.2, 0.86, -0.12, 0.11, 'chest'], [-0.1, 0.84, 0.16, 0.1, 'hips']]) { c.ell(b, [x, y, z], [r, r * 0.95, r * 0.95], 'A'); const f = b === 'head' ? [1, -0.15] : [0.75, 0.55], m = [x + f[0] * r * 0.95, y + f[1] * r - r * 0.25, z]; c.ell(b, m, [r * 0.6, r * 0.33, r * 0.6], 'B', { sub: true, dark: 1, k: 0.02 }); for (const s of [-1, 1]) c.eye(b, [x + f[0] * r * 0.75, y + f[1] * r + r * 0.35, z + s * r * 0.45], r * 0.17); if (name === 'splitter') for (let i = 0; i < 7; i++) { const q = i / 6 * 2 - 1; c.horn(b, [[m[0] - r * 0.05 - q * q * r * 0.25, m[1] + r * 0.3, z + q * r * 0.5], [m[0], m[1] - r * 0.05, z + q * r * 0.45]], 0.013, 'H', { n: 5 }); } }
  c.ell('hips', [-0.36, 0.6, -0.08], [0.1, 0.1, 0.1], 'G', { soft: 0.03 }); c.ell('chest', [0.1, 0.62, 0.27], [0.09, 0.1, 0.08], 'G', { soft: 0.03 }); c.ell('chest', [-0.05, 0.86, -0.02], [0.08, 0.08, 0.08], 'G', { soft: 0.03 });
  done(c);
}

/* ================= AVCI (mantis) ================= */
{
  const c = new Creature('leaper', { cell: 0.024, k: 0.022, skin: 0.02, rig: 'biped', noise: [[13, 0.006], [24, 0.007, 'ridge', [1, 0.6, 1]]], meta: { hunch: 0.45, arms: 'blade', digi: 1 } });
  biped(c, { pelvis: [-0.16, 0.92, 0], spine: [-0.08, 1.06, 0], chest: [0.08, 1.28, 0], neck: [0.24, 1.42, 0], head: [0.36, 1.48, 0], jaw: [0.38, 1.44, 0], sh: [0.12, 1.36, 0.21], el: [-0.02, 1.12, 0.38], wr: [0.26, 1.02, 0.36], hip: [-0.16, 0.88, 0.12], knee: [0.12, 0.64, 0.21], ankle: [-0.2, 0.34, 0.2], toe: [0.02, 0.03, 0.22] },
    { pelvis: [0.12, 0.11, 0.13], belly: [0.08, 0.15, 0.09], chest: [0.17, 0.16, 0.16], neck: 0.058, upper: 0.055, fore: 0.05, hand: 0.04, thigh: 0.092, calf: 0.056, ankle: 0.036 }, { claw: 1.4, toes: true, fingers: 2, fingerL: 1.4 });
  c.ell('head', [0.44, 1.53, 0], [0.13, 0.07, 0.08]); c.cap('head', [0.4, 1.56, 0], [0.16, 1.66, 0], 0.07, 0.03, 'B'); c.cap('head', [0.5, 1.5, 0], [0.6, 1.47, 0], 0.045, 0.026); c.cap('jaw', [0.42, 1.46, 0], [0.58, 1.42, 0], 0.03, 0.018);
  for (const [s, n] of SD) { c.eye('head', [0.52, 1.545, 0.058 * s], 0.024); c.horn('jaw', [[0.55, 1.45, 0.03 * s], [0.64, 1.44, 0.06 * s], [0.68, 1.38, 0.015 * s]], 0.016); c.horn('head', [[0.32, 1.6, 0.05 * s], [0.18, 1.72, 0.09 * s], [-0.02, 1.76, 0.1 * s]], 0.026);
    // orak kollar
    c.horn('fore' + n, [[0.18, 1.05, 0.38 * s], [0.5, 1.12, 0.44 * s], [0.78, 0.98, 0.36 * s], [0.95, 0.66, 0.26 * s]], 0.05, 'H', { seg: 10, n: 6 }); for (let i = 0; i < 3; i++) c.horn('fore' + n, [[0.02 + i * 0.07, 1.1 - i * 0.02, 0.41 * s], [-0.05 + i * 0.07, 1.17, 0.47 * s]], 0.017); c.ell('arm' + n, [0.1, 1.41, 0.24 * s], [0.12, 0.08, 0.08], 'B', { k: 0.01 }); }
  for (let i = 0; i < 6; i++) c.ell(i < 2 ? 'spine' : 'chest', [-0.17 + i * 0.055, 1.02 + i * 0.085, 0], [0.06, 0.05, 0.1 - i * 0.004], 'B', { k: 0.008, rot: [0, 0, 0.6] });
  c.bone('tail1', 'pelvis', [-0.26, 0.92, 0]); c.bone('tail2', 'tail1', [-0.58, 0.88, 0]); c.cap('tail1', [-0.24, 0.93, 0], [-0.58, 0.88, 0], 0.06, 0.035, 'B'); c.cap('tail2', [-0.58, 0.88, 0], [-0.95, 0.98, 0], 0.035, 0.012, 'B'); c.horn('tail2', [[-0.92, 0.97, 0], [-1.05, 1.05, 0], [-1.05, 1.2, 0]], 0.022);
  done(c);
}

/* ================= BOSS 1: BEHEMOTH ================= */
{
  const c = new Creature('behemoth', { cell: 0.0195, k: 0.035, skin: 0.03, rig: 'biped', noise: [[5, 0.012], [14, 0.009, 'ridge', [1, 0.45, 1]], [34, 0.0045, 'ridge']], meta: { hunch: 0.3, arms: 'ape' } });
  biped(c, { pelvis: [-0.12, 0.8, 0], spine: [-0.05, 0.96, 0], chest: [0.08, 1.26, 0], neck: [0.3, 1.46, 0], head: [0.42, 1.44, 0], jaw: [0.42, 1.38, 0], sh: [0.1, 1.45, 0.43], el: [0.16, 0.98, 0.64], wr: [0.34, 0.5, 0.58], hip: [-0.12, 0.76, 0.18], knee: [0.04, 0.43, 0.25], ankle: [-0.12, 0.11, 0.25], toe: [0.13, 0.05, 0.28] },
    { pelvis: [0.19, 0.17, 0.23], belly: [0.21, 0.23, 0.24], chest: [0.31, 0.3, 0.38], neck: 0.15, upper: 0.125, fore: 0.115, hand: 0.1, armR: 1.45, thigh: 0.15, calf: 0.105, ankle: 0.078 }, { claw: 0.9, toes: true, fingers: 4, fingerL: 1.5 });
  c.ell('head', [0.52, 1.5, 0], [0.17, 0.12, 0.13]); c.ell('head', [0.63, 1.43, 0], [0.1, 0.07, 0.1]); c.cap('jaw', [0.46, 1.33, 0], [0.66, 1.29, 0], 0.09, 0.075); c.ell('head', [0.7, 1.36, 0], [0.14, 0.038, 0.09], 'B', { sub: true, dark: 1, k: 0.015 });
  for (const [s] of SD) { c.eye('head', [0.645, 1.525, 0.062 * s], 0.017); c.eye('head', [0.62, 1.565, 0.095 * s], 0.011); c.ell('head', [0.655, 1.555, 0.05 * s], [0.05, 0.022, 0.05], 'A', { k: 0.014 }); c.horn('head', [[0.46, 1.58, 0.09 * s], [0.52, 1.72, 0.2 * s], [0.7, 1.74, 0.22 * s]], 0.045, 'H', { seg: 8, n: 8 }); c.horn('jaw', [[0.66, 1.32, 0.075 * s], [0.75, 1.34, 0.12 * s], [0.77, 1.5, 0.13 * s]], 0.026, 'H', { seg: 6 }); }
  teeth(c, 'head', [0.62, 0, 0], 0.115, 0.085, 1.4, 12, 0.055, 0.012, -1, { fang: 1 }); teeth(c, 'jaw', [0.58, 0, 0], 0.13, 0.08, 1.345, 11, 0.05, 0.012, 1);
  for (const [x, y, z, r, b] of [[-0.18, 1.42, -0.2, 0.11, 'chest'], [-0.22, 1.26, 0.14, 0.09, 'chest'], [-0.12, 1.6, 0.18, 0.1, 'chest'], [0.02, 1.68, -0.14, 0.07, 'chest'], [0.16, 1.2, 0.76, 0.1, 'armR'], [0.05, 1.35, 0.66, 0.08, 'armR'], [0.18, 0.86, 0.72, 0.09, 'foreR']]) { const q = b === 'chest' ? [x * 0.86, y * 0.97, z * 0.92] : [x, y, z * 0.95]; c.ell(b, q, [r * 1.1, r * 0.95, r], 'B', { k: 0.1, soft: 0.03 }); c.ell(b, add(q, [0.05, 0.02, r * 0.7]), [r * 0.6, r * 0.6, r * 0.6], 'B', { k: 0.06, soft: 0.03 }); }
  for (let i = 0; i < 9; i++) { const t = i / 8, p = [-0.3 + t * 0.42 - Math.sin(t * 3.14) * 0.03, 0.98 + t * 0.62, 0.02 * noise(i, 0, 0)], h = 0.1 + Math.sin(t * 3.14) * 0.15; c.horn(t < 0.25 ? 'spine' : 'chest', [p, add(p, [-h * 0.6, h * 0.5, 0]), add(p, [-h * 1.25, h * 0.55, 0])], 0.04, 'H', { n: 7 }); }
  for (let i = 0; i < 6; i++) { const a = i / 5 * 2.4 - 1.2; c.horn('handR', [[0.38 + Math.cos(a) * 0.1, 0.4, 0.62 + Math.sin(a) * 0.12], [0.4 + Math.cos(a) * 0.22, 0.42, 0.62 + Math.sin(a) * 0.24]], 0.032); }
  done(c);
}
/* ================= BOSS 2: DEMİR KOLOS ================= */
{
  const c = new Creature('colossus', { cell: 0.021, k: 0.03, skin: 0.022, rig: 'biped', noise: [[7, 0.012], [18, 0.01, 'ridge']], meta: { hunch: 0.12, arms: 'ape', heavy: 1 } });
  biped(c, { pelvis: [-0.02, 0.84, 0], spine: [0, 1.0, 0], chest: [0.04, 1.32, 0], neck: [0.12, 1.6, 0], head: [0.17, 1.64, 0], jaw: [0.2, 1.62, 0], sh: [0.02, 1.52, 0.45], el: [0.02, 1.08, 0.64], wr: [0.16, 0.66, 0.62], hip: [-0.02, 0.78, 0.2], knee: [0.05, 0.44, 0.24], ankle: [-0.03, 0.13, 0.25], toe: [0.17, 0.06, 0.27] },
    { pelvis: [0.18, 0.16, 0.24], belly: [0.17, 0.2, 0.2], chest: [0.25, 0.27, 0.34], neck: 0.11, upper: 0.12, fore: 0.13, hand: 0.11, thigh: 0.14, calf: 0.12, ankle: 0.1 }, { fingers: 3, fingerL: 1.3, toes: true });
  const pl = (b, p, h, r, rot) => c.box(b, p, h, r, 'B', { rot, k: 0.008, soft: 0.004 });
  c.ell('chest', [0.22, 1.36, 0], [0.13, 0.13, 0.13], 'G', { k: 0.02, soft: 0.02 }); // ocak
  pl('chest', [0.26, 1.42, 0.2], [0.05, 0.17, 0.12], 0.025, [0, 0.35, 0.1]); pl('chest', [0.26, 1.42, -0.2], [0.05, 0.17, 0.12], 0.025, [0, -0.35, 0.1]); pl('spine', [0.19, 1.1, 0], [0.04, 0.075, 0.16], 0.02); pl('spine', [0.17, 0.97, 0], [0.04, 0.05, 0.13], 0.02);
  pl('chest', [-0.21, 1.46, 0], [0.06, 0.2, 0.3], 0.03, [0, 0, 0.12]); pl('chest', [-0.2, 1.18, 0], [0.05, 0.1, 0.23], 0.025);
  for (let i = 0; i < 3; i++) for (const [s] of SD) { c.cap('chest', [-0.2, 1.55, (0.1 + i * 0.09) * s], [-0.33, 1.78 - i * 0.06, (0.12 + i * 0.1) * s], 0.045, 0.035, 'B', { k: 0.008 }); c.ell('chest', [-0.335, 1.785 - i * 0.06, (0.12 + i * 0.1) * s], [0.024, 0.028, 0.024], 'G', { k: 0.006, soft: 0.006 }); }
  c.box('head', [0.22, 1.7, 0], [0.13, 0.11, 0.105], 0.04, 'B', { soft: 0.004 }); c.box('head', [0.35, 1.71, 0], [0.03, 0.018, 0.085], 0.008, 'G', { soft: 0.004 }); c.box('jaw', [0.3, 1.62, 0], [0.07, 0.035, 0.08], 0.02, 'B', { soft: 0.004 }); c.horn('head', [[0.22, 1.8, 0], [0.2, 1.92, 0], [0.08, 1.99, 0]], 0.04, 'B', { seg: 6 });
  for (const [s, n] of SD) { c.horn('head', [[0.2, 1.76, 0.1 * s], [0.22, 1.86, 0.22 * s], [0.36, 1.92, 0.24 * s]], 0.036, 'H', { seg: 7 });
    c.ell('arm' + n, [0, 1.6, 0.52 * s], [0.23, 0.17, 0.21], 'B', { k: 0.008, soft: 0.004 }); pl('arm' + n, [0, 1.42, 0.67 * s], [0.17, 0.1, 0.045], 0.02, [0.3 * s, 0, 0]); pl('arm' + n, [0, 1.25, 0.7 * s], [0.13, 0.08, 0.04], 0.02, [0.25 * s, 0, 0]);
    pl('fore' + n, [0.09, 0.86, 0.72 * s], [0.13, 0.2, 0.06], 0.025, [0.1 * s, 0, 0.3]); pl('fore' + n, [0.18, 0.88, 0.6 * s], [0.05, 0.18, 0.12], 0.025, [0, 0, 0.3]); c.box('hand' + n, [0.2, 0.55, 0.64 * s], [0.13, 0.09, 0.12], 0.04, 'B', { soft: 0.004 }); for (let i = 0; i < 3; i++) c.horn('fore' + n, [[0.0 + i * 0.05, 0.95 - i * 0.1, 0.78 * s], [-0.03 + i * 0.05, 0.99 - i * 0.1, 0.92 * s]], 0.034, 'H');
    pl('thigh' + n, [0.13, 0.64, 0.24 * s], [0.045, 0.12, 0.12], 0.025); pl('shin' + n, [0.15, 0.31, 0.25 * s], [0.045, 0.16, 0.11], 0.025); pl('foot' + n, [0.07, 0.08, 0.26 * s], [0.18, 0.055, 0.12], 0.03);
    for (const [x, y, z] of [[0.05, 1.08, 0.64], [0.03, 0.46, 0.25]]) c.ell(y > 0.8 ? 'fore' + n : 'shin' + n, [x, y, z * s], [0.1, 0.055, 0.1], 'G', { k: 0.012, soft: 0.01 }); }
  done(c);
}
/* ================= BOSS 3: VEBA ANASI ================= */
{
  const c = new Creature('plague', { cell: 0.0205, k: 0.045, skin: 0.04, rig: 'crawler', noise: [[5, 0.018], [13, 0.018, 'wart'], [30, 0.005, 'ridge']] });
  c.bone('body', null, [0, 0.5, 0]); c.bone('sac', 'body', [-0.25, 0.6, 0]); c.bone('sac2', 'sac', [-0.75, 0.62, 0]); c.bone('chest', 'body', [0.3, 0.6, 0]); c.bone('neck', 'chest', [0.48, 0.86, 0]); c.bone('head', 'neck', [0.62, 1.04, 0]); c.bone('jaw', 'head', [0.66, 1.0, 0]);
  c.ell('body', [0.05, 0.52, 0], [0.38, 0.3, 0.33]); c.ell('sac', [-0.45, 0.66, 0], [0.42, 0.42, 0.44]); c.ell('sac2', [-0.88, 0.6, 0], [0.34, 0.33, 0.35]); c.ell('chest', [0.34, 0.7, 0], [0.24, 0.26, 0.24]); c.cap('neck', [0.42, 0.82, 0], [0.62, 1.04, 0], 0.17, 0.12);
  c.ell('head', [0.72, 1.12, 0], [0.18, 0.14, 0.16]); c.ell('jaw', [0.8, 0.98, 0], [0.13, 0.06, 0.12]); c.ell('head', [0.88, 1.04, 0], [0.13, 0.05, 0.1], 'B', { sub: true, dark: 1, k: 0.02 }); teeth(c, 'head', [0.76, 0, 0], 0.13, 0.11, 1.075, 13, 0.06, 0.011, -1); teeth(c, 'jaw', [0.78, 0, 0], 0.13, 0.1, 1.01, 11, 0.045, 0.011, 1);
  for (const [s] of SD) for (const [x, y, z, r] of [[0.85, 1.17, 0.07, 0.024], [0.81, 1.21, 0.11, 0.018], [0.87, 1.21, 0.035, 0.014], [0.76, 1.2, 0.145, 0.014]]) c.eye('head', [x, y, z * s], r);
  // yumurta keseleri
  for (let i = 0; i < 26; i++) { const a = i * 2.39996, t = i / 25, x = -1.05 + t * 1.05, r = 0.075 + 0.055 * Math.abs(noise(i, 4, 1)), q = Math.sin(a) * 0.85, cx = x < -0.68 ? [-0.88, 0.6, 0.34] : [-0.45, 0.66, 0.43], w = Math.sqrt(Math.max(0.05, 1 - ((x - cx[0]) / (cx[2] + 0.02)) ** 2)) * cx[2]; c.ell(x < -0.68 ? 'sac2' : 'sac', [x, cx[1] + Math.cos(q) * w * 0.98, Math.sin(q) * w], [r, r, r], i % 3 ? 'G' : 'B', { k: 0.022, soft: 0.016 }); }
  // bacaklar
  let k = 0; for (const [s, n] of SD) for (let i = 0; i < 4; i++) { const b = 'l' + i + n, x = 0.38 - i * 0.24, a = [x, 0.5, 0.26 * s], m = [x + 0.12 - i * 0.09, 0.86 - i * 0.05, 0.62 * s], e = [x + 0.2 - i * 0.16, 0.36, 0.88 * s], f = [x + 0.24 - i * 0.18, 0.02, 0.94 * s]; c.bone(b + 'a', 'body', a); c.bone(b + 'b', b + 'a', m); c.bone(b + 'c', b + 'b', e); c.cap(b + 'a', a, m, 0.095, 0.05); c.cap(b + 'b', m, e, 0.055, 0.038); c.cap(b + 'c', e, add(f, [0, 0.12, 0]), 0.038, 0.024); c.horn(b + 'c', [add(f, [0, 0.16, 0]), add(f, [0.02, 0.05, 0.01 * s]), f], 0.026); c.horn(b + 'b', [m, add(m, [-0.02, 0.13, 0.03 * s])], 0.03); k++; }
  for (const [s, n] of SD) { c.bone('claw' + n, 'chest', [0.44, 0.74, 0.2 * s]); c.bone('claw2' + n, 'claw' + n, [0.68, 0.66, 0.38 * s]); c.cap('claw' + n, [0.44, 0.74, 0.2 * s], [0.68, 0.66, 0.38 * s], 0.075, 0.05); c.cap('claw2' + n, [0.68, 0.66, 0.38 * s], [0.95, 0.72, 0.3 * s], 0.05, 0.034); for (let i = 0; i < 3; i++) c.horn('claw2' + n, [[0.93, 0.72 + (i - 1) * 0.02, (0.3 + (i - 1) * 0.03) * s], [1.05, 0.74, (0.3 + (i - 1) * 0.07) * s], [1.12, 0.64, (0.27 + (i - 1) * 0.07) * s]], 0.02); }
  done(c);
}
/* ================= BOSS 4: GÖK DEHŞETİ ================= */
{
  const c = new Creature('skyterror', { cell: 0.0185, k: 0.03, skin: 0.03, rig: 'wyvern', noise: [[8, 0.008], [22, 0.008, 'ridge', [0.6, 1, 1]]] });
  c.bone('chest', null, [0, 0, 0]); c.bone('hips', 'chest', [-0.3, -0.03, 0]); c.bone('t1', 'hips', [-0.5, -0.03, 0]); c.bone('t2', 't1', [-0.82, -0.05, 0]); c.bone('t3', 't2', [-1.14, -0.05, 0]); c.bone('n1', 'chest', [0.22, 0.06, 0]); c.bone('n2', 'n1', [0.4, 0.13, 0]); c.bone('head', 'n2', [0.57, 0.15, 0]); c.bone('jaw', 'head', [0.6, 0.12, 0]);
  c.ell('chest', [0.02, 0, 0], [0.29, 0.19, 0.2]); c.ell('hips', [-0.32, -0.03, 0], [0.22, 0.13, 0.14]); c.cap('t1', [-0.45, -0.03, 0], [-0.82, -0.05, 0], 0.1, 0.065); c.cap('t2', [-0.82, -0.05, 0], [-1.14, -0.05, 0], 0.065, 0.038); c.cap('t3', [-1.14, -0.05, 0], [-1.5, 0, 0], 0.038, 0.016); c.cap('n1', [0.18, 0.05, 0], [0.4, 0.13, 0], 0.115, 0.082); c.cap('n2', [0.4, 0.13, 0], [0.57, 0.15, 0], 0.082, 0.07);
  c.horn('t3', [[-1.46, 0, 0.0], [-1.58, 0.05, 0.1], [-1.72, 0.03, 0.09]], 0.026); c.horn('t3', [[-1.46, 0, 0], [-1.58, 0.05, -0.1], [-1.72, 0.03, -0.09]], 0.026); c.horn('t3', [[-1.46, 0, 0], [-1.62, 0.02, 0], [-1.8, 0.0, 0]], 0.026);
  c.ell('head', [0.65, 0.17, 0], [0.12, 0.075, 0.08]); c.cap('head', [0.66, 0.165, 0], [0.88, 0.12, 0], 0.065, 0.036); c.cap('jaw', [0.62, 0.11, 0], [0.85, 0.055, 0], 0.042, 0.022); c.ell('head', [0.8, 0.095, 0], [0.13, 0.017, 0.05], 'B', { sub: true, dark: 1, k: 0.012 });
  for (const [s, n] of SD) { c.eye('head', [0.72, 0.205, 0.058 * s], 0.017); c.ell('head', [0.71, 0.225, 0.052 * s], [0.055, 0.016, 0.022], 'A', { k: 0.01 }); c.horn('head', [[0.6, 0.21, 0.055 * s], [0.45, 0.33, 0.12 * s], [0.24, 0.36, 0.13 * s]], 0.032, 'H', { seg: 8 }); c.horn('head', [[0.6, 0.16, 0.075 * s], [0.5, 0.18, 0.15 * s], [0.4, 0.17, 0.19 * s]], 0.022); for (let i = 0; i < 8; i++) { const x = 0.7 + i * 0.024, z = (0.045 - i * 0.002) * s; c.horn('head', [[x, 0.115, z], [x + 0.005, 0.07 - (i === 6 ? 0.02 : 0), z * 1.05]], 0.008, 'H', { n: 5 }); c.horn('jaw', [[x - 0.01, 0.075, z * 0.75], [x - 0.006, 0.112, z * 0.8]], 0.007, 'H', { n: 5 }); }
    const W0 = [0.1, 0.09, 0.16 * s], W1 = [0.02, 0.2, 0.62 * s], W2 = [0.24, 0.2, 1.1 * s], W3 = [-0.12, 0.12, 1.75 * s]; c.bone('w1' + n, 'chest', W0); c.bone('w2' + n, 'w1' + n, W1); c.bone('w3' + n, 'w2' + n, W2); c.ell('chest', [0.06, 0.08, 0.17 * s], [0.13, 0.09, 0.1]); c.cap('w1' + n, W0, W1, 0.075, 0.045); c.cap('w2' + n, W1, W2, 0.046, 0.03); c.cap('w3' + n, W2, W3, 0.026, 0.01); for (let i = 0; i < 3; i++) c.horn('w2' + n, [W2, add(W2, [0.08, 0.02, (i - 1) * 0.05]), add(W2, [0.15, -0.05, (i - 1) * 0.07])], 0.02);
    const F = [[-0.62, 0.03, 1.42], [-0.8, 0.0, 0.98], [-0.7, -0.03, 0.52]].map((p) => mz(p, s)); F.forEach((f, i) => { const a = i < 2 ? W2 : W1; c.cap(i < 1 ? 'w3' + n : i < 2 ? 'w2' + n : 'w1' + n, a, add(mix(a, f, 0.5), [0, 0.04, 0]), 0.02, 0.015, 'A', { k: 0.01 }); c.cap(i < 1 ? 'w3' + n : i < 2 ? 'w2' + n : 'w1' + n, add(mix(a, f, 0.5), [0, 0.04, 0]), f, 0.015, 0.009, 'A', { k: 0.01 }); });
    c.sheet((u, w) => { const lead = u < 0.36 ? mix(W0, W1, u / 0.36) : u < 0.62 ? mix(W1, W2, (u - 0.36) / 0.26) : mix(W2, W3, (u - 0.62) / 0.38), T = [[-0.45, -0.03, 0.13 * s], F[2], F[1], F[0], W3], q = u * 4, i = Math.min(3, q | 0), tr = mix(T[i], T[i + 1], q - i), sag = Math.sin((q - i) * 3.1416), tr2 = add(tr, add(lead, tr, -1), sag * 0.2), p = mix(lead, tr2, w); p[1] += Math.sin(w * 3.14) * 0.05 - sag * 0.03 * w; const a = Math.max(0, Math.min(1, (u - 0.2) / 0.25)), b = Math.max(0, Math.min(1, (u - 0.52) / 0.2)); return { p, w: [['w1' + n, 1 - a], ['w2' + n, a * (1 - b)], ['w3' + n, a * b]], ao: 0.95 }; }, 32, 9, 'B', 0.004);
    c.bone('th' + n, 'hips', [-0.32, -0.08, 0.12 * s]); c.bone('sh' + n, 'th' + n, [-0.24, -0.3, 0.2 * s]); c.cap('th' + n, [-0.32, -0.06, 0.12 * s], [-0.24, -0.3, 0.2 * s], 0.085, 0.048); c.cap('sh' + n, [-0.24, -0.3, 0.2 * s], [-0.4, -0.5, 0.2 * s], 0.045, 0.026); for (let i = 0; i < 3; i++) c.horn('sh' + n, [[-0.4, -0.5, 0.2 * s], [-0.33, -0.55, (0.2 + (i - 1) * 0.05) * s], [-0.33, -0.65, (0.2 + (i - 1) * 0.06) * s]], 0.022); }
  for (let i = 0; i < 14; i++) { const t = i / 13, x = 0.38 - t * 1.45, y = 0.2 - Math.abs(t - 0.2) * 0.24, b = x > 0.22 ? 'n1' : x > -0.2 ? 'chest' : x > -0.5 ? 'hips' : x > -0.82 ? 't1' : 't2', h = 0.09 * (1 - t * 0.5) + 0.03; c.horn(b, [[x, y - 0.03, 0], [x - 0.04, y + h * 0.6, 0], [x - 0.11, y + h, 0]], 0.022); }
  done(c);
}
/* ================= BOSS 5: HİDRA / KRAKEN ================= */
{
  const c = new Creature('hydra', { cell: 0.0205, k: 0.04, skin: 0.035, rig: 'hydra', noise: [[6, 0.012], [18, 0.01, 'wart'], [30, 0.004, 'ridge']] });
  c.bone('body', null, [0, 0.45, 0]); c.ell('body', [0, 0.42, 0], [0.46, 0.33, 0.44]); c.ell('body', [-0.2, 0.62, 0], [0.33, 0.28, 0.32]);
  // üç boyunlu kafa
  [[0, 1.0, 1], [-1, 0.86, 0.82], [1, 0.86, 0.82]].forEach(([s, h, z], q) => {
    const P = [[0.12 - Math.abs(s) * 0.1, 0.62, 0.17 * s], [0.18 - Math.abs(s) * 0.06, 0.92 * h + 0.03, 0.36 * s], [0.34, 1.2 * h, 0.44 * s], [0.52, 1.36 * h, 0.44 * s]], B = ['n' + q + 'a', 'n' + q + 'b', 'n' + q + 'c', 'h' + q]; P.forEach((p, i) => c.bone(B[i], i ? B[i - 1] : 'body', p)); for (let i = 0; i < 3; i++) c.cap(B[i], P[i], P[i + 1], [0.16, 0.125, 0.1][i] * z, [0.125, 0.1, 0.09][i] * z);
    const e = P[3], A = (a) => add(e, a.map((k) => k * z)); c.bone('j' + q, B[3], A([0.02, -0.03, 0])); c.ell(B[3], A([0.07, 0.03, 0]), [0.15 * z, 0.09 * z, 0.1 * z]); c.cap(B[3], A([0.1, 0.02, 0]), A([0.32, -0.02, 0]), 0.075 * z, 0.045 * z); c.cap('j' + q, A([0.04, -0.06, 0]), A([0.29, -0.13, 0]), 0.05 * z, 0.03 * z); c.ell(B[3], A([0.24, -0.06, 0]), [0.15 * z, 0.028 * z, 0.065 * z], 'B', { sub: true, dark: 1, k: 0.014 });
    for (const w of [-1, 1]) { c.eye(B[3], A([0.15, 0.085, 0.07 * w]), 0.02 * z); for (let i = 0; i < 7; i++) { const x = 0.12 + i * 0.028; c.horn(B[3], [A([x, -0.03, 0.055 * w]), A([x + 0.008, -0.085 - (i === 5 ? 0.025 : 0), 0.06 * w])], 0.009 * z, 'H', { n: 5 }); c.horn('j' + q, [A([x, -0.085 - i * 0.004, 0.036 * w]), A([x, -0.04, 0.042 * w])], 0.008 * z, 'H', { n: 5 }); } for (let i = 0; i < 3; i++) c.horn(B[3], [A([-0.02 - i * 0.02, 0.07 - i * 0.045, 0.075 * w]), A([-0.13, 0.12 - i * 0.05, 0.15 * w]), A([-0.26, 0.13 - i * 0.06, 0.17 * w])], 0.024 * z); }
    for (let i = 0; i < 6; i++) { const t = i / 5 * 2.99, k = Math.min(2, t | 0), p = add(mix(P[k], P[k + 1], t - k), [-0.1 * z, 0.03, 0]); c.horn(B[k], [p, add(p, [-0.09, 0.05, 0])], 0.022); } });
  // dokunaçlar
  for (let i = 0; i < 8; i++) { const a = 0.4 + i / 8 * 6.2832, d = [Math.cos(a), 0, Math.sin(a)], P = [0.3, 0.68, 1.02, 1.32, 1.58].map((r, k) => add([0, [0.34, 0.15, 0.1, 0.075, 0.05][k], 0], d, r)); for (let k = 0; k < 4; k++) { const b = 'a' + i + k; c.bone(b, k ? 'a' + i + (k - 1) : 'body', P[k]); c.cap(b, P[k], P[k + 1], [0.15, 0.105, 0.075, 0.048][k], [0.105, 0.075, 0.048, 0.016][k]); c.ell(b, add(mix(P[k], P[k + 1], 0.5), [0, [0.09, 0.07, 0.05, 0.03][k], 0]), [0.03, 0.02, 0.03], 'G', { k: 0.012, soft: 0.012 }); } }
  for (let i = 0; i < 7; i++) { const a = 2.2 + i * 0.32; c.horn('body', [[-0.25 + Math.cos(a) * 0.24, 0.82, Math.sin(a) * 0.24], [-0.33 + Math.cos(a) * 0.34, 0.98, Math.sin(a) * 0.32]], 0.04); }
  done(c);
}
/* ================= BOSS 6: APEKS ================= */
{
  const c = new Creature('apex', { cell: 0.0195, k: 0.028, skin: 0.026, rig: 'biped', noise: [[8, 0.008], [20, 0.01, 'ridge', [1, 0.5, 1]]], meta: { hunch: 0.35, arms: 'blade', digi: 1, four: 1 } });
  biped(c, { pelvis: [-0.16, 0.98, 0], spine: [-0.08, 1.12, 0], chest: [0.1, 1.4, 0], neck: [0.3, 1.58, 0], head: [0.43, 1.62, 0], jaw: [0.45, 1.57, 0], sh: [0.12, 1.53, 0.32], el: [0.02, 1.2, 0.54], wr: [0.32, 0.98, 0.5], hip: [-0.16, 0.93, 0.16], knee: [0.12, 0.66, 0.26], ankle: [-0.22, 0.34, 0.26], toe: [0.05, 0.04, 0.28] },
    { pelvis: [0.17, 0.14, 0.18], belly: [0.13, 0.2, 0.15], chest: [0.26, 0.23, 0.27], neck: 0.095, upper: 0.092, fore: 0.085, hand: 0.075, thigh: 0.13, calf: 0.082, ankle: 0.052 }, { claw: 1.8, toes: true, fingers: 3, fingerL: 1.8 });
  c.ell('chest', [0.33, 1.4, 0], [0.06, 0.09, 0.07], 'G', { k: 0.02, soft: 0.02 }); for (const [s] of SD) for (let i = 0; i < 3; i++) c.cap('chest', [0.33 - i * 0.03, 1.36 - i * 0.06, 0.08 * s], [0.2 - i * 0.02, 1.38 - i * 0.07, 0.25 * s], 0.016, 0.01, 'G', { k: 0.006, soft: 0.005 });
  c.ell('head', [0.54, 1.69, 0], [0.16, 0.09, 0.1]); c.cap('head', [0.56, 1.67, 0], [0.74, 1.62, 0], 0.075, 0.045); c.cap('jaw', [0.48, 1.58, 0], [0.71, 1.52, 0], 0.052, 0.034); c.ell('head', [0.67, 1.575, 0], [0.14, 0.026, 0.065], 'B', { sub: true, dark: 1, k: 0.014 }); teeth(c, 'head', [0.6, 0, 0], 0.125, 0.062, 1.6, 13, 0.05, 0.01, -1, { fang: 1 }); teeth(c, 'jaw', [0.58, 0, 0], 0.12, 0.05, 1.555, 11, 0.04, 0.009, 1);
  for (const [s, n] of SD) { c.eye('head', [0.645, 1.72, 0.062 * s], 0.017); c.eye('head', [0.6, 1.745, 0.085 * s], 0.012); c.horn('head', [[0.48, 1.75, 0.07 * s], [0.38, 1.98, 0.2 * s], [0.56, 2.12, 0.26 * s]], 0.04, 'H', { seg: 9, n: 8 }); c.horn('head', [[0.46, 1.7, 0.09 * s], [0.3, 1.78, 0.2 * s], [0.12, 1.78, 0.22 * s]], 0.03, 'H', { seg: 7 });
    c.horn('fore' + n, [[0.2, 1.06, 0.53 * s], [0.55, 1.16, 0.62 * s], [0.92, 1.0, 0.5 * s], [1.12, 0.62, 0.34 * s]], 0.06, 'H', { seg: 12, n: 6 }); c.ell('arm' + n, [0.1, 1.61, 0.36 * s], [0.17, 0.1, 0.13], 'B', { k: 0.01, soft: 0.006 }); for (let i = 0; i < 3; i++) c.horn('arm' + n, [[0.04 + i * 0.05, 1.68, 0.38 * s], [-0.02 + i * 0.05, 1.8, 0.48 * s], [-0.12 + i * 0.05, 1.86, 0.52 * s]], 0.028);
    // sırt uzuvları
    const b0 = [-0.1, 1.56, 0.14 * s], b1 = [-0.4, 1.98, 0.5 * s], b2 = [-0.02, 2.02, 0.88 * s]; c.bone('x1' + n, 'chest', b0); c.bone('x2' + n, 'x1' + n, b1); c.cap('x1' + n, b0, b1, 0.07, 0.04, 'B'); c.cap('x2' + n, b1, b2, 0.042, 0.026, 'B'); c.horn('x2' + n, [mix(b1, b2, 0.9), add(b2, [0.22, 0.02, 0.05 * s]), add(b2, [0.5, -0.22, -0.02 * s]), add(b2, [0.66, -0.6, -0.12 * s])], 0.036, 'H', { seg: 9 }); }
  for (let i = 0; i < 9; i++) { const t = i / 8, p = [-0.26 + t * 0.36, 1.08 + t * 0.56, 0], h = 0.1 + Math.sin(t * 3.14) * 0.1; c.horn(t < 0.3 ? 'spine' : 'chest', [p, add(p, [-h * 0.7, h * 0.5, 0]), add(p, [-h * 1.3, h * 0.9, 0])], 0.03); }
  c.bone('tail1', 'pelvis', [-0.3, 0.98, 0]); c.bone('tail2', 'tail1', [-0.7, 0.86, 0]); c.cap('tail1', [-0.26, 0.98, 0], [-0.7, 0.86, 0], 0.1, 0.058); c.cap('tail2', [-0.7, 0.86, 0], [-1.2, 0.94, 0], 0.058, 0.02); for (let i = 0; i < 3; i++) c.horn('tail2', [[-1.12, 0.93, 0], [-1.28, 1.0 + i * 0.03, (i - 1) * 0.1], [-1.42, 1.12, (i - 1) * 0.12]], 0.026);
  done(c);
}

const buf = gzipSync(pack(L), { level: 9 }); writeFileSync(new URL('../assets/creatures.bin.gz', import.meta.url), buf); console.log('toplam', (buf.length / 1e6).toFixed(2) + ' MB');
