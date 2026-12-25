import { bossAt } from './bosses.js';
import { dayIdOf, DAYS, addDays, iso, WEEKS, monday, dow } from './program.js';
export const today = () => iso(new Date());
export const freqAt = (st, date) => { let f = st.freqLog[0].freq; for (const x of st.freqLog) if (x.from <= date) f = x.freq; return f; };
export const baseDay = (st, date) => dayIdOf(date, freqAt(st, date));
export const dayOf = (st, date) => st.plan?.[date] ?? baseDay(st, date); // plan = ngày đã dời
const isTrain = id => !DAYS[id].rest;

/* ---------- Dời lịch, tập bù ---------- */
export const MOVES = 2; // số lần dời mỗi tuần
export const movesLeft = (st, now = today()) => MOVES - (st.moves || []).filter(m => monday(m.from) === monday(now)).length;
// Những ngày nghỉ có thể nhận buổi tập: từ hôm nay tới 6 ngày sau ngày bận
export function slotsFor(st, from = today(), now = from) {
  const done = new Set(st.log.map(l => l.date)), o = [];
  for (let d = now; d <= addDays(from, 6); d = addDays(d, 1)) if (!isTrain(dayOf(st, d)) && !done.has(d)) o.push({ date: d, next: monday(d) !== monday(from) });
  return o;
}
export function moveDay(st, to, from = today(), now = from) {
  const id = dayOf(st, from), prev = dayOf(st, to), done = d => st.log.some(l => l.date === d);
  if (from < now || to < now || !isTrain(id) || isTrain(prev) || movesLeft(st, from) < 1 || done(from) || done(to)) return false;
  st.plan = { ...st.plan, [from]: prev, [to]: id }; const mk = st.makeup?.[from]; if (mk) { delete st.makeup[from]; st.makeup[to] = mk; }
  (st.moves ||= []).push({ from, to, id, prev, mk }); return true;
}
export const movedFrom = (st, d) => (st.moves || []).find(m => m.from === d && dayOf(st, m.to) === m.id && !isTrain(dayOf(st, d)));
export function undoMove(st, from = today(), now = from) {
  const m = movedFrom(st, from); if (!m || from < now || st.log.some(l => l.date === from || l.date === m.to)) return false;
  st.plan[from] = m.id; st.plan[m.to] = m.prev; if (m.mk) { delete st.makeup[m.to]; st.makeup[from] = m.mk; } st.moves.splice(st.moves.indexOf(m), 1); return true;
}
// Xếp buổi bù cho ngày đã bỏ vào một ngày nghỉ
export function planMakeup(st, miss, on) { if (isTrain(dayOf(st, on))) return false; st.plan = { ...st.plan, [on]: dayOf(st, miss) }; st.makeup = { ...st.makeup, [on]: miss }; return true; }

// Chuỗi: đếm ngày có tập. Ngày nghỉ theo lịch không làm đứt. Cứ 7 ngày tập được 1 khiên (tối đa 2), khiên tự đỡ 1 ngày lỡ.
export function streak(st, now = today()) {
  const done = new Set(st.log.map(l => l.date)); let n = 0, best = 0, shields = 0; const saved = [];
  for (let d = st.start; d <= now; d = addDays(d, 1)) {
    if (done.has(d)) { n++; if (n % 7 === 0) shields = Math.min(2, shields + 1); best = Math.max(best, n); }
    else if (d < now && !DAYS[dayOf(st, d)].rest) { if (n > 0 && shields > 0) { shields--; saved.push(d); } else n = 0; }
  }
  return { n, best, shields, saved, done: done.has(now) };
}
export const xpFor = lv => 75 * lv * (lv - 1); // tổng XP để đạt cấp lv
export const levelOf = xp => { let l = 1; while (xpFor(l + 1) <= xp) l++; return l; };
export const RANKS = [[1, 'Lính mới'], [3, 'Quen sân'], [6, 'Dân công viên'], [10, 'Thợ xà'], [15, 'Trụ cột sân tập'], [21, 'Đại ca xà kép'], [30, 'Huyền thoại ghế đá']];
export const rankOf = l => RANKS.filter(r => r[0] <= l).at(-1)[1];

