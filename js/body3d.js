// Người mẫu 3D: lấy tư thế từ khung xương 2D (rig.js), dựng 25 khớp, vẽ bằng WebGL2.
// Trục: x = ngang (trái +), y = lên, z = hướng mặt. Khung 2D (x, y) → (z, y).
import { solve } from './rig.js';
import { MUSCLES } from './muscles.js';
const V = { a: (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k], s: (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], d: (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2],
  x: (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l: p => Math.hypot(...p), n: p => { const l = Math.hypot(...p) || 1; return [p[0] / l, p[1] / l, p[2] / l]; }, m: (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t] };
const D = Math.PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// ma trận 3×3 lưu theo cột
const basis = (d, s) => { d = V.n(d); s = V.a(s, d, -V.d(s, d)); if (V.l(s) < 1e-4) s = V.a([.01, .02, 1], d, -V.d([.01, .02, 1], d)); s = V.n(s); return [d, s, V.x(d, s)]; };
const mulT = (A, B) => [0, 1, 2].map(j => [0, 1, 2].map(i => A[0][i] * B[0][j] + A[1][i] * B[1][j] + A[2][i] * B[2][j])); // A·Bᵀ
const app = (M, v) => [0, 1, 2].map(i => M[0][i] * v[0] + M[1][i] * v[1] + M[2][i] * v[2]);
const mul = (A, B) => B.map(c => app(A, c));
const rx = a => { const c = Math.cos(a * D), s = Math.sin(a * D); return [[1, 0, 0], [0, c, s], [0, -s, c]]; }; // + = gập về trước
const rz = a => { const c = Math.cos(a), s = Math.sin(a); return [[c, s, 0], [-s, c, 0], [0, 0, 1]]; };

let H, B, gl, cv, P1, P2, body, prim = {}, ready;
export const loaded = () => !!body;

/* ---------- Tư thế ---------- */
export function pose3(ex, p, side, bad) {
  const J = solve(ex.pose(p, side, bad)), g = ex.g || {}, bones = {}, W = H.w, front = J.view === 'front';
  const P2d = q => [0, q[1], q[0]], tor = J.tor, hipC = P2d(J.hip);
  const chord = V.l(V.s(P2d(J.sh), hipC)), cur = clamp(Math.atan2(4 * ((J.mid[0] - (J.hip[0] + J.sh[0]) / 2) * J.f[0] + (J.mid[1] - (J.hip[1] + J.sh[1]) / 2) * J.f[1]), chord) / D * -1, -45, 45) * .62;
  const set = (n, R, pos) => bones[n] = { R, p: pos };
  const child = (n, par, R) => set(n, R, V.a(bones[par].p, app(bones[par].R, V.s(W[n], W[par]))));
  set('pelvis', rx(tor - cur), hipC); child('abd', 'pelvis', rx(tor - cur * .3)); child('chest', 'abd', rx(tor + cur));
  const pose = ex.pose(p, side, bad), hd = pose.hd ?? tor;
  child('neck', 'chest', rx(tor + cur * .7 + (hd - tor - cur * .7) * .45)); child('head', 'neck', rx(hd));
  const up3 = bones.chest.R[1], fw = bones.chest.R[2], tips = [];
  for (const S of ['R', 'L']) {
    const sg = S === 'L' ? 1 : -1, q = S === 'R' ? J.near : J.far;
    // --- tay
    const w = (g.w ?? .235), el2 = front ? [sg * Math.abs(q.el[0]), q.el[1], 0] : [sg * w, q.el[1], q.el[0]], wr = front ? [sg * Math.abs(q.wr[0]), q.wr[1], 0] : [sg * w, q.wr[1], q.wr[0]];
    child('clav' + S, 'chest', bones.chest.R);
    const sh0 = V.a(bones['clav' + S].p, app(bones.chest.R, V.s(W['ua' + S], W['clav' + S])));
    const lift = clamp((V.d(V.n(V.s(el2, sh0)), up3) + .15) * 26, 0, 27) * D;
    bones['clav' + S].R = mul(bones.chest.R, rz(sg * lift)); child('ua' + S, 'clav' + S, bones.chest.R);
    const sh = bones['ua' + S].p; let T = V.s(wr, sh), dist = V.l(T); const la = .29, lb = .26, u = V.n(T);
    dist = clamp(dist, .09, la + lb - .002);
    let pole = front ? V.a([0, 0, -1], u, u[2]) : V.s([sh[0], q.el[1], q.el[0]], V.a([sh[0], sh[1], sh[2]], [0, u[1], u[2]], V.d(V.s([0, q.el[1], q.el[0]], [0, sh[1], sh[2]]), [0, u[1], u[2]]) / Math.max(.05, u[1] ** 2 + u[2] ** 2)));
    if (V.l(pole) < .02) pole = V.a(fw, [0, 0, 0], 0).map(x => -x * .02);
    pole = V.n(pole); if (!front) pole = V.a(pole, [sg, 0, 0], g.fl ?? .25);
    pole = V.n(V.a(pole, u, -V.d(pole, u)));
    const x = (la * la - lb * lb + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, la * la - x * x));
    const el = V.a(V.a(sh, u, x), pole, h), wp = V.a(sh, u, dist), nn = V.x(pole, u);
    const du = V.n(V.s(el, sh)), df = V.n(V.s(wp, el));
    const Ru = mulT(basis(du, nn), W['bu' + S]), Rf = mulT(basis(df, nn), W['bf' + S]);
    set('ua' + S, Ru, sh); set('us' + S, mulT(basis(du, V.a(nn, app(bones.chest.R, app(bones.chest.R[0] && [[1, 0, 0], [0, 1, 0], [0, 0, 1]], W['bu' + S][1])), .8)), W['bu' + S]), sh); set('fa' + S, Rf, el);
    // --- bàn tay
    const flat = g.hand === 'flat', med = Math.abs(df[2]) < .9 && front ? V.x(df, [0, 0, 1]).map(k => k * sg) : [-sg, 0, 0];
    let dh = g.wall ? [sg * -.1, 1, 0] : flat ? V.n([sg * -.12, g.tilt ?? 0, g.back ? -1 : 1]) : df, pm = g.wall ? [0, 0, 1] : flat ? [0, -1, 0] : { sup: pole.map(k => -k), pro: pole, down: [0, -1, 0], med, two: [-sg, 0, 0], fwd: [0, 0, 1] }[g.palm || 'med'];
    if (V.l(V.a(pm, dh, -V.d(pm, dh))) < .15) pm = med;
    const Rh = mulT(basis(dh, pm), W['bh' + S]); set('hd' + S, Rh, wp);
    const nh = app(Rh, app([W['bh' + S][0], W['bh' + S][1], W['bh' + S][2]] && [[1, 0, 0], [0, 1, 0], [0, 0, 1]], V.x(W['bf' + S][0], W['bh' + S][1])));
    const rest = V.x(W['bf' + S][0], W['bh' + S][1]), a0 = V.d(rest, W['bf' + S][1]), b0 = V.d(rest, W['bf' + S][2]);
    const bf = basis(df, nn), a1 = V.d(nh, bf[1]), b1 = V.d(nh, bf[2]); let tw = Math.atan2(b1, a1) - Math.atan2(b0, a0); tw = Math.atan2(Math.sin(tw), Math.cos(tw)) * .55;
    if (Math.abs(V.d(nh, df)) > .92) tw = 0;
    set('tw' + S, mulT(basis(df, V.a(bf[1].map(k => k * Math.cos(tw)), bf[2], Math.sin(tw))), W['bf' + S]), el);
    tips.push({ pos: V.a(wp, dh, .085), at: V.a(V.a(wp, dh, .085), pm, .025), ax: V.n(V.x(dh, pm)), dh });
    // --- chân
    child('th' + S, 'pelvis', bones.pelvis.R); const hp = bones['th' + S].p; const st = g.st ?? .115;
    if (front) {
      const a = V.n([sg * Math.abs(q.kn[0] - q.H[0]) + sg * .02, q.kn[1] - q.H[1], 0]); const an = V.a(hp, a, .858), Rl = mulT(basis(a, [1, 0, 0]), W['bt' + S]);
      set('th' + S, Rl, hp); set('sh' + S, mulT(basis(a, [1, 0, 0]), W['bs' + S]), V.a(hp, a, .44)); foot(S, sg, V.a(hp, a, .859), 0, 14);
    } else {
      const an = [sg * st, q.an[1], q.an[0]]; let t = V.s(an, hp), dl = clamp(V.l(t), .15, .8595); const ul = V.n(t);
      let pl = V.s([0, q.kn[1], q.kn[0]], V.a([0, J.hip[1], J.hip[0]], [0, ul[1], ul[2]], V.d([0, q.kn[1] - J.hip[1], q.kn[0] - J.hip[0]], [0, ul[1], ul[2]])));
      if (V.l(pl) < .015) pl = app(bones.pelvis.R, [0, 0, 1]); pl = V.a(V.n(pl), [sg, 0, 0], g.ko ?? .08); pl = V.n(V.a(pl, ul, -V.d(pl, ul)));
      const y = (.44 ** 2 - .42 ** 2 + dl * dl) / (2 * dl), k = Math.sqrt(Math.max(0, .44 ** 2 - y * y)), kn = V.a(V.a(hp, ul, y), pl, k), ap = V.a(hp, ul, dl), n2 = V.x(pl, ul);
      set('th' + S, mulT(basis(V.s(kn, hp), n2), W['bt' + S]), hp); set('sh' + S, mulT(basis(V.s(ap, kn), n2), W['bs' + S]), kn);
      const ft = S === 'R' ? pose.ft : J.near === J.far || !(pose.l2 || pose.f2) ? pose.ft : pose.ft2; foot(S, sg, ap, ft ?? 0, (g.toe ?? 7));
    }
  }
  function foot(S, sg, ap, ft, out) {
    const o = Math.sin(out * D) * sg, d = [o, -Math.sin(ft * D), Math.cos(ft * D)], R = mulT(basis(d, [1, 0, 0]), W['bo' + S]);
    set('ft' + S, R, ap); const t = ft > 20 && ft < 125 && !g.free ? ft - clamp(ft - 6, 0, 68) : ft, d2 = [o, -Math.sin(t * D), Math.cos(t * D)];
    set('to' + S, mulT(basis(d2, [1, 0, 0]), W['bo' + S]), V.a(ap, app(R, V.s(W['to' + S], W['ft' + S]))));
  }
  return { bones, tips, J };
}
function prep(json) {
  const h = Object.fromEntries(json.bones.map((b, i) => [b, json.heads[i]])), W = { ...h };
  W.pelvis = [0, h.pelvis[1], h.pelvis[2]];
  for (const S of ['R', 'L']) {
    const u = V.s(h['fa' + S], h['ua' + S]), f = V.s(h['hd' + S], h['fa' + S]), n = V.x(u, f);
    W['bu' + S] = basis(u, n); W['bf' + S] = basis(f, n); W['bh' + S] = basis(json.hand[S].d, json.hand[S].palm);
    W['bt' + S] = basis(V.s(h['sh' + S], h['th' + S]), [1, 0, 0]); W['bs' + S] = basis(V.s(h['ft' + S], h['sh' + S]), [1, 0, 0]);
    const o = V.s(h['to' + S], h['ft' + S]); W['bo' + S] = basis([o[0] * .6 , 0, o[2]], [1, 0, 0]);
  }
  return { ...json, w: W };
}

