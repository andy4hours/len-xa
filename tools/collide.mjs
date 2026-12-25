// Kiểm tra va chạm trên lưới thật của người mẫu. Dùng: node tools/collide.mjs [id,id] [--all]
import { readFileSync } from 'node:fs';
import { EX } from '../js/exercises.js';
import { V, pose3, props, setRig } from '../js/pose3.js';
import { skin, gripOf } from '../js/body3d.js';
const dir = new URL('../assets/', import.meta.url), H = setRig(JSON.parse(readFileSync(new URL('body.json', dir)))), buf = readFileSync(new URL('body.bin', dir)), ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), N = H.nv;
const P = new Int16Array(ab, 0, N * 4), G = new Int16Array(ab, N * 8, N * 4), NP = new Int8Array(ab, N * 16, N * 4), BI = new Uint8Array(ab, N * 24, N * 4), BW = new Uint8Array(ab, N * 28, N * 4), K = H.scale / 32767;
const dom = Array.from({ length: N }, (_, i) => { let b = 0; for (let j = 1; j < 4; j++) if (BW[i * 4 + j] > BW[i * 4 + b]) b = j; return H.bones[BI[i * 4 + b]]; });
const part = b => /^(pelvis|abd|chest|neck|clav)/.test(b) ? 'thân' : b === 'head' ? 'đầu' : /^(hd)/.test(b) ? 'bàn tay' + b.at(-1) : /^(fa|tw)/.test(b) ? 'cẳng tay' + b.at(-1) : /^(ua|us)/.test(b) ? 'bắp tay' + b.at(-1) : /^th/.test(b) ? 'đùi' + b.at(-1) : /^sh/.test(b) ? 'cẳng chân' + b.at(-1) : 'bàn chân' + b.at(-1);
const groups = {}; dom.forEach((b, i) => (groups[part(b)] ||= []).push(i));
export function mesh(ex, p, side = 0) {
  const R = pose3(ex, p, side), M = skin(R.bones, H), k = gripOf(ex), v = new Float32Array(N * 3), n = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    let r = [0, 0, 0, 0], d = [0, 0, 0, 0]; const b0 = BI[i * 4] * 8;
    for (let j = 0; j < 4; j++) { let w = BW[i * 4 + j] / 255; if (!w) continue; const b = BI[i * 4 + j] * 8; if (M[b0] * M[b] + M[b0 + 1] * M[b + 1] + M[b0 + 2] * M[b + 2] + M[b0 + 3] * M[b + 3] < 0) w = -w; for (let c = 0; c < 4; c++) { r[c] += M[b + c] * w; d[c] += M[b + 4 + c] * w; } }
    const lin = [0, 0, 0], q0 = [0, 1, 2].map(c => (P[i * 4 + c] + (G[i * 4 + c] - P[i * 4 + c]) * k) * K); for (let j = 0; j < 4; j++) { const w = BW[i * 4 + j] / 255; if (!w) continue; const b = BI[i * 4 + j] * 8, u = [M[b], M[b + 1], M[b + 2]], t = [M[b + 4], M[b + 5], M[b + 6]], a = V.x(u, V.a(V.x(u, q0), q0, M[b + 3])), e = V.x(u, t); for (let c = 0; c < 3; c++) lin[c] += w * (q0[c] + 2 * a[c] + 2 * (M[b + 3] * t[c] - M[b + 7] * u[c] + e[c])); }
    const l = Math.hypot(...r); r = r.map(x => x / l); d = d.map(x => x / l); const rot = q => V.a(q, V.x(r, V.a(V.x(r, q), q, r[3])), 2);
    const q = [0, 1, 2].map(c => (P[i * 4 + c] + (G[i * 4 + c] - P[i * 4 + c]) * k) * K), x = V.x(r, d), o = rot(q), m = rot([NP[i * 4], NP[i * 4 + 1], NP[i * 4 + 2]].map(z => z / 127));
    for (let c = 0; c < 3; c++) { v[i * 3 + c] = (o[c] + 2 * (r[3] * d[c] - d[3] * r[c] + x[c]) + lin[c]) / 2; n[i * 3 + c] = m[c]; }
  }
  return { v, n, R };
}
const C = .03, key = (x, y, z) => (Math.floor(x / C) + 200) * 1e6 + (Math.floor(y / C) + 200) * 1e3 + Math.floor(z / C) + 200;
function depth(m, A, B) { // điểm của A lún vào B sâu nhất bao nhiêu
  const h = new Map(); for (const i of B) { const k = key(m.v[i * 3], m.v[i * 3 + 1], m.v[i * 3 + 2]); (h.get(k) || h.set(k, []).get(k)).push(i); }
  let best = 0;
  for (const i of A) { const x = m.v[i * 3], y = m.v[i * 3 + 1], z = m.v[i * 3 + 2]; let bd = C, bj = -1; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const j of h.get(key(x + a * C, y + b * C, z + c * C)) || []) { const d = Math.hypot(m.v[j * 3] - x, m.v[j * 3 + 1] - y, m.v[j * 3 + 2] - z); if (d < bd) { bd = d; bj = j; } } if (bj >= 0) best = Math.max(best, -((x - m.v[bj * 3]) * m.n[bj * 3] + (y - m.v[bj * 3 + 1]) * m.n[bj * 3 + 1] + (z - m.v[bj * 3 + 2]) * m.n[bj * 3 + 2])); }
  return best;
}
const inProp = (o, q) => { if (o.m === 'box') { const e = [0, 1, 2].map(c => o.s[c] / 2 - Math.abs(q[c] - o.at[c])); return Math.min(...e); } const d = V.s(o.b, o.a), t = V.d(V.s(q, o.a), d) / V.d(d, d); if (t < 0 || t > 1) return -1; return Math.min(o.r - V.l(V.s(q, V.m(o.a, o.b, t))), t * V.l(d), (1 - t) * V.l(d)); };
const PAIRS = [['bàn tayL', 'bàn tayR'], ['bàn tayL', 'cẳng tayR'], ['cẳng tayL', 'cẳng tayR'], ...['L', 'R'].flatMap(s => [['bàn tay' + s, 'thân'], ['bàn tay' + s, 'đầu'], ['cẳng tay' + s, 'thân'], ['cẳng tay' + s, 'đầu'], ['bắp tay' + s, 'đầu'], ...['L', 'R'].flatMap(t => [['bàn tay' + s, 'đùi' + t], ['cẳng tay' + s, 'đùi' + t], ['bàn tay' + s, 'cẳng chân' + t]])]), ['đùiL', 'đùiR'], ['cẳng chânL', 'cẳng chânR'], ['bàn chânL', 'bàn chânR'], ['bàn chânL', 'cẳng chânR'], ['bàn chânR', 'cẳng chânL']];
export function check(ex, p, side = 0) {
  const m = mesh(ex, p, side), out = {}, put = (k, d, lim) => { if (d > lim) out[k] = Math.max(out[k] || 0, +(d * 100).toFixed(1)); };
  for (const [a, b] of PAIRS) put(`${a} × ${b}`, Math.max(depth(m, groups[a], groups[b]), depth(m, groups[b], groups[a])), .009);
  let low = 9; const lows = {}; for (let i = 0; i < N; i++) { const y = m.v[i * 3 + 1]; if (y < low) low = y; const g = part(dom[i]); if (!(lows[g] < y)) lows[g] = y; }
  for (const [g, y] of Object.entries(lows)) put(`${g} × sàn`, -y, .0135);
  const pr = props(ex, m.R.tips), handy = !!ex.db || ex.props?.some(r => r.t === 'bar' || r.t === 'rail');
  pr.forEach(o => { const w = {}; for (let i = 0; i < N; i++) { const d = inProp(o, [m.v[i * 3], m.v[i * 3 + 1], m.v[i * 3 + 2]]); if (d > 0) { const g = part(dom[i]); w[g] = Math.max(w[g] || 0, d); } } for (const [g, d] of Object.entries(w)) put(`${g} × ${o.m === 'box' ? 'ghế/tường' : 'xà/tạ'}`, d, g.startsWith('bàn tay') && handy ? .0135 : .012); });
  if (ex.db) for (const a of pr) { const q = a.b[1] < a.a[1] ? a.b : a.a; put('tạ × sàn', a.r * .7 - Math.min(a.a[1], a.b[1]), .01); }
  for (const S of ['L', 'R']) { const f = m.R.info[S]; if (f.pinned) put(`tay ${S} tuột khỏi chỗ bám`, f.gap, .006); if (Math.abs(f.tau) > 112) out['vai vặn ' + S] = Math.round(f.tau); if (Math.abs(f.pron) > 112) out['cẳng tay vặn ' + S] = Math.round(f.pron); }
  return { out, low, m };
}
if (process.argv[1]?.endsWith('collide.mjs')) {
  const ids = process.argv[2] && !process.argv[2].startsWith('-') ? process.argv[2].split(',') : Object.keys(EX);
  for (const id of ids) { const r = {}; let L = 9; for (const s of EX[id].both ? [0, 1] : [0]) for (const p of [0, .25, .5, .75, 1]) { const c = check(EX[id], p, s); L = Math.min(L, c.low); for (const [k, v] of Object.entries(c.out)) if (!r[k] || Math.abs(v) > Math.abs(r[k][0])) r[k] = [v, p]; } console.log(id.padEnd(17), 'thấp nhất', (L * 100).toFixed(1).padStart(5), Object.entries(r).map(([k, [v, p]]) => `${k} ${v}@${p}`).join(' | ') || 'OK'); }
}
