import test from 'node:test'; import assert from 'node:assert/strict';
import { EX, isAt } from '../js/exercises.js'; import { Coach } from '../js/coach.js'; import { solve, toLandmarks, phase } from '../js/rig.js';
import { buildSession, WEEKS, DAYS, progress, addDays } from '../js/program.js'; import { streak, boss } from '../js/game.js'; import { BOSSES, bossAt, bossState } from '../js/bosses.js';
const run = (ex, { reps = 5, bad = false, noise = 0, speed = 1, scale = 1, ar = 9 / 16 } = {}) => {
  const c = new Coach(ex), T = ex.tempo.reduce((a, b) => a + b); let ph = 0, t = 1000, seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5;
  const feed = (p, s) => { const lm = toLandmarks(solve(ex.pose(p * scale, s, bad)), 720 * ar, 720, 220); lm.forEach(q => { q.x += rnd() * noise / ar; q.y += rnd() * noise; }); c.push(lm, t, ar); t += 33; };
  for (let i = 0; i < 40; i++) feed(0, 0);
  for (; ph < reps * T; ph += .033 * speed) { const f = phase(ph, ex.tempo); feed(f.p, ex.both ? f.n % 2 : 0); }
  for (let i = 0; i < 20; i++) feed(0, 0);
  return c;
};
for (const ex of Object.values(EX).filter(e => e.track && !e.track.hold)) {
  test(`${ex.id}: đếm đúng 5 rep, form chuẩn điểm cao`, () => { const c = run(ex, { noise: .008 }); assert.equal(c.count, 5, `đếm ${c.count}, partial ${c.partials}`); assert.ok(c.score >= 85, `điểm ${c.score} ${JSON.stringify(c.faultCount)}`); });
  test(`${ex.id}: nửa biên độ không được tính`, () => { const prog = s => { const k = new Coach(ex); let o; for (let i = 0; i < 40; i++) { k.push(toLandmarks(solve(ex.pose(0, 0))), i * 33, 1); } for (let i = 40; i < 80; i++) o = k.push(toLandmarks(solve(ex.pose(s, 0))), i * 33, 1); return o.p; };
    let s = 1; while (prog(s) > .75) s -= .02; const c = run(ex, { scale: s }); assert.equal(c.count, 0); assert.ok(c.partials >= 4, `partial ${c.partials}`); });
}
for (const id of ['pushup', 'knee_pushup', 'incline_pushup', 'decline_pushup', 'squat', 'goblet_squat', 'db_row', 'db_curl', 'reverse_lunge', 'db_press'])
  test(`${id}: bắt được lỗi form`, () => { const c = run(EX[id], { bad: true }); assert.ok(Object.keys(c.faultCount).length || c.partials, `không bắt lỗi, điểm ${c.score}`); assert.ok(c.score < 85, `điểm ${c.score}`); });