export const setXp = s => 10 + (s.score != null ? Math.round(s.score / 10) : 0);
export const sessionXp = (sets, quick, mob, half) => sets.filter(s => !s.warm).reduce((a, s) => a + setXp(s), 0) + (half ? 10 : mob ? 30 : quick ? 20 : 50);

/* ---------- Thưởng và phạt ----------
   Một buổi tập được khoảng 150–300 XP; bỏ một buổi mất 40 XP và boss hồi 80 máu, tức một buổi gỡ được vài lần bỏ.
   Khiên đỡ thay một lần. Tối đa 2 lần phạt mỗi tuần, cấp không bao giờ tụt, boss đã hạ không sống lại. Tập bù thì xóa án. */
export const RULE = { heal: 80, xp: 40, week: 100, step: .1, max: .5, revenge: .5, perWeek: 2 };
export const multOf = combo => 1 + Math.min(RULE.max, combo * RULE.step);
export function ledger(st, now = today()) {
  const rules = st.rules || st.start, saved = new Set(streak(st, now).saved), by = {}; for (const l of st.log) (by[l.date] ||= []).push(l);
  let xp = 0, i = 0, left = bossAt(0).hp, combo = 0, wk = null, last = null; const misses = [], weeks = [];
  const hit = n => { while (n >= left) { n -= left; left = bossAt(++i).hp; } left -= n; };
  for (let d = st.start; d <= now; d = addDays(d, 1)) {
    if (!wk || dow(d) === 0) { const m = monday(d); wk = { m, goal: 0, done: 0, fined: 0, hit: false }; for (let k = 0; k < 7; k++) { const x = addDays(m, k); if (x >= st.start && isTrain(baseDay(st, x))) wk.goal++; } weeks.push(wk); }
    const ls = by[d] || []; if (ls.length) last = d;
    for (const l of ls) { xp += l.xp; hit(l.xp); } xp += 20 * (st.quest?.[d] || []).length;
    if (ls.some(l => isTrain(l.day) && !l.half)) {
      wk.done++; const mk = misses.find(m => m.date === st.makeup?.[d] && !m.paid); if (mk) { mk.paid = d; xp += mk.xp; hit(mk.heal); }
      if (!wk.hit && wk.goal && wk.done >= wk.goal && addDays(wk.m, 6) >= rules) { wk.hit = true; combo++; xp += RULE.week; hit(RULE.week); }
    }
    if (d < now && d >= rules && !ls.length && isTrain(dayOf(st, d)) && !saved.has(d)) {
      const m = { date: d, id: dayOf(st, d), heal: 0, xp: 0, paid: null }; if (wk.fined < RULE.perWeek) { wk.fined++; m.heal = Math.min(RULE.heal, bossAt(i).hp - left); left += m.heal; m.xp = Math.min(RULE.xp, xp - xpFor(levelOf(xp))); xp -= m.xp; } misses.push(m);
    }
    if (dow(d) === 6 && d < now && !wk.hit && wk.goal && wk.m >= rules) combo = Math.max(0, combo - 1);
  }
  const b = bossAt(i), open = misses.filter(m => !m.paid && m.date >= addDays(now, -7)), planned = new Set(Object.entries(st.makeup || {}).filter(([d]) => d >= now).map(([, m]) => m));
  const recent = misses.at(-1), revenge = !!recent && !recent.paid && (!last || last < recent.date) && recent.date >= addDays(now, -2);
  return { xp, boss: { ...b, left, beaten: i }, misses, open: open.filter(m => !planned.has(m.date)), booked: open.filter(m => planned.has(m.date)), weeks, week: wk, lastWeek: weeks.at(-2), combo, mult: multOf(combo), revenge, idle: last ? Math.round((Date.parse(now) - Date.parse(last)) / 864e5) : null };
}
export const boss = (st, now) => ledger(st, now).boss;
const Q = [
  { id: 'cam', t: 'Bật camera chấm ít nhất 3 hiệp', f: l => l.some(x => x.sets.filter(s => s.score != null).length >= 3) },
  { id: 'form', t: 'Có một hiệp đạt 85 điểm form', f: l => l.some(x => x.sets.some(s => s.score >= 85)) },
  { id: 'early', t: 'Bắt đầu tập trước 19 giờ', f: l => l.some(x => x.hour < 19) },
  { id: 'reps', t: 'Tích đủ 100 rep trong ngày', f: l => l.reduce((a, x) => a + x.sets.reduce((b, s) => b + (s.unit === 'rep' ? s.reps : 0), 0), 0) >= 100 },
  { id: 'sets', t: 'Hoàn thành 12 hiệp', f: l => l.reduce((a, x) => a + x.sets.filter(s => !s.warm).length, 0) >= 12 },
];
export function quests(st, date = today()) {
  const l = st.log.filter(x => x.date === date), n = Math.floor(Date.parse(date) / 864e5);
  if (DAYS[dayOf(st, date)].rest) return [{ id: 'mob', t: 'Giãn cơ vài phút giữ chuỗi', done: l.length > 0 }];
  return [{ id: 'main', t: 'Tập xong buổi hôm nay', done: l.some(x => !x.half) }, Q[n % Q.length], Q[(n + 2) % Q.length]].map(q => ({ id: q.id, t: q.t, done: q.done ?? q.f(l) }));
}
const total = (st, f) => st.log.reduce((a, l) => a + l.sets.reduce((b, s) => b + (f(s) ? s.reps : 0), 0), 0);
export const BADGES = [
  { id: 'first', n: 'Bước đầu', t: 'Xong buổi đầu tiên', f: s => s.log.length >= 1 },
  { id: 's7', n: '7 ngày tập', t: 'Chuỗi 7', f: s => streak(s).best >= 7 },
  { id: 's21', n: 'Thành nếp', t: 'Chuỗi 21', f: s => streak(s).best >= 21 },
  { id: 's66', n: 'Thói quen thép', t: 'Chuỗi 66', f: s => streak(s).best >= 66 },
  { id: 'p500', n: '500 hít đất', t: 'Tổng 500 rep hít đất', f: s => total(s, x => x.ex.includes('pushup')) >= 500 },
  { id: 'l500', n: '500 squat', t: 'Tổng 500 rep squat', f: s => total(s, x => x.ex.includes('squat') && x.unit === 'rep') >= 500 },
  { id: 'form90', n: 'Form chuẩn', t: 'Một buổi từ 90 điểm', f: s => s.log.some(l => l.score >= 90) },
  { id: 'park', n: 'Ra sân', t: '5 buổi ở công viên', f: s => s.log.filter(l => l.loc === 'park').length >= 5 },
  { id: 'pull', n: 'Qua xà', t: 'Hít xà đơn rep đầu tiên', f: s => total(s, x => x.ex === 'pullup') >= 1 },
  { id: 'week1', n: 'Trọn tuần', t: 'Đủ mục tiêu một tuần', f: s => ledger(s).weeks.some(w => w.hit) },
  { id: 'debt', n: 'Trả nợ', t: 'Tập bù một buổi đã bỏ', f: s => ledger(s).misses.some(m => m.paid) },
  { id: 'boss', n: 'Mở hàng', t: 'Hạ boss đầu tiên', f: s => boss(s).beaten >= 1 },
  { id: 'boss6', n: 'Thợ săn', t: 'Hạ 6 boss', f: s => boss(s).beaten >= 6 },
  { id: 'boss12', n: 'Diệt Thần Lười', t: 'Hạ đủ 12 boss', f: s => boss(s).beaten >= 12 },
];
export { WEEKS };
