// Dựng tư thế 3D (25 khớp) từ khung xương 2D trong rig.js. Không đụng tới WebGL nên chạy được cả trong bài kiểm thử.
// Trục: x = ngang (trái +), y = lên, z = hướng mặt. Khung 2D (x, y) → (z, y).
import { solve } from './rig.js';
export const V = { a: (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k], s: (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], d: (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2],
  x: (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l: p => Math.hypot(...p), n: p => { const l = Math.hypot(...p) || 1; return [p[0] / l, p[1] / l, p[2] / l]; }, m: (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t], k: (p, k) => [p[0] * k, p[1] * k, p[2] * k] };
export const D = Math.PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// ma trận 3×3 lưu theo cột
export const basis = (d, s) => { d = V.n(d); s = V.a(s, d, -V.d(s, d)); if (V.l(s) < 1e-4) s = V.a([.01, .02, 1], d, -V.d([.01, .02, 1], d)); s = V.n(s); return [d, s, V.x(d, s)]; };
const mulT = (A, B) => [0, 1, 2].map(j => [0, 1, 2].map(i => A[0][i] * B[0][j] + A[1][i] * B[1][j] + A[2][i] * B[2][j])); // A·Bᵀ
export const app = (M, v) => [0, 1, 2].map(i => M[0][i] * v[0] + M[1][i] * v[1] + M[2][i] * v[2]);
const appT = (M, v) => M.map(c => V.d(c, v)), mul = (A, B) => B.map(c => app(A, c));
const rx = a => { const c = Math.cos(a * D), s = Math.sin(a * D); return [[1, 0, 0], [0, c, s], [0, -s, c]]; }; // + = gập về trước
const ry = a => { const c = Math.cos(a), s = Math.sin(a); return [[c, 0, -s], [0, 1, 0], [s, 0, c]]; };
const rz = a => { const c = Math.cos(a), s = Math.sin(a); return [[c, s, 0], [-s, c, 0], [0, 0, 1]]; };
const about = (u, a) => { const c = Math.cos(a), s = Math.sin(a), k = 1 - c; return [0, 1, 2].map(j => { const e = [0, 0, 0]; e[j] = 1; const x = V.x(u, e); return [0, 1, 2].map(i => e[i] * c + x[i] * s + u[i] * u[j] * k); }); };
const swing = (a, b) => { const x = V.x(a, b), s = V.l(x), c = V.d(a, b); return s < 1e-6 ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] : about(V.k(x, 1 / s), Math.atan2(s, c)); }; // xoay ít nhất từ a tới b
export const quat = R => { // → [x, y, z, w]
  const m = (i, j) => R[j][i], t = m(0, 0) + m(1, 1) + m(2, 2); let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m(2, 1) - m(1, 2)) / s, (m(0, 2) - m(2, 0)) / s, (m(1, 0) - m(0, 1)) / s, s / 4]; }
  else if (m(0, 0) > m(1, 1) && m(0, 0) > m(2, 2)) { const s = Math.sqrt(1 + m(0, 0) - m(1, 1) - m(2, 2)) * 2; q = [s / 4, (m(0, 1) + m(1, 0)) / s, (m(0, 2) + m(2, 0)) / s, (m(2, 1) - m(1, 2)) / s]; }
  else if (m(1, 1) > m(2, 2)) { const s = Math.sqrt(1 + m(1, 1) - m(0, 0) - m(2, 2)) * 2; q = [(m(0, 1) + m(1, 0)) / s, s / 4, (m(1, 2) + m(2, 1)) / s, (m(0, 2) - m(2, 0)) / s]; }
  else { const s = Math.sqrt(1 + m(2, 2) - m(0, 0) - m(1, 1)) * 2; q = [(m(0, 2) + m(2, 0)) / s, (m(1, 2) + m(2, 1)) / s, s / 4, (m(1, 0) - m(0, 1)) / s]; }
  return q;
};
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// Tư thế tay không gượng: đưa tay ra trước hay lên cao là xoay quanh trục ngang vai, dang tay là xoay quanh trục trước–sau
const natural = (C, u, rest, front) => { if (front) return mul(swing(app(C, rest), u), C); const c = appT(C, u), f = Math.atan2(c[2], -c[1]), F = rx(-f / D); return mul(C, mul(F, swing(rest, appT(F, c)))); };
const LA = .29, LB = .26, LT = .44, LS = .42, REACH = LA + LB - .003;
export const BAR = .0155, PLATE = .05; // bán kính xà và bánh tạ (m)