test('plank: chỉ cộng giờ khi form đúng', () => { assert.ok(run(EX.plank).goodMs > 20000); assert.ok(run(EX.plank, { bad: true }).goodMs < 1500); });
test('đứng yên hoặc đi lại không bị đếm là hít đất', () => { const c = new Coach(EX.pushup); for (let i = 0; i < 300; i++) c.push(toLandmarks(solve(EX.squat.pose(Math.abs(Math.sin(i / 20)) * .3, 0))), i * 33, 1); assert.equal(c.count, 0); });
const T2 = Object.fromEntries(['push','press','chest2','tri','row','pull','squat','lunge','hinge','coreA','coreB'].flatMap(k => [k, 'park.' + k]).map(k => [k, 0]));
test('mọi lịch × nơi tập × dụng cụ đều có bài hợp lệ, không trùng, đúng nơi', () => {
  const eqs = [[], ['db'], ['db', 'bench'], ['bar'], ['bar', 'bench'], ['bar', 'lowbar', 'pbars', 'bench']];
  for (const loc of ['home', 'park']) for (const w of Object.values(WEEKS)) for (const d of new Set(w)) for (const eq of eqs) for (const tier of [0, 1, 2]) for (const quick of [false, true]) {
    const st = { loc, eq: { [loc]: eq }, tier: Object.fromEntries(Object.keys(T2).map(k => [k, tier])), target: {}, kg: {}, level: 1 };
    const it = buildSession(d, st, { quick }), ids = it.map(x => x.ex); assert.equal(new Set(ids).size, ids.length); assert.ok(it.length >= (DAYS[d].rest ? 2 : quick ? 3 : 6), `${loc} ${d} ${eq} ${ids}`);
    for (const x of ids) { assert.ok(isAt(EX[x], loc), `${x} không thuộc ${loc}`); assert.ok(EX[x].need.every(n => eq.includes(n)), `${d} ${x} thiếu dụng cụ ${eq}`); }
  }
});
test('công viên: không có bài nào nằm, quỳ hay chống tay xuống đất', () => {
  for (const e of Object.values(EX).filter(x => isAt(x, 'park'))) for (const p of [0, .5, 1]) {
    const J = solve(e.pose(p, 0)); const low = q => q[1];
    for (const [n, y] of Object.entries({ hip: low(J.hip), vai: J.view === 'front' ? 1 : low(J.sh), goi: low(J.near.kn), goi2: low(J.far.kn), tay: low(J.near.wr) })) assert.ok(y > (n === 'hip' ? .28 : n.startsWith('goi') ? .06 : .17), `${e.id} p=${p}: ${n} cao ${y.toFixed(2)}`);
  }
});
test('mỗi nhóm cơ chính được tập ít nhất 2 buổi/tuần', () => {
  for (const [f, w] of Object.entries(WEEKS)) { const n = {}; for (const d of w) { if (DAYS[d].rest) continue; const m = new Set(buildSession(d, { loc: 'home', eq: { home: ['db', 'bench'] }, tier: { hinge: 1 }, target: {}, kg: {}, level: 1 }).filter(x => !x.warm).flatMap(x => [...EX[x.ex].mus, ...(EX[x.ex].sec || [])])); for (const k of m) n[k] = (n[k] || 0) + 1; }
    for (const k of ['chest', 'back', 'shoulder', 'biceps', 'triceps', 'core', 'glute', 'quad', 'ham']) assert.ok(n[k] >= 2, `lịch ${f}: ${k} ${n[k]}`); }
});
test('chuỗi: ngày nghỉ không đứt, lỡ buổi thì đứt, khiên đỡ được', () => {
  const start = '2026-01-05', st = { start, freqLog: [{ from: start, freq: 4 }], log: [] }, add = n => st.log.push({ date: addDays(start, n) });
  [0, 1, 3, 5].forEach(add); assert.equal(streak(st, addDays(start, 6)).n, 4); assert.equal(streak(st, addDays(start, 8)).n, 0);
  [7, 8, 10].forEach(add); assert.equal(streak(st, addDays(start, 10)).shields, 1); const s = streak(st, addDays(start, 14)); assert.equal(s.n, 7); assert.equal(s.shields, 0);
});
test('tăng tải: rep → tạ → bậc', () => { const st = { loc: 'home', eq: { home: ['db', 'bench'] }, tier: {}, target: {}, kg: {} }; const s = (ex, slot, reps) => [{ ex, slot, reps }];
  progress(st, s('db_curl', 'curl', 8), 'ok'); assert.equal(st.target.db_curl, 9); st.target.db_curl = 15; progress(st, s('db_curl', 'curl', 15), 'ok'); assert.equal(st.kg.db_curl, 9);
  st.target.pushup = 15; st.tier.push = 1; progress(st, s('pushup', 'push', 15), 'ok'); assert.equal(st.tier.push, 2); progress(st, s('squat', 'squat', 5), 'easy'); assert.equal(st.target.squat, undefined); });

test('boss: con sau to hơn và nhiều máu hơn con trước, kể cả sau khi hết chuỗi', () => {
  for (let i = 1; i < BOSSES.length + 5; i++) { assert.ok(bossAt(i).hp > bossAt(i - 1).hp, `máu con ${i + 1}`); assert.ok(i >= BOSSES.length || BOSSES[i].size > BOSSES[i - 1].size, `cỡ con ${i + 1}`); }
});
test('boss: sát thương cộng dồn qua tuần, phần dư sang con kế, không vượt máu', () => {
  assert.deepEqual([bossState(0).i, bossState(0).left], [0, 150]); assert.deepEqual([bossState(149).i, bossState(149).left], [0, 1]);
  assert.deepEqual([bossState(150).i, bossState(150).left], [1, 300]); assert.deepEqual([bossState(500).i, bossState(500).left], [2, 450]);
  const all = BOSSES.reduce((a, b) => a + b.hp, 0); assert.equal(bossState(all).beaten, 12); assert.equal(bossState(all).hp, 7500);
  const st = { log: [{ date: '2026-01-05', xp: 100 }, { date: '2026-03-09', xp: 100 }] }; assert.deepEqual([boss(st).i, boss(st).left], [1, 250]);
});
