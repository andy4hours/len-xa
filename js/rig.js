// Khung xương 2D: tính vị trí khớp (FK/IK) rồi vẽ người mẫu.
// Đơn vị: mét. x+ = hướng mặt, y+ = lên trời, sàn y = 0.
export const L = { th: .44, sh: .42, to: .50, ua: .29, fa: .26 };
const R = Math.PI / 180;
export const up = a => [Math.sin(a * R), Math.cos(a * R)];
export const dn = a => [Math.sin(a * R), -Math.cos(a * R)];
export const add = (p, d, k = 1) => [p[0] + d[0] * k, p[1] + d[1] * k];
export const mix = (a, b, t) => a + (b - a) * t;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const angle = (a, b, c) => {
  const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]];
  const d = Math.hypot(...u) * Math.hypot(...v) || 1;
  return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / d))) / R;
};

function ik(a, b, l1, l2, s) {
  let d = dist(a, b);
  const u = d ? [(b[0] - a[0]) / d, (b[1] - a[1]) / d] : [0, -1];
  d = Math.max(Math.abs(l1 - l2) + .001, Math.min(l1 + l2 - .0005, d));
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return [add(add(a, u, x), [-u[1], u[0]], s * h), add(a, u, d)];
}
const rot = (v, deg) => { const c = Math.cos(deg * R), s = Math.sin(deg * R); return [v[0] * c + v[1] * s, -v[0] * s + v[1] * c]; };

export function solve(P) {
  if (P.view === 'front') return solveFront(P);
  const tor = P.tor ?? 0, u = up(tor), f = [u[1], -u[0]];
  const hip = P.hip, sh = add(hip, u, L.to);
  const mid = add([(hip[0] + sh[0]) / 2, (hip[1] + sh[1]) / 2], f, -(P.curve || 0));
  const head = add(sh, up(P.hd ?? tor), .21);
  const arm = (a, h, hr) => {
    if (a) { const el = add(sh, dn(a[0]), L.ua); return { el, wr: add(el, dn(a[1]), L.fa) }; }
    if (hr) h = add(add(sh, f, hr[0]), u, hr[1]);
    const [el, wr] = ik(sh, h, L.ua, L.fa, P.e ?? -1); return { el, wr };
  };
  const leg = (l, ft, foot) => {
    let kn, an;
    if (l) { kn = add(hip, dn(l[0]), L.th); an = add(kn, dn(l[1]), L.sh); }
    else [kn, an] = ik(hip, ft, L.th, L.sh, 1);
    const r = foot ?? 0;
    return { kn, an, heel: add(an, rot([-.045, -.045], r)), toe: add(an, rot([.15, -.052], r)) };
  };
  const near = { ...arm(P.a, P.h, P.hr), ...leg(P.l, P.f, P.ft) };
  const has2a = P.a2 || P.h2, has2l = P.l2 || P.f2;
  const far = {
    ...(has2a ? arm(P.a2, P.h2) : { el: near.el, wr: near.wr }),
    ...(has2l ? leg(P.l2, P.f2, P.ft2) : { kn: near.kn, an: near.an, heel: near.heel, toe: near.toe }),
  };
  return { view: 'side', hip, sh, mid, head, near, far, u, f, tor };
}
function solveFront(P) {
  const hip = P.hip, sh = add(hip, [0, 1], L.to), head = add(sh, [0, 1], .21);
  const side = s => {
    const S = add(sh, [s * .19, -.03]), H = add(hip, [s * .1, 0]);
    const d = a => [s * Math.sin(a * R), -Math.cos(a * R)];
    const el = add(S, d(P.abd), L.ua), wr = add(el, d(P.abd + (P.bend || 0)), L.fa);
    const kn = add(H, d(P.leg), L.th), an = add(kn, d(P.leg), L.sh);
    return { S, H, el, wr, kn, an, toe: add(an, [s * .05, -.05]), heel: add(an, [0, -.045]) };
  };
  return { view: 'front', hip, sh, mid: [hip[0], hip[1] + .25], head, near: side(1), far: side(-1), u: [0, 1], f: [1, 0], tor: 0 };
}

// 33 landmark kiểu MediaPipe, dùng để kiểm thử bộ chấm điểm bằng chính hoạt hình.
export function toLandmarks(J, W = 720, H = 720, s = 260) {
  const o = Array.from({ length: 33 }, () => ({ x: .5, y: .5, z: 0, visibility: .95 }));
  const put = (i, p) => { o[i].x = (p[0] * s + W / 2) / W; o[i].y = (H - 60 - p[1] * s) / H; };
  const front = J.view === 'front';
  for (const [k, side] of [[0, J.near], [1, J.far]]) {
    put(11 + k, front ? side.S : J.sh); put(13 + k, side.el); put(15 + k, side.wr);
    put(23 + k, front ? side.H : J.hip); put(25 + k, side.kn); put(27 + k, side.an);
    put(29 + k, side.heel); put(31 + k, side.toe); put(7 + k, J.head);
  }
  put(0, J.head);
  return o;
}

