import { dayIdOf, DAYS, addDays, monday, iso, WEEKS } from './program.js';
export const today = () => iso(new Date());
export const freqAt = (st, date) => { let f = st.freqLog[0].freq; for (const x of st.freqLog) if (x.from <= date) f = x.freq; return f; };
export const dayOf = (st, date) => dayIdOf(date, freqAt(st, date));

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

const BOSS = ['Thần Lười', 'Quỷ Giường Ấm', 'Chúa Tể Trà Sữa', 'Ma Lướt Điện Thoại', 'Trùm Để Mai Tính', 'Yêu Tinh Nệm Êm'];
export function boss(st, now = today()) {
  const m = monday(now), i = Math.floor(Date.parse(m) / 6048e5), freq = freqAt(st, now);
  const hp = freq * 170, dmg = st.log.filter(l => monday(l.date) === m).reduce((a, l) => a + l.xp, 0);
  return { name: BOSS[i % BOSS.length], look: i % BOSS.length, hp, left: Math.max(0, hp - dmg), week: m };
}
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
  { id: 'boss', n: 'Hạ boss', t: 'Hạ boss một tuần', f: s => [...new Set(s.log.map(l => monday(l.date)))].some(m => boss(s, m).left === 0) },
];
export { WEEKS };