let H; export const rigOf = () => H;
export function setRig(json) {
  const h = Object.fromEntries(json.bones.map((b, i) => [b, json.heads[i]])), W = { ...h };
  W.pelvis = [0, h.pelvis[1], h.pelvis[2]];
  for (const S of ['R', 'L']) {
    const u = V.s(h['fa' + S], h['ua' + S]), f = V.s(h['hd' + S], h['fa' + S]), n = V.x(u, f);
    W['bu' + S] = basis(u, n); W['bf' + S] = basis(f, n); W['bh' + S] = basis(json.hand[S].d, json.hand[S].palm);
    W['pu' + S] = V.x(W['bu' + S][1], W['bu' + S][0]).map(k => -k); // hướng cùi chỏ lúc tay buông
    W['bt' + S] = basis(V.s(h['sh' + S], h['th' + S]), [1, 0, 0]); W['bs' + S] = basis(V.s(h['ft' + S], h['sh' + S]), [1, 0, 0]);
    const o = V.s(h['to' + S], h['ft' + S]); W['bo' + S] = basis([o[0] * .6, 0, o[2]], [1, 0, 0]);
  }
  return H = { ...json, w: W, grip: json.hand.L.grip, flat: json.hand.L.flat[0] + .003 };
}

export function pose3(ex, p, side, bad) {
  let off = [0, 0, 0], R;
  // Tay đã bám chặt (xà, sàn, ghế): nếu với không tới thì dời cả người, không để tay tuột
  for (let i = 0; i < 6; i++) { R = build(ex, p, side, bad, off); const e = V.k(V.a(...R.miss), .5); if (V.l(e) < .0008) break; off = V.a(off, [0, e[1], e[2]], 1.05); }
  return R;
}
function build(ex, p, side, bad, off) {
  const pose = ex.pose(p, side, bad), J = solve(pose), g = ex.g || {}, bones = {}, W = H.w, front = J.view === 'front', info = {}, miss = [];
  const P2d = q => V.a([0, q[1], q[0]], off), tor = J.tor, hipC = front ? V.a(P2d(J.hip), [0, -.012, 0]) : P2d(J.hip);
  const chord = V.l(V.s(P2d(J.sh), P2d(J.hip))), cur = clamp(Math.atan2(4 * ((J.mid[0] - (J.hip[0] + J.sh[0]) / 2) * J.f[0] + (J.mid[1] - (J.hip[1] + J.sh[1]) / 2) * J.f[1]), chord) / D * -1, -45, 45) * .62;
  const set = (n, R, pos) => bones[n] = { R, p: pos };
  const child = (n, par, R) => set(n, R, V.a(bones[par].p, app(bones[par].R, V.s(W[n], W[par]))));
  // Gập háng sâu thì xương chậu cuộn theo một phần
  const flex = q => { const a = Math.atan2(q.kn[0] - J.hip[0], J.hip[1] - q.kn[1]) / D + tor; return ((a % 360) + 540) % 360 - 180; };
  const fx = front ? [0, 0] : [flex(J.near), flex(J.far)].sort((a, b) => a - b), roll = g.roll ?? (clamp((fx[0] - 70) * .3, 0, 18) + clamp((fx[1] - fx[0] - 50) * .12, 0, 8));
  set('pelvis', rx(tor - cur - roll), hipC); child('abd', 'pelvis', rx(tor - cur * .3 - roll * .4)); child('chest', 'abd', rx(tor + cur));
  const hd = pose.hd ?? tor;
  child('neck', 'chest', rx(tor + cur * .7 + (hd - tor - cur * .7) * .45)); child('head', 'neck', rx(hd));
  const CR = bones.chest.R, up3 = CR[1], fw = CR[2], X = [1, 0, 0], tips = [], bar = ex.props?.find(r => r.t === 'bar'), rail = ex.props?.find(r => r.t === 'rail'), boxP = ex.props?.find(r => r.t === 'box'), wall = ex.props?.find(r => r.t === 'wall');
  const flat = g.hand === 'flat', two = g.palm === 'two', [gd, gp] = H.grip;
  const off2 = (a, k, b) => { const u = V.n([0, b[1] - a[1], b[0] - a[0]]), v = [0, k[1] - a[1], k[0] - a[0]]; return V.a(v, u, -V.d(v, u)); };
  let press = null;
  for (const S of ['R', 'L']) {
    const sg = S === 'L' ? 1 : -1, q = S === 'R' ? J.near : J.far, w = Array.isArray(g.w) ? g.w[0] + (g.w[1] - g.w[0]) * p : g.w ?? .235, in2 = r => front ? V.a([sg * Math.abs(r[0]), r[1], 0], off) : V.a([sg * w, r[1], r[0]], off);
    // --- tay bám vào đâu, lòng bàn tay quay hướng nào
    let grab = null, wr = in2(q.wr), hand = null;
    if (bar) grab = [sg * w, bar.y, bar.x]; else if (rail) grab = [sg * .29, rail.y, q.wr[0]];
    const palmOf = dh => {
      if (front) { const m = V.k(V.x(dh, [0, 0, 1]), sg), t = smooth(pose.abd, 70, 150) * 80 * D; return V.a(V.k(m, Math.cos(t)), [0, 0, 1], Math.sin(t)); }
      if (g.palm === 'pro' || g.palm === 'sup') return V.k(V.x(X, dh), g.palm === 'pro' ? 1 : -1);
      if (g.palm === 'supin') { const t = p * 85 * D; return V.a(V.k([-sg, 0, 0], Math.cos(t)), V.k(V.x(X, dh), -1), Math.sin(t)); } // tay buông: lòng bàn tay vào trong, cuốn lên thì ngửa ra
      return [-sg, 0, 0];
    };
    if (wall) { hand = basis(V.n([sg * -.1, 1, 0]), [0, 0, 1]); wr = [sg * w, q.wr[1], wall.x - H.flat]; }
    else if (flat) { const hy = boxP && q.wr[1] > .3 ? boxP.y : 0; hand = basis(V.n([sg * (g.turn ?? -.06), 0, 1]), [0, -1, 0]); wr = [sg * w, hy + H.flat, q.wr[0]]; }
    else if (two) { // hai lòng bàn tay ngửa đỡ dưới bánh tạ trên, tay cầm nằm giữa; không có tạ thì chắp tay
const c = in2(q.wr);
      if (ex.db) { hand = basis([0, 0, g.gz ?? -1], [0, 1, 0]); wr = [sg * .068, c[1], c[2]]; } else { hand = basis(V.n(g.dh || [0, 1, .45]), [-sg, 0, 0]); wr = [sg * (H.flat + .010), c[1], c[2]]; }
    }
    const pinned = !!(grab || flat || wall), free = !pinned && (front || (S === 'L' && pose.a2) || pose.a) && !pose.h, wr0 = wr;
    // --- vai: bả vai nâng và xoay theo cánh tay, rồi mới tới khớp vai
    let du = V.n(V.s(in2(q.el), V.a(bones.chest.p, app(CR, V.s(W['ua' + S], W.chest))))), el, wp, df, sh, pole, tau = 0, gap = 0, Cl, tgt;
    for (let it = 0; it < 6; it++) {
      child('clav' + S, 'chest', CR);
      const ele = Math.acos(clamp(-V.d(du, up3), -1, 1)) / D, lift = 32 * smooth(ele, 35, 165), pro = 14 * clamp(V.d(du, fw), -1, 1);
      Cl = mul(CR, mul(ry(-sg * pro * D), rz(sg * lift * D))); bones['clav' + S].R = Cl;
      sh = V.a(bones['clav' + S].p, app(Cl, V.s(W['ua' + S], W['clav' + S])));
      if (grab) { // cổ tay lùi lại đúng bằng khoảng từ tâm nắm tới cổ tay
        const axb = bar ? X : [0, 0, 1], ref = df || V.n(V.s(grab, sh)); let dh = V.n(V.a(ref, axb, -V.d(ref, axb)));
        const pm = bar ? palmOf(dh) : [-sg, 0, 0]; hand = basis(dh, pm); if (rail) hand = basis(dh, V.k([1, 0, 0], -sg));
        wr = V.s(grab, V.a(V.k(hand[0], gd), hand[1], gp));
      }
      // tay tự do: tính theo khớp vai thật (đã nâng theo bả vai) để tay không bị gập thừa
      if (free) { const d = front ? V.s(sh, V.a([0, q.S[1], 0], off)) : V.s([0, sh[1], sh[2]], V.a([0, J.sh[1], J.sh[0]], off)); wr = V.a(wr0, front ? [sg * (Math.abs(sh[0]) - Math.abs(q.S[0])), d[1], d[2]] : d); }
      let T = V.s(wr, sh), dist = V.l(T); const u = V.n(T); gap = Math.max(0, dist - REACH); dist = clamp(dist, .15, REACH); tgt = u;
      // hướng cùi chỏ: tự nhiên (không vặn vai), pha với hướng của khung 2D và độ mở khuỷu
      const N0 = natural(Cl, u, W['bu' + S][0], front), rest = app(N0, W['pu' + S]); let pl;
      if (front) pl = V.a([0, 0, -1], u, u[2]);
      else { const o = off2(J.sh, q.el, q.wr), k = smooth(V.l(o), .0, .05); pl = V.a(V.k(V.n(V.a(rest, u, -V.d(rest, u))), 1 - k), V.n(o), k); pl = V.a(pl, [sg, 0, 0], g.fl ?? .25); if (g.elb) pl = g.elb.map((v, i) => i ? v : v * sg); }
      pole = V.n(V.a(pl, u, -V.d(pl, u)));
      const x = (LA * LA - LB * LB + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, LA * LA - x * x));
      el = V.a(V.a(sh, u, x), pole, h); wp = V.a(sh, u, dist); du = V.n(V.s(el, sh)); df = V.n(V.s(wp, el));
    }
    miss.push(pinned ? V.k(tgt, gap) : [0, 0, 0]);
    const nn = V.x(pole, V.n(V.s(wp, sh))), Ru = mulT(basis(du, nn), W['bu' + S]), Rf = mulT(basis(df, nn), W['bf' + S]);
    // độ vặn cánh tay chia dần từ vai xuống khuỷu, tránh da xoắn ở vai
    const Rs = mul(swing(app(Cl, W['bu' + S][0]), du), Cl), a0 = app(Rs, W['bu' + S][1]), twist = b => { const c = app(Ru, W['bu' + S][1]); return Math.atan2(V.d(V.x(b, c), du), V.d(b, c)); };
    const all = wrap(twist(a0) + sg * 75 * D) - sg * 75 * D; // điểm gãy đặt ở góc không bài nào dùng tới
    tau = twist(app(natural(Cl, du, W['bu' + S][0], front), W['bu' + S][1]));
    set('us' + S, mul(about(du, all * .5), Rs), sh); set('ua' + S, Ru, sh); set('fa' + S, Rf, el);
    // --- bàn tay, độ xoay chia đều dọc cẳng tay
    hand ||= basis(df, palmOf(df));
    const Rh = mulT(hand, W['bh' + S]); set('hd' + S, Rh, wp);
    const rel = Rf.map(c => c), Q = quat([0, 1, 2].map(j => appT(rel, Rh[j]))), ax = W['bf' + S][0], tw = wrap(2 * Math.atan2(V.d(Q, ax), Q[3]));
    set('tw' + S, mul(Rf, about(ax, tw * .5)), el);
    const at = two ? V.a(V.a(wp, hand[0], .075), hand[1], H.flat) : V.a(V.a(wp, hand[0], gd), hand[1], gp);
    tips.push({ pos: V.a(wp, hand[0], .1), at, ax: hand[2], dh: hand[0] });
    info[S] = { all: all / D, tau: tau / D, pron: tw / D, pinned, elbow: 180 - Math.acos(clamp(V.d(du, df), -1, 1)) / D, wrist: Math.acos(clamp(V.d(df, hand[0]), -1, 1)) / D, gap, grab };
    // --- chân
    child('th' + S, 'pelvis', bones.pelvis.R); const hp = bones['th' + S].p, st = g.st ?? .115;
    const an = front ? V.a([sg * Math.abs(q.an[0]), q.an[1], 0], off) : V.a([sg * st, q.an[1], q.an[0]], pinned && !pose.l && !pose.kneel ? [0, 0, 0] : off);
    let t = V.s(an, hp), dl = clamp(V.l(t), .15, .8585); const ul = V.n(t); let pl;
    if (front) pl = [sg * .25, 0, 1]; else { const o = off2(J.hip, q.kn, q.an), k = smooth(V.l(o), 0, .03), f0 = app(bones.pelvis.R, [0, 0, 1]); pl = V.a(V.k(f0, 1 - k), V.n(o), k); pl = V.a(pl, [sg, 0, 0], g.ko ?? .08); }
    pl = V.n(V.a(pl, ul, -V.d(pl, ul)));
    const y = (LT ** 2 - LS ** 2 + dl * dl) / (2 * dl), k = Math.sqrt(Math.max(0, LT ** 2 - y * y)), kn = V.a(V.a(hp, ul, y), pl, k), ap = V.a(hp, ul, dl), n2 = V.x(pl, ul);
    set('th' + S, mulT(basis(V.s(kn, hp), n2), W['bt' + S]), hp); set('sh' + S, mulT(basis(V.s(ap, kn), n2), W['bs' + S]), kn);
    const far2 = S === 'L' && (pose.l2 || pose.f2), shank = Math.atan2(ap[2] - kn[2], kn[1] - ap[1]) / D, fr = far2 ? pose.fr2 ?? pose.fr : pose.fr;
    let ft = fr != null ? fr - shank : (far2 ? pose.ft2 : pose.ft) ?? 0, ank = wrap((ft + shank) * D) / D;
    // cổ chân: gập lên tối đa 35°, duỗi mũi tối đa 72°
    ank = clamp(ank, -35, 72); ft = ank - shank; ft = wrap(ft * D) / D; foot(S, sg, ap, ft, front ? 10 : g.toe ?? 7, fr == null);
    info[S].ankle = ank; info[S].knee = 180 - Math.acos(clamp(V.d(V.n(V.s(kn, hp)), V.n(V.s(ap, kn))), -1, 1)) / D;
  }
  function foot(S, sg, ap, ft, out, planted) {
    const o = Math.sin(out * D) * sg, d = [o, -Math.sin(ft * D), Math.cos(ft * D)], R = mulT(basis(d, [1, 0, 0]), W['bo' + S]);
    set('ft' + S, R, ap); const t = ft > 20 && ft < 125 && !g.free && planted ? ft - clamp(ft - 6, 0, 62) : ft, d2 = [o, -Math.sin(t * D), Math.cos(t * D)];
    set('to' + S, mulT(basis(d2, [1, 0, 0]), W['bo' + S]), V.a(ap, app(R, V.s(W['to' + S], W['ft' + S]))));
  }
  return { bones, tips, J, info, miss };
}