/* ---------- WebGL ---------- */
const LIGHT = `vec3 lit(vec3 c,vec3 n,vec3 v){vec3 k=normalize(uR*vec3(-.35,.75,.75)),f=normalize(uR*vec3(.9,.15,.45));float d=max(dot(n,k)*.62+.38,0.);d=d*d;float a=.5+.5*(n.y);
 vec3 o=c*(.45+.60*d+.13*max(dot(n,f),0.)+.13*a);float r=pow(1.-max(dot(n,v),0.),3.);o+=vec3(.10)*r*(.4+a*.6);o+=vec3(.055)*pow(max(dot(n,normalize(k+v)),0.),24.);return o;}`;
const VS = `#version 300 es
precision highp float;layout(location=0)in vec4 p;layout(location=1)in vec4 g;layout(location=2)in vec4 n;layout(location=3)in vec4 ng;layout(location=4)in vec4 bi;layout(location=5)in vec4 bw;
uniform mat4 uB[25];uniform mat4 uVP;uniform vec2 uGrip;uniform float uFlat;out vec3 vN,vR;
void main(){float k=p.x<0.?uGrip.x:uGrip.y;vec3 q=mix(p.xyz,g.xyz,k)*1.2,m=normalize(mix(n.xyz,ng.xyz,k));vR=p.xyz*1.2;
 float s=smoothstep(.178,.168,vR.y)*smoothstep(-.092,-.080,vR.y)*step(abs(vR.x),.32);q+=m*.0055*s;
 mat4 M=uB[int(bi.x)]*bw.x+uB[int(bi.y)]*bw.y+uB[int(bi.z)]*bw.z+uB[int(bi.w)]*bw.w;vec4 w=M*vec4(q,1.);vN=mat3(M)*m;
 if(uFlat>.5){w.x+=w.y*.18;w.z-=w.y*.22;w.y=.002;}gl_Position=uVP*vec4(w.xyz,1.);}`;
