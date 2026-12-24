import { EX } from './exercises.js';
// Mỗi ô (slot) là một kiểu chuyển động, có các bậc dễ → khó.
// Mỗi bậc liệt kê bài theo thứ tự ưu tiên; app chọn bài đầu tiên mà dụng cụ hiện có cho phép.
// Ở nhà và công viên là hai bộ bài riêng. Bài công viên chỉ có bàn chân chạm đất: đứng, treo xà hoặc tì ghế.
const HOME = {
  push: [['knee_pushup'], ['pushup'], ['decline_pushup', 'pushup']],
  press: [['db_press', 'pike_pushup'], ['pike_pushup']],
  chest2: [['db_floor_press', 'chair_dip', 'knee_pushup'], ['chair_dip', 'db_floor_press', 'pushup']],
  tri: [['db_triceps', 'chair_dip', 'knee_pushup'], ['chair_dip', 'db_triceps', 'pushup']],
  delt: [['lateral_raise', 'prone_y']],
  row: [['db_row', 'superman']],
  pull: [['db_pullover', 'prone_y']],
  curl: [['db_curl', 'superman']],
  rear: [['prone_y']],
  squat: [['squat'], ['goblet_squat', 'bulgarian', 'reverse_lunge'], ['bulgarian', 'goblet_squat', 'reverse_lunge']],
  lunge: [['reverse_lunge'], ['bulgarian', 'reverse_lunge']],
  hinge: [['glute_bridge'], ['db_rdl', 'glute_bridge']],
  calf: [['calf_raise']],
  coreA: [['plank'], ['mountain_climber']],
  coreB: [['dead_bug'], ['leg_raise']],
};
const PARK = {
  push: [['incline_pushup', 'wall_pushup'], ['bar_dip', 'incline_pushup', 'wall_pushup']],
  press: [['bench_pike', 'wall_pushup']],
  chest2: [['chair_dip', 'incline_pushup', 'wall_pushup'], ['incline_pushup', 'wall_pushup']],
  tri: [['chair_dip', 'wall_pushup']],
  row: [['aussie_row', 'dead_hang']],
  pull: [['neg_pullup', 'aussie_row'], ['pullup', 'aussie_row']],
  curl: [['chinup', 'aussie_row']],
  rear: [['dead_hang']],
  squat: [['squat'], ['step_up', 'squat'], ['bulgarian', 'reverse_lunge']],
  lunge: [['reverse_lunge'], ['bulgarian', 'reverse_lunge']],
  hinge: [['sl_rdl']],
  calf: [['calf_raise']],
  coreA: [['knee_drive']],
  coreB: [['knee_raise', 'knee_drive']],
};
export const SLOTS = { home: HOME, park: PARK };
const FILL = { home: ['superman', 'dead_bug', 'squat'], park: ['knee_drive', 'sl_rdl', 'squat', 'reverse_lunge', 'calf_raise', 'wall_pushup'] };
export const tierKey = (loc, slot) => loc === 'park' ? 'park.' + slot : slot;
export const DAYS = {
  push: { name: 'Ngày đẩy', focus: 'Ngực, vai, tay sau', mus: ['chest', 'shoulder', 'triceps'], slots: ['push', 'press', 'chest2', 'delt', 'tri', 'coreA'] },
  pull: { name: 'Ngày kéo', focus: 'Lưng, tay trước, vai sau', mus: ['back', 'biceps', 'shoulder'], slots: ['pull', 'row', 'curl', 'rear', 'coreB'] },
  legs: { name: 'Ngày chân', focus: 'Đùi, mông, bắp chân', mus: ['quad', 'glute', 'ham', 'calf'], slots: ['squat', 'hinge', 'lunge', 'calf', 'coreB'] },
  upper: { name: 'Thân trên', focus: 'Ngực, lưng, vai, tay', mus: ['chest', 'back', 'shoulder', 'biceps', 'triceps'], slots: ['push', 'row', 'press', 'pull', 'tri', 'curl'] },
  full: { name: 'Toàn thân', focus: 'Chân, lưng, ngực, bụng', mus: ['quad', 'glute', 'back', 'chest', 'core'], slots: ['squat', 'push', 'row', 'hinge', 'press', 'coreA'] },
  mob: { name: 'Hồi phục', focus: 'Giãn hông, lưng, vai', mus: [], rest: true, fixed: { home: ['cat_cow', 'hip_flexor', 'deep_squat', 'cobra', 'child_pose'], park: ['reach', 'lunge_stretch', 'deep_squat', 'fwd_fold'] } },
  rest: { name: 'Nghỉ', focus: 'Cơ lớn lên lúc nghỉ', mus: [], rest: true, fixed: { home: ['cat_cow', 'child_pose'], park: ['reach', 'fwd_fold'] } },
};
// Thứ 2 → Chủ nhật
export const WEEKS = {
  3: ['upper', 'rest', 'legs', 'mob', 'full', 'rest', 'rest'],
  4: ['push', 'legs', 'mob', 'pull', 'rest', 'full', 'rest'],
  5: ['push', 'pull', 'mob', 'legs', 'upper', 'full', 'rest'],
};
export const DOW = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
const WARM = { home: { legs: ['jumping_jack', 'deep_squat'], default: ['jumping_jack', 'cat_cow'] }, park: { legs: ['jumping_jack', 'lunge_stretch'], default: ['jumping_jack', 'reach'] } };

