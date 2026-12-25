// Vẽ người mẫu 3D bằng WebGL2. Tư thế lấy từ pose3.js.
import { MUSCLES } from './muscles.js';
import { V, D, basis, app, quat, pose3, props, setRig, rigOf } from './pose3.js';
export { pose3 };
let H, gl, cv, P1, P2, body, prim = {}, ready;
export const loaded = () => !!body;

/* ---------- WebGL ---------- */
const LIGHT = `vec3 lit(vec3 c,vec3 n,vec3 v){vec3 k=normalize(uR*vec3(-.35,.75,.75)),f=normalize(uR*vec3(.9,.15,.45));float d=max(dot(n,k)*.62+.38,0.);d=d*d;float a=.5+.5*(n.y);
 vec3 o=c*(.45+.60*d+.13*max(dot(n,f),0.)+.13*a);float r=pow(1.-max(dot(n,v),0.),3.);o+=vec3(.10)*r*(.4+a*.6);o+=vec3(.055)*pow(max(dot(n,normalize(k+v)),0.),24.);return o;}`;
const VS = `#version 300 es
precision highp float;layout(location=0)in vec4 p;layout(location=1)in vec4 g;layout(location=2)in vec4 n;layout(location=3)in vec4 ng;layout(location=4)in vec4 bi;layout(location=5)in vec4 bw;
uniform vec4 uB[50];uniform mat4 uVP;uniform vec2 uGrip;uniform float uFlat;out vec3 vN,vR;
vec3 mv(int j,vec3 q){vec4 r=uB[j*2],d=uB[j*2+1];return q+2.*cross(r.xyz,cross(r.xyz,q)+r.w*q)+2.*(r.w*d.xyz-d.w*r.xyz+cross(r.xyz,d.xyz));}
void main(){float k=p.x<0.?uGrip.x:uGrip.y;vec3 q=mix(p.xyz,g.xyz,k)*1.2,m=normalize(mix(n.xyz,ng.xyz,k));vR=p.xyz*1.2;
 float s=smoothstep(.178,.168,vR.y)*smoothstep(-.092,-.080,vR.y)*step(abs(vR.x),.32);q+=m*.0055*s;
 // nửa dual quaternion, nửa trộn tuyến tính: vai và háng xoay mạnh không bị bóp dẹt mà cũng không phồng
 vec4 r=uB[int(bi.x)*2]*bw.x,d=uB[int(bi.x)*2+1]*bw.x,r0=uB[int(bi.x)*2];
 {int j=int(bi.y);float e=dot(r0,uB[j*2])<0.?-bw.y:bw.y;r+=uB[j*2]*e;d+=uB[j*2+1]*e;}{int j=int(bi.z);float e=dot(r0,uB[j*2])<0.?-bw.z:bw.z;r+=uB[j*2]*e;d+=uB[j*2+1]*e;}{int j=int(bi.w);float e=dot(r0,uB[j*2])<0.?-bw.w:bw.w;r+=uB[j*2]*e;d+=uB[j*2+1]*e;}
 float l=length(r);r/=l;d/=l;vec3 z=q+2.*cross(r.xyz,cross(r.xyz,q)+r.w*q)+2.*(r.w*d.xyz-d.w*r.xyz+cross(r.xyz,d.xyz)),y=mv(int(bi.x),q)*bw.x+mv(int(bi.y),q)*bw.y+mv(int(bi.z),q)*bw.z+mv(int(bi.w),q)*bw.w;vec4 w=vec4(mix(z,y,.5),1.);vN=m+2.*cross(r.xyz,cross(r.xyz,m)+r.w*m);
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
    H = setRig(j); const init = () => { body = build(b); }; init();
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); body = null; }); cv.addEventListener('webglcontextrestored', init); return true;
  })();
}

/* ---------- Đạo cụ ---------- */
const mat = o => { if (o.m === 'box') return [o.s[0], 0, 0, 0, 0, o.s[1], 0, 0, 0, 0, o.s[2], 0, ...o.at, 1]; const d = V.s(o.b, o.a), [z, x, y] = basis(d, [.3, .9, .2]); return [...V.k(x, o.r), 0, ...V.k(y, o.r), 0, ...V.k(z, V.l(d)), 0, ...V.m(o.a, o.b, .5), 1]; };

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
// 1 = nắm chặt, 0 = xoè phẳng, .3 = thả lỏng
export const gripOf = ex => ex.g?.grip ?? (ex.g?.hand === 'flat' || ex.g?.palm === 'two' ? (ex.db ? .22 : 0) : ex.db || ex.props?.some(r => r.t === 'bar' || r.t === 'rail') ? 1 : .3);
const hex = s => { const n = parseInt(s.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const COL = { skin: hex('#d0d0d0'), hot: hex('#ff5f0f'), bad: hex('#c9cbce'), short: hex('#3f4347'), iron: hex('#4a4e54'), prop: hex('#8b9199') };
export function skin(bones, H = rigOf()) { // 25 khớp → 50 vec4 (quaternion xoay + quaternion dời)
  const M = new Float32Array(200);
  H.bones.forEach((n, i) => { const o = bones[n], [x, y, z, w] = quat(o.R), t = V.s(o.p, app(o.R, H.w[n])); M.set([x, y, z, w, .5 * (t[0] * w + t[1] * z - t[2] * y), .5 * (-t[0] * z + t[1] * w + t[2] * x), .5 * (t[0] * y - t[1] * x + t[2] * w), -.5 * (t[0] * x + t[1] * y + t[2] * z)], i * 8); });
  return M;
}
export function draw3d(ctx, W, H2, ex, p, side = 0, { bad = false, yaw, dpr = 1, focus } = {}) {
  if (!body) return false; yaw ??= yawOf(ex); const el = ex.g?.el ?? 13;
  const w = Math.max(1, Math.round(W * dpr)), h = Math.max(1, Math.round(H2 * dpr)); if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
  const yq = Math.floor(yaw / 4) * 4, b0 = bounds(ex, yq, el), b1 = bounds(ex, yq + 4, el), c = camR(yaw, el); let b = b0.map((k, i) => k + (b1[i] - k) * (yaw - yq) / 4);
  if (focus) { const q = pose3(ex, p, side, bad).bones[focus.bone].p, x = V.d(q, c.r), y = V.d(q, c.u), r = focus.r; b = [x - r, y - r, x + r, y + r]; }
  const sc = Math.min(w / (b[2] - b[0]), h / (b[3] - b[1])) * .96, sx = 2 * sc / w, sy = 2 * sc / h, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, z = -1 / 6;
  const VP = [c.r[0] * sx, c.u[0] * sy, c.v[0] * z, 0, c.r[1] * sx, c.u[1] * sy, c.v[1] * z, 0, c.r[2] * sx, c.u[2] * sy, c.v[2] * z, 0, -cx * sx, -cy * sy, 0, 1];
  const Rm = [c.r[0], c.r[1], c.r[2], c.u[0], c.u[1], c.u[2], c.v[0], c.v[1], c.v[2]]; // hướng đèn bám theo máy quay
  const R = pose3(ex, p, side, bad), M = skin(R.bones);
  const A = [], C = [], S = []; if (!bad) for (const [l, k] of [[ex.mus, 1], [ex.sec || [], .42]]) for (const m of l) for (const q of MUSCLES[m]) { A.push(...q[0]); C.push(...q[1]); S.push(k, q[2] ? 1 : 0); }
  const pr = props(ex, R.tips);
  gl.viewport(0, 0, w, h); gl.scissor(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
  const all = flat => {
    const f = flat ? 1 : 0; gl.useProgram(P1.p); let u = P1.u; gl.uniform4fv(u.uB, M); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniformMatrix3fv(u.uR, false, Rm); gl.uniform3fv(u.uV, c.v); gl.uniform1f(u.uFlat, f); gl.uniform1f(u.uGlow, .17);
    const gr = gripOf(ex); gl.uniform2f(u.uGrip, gr, gr); gl.uniform3fv(u.uSkin, COL.skin); gl.uniform3fv(u.uShort, COL.short); gl.uniform3fv(u.uHot, COL.hot.map(k => k * (.93 + .07 * p))); gl.uniform1i(u.uN, S.length / 2); if (S.length) { gl.uniform4fv(u.uA, A); gl.uniform4fv(u.uC, C); gl.uniform2fv(u.uS, S); }
    gl.bindVertexArray(body.a); gl.drawElements(gl.TRIANGLES, H.ni, gl.UNSIGNED_SHORT, 0);
    gl.useProgram(P2.p); u = P2.u; gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniformMatrix3fv(u.uR, false, Rm); gl.uniform3fv(u.uV, c.v); gl.uniform1f(u.uFlat, f); gl.uniform1f(u.uGlow, .17);
    for (const o of pr) { gl.uniformMatrix4fv(u.uM, false, mat(o)); gl.uniform3fv(u.uCol, COL[o.c]); gl.bindVertexArray(prim[o.m].a); gl.drawElements(gl.TRIANGLES, prim[o.m].n, gl.UNSIGNED_SHORT, 0); }
  };
  gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); all(true);
  gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); all(false);
  ctx.clearRect(0, 0, W, H2); ctx.drawImage(cv, 0, cv.height - h, w, h, 0, 0, W, H2); return true;
}