const FS = `#version 300 es
precision highp float;in vec3 vN,vR;out vec4 o;uniform mat3 uR;uniform vec3 uV,uSkin,uHot,uShort;uniform float uFlat,uGlow;uniform int uN;uniform vec4 uA[48],uC[48];uniform vec2 uS[48];
${LIGHT}
void main(){if(uFlat>.5){o=vec4(0.,0.,0.,uGlow);return;}
 vec3 q=vec3(abs(vR.x),vR.yz),c=uSkin;float wv=.170+.010*vR.z*6.,s=smoothstep(wv+.0015,wv-.0015,vR.y)*smoothstep(-.0880,-.0850,vR.y+.02*q.x)*step(q.x,.32);
 float band=smoothstep(wv-.024,wv-.022,vR.y);
 for(int k=0;k<2;k++){float d1=1.,d2=1.,st=0.;
  for(int i=0;i<uN;i++){if((uS[i].y>.5)!=(k==1))continue;vec3 a=uA[i].xyz,b=uC[i].xyz-a;float t=clamp(dot(q-a,b)/dot(b,b),0.,1.);float e=2.*t-1.;float r=mix(uA[i].w,uC[i].w,t)*(1.-.30*e*e*e*e);float d=length(q-a-b*t)-r;if(d<d1){d2=d1;d1=d;st=uS[i].x;}else d2=min(d2,d);}
  float in_=smoothstep(.0022,-.0022,d1);vec3 h=uHot*mix(.86,1.08,smoothstep(0.,-.03,d1))*mix(.66,1.,smoothstep(.0,.007,d2-d1));
  if(k==0){c=mix(c,h,in_*st);c=mix(c,uShort*(1.+band*.35),s);}else c=mix(c,h,in_*st);}
 vec3 n=normalize(vN);o=vec4(lit(c,n,uV),1.);}`;