export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const dow = s => (parse(s).getDay() + 6) % 7;
export const monday = s => addDays(s, -dow(s));
export const dayIdOf = (date, freq) => WEEKS[freq][dow(date)];
// Tuần thứ mấy kể từ lúc bắt đầu; tuần 4, 8, 12… là tuần nhẹ
export const weekNo = (start, date) => Math.max(1, Math.round((parse(monday(date)) - parse(monday(start))) / 6048e5) + 1);
export const isDeload = w => w % 4 === 0;

export function pick(slot, tier, eq, loc = 'home', used) {
  const S = SLOTS[loc][slot]; if (!S) return null; const ok = id => EX[id].need.every(n => eq.includes(n)) && !used?.has(id);
  for (let t = Math.min(tier, S.length - 1); t >= 0; t--) { const id = S[t].find(ok); if (id) return id; }
  return null;
}
export function buildSession(dayId, st, { quick = false, week = 1 } = {}) {
  const loc = st.loc, eq = st.eq[loc], day = DAYS[dayId], mk = (id, slot, sets, warm) => {
    const e = EX[id], lo = warm ? (e.unit === 'sec' ? 30 : 20) : st.target[id] ?? e.r[0];
    return { ex: id, slot, sets, target: lo, kg: e.db ? st.kg[id] ?? e.kg : 0, warm };
  };
  if (day.fixed) return (quick ? day.fixed[loc].slice(0, 3) : day.fixed[loc]).map(id => mk(id, null, 1, true));
  const used = new Set(), items = [], base = isDeload(week) ? 2 : st.level >= 2 ? 4 : 3;
  if (!quick) for (const id of WARM[loc][dayId] || WARM[loc].default) items.push(mk(id, null, 1, true));
  for (const slot of day.slots) {
    if (quick && used.size >= 3) break;
    const id = pick(slot, st.tier[tierKey(loc, slot)] ?? 0, eq, loc, used); if (!id) continue;
    items.push(mk(id, slot, quick ? 1 : used.size < 2 ? base : Math.min(3, base))); used.add(id);
  }
  // Thiếu dụng cụ thì bù bằng bài không cần gì, để buổi nào cũng có ít nhất 4 bài chính
  for (const id of FILL[loc]) if (used.size < (quick ? 3 : 4) && !used.has(id)) { used.add(id); items.push(mk(id, 'fill', quick ? 1 : Math.min(3, base))); }
  return items;
}
export const estMin = items => Math.round(items.reduce((a, it) => { const e = EX[it.ex], w = e.unit === 'sec' ? it.target : it.target * e.tempo.reduce((x, y) => x + y); return a + it.sets * (w * (e.perSide && !it.warm ? 2 : 1) + (it.warm ? 12 : 72)); }, 0) / 60);

// Tăng tải: đủ rep mọi hiệp → tăng rep → tăng tạ → lên bậc khó hơn.
export function progress(st, sets, feel) {
  const step = { easy: 2, ok: 1, hard: 0 }[feel], notes = [];
  const by = {}; for (const s of sets) if (s.slot) (by[s.ex] ||= []).push(s);
  for (const [id, ss] of Object.entries(by)) {
    const e = EX[id], [lo, hi] = e.r, tgt = st.target[id] ?? lo, slot = ss[0].slot;
    const scored = ss.filter(s => s.score != null), form = scored.length ? scored.reduce((a, s) => a + s.score, 0) / scored.length : 100;
    if (!step || !ss.every(s => s.reps >= tgt)) continue;
    if (form < 65) { notes.push(`${e.name}: giữ nguyên mức, chỉnh form trước (${Math.round(form)} điểm)`); continue; }
    const inc = step * (e.unit === 'sec' ? 5 : 1);
    if (tgt < hi) { st.target[id] = Math.min(hi, tgt + inc); notes.push(`${e.name}: lần sau ${st.target[id]} ${e.unit === 'sec' ? 'giây' : 'rep'}`); continue; }
    const kg = e.db ? st.kg[id] ?? e.kg : 12;
    if (kg < 12) { st.kg[id] = Math.min(12, kg + 1); st.target[id] = lo; notes.push(`${e.name}: lên ${st.kg[id]} kg`); continue; }
    const key = tierKey(st.loc, slot), t = st.tier[key] ?? 0, next = pick(slot, t + 1, st.eq[st.loc], st.loc);
    if (next && t + 1 < SLOTS[st.loc][slot].length && next !== id) { st.tier[key] = t + 1; notes.push(`Lên bậc: ${e.name} → ${EX[next].name}`); }
  }
  return notes;
}