/* ---------- Đạo cụ (dùng chung cho vẽ và kiểm tra va chạm) ---------- */
const cyl = (a, b, r, c) => ({ m: 'cyl', a, b, r, c }), box = (c, s, col) => ({ m: 'box', at: c, s, c: col });
export function props(ex, tips) {
  const o = [];
  for (const r of ex.props || []) {
    if (r.t === 'bar') { const W = r.y > 1.5 ? .62 : .66; o.push(cyl([-W - .06, r.y, r.x], [W + .06, r.y, r.x], BAR, 'iron')); for (const s of [-1, 1]) o.push(cyl([s * W, 0, r.x], [s * W, r.y + .06, r.x], .028, 'prop')); }
    if (r.t === 'rail') for (const s of [-1, 1]) { o.push(cyl([s * .29, r.y, r.x - r.w / 2], [s * .29, r.y, r.x + r.w / 2], BAR, 'iron')); for (const k of [-.4, .4]) o.push(cyl([s * .29, 0, r.x + k * r.w], [s * .29, r.y, r.x + k * r.w], .022, 'prop')); }
    if (r.t === 'box') { const L = r.l || .92; o.push(box([0, r.y - .03, r.x], [L, .06, r.w], 'prop')); for (const s of [-1, 1]) o.push(box([s * (L / 2 - .1), (r.y - .06) / 2, r.x], [.06, r.y - .06, r.w * .8], 'iron')); }
    if (r.t === 'wall') o.push(box([0, 1.05, r.x + .04], [1.3, 2.1, .08], 'prop'));
  }
  if (ex.db) {
    const bell = (c, ax) => { const e = k => V.a(c, ax, k); o.push(cyl(e(-.075), e(.075), BAR - .0015, 'prop')); for (const s of [-1, 1]) { o.push(cyl(e(s * .068), e(s * .118), PLATE, 'iron')); o.push(cyl(e(s * .118), e(s * .134), .036, 'iron')); } };
    if (ex.g?.palm === 'two') bell(V.a(V.m(tips[0].at, tips[1].at, .5), [0, 1, 0], -.066), [0, 1, 0]); else for (const t of tips) bell(t.at, t.ax);
  }
  return o;
}