const VS2 = `#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec3 n;uniform mat4 uM,uVP;uniform float uFlat;out vec3 vN;void main(){vec4 w=uM*vec4(p,1.);vN=mat3(uM)*n;if(uFlat>.5){w.x+=w.y*.18;w.z-=w.y*.22;w.y=.002;}gl_Position=uVP*w;}`;
const FS2 = `#version 300 es
precision highp float;in vec3 vN;out vec4 o;uniform mat3 uR;uniform vec3 uV,uCol;uniform float uFlat,uGlow;${LIGHT}
void main(){if(uFlat>.5){o=vec4(0.,0.,0.,uGlow);return;}o=vec4(lit(uCol,normalize(vN),uV),1.);}`;
function prog(v, f) {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); } return { p, u };
}
function mesh(v, idx) { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); return { a, n: idx.length }; }
function build(buf) {
  P1 = prog(VS, FS); P2 = prog(VS2, FS2); const a = gl.createVertexArray(), n = H.nv; gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(buf, 0, n * 32), gl.STATIC_DRAW);
  [[gl.SHORT, 1, 0], [gl.SHORT, 1, 8], [gl.BYTE, 1, 16], [gl.BYTE, 1, 20], [gl.UNSIGNED_BYTE, 0, 24], [gl.UNSIGNED_BYTE, 1, 28]].forEach(([t, nz, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, t, !!nz, 0, o * n); });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(buf, n * 32, H.ni * 2), gl.STATIC_DRAW);
  // trụ và hộp đơn vị
  const v = [], ix = [], N = 28; for (let i = 0; i <= N; i++) { const t = i / N * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t); v.push(c, s, -.5, c, s, 0, c, s, .5, c, s, 0); if (i < N) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  for (const z of [-.5, .5]) { const b = v.length / 6; v.push(0, 0, z, 0, 0, z * 2); for (let i = 0; i <= N; i++) { const t = i / N * 2 * Math.PI; v.push(Math.cos(t), Math.sin(t), z, 0, 0, z * 2); if (i < N) ix.push(b, b + i + 1, b + i + 2); } } prim.cyl = mesh(v, ix);
  const w = [], iy = []; for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const b = w.length / 6, n3 = [0, 0, 0]; n3[ax] = s; for (const [i, j] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { const q = [0, 0, 0]; q[ax] = s * .5; q[(ax + 1) % 3] = i; q[(ax + 2) % 3] = j; w.push(...q, ...n3); } iy.push(b, b + 1, b + 2, b, b + 2, b + 3); } prim.box = mesh(w, iy);
  return { a };
}
export function load3d() {
  return ready ||= (async () => {
    cv = document.createElement('canvas'); cv.width = cv.height = 64; gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, stencil: true, preserveDrawingBuffer: true }); if (!gl) throw new Error('Không có WebGL2');
    const base = new URL('../assets/', import.meta.url).href, [j, b] = await Promise.all([fetch(base + 'body.json').then(r => r.json()), fetch(base + 'body.bin').then(r => r.arrayBuffer())]);
    H = prep(j); const init = () => { body = build(b); }; init();
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); body = null; }); cv.addEventListener('webglcontextrestored', init); return true;
  })();
}