const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
let pal; export const resetPalette = () => { pal = null; };
const palette = () => pal ||= { skin: css('--rig-skin'), far: css('--rig-far'), cloth: css('--rig-cloth'), clothFar: css('--rig-cloth-far'), hot: css('--hot'), prop: css('--rig-prop'), floor: css('--rig-floor'), iron: css('--rig-iron'), hair: css('--rig-hair') };

function points(J) { return [J.hip, J.sh, J.head, J.near.el, J.near.wr, J.near.kn, J.near.an, J.near.toe, J.far.el, J.far.wr, J.far.kn, J.far.an, J.far.toe]; }
export function boundsOf(ex) {
  let b = [9, 0, -9, 1];
  for (const p of [0, .33, .66, 1]) for (const s of [0, 1]) for (const q of points(solve(ex.pose(p, s))))
    b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])];
  for (const pr of ex.props || []) if (pr.t !== 'bar') b = [Math.min(b[0], pr.x - pr.w / 2), b[1], Math.max(b[2], pr.x + pr.w / 2), b[3]];
  return [b[0] - .17, -.08, b[2] + .17, b[3] + .17];
}

export function draw(ctx, W, H, ex, p, side = 0, { bad = false, bounds, glow = 1 } = {}) {
  const c = palette(), J = solve(ex.pose(p, side, bad)), b = bounds;
  const s = Math.min(W / (b[2] - b[0]), H / (b[3] - b[1]));
  const ox = (W - (b[2] - b[0]) * s) / 2 - b[0] * s, oy = H - Math.min(H * .06, (H - (b[3] - b[1]) * s) / 2) + b[1] * s;
  const X = q => ox + q[0] * s, Y = q => oy - q[1] * s;
  ctx.clearRect(0, 0, W, H); ctx.lineJoin = ctx.lineCap = 'round';
  const line = (pts, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w * s; ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(X(q), Y(q)) : ctx.moveTo(X(q), Y(q))); ctx.stroke(); };
  const cone = (a, bb, ra, rb, col) => { // chi thon dần
    const d = dist(a, bb) || .001, n = [-(bb[1] - a[1]) / d, (bb[0] - a[0]) / d];
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(a), Y(a), ra * s, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(X(bb), Y(bb), rb * s, 0, 7); ctx.fill();
    ctx.beginPath(); const q = [add(a, n, ra), add(bb, n, rb), add(bb, n, -rb), add(a, n, -ra)];
    q.forEach((v, i) => i ? ctx.lineTo(X(v), Y(v)) : ctx.moveTo(X(v), Y(v))); ctx.fill();
  };
  const hot = new Set(ex.mus), sec = new Set(ex.sec || []);
  const muscle = (name, a, bb, off, rx, ry) => {
    const on = hot.has(name) ? 1 : sec.has(name) ? .4 : 0; if (!on || bad) return;
    const d = dist(a, bb) || .001, n = [-(bb[1] - a[1]) / d, (bb[0] - a[0]) / d];
    const m = add([(a[0] + bb[0]) / 2, (a[1] + bb[1]) / 2], n, off);
    ctx.save(); ctx.globalAlpha = on * (.6 + .4 * p * glow); ctx.fillStyle = c.hot; ctx.translate(X(m), Y(m));
    ctx.rotate(-Math.atan2(bb[1] - a[1], bb[0] - a[0])); ctx.beginPath(); ctx.ellipse(0, 0, rx * s, ry * s, 0, 0, 7); ctx.fill(); ctx.restore();
  };
  ctx.fillStyle = c.floor; ctx.fillRect(0, oy, W, Math.max(2, .014 * s));
  for (const pr of ex.props || []) {
    if (pr.t === 'bar') { if (pr.y < 1.5) line([[pr.x, pr.y], [pr.x, 0]], .025, c.floor); ctx.fillStyle = c.prop; ctx.beginPath(); ctx.arc(X([pr.x, 0]), Y([0, pr.y]), .06 * s, 0, 7); ctx.fill(); }
    if (pr.t === 'rail') { line([[pr.x - pr.w / 2, pr.y], [pr.x + pr.w / 2, pr.y]], .045, c.prop); for (const k of [-.4, .4]) line([[pr.x + k * pr.w, pr.y], [pr.x + k * pr.w, 0]], .03, c.floor); }
    if (pr.t === 'box') { line([[pr.x - pr.w / 2 + .03, pr.y - .025], [pr.x + pr.w / 2 - .03, pr.y - .025]], .05, c.prop); for (const k of [-1, 1]) line([[pr.x + k * (pr.w / 2 - .04), pr.y - .04], [pr.x + k * (pr.w / 2 - .04), .015]], .03, c.prop); }
  }
  const db = (wr, el) => {
    if (!ex.db) return;
    const d = dist(el, wr) || 1, u = [(wr[0] - el[0]) / d, (wr[1] - el[1]) / d];
    const h = add(wr, u, .05), ax = ex.db === 'v' ? [0, 1] : J.view === 'front' ? [1, 0] : [-u[1], u[0]], k = J.view === 'front' ? .6 : 1;
    line([add(h, ax, -.09 * k), add(h, ax, .09 * k)], .03, c.iron);
    for (const m of [-1, 1]) line([add(add(h, ax, m * .1 * k), [-ax[1], ax[0]], .035), add(add(h, ax, m * .1 * k), [-ax[1], ax[0]], -.035)], .06, c.iron);
  };
  const front = J.view === 'front', S = q => front ? q.S : J.sh, Hh = q => front ? q.H : J.hip;
  const legs = (q, far) => {
    const sk = far ? c.far : c.skin, cl = far ? c.clothFar : c.cloth;
    cone(q.heel, q.toe, .03, .024, far ? c.clothFar : c.iron); cone(q.kn, q.an, .056, .036, sk); cone(Hh(q), q.kn, .088, .06, cl);
    if (!far || front) {
      muscle('quad', Hh(q), q.kn, front ? 0 : .035, .15, .042); muscle('ham', Hh(q), q.kn, -.04, .14, .036);
      muscle('calf', add(q.kn, [(q.an[0] - q.kn[0]) * -.1, (q.an[1] - q.kn[1]) * -.1]), add(q.kn, [(q.an[0] - q.kn[0]) * .7, (q.an[1] - q.kn[1]) * .7]), front ? 0 : -.022, .1, .032);
    }
  };
  const arms = (q, far) => {
    const sk = far ? c.far : c.skin;
    cone(q.el, q.wr, .038, .028, sk); cone(S(q), q.el, .052, .038, sk); ctx.fillStyle = sk; ctx.beginPath(); ctx.arc(X(q.wr), Y(q.wr), .036 * s, 0, 7); ctx.fill();
    if (!far || front) { muscle('biceps', S(q), q.el, .014, .095, .026); muscle('triceps', S(q), q.el, -.014, .095, .026); muscle('shoulder', S(q), add(S(q), [(q.el[0] - S(q)[0]) * .3, (q.el[1] - S(q)[1]) * .3]), 0, .062, .052); }
    db(q.wr, q.el);
  };
  legs(J.far, !front); arms(J.far, !front);
  cone(J.sh, J.head, .05, .05, c.skin);
  if (front) { cone(add(J.sh, [-.13, -.05]), add(J.sh, [.13, -.05]), .07, .07, c.cloth); cone(add(J.sh, [0, -.12]), J.hip, .16, .12, c.cloth); }
  else { cone(J.sh, J.mid, .098, .1, c.cloth); cone(J.mid, J.hip, .1, .1, c.cloth); }
  if (!front) {
    muscle('back', J.mid, J.sh, .055, .15, .045); muscle('chest', add(J.mid, J.u, .06), add(J.sh, J.u, .02), -.05, .1, .045);
    muscle('core', add(J.hip, J.u, .02), add(J.mid, J.u, .04), -.055, .13, .04); muscle('glute', J.hip, add(J.hip, J.u, .05), .045, .085, .065);
  } else muscle('core', J.hip, J.mid, 0, .13, .07);
  legs(J.near, false);
  ctx.fillStyle = c.skin; ctx.beginPath(); ctx.arc(X(J.head), Y(J.head), .105 * s, 0, 7); ctx.fill();
  // tóc
  ctx.fillStyle = c.hair; ctx.beginPath(); const ha = Math.atan2(-(J.head[1] - J.sh[1]), J.head[0] - J.sh[0]);
  if (front) ctx.arc(X(J.head), Y(J.head), .108 * s, Math.PI * 1.02, Math.PI * 1.98); else ctx.arc(X(J.head), Y(J.head), .108 * s, ha - 2.1, ha + .75); ctx.fill();
  if (front) { arms(J.far, false); }
  arms(J.near, false);
  return J;
}

// Nhịp: [hạ, giữ, lên, nghỉ] giây → tiến độ 0..1 và số rep đã qua
const ease = t => t * t * (3 - 2 * t);
export function phase(t, tempo = [1.6, .4, 1.1, .4]) {
  const T = tempo.reduce((a, b) => a + b), n = Math.floor(t / T); let x = t - n * T;
  if (x < tempo[0]) return { p: ease(x / tempo[0]), n, k: 0 }; x -= tempo[0];
  if (x < tempo[1]) return { p: 1, n, k: 1 }; x -= tempo[1];
  if (x < tempo[2]) return { p: 1 - ease(x / tempo[2]), n, k: 2 };
  return { p: 0, n, k: 3 };
}
