// Bộ chấm điểm: nhận 33 điểm khớp mỗi khung hình → đếm rep, bắt lỗi form, chấm điểm.
// Thuần logic, không đụng DOM, nên kiểm thử được bằng node.
const IDX = { sh: 11, el: 13, wr: 15, hip: 23, kn: 25, an: 27 };
const JOINTS = { elbow: ['sh', 'el', 'wr'], shoulder: ['hip', 'sh', 'el'], hip: ['sh', 'hip', 'kn'], knee: ['hip', 'kn', 'an'], kneeMin: ['hip', 'kn', 'an'], kneeFront: ['hip', 'kn', 'an'], abd: ['sh', 'el', 'hip'] };
const DEG = 180 / Math.PI;
const ang = (a, b, c) => { const u = [a.x - b.x, a.y - b.y], v = [c.x - b.x, c.y - b.y], d = Math.hypot(...u) * Math.hypot(...v) || 1; return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / d))) * DEG; };
const vert = (a, b) => Math.atan2(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) * DEG;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

export class Coach {
  constructor(ex) {
    this.ex = ex; this.t = ex.track; this.reps = []; this.partials = 0; this.holdMs = 0; this.goodMs = 0;
    this.armed = false; this.restMs = 0; this.lostMs = 0; this.side = 0; this.cur = null; this.pts = null; this.last = 0; this.faults = {}; this.faultCount = {}; this.p = 0;
  }
  get count() { return this.reps.length; }
  get score() {
    if (this.t.hold) return this.holdMs ? Math.round(100 * this.goodMs / this.holdMs) : 0;
    return this.reps.length ? Math.round(this.reps.reduce((a, r) => a + r.score, 0) / this.reps.length) : 0;
  }
  // lm: mảng {x,y,visibility} chuẩn hóa 0..1; now: ms; ar: rộng/cao của khung hình
  push(lm, now, ar = 1) {
    const dt = this.last ? Math.min(200, now - this.last) : 33; this.last = now;
    const out = { events: [], status: 'ok', p: this.p, count: this.count, faultJoints: [] };
    if (!lm) return this.#lost(dt, out, 'Không thấy người trong khung hình');
    const k = 1 - Math.exp(-dt / 55);
    if (!this.pts || this.lostMs > 400) this.pts = lm.map(q => ({ x: q.x * ar, y: q.y, v: q.visibility ?? 1 }));
    else lm.forEach((q, i) => { const o = this.pts[i]; o.x += (q.x * ar - o.x) * k; o.y += (q.y - o.y) * k; o.v += ((q.visibility ?? 1) - o.v) * .3; });
    const P = this.pts, g = (n, s = this.side) => P[IDX[n] + s];
    const need = new Set([...(JOINTS[this.t.m] || []), 'sh', 'hip']);
    if (this.t.hold || this.t.checks.some(c => c.id === 'body')) need.add('an');
    if (this.t.checks.some(c => ['kneeMinA', 'bodyKnee'].includes(c.id))) need.add('kn');
    const vis = s => Math.min(...[...need].map(n => g(n, s).v));
    if (vis(1 - this.side) > vis(this.side) + .15 && (!this.cur || vis(this.side) < .4)) this.side = 1 - this.side;
    if (vis(this.side) < .4) return this.#lost(dt, out, 'Lùi lại để thấy đủ người');
    this.lostMs = 0;
    const lean = vert(g('sh'), g('hip'));
    const oriOk = this.t.ori === 'flat' ? lean > (this.t.flatMin ?? 50) : this.t.ori === 'up' ? lean < 48 : true;
    if (!oriOk) {
      this.offMs = (this.offMs || 0) + dt; out.status = 'pose';
      out.msg = this.t.ori === 'flat' ? 'Vào tư thế trên sàn, quay ngang camera' : 'Đứng thẳng để bắt đầu';
      if (this.offMs > 700) { this.armed = false; this.restMs = 0; this.cur = null; this.faults = {}; }
      return out;
    }
    this.offMs = 0;
    const faults = this.#check(g, lean, dt); out.faults = faults; out.faultJoints = faults.flatMap(f => f.j);
    if (this.t.hold) return this.#hold(dt, faults, out);
    const v = this.#metric(g), raw = (v - this.t.rest) / (this.t.peak - this.t.rest), p = clamp(raw, 0, 1.15);
    this.p = out.p = clamp(p); out.angle = Math.round(v);
    if (!this.armed) {
      this.restMs = p < .25 ? this.restMs + dt : 0; out.status = 'arming'; out.msg = 'Giữ tư thế bắt đầu';
      if (this.restMs > 500) { this.armed = true; this.restLean = lean; out.events.push({ type: 'ready' }); }
      return out;
    }
    if (!this.cur) {
      if (p < .15) this.restLean = this.restLean + (lean - this.restLean) * .1;
      if (p > .3) this.cur = { t0: now, max: p, tMax: now, fault: 0, dur: 0, ids: {} };
    } else {
      const c = this.cur; c.dur += dt;
      if (p > c.max + .01) { c.max = p; c.tMax = now; }
      for (const f of faults) c.ids[f.id] = f; if (faults.length) c.fault += dt;
      if (p < .2) { this.#finish(c, now, out); this.cur = null; }
    }
    out.count = this.count; return out;
  }
  #lost(dt, out, msg) {
    this.lostMs += dt; out.status = 'lost'; out.msg = msg;
    if (this.lostMs > 1500) { this.armed = false; this.restMs = 0; this.cur = null; }
    return out;
  }
  #metric(g) {
    const m = this.t.m, s = this.side, A = (n, q = s) => { const [a, b, c] = JOINTS[n]; return ang(g(a, q), g(b, q), g(c, q)); };
    if (m === 'abd') return (this.#abd(g, 0) + this.#abd(g, 1)) / 2;
    if (m === 'kneeMin') return g('kn', 1 - s).v > .35 && g('an', 1 - s).v > .35 ? Math.min(A('knee', 0), A('knee', 1)) : A('knee');
    if (m === 'kneeFront') { const o = 1 - s; return A('knee', g('an', o).v > .35 && g('an', o).y > g('an', s).y ? o : s); }
    return A(m);
  }
  #abd(g, s) { const a = g('sh', s), b = g('el', s); return Math.atan2(Math.abs(b.x - a.x), b.y - a.y) * DEG; }
  #check(g, lean, dt) {
    const out = [];
    for (const c of this.t.checks) {
      let bad = false, msg = c.msg, j = ['sh', 'hip'];
      if (c.id === 'body' || c.id === 'bodyKnee') {
        const e = g(c.id === 'body' ? 'an' : 'kn'), a = g('sh'), h = g('hip');
        bad = ang(a, h, e) < 159; const t = (h.x - a.x) / ((e.x - a.x) || 1e-6), below = h.y > a.y + (e.y - a.y) * t;
        msg = below ? c.sag : c.pike; j = ['hip'];
      } else if (c.id === 'lean') bad = lean > c.max;
      else if (c.id === 'leanMin') bad = this.armed && lean < c.min;
      else if (c.id === 'swing') bad = this.armed && Math.abs(lean - this.restLean) > c.max;
      else if (c.id === 'armPin') { bad = ang(g('hip'), g('sh'), g('el')) > c.max; j = ['el']; }
      else if (c.id === 'hipHigh') { bad = ang(g('sh'), g('hip'), g('kn')) > c.max; j = ['hip']; }
      else if (c.id === 'kneeMinA') { bad = ang(g('hip'), g('kn'), g('an')) < c.min; j = ['kn']; }
      else if (c.id === 'abdMax') { bad = Math.max(this.#abd(g, 0), this.#abd(g, 1)) > c.max; j = ['el']; }
      else if (c.id === 'sym') { bad = Math.abs(this.#abd(g, 0) - this.#abd(g, 1)) > c.max; j = ['el']; }
      this.faults[c.id] = bad ? (this.faults[c.id] || 0) + dt : 0;
      if (this.faults[c.id] > 220) out.push({ id: c.id, msg, j: j.map(n => IDX[n] + this.side) });
    }
    return out;
  }
  #hold(dt, faults, out) {
    if (!this.armed) { this.restMs += dt; out.status = 'arming'; out.msg = 'Giữ nguyên tư thế'; if (this.restMs > 800) { this.armed = true; out.events.push({ type: 'ready' }); } return out; }
    this.holdMs += dt; if (!faults.length) this.goodMs += dt;
    for (const f of faults) if (!this.lastFault || this.lastFault !== f.id) { this.faultCount[f.msg] = (this.faultCount[f.msg] || 0) + 1; }
    this.lastFault = faults[0]?.id; out.p = 1; out.good = Math.floor(this.goodMs / 1000); out.count = out.good; return out;
  }
  #finish(c, now, out) {
    if (c.max < .45) return; // nhúc nhích nhẹ, bỏ qua
    if (c.max < .85) { this.partials++; out.events.push({ type: 'partial', msg: 'Chưa hết biên độ, rep này không tính' }); return; }
    const total = (now - c.t0) / 1000, first = (c.tMax - c.t0) / 1000;
    const tempo = this.t.free ? 1 : this.t.slow ? clamp(first / this.t.slow) : clamp((total - .5) / .8);
    const rom = clamp((c.max - .6) / .38), form = clamp(1 - 1.4 * c.fault / Math.max(1, c.dur));
    const rep = { score: Math.round(100 * (.4 * rom + .4 * form + .2 * tempo)), rom, form, tempo };
    let msgs = Object.values(c.ids).map(f => f.msg);
    if (tempo < .6) msgs.push(this.t.slow ? 'Hạ chậm hơn nữa' : 'Chậm lại, kiểm soát chuyển động');
    msgs = [...new Set(msgs)]; for (const m of msgs) this.faultCount[m] = (this.faultCount[m] || 0) + 1;
    this.reps.push(rep); out.events.push({ type: 'rep', n: this.count, score: rep.score, msg: msgs[0] });
  }
}