/* ---------- Đạo cụ ---------- */
const cyl = (a, b, r) => { const d = V.s(b, a), l = V.l(d), [z, x, y] = basis(d, [.3, .9, .2]); return { m: 'cyl', M: [...x.map(k => k * r), 0, ...y.map(k => k * r), 0, ...z.map(k => k * l), 0, ...V.m(a, b, .5), 1] }; };
const box = (c, s) => ({ m: 'box', M: [s[0], 0, 0, 0, 0, s[1], 0, 0, 0, 0, s[2], 0, ...c, 1] });
function props(ex, tips) {
  const o = [], iron = 'iron', add = (x, c) => o.push({ ...x, c });
  for (const r of ex.props || []) {
    if (r.t === 'bar') { const W = r.y > 1.5 ? .62 : .66; add(cyl([-W - .06, r.y, r.x], [W + .06, r.y, r.x], .017), 'iron'); for (const s of [-1, 1]) add(cyl([s * W, 0, r.x], [s * W, r.y + .06, r.x], .028), 'prop'); }
    if (r.t === 'rail') for (const s of [-1, 1]) { add(cyl([s * .29, r.y, r.x - r.w / 2], [s * .29, r.y, r.x + r.w / 2], .02), 'iron'); for (const k of [-.4, .4]) add(cyl([s * .29, 0, r.x + k * r.w], [s * .29, r.y, r.x + k * r.w], .022), 'prop'); }
    if (r.t === 'box') { const L = r.l || .92; add(box([0, r.y - .03, r.x], [L, .06, r.w]), 'prop'); for (const s of [-1, 1]) add(box([s * (L / 2 - .1), (r.y - .06) / 2, r.x], [.06, r.y - .06, r.w * .8]), 'iron'); }
    if (r.t === 'wall') add(box([0, 1.05, r.x + .04], [1.3, 2.1, .08]), 'prop');
  }
  if (ex.db) {
    const bell = (c, ax) => { const e = (k) => V.a(c, ax, k); add(cyl(e(-.075), e(.075), .015), 'prop'); for (const s of [-1, 1]) { add(cyl(e(s * .068), e(s * .118), .05), iron); add(cyl(e(s * .118), e(s * .134), .036), iron); } };
    if (ex.g?.palm === 'two') { const c = V.m(tips[0].at, tips[1].at, .5); bell(c, V.n(ex.db === 'v' ? [0, 1, 0] : tips[0].dh)); } else for (const t of tips) bell(t.at, t.ax);
  }
  return o;
}

/* ---------- Khung nhìn ---------- */
const camR = (yaw, el) => { const y = yaw * D, e = el * D, v = [-Math.cos(y) * Math.cos(e), Math.sin(e), Math.sin(y) * Math.cos(e)], r = V.n(V.x([0, 1, 0], v)), u = V.x(v, r); return { v, r, u }; };
export const yawOf = ex => ex.g?.yaw ?? (ex.pose(0, 0).view === 'front' ? 68 : 34);
const bc = new Map();
function bounds(ex, yaw, el) {
  const k = ex.id + '|' + Math.round(yaw / 4) + '|' + el; let b = bc.get(k); if (b) return b; const c = camR(Math.round(yaw / 4) * 4, el); b = [9, 9, -9, -9];
  const inc = (q, r) => { const x = V.d(q, c.r), y = V.d(q, c.u); b = [Math.min(b[0], x - r), Math.min(b[1], y - r), Math.max(b[2], x + r), Math.max(b[3], y + r)]; };
  for (const p of [0, .35, .7, 1]) for (const s of ex.both ? [0, 1] : [0]) { const R = pose3(ex, p, s); for (const [n, o] of Object.entries(R.bones)) inc(o.p, n === 'head' ? .13 : .085); inc(V.a(R.bones.head.p, R.bones.head.R[1], .1), .1); for (const t of R.tips) inc(t.pos, ex.db ? .12 : .06); for (const n of ['toR', 'toL']) inc(R.bones[n].p, .08); }
  for (const r of ex.props || []) if (r.t === 'box') for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [0, r.y]) inc([x * (r.l || .92) / 2, y, r.x + z * r.w / 2], .02); else if (r.t === 'bar') for (const s of [-.6, .6]) inc([s, r.y, r.x], .06);
  if (bc.size > 600) bc.clear(); bc.set(k, b); return b;
}
const hex = s => { const n = parseInt(s.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const COL = { skin: hex('#cfd0d2'), hot: hex('#ff5f0f'), bad: hex('#c9cbce'), short: hex('#3f4347'), iron: hex('#4a4e54'), prop: hex('#8b9199') };
export function draw3d(ctx, W, H2, ex, p, side = 0, { bad = false, yaw, dpr = 1 } = {}) {
  if (!body) return false; yaw ??= yawOf(ex); const el = ex.g?.el ?? 13;
  const w = Math.max(1, Math.round(W * dpr)), h = Math.max(1, Math.round(H2 * dpr)); if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
  const yq = Math.floor(yaw / 4) * 4, b0 = bounds(ex, yq, el), b1 = bounds(ex, yq + 4, el), b = b0.map((k, i) => k + (b1[i] - k) * (yaw - yq) / 4), c = camR(yaw, el), sc = Math.min(w / (b[2] - b[0]), h / (b[3] - b[1])) * .96, sx = 2 * sc / w, sy = 2 * sc / h, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, z = -1 / 6;
  const VP = [c.r[0] * sx, c.u[0] * sy, c.v[0] * z, 0, c.r[1] * sx, c.u[1] * sy, c.v[1] * z, 0, c.r[2] * sx, c.u[2] * sy, c.v[2] * z, 0, -cx * sx, -cy * sy, 0, 1];
  const Rm = [c.r[0], c.r[1], c.r[2], c.u[0], c.u[1], c.u[2], c.v[0], c.v[1], c.v[2]]; // hướng đèn bám theo máy quay
  const R = pose3(ex, p, side, bad), M = new Float32Array(400); H.bones.forEach((n, i) => { const o = R.bones[n], q = H.w[n], t = V.s(o.p, app(o.R, q)); M.set([...o.R[0], 0, ...o.R[1], 0, ...o.R[2], 0, ...t, 1], i * 16); });
  const A = [], C = [], S = []; if (!bad) for (const [l, k] of [[ex.mus, 1], [ex.sec || [], .42]]) for (const m of l) for (const q of MUSCLES[m]) { A.push(...q[0]); C.push(...q[1]); S.push(k, q[2] ? 1 : 0); }
  const pr = props(ex, R.tips), grip = g => +(g === 'flat' ? 0 : 1);
  gl.viewport(0, 0, w, h); gl.scissor(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
  const all = flat => {
    const f = flat ? 1 : 0; gl.useProgram(P1.p); let u = P1.u; gl.uniformMatrix4fv(u.uB, false, M); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniformMatrix3fv(u.uR, false, Rm); gl.uniform3fv(u.uV, c.v); gl.uniform1f(u.uFlat, f); gl.uniform1f(u.uGlow, .17);
    const gr = ex.g?.grip ?? grip(ex.g?.hand); gl.uniform2f(u.uGrip, gr, gr); gl.uniform3fv(u.uSkin, COL.skin); gl.uniform3fv(u.uShort, COL.short); gl.uniform3fv(u.uHot, COL.hot.map(k => k * (.93 + .07 * p))); gl.uniform1i(u.uN, S.length / 2); if (S.length) { gl.uniform4fv(u.uA, A); gl.uniform4fv(u.uC, C); gl.uniform2fv(u.uS, S); }
    gl.bindVertexArray(body.a); gl.drawElements(gl.TRIANGLES, H.ni, gl.UNSIGNED_SHORT, 0);
    gl.useProgram(P2.p); u = P2.u; gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniformMatrix3fv(u.uR, false, Rm); gl.uniform3fv(u.uV, c.v); gl.uniform1f(u.uFlat, f); gl.uniform1f(u.uGlow, .17);
    for (const o of pr) { gl.uniformMatrix4fv(u.uM, false, o.M); gl.uniform3fv(u.uCol, COL[o.c]); gl.bindVertexArray(prim[o.m].a); gl.drawElements(gl.TRIANGLES, prim[o.m].n, gl.UNSIGNED_SHORT, 0); }
  };
  gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); all(true);
  gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); all(false);
  ctx.clearRect(0, 0, W, H2); ctx.drawImage(cv, 0, cv.height - h, w, h, 0, 0, W, H2); return true;
}
