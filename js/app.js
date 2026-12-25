import { EX, MUS, EQ, WHERE, isAt } from './exercises.js';
import { draw, boundsOf, phase, resetPalette } from './rig.js';
import { DAYS, WEEKS, DOW, SLOTS, tierKey, buildSession, estMin, progress, addDays, monday, dow, weekNo, isDeload, parse } from './program.js';
import { load3d, loaded, draw3d, yawOf } from './body3d.js';
import { today, dayOf, freqAt, streak, baseDay, xpFor, levelOf, rankOf, sessionXp, ledger, RULE, MOVES, multOf, movesLeft, slotsFor, moveDay, movedFrom, undoMove, planMakeup, quests, BADGES } from './game.js';
import { BOSSES, bossAt, bossSvg, TAUNT, QUIT } from './bosses.js';
import { load, save, reset, restore } from './store.js';
import { Tracker, landmarker, MODEL_FILES, say, beep } from './camera.js';

const $ = (s, r = document) => r.querySelector(s), st = () => load();
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const view = $('#view'), layer = $('#layer'), tabs = $('#tabs');
let tab = 'today', filter = 'all', where = null, planOpen = null, S = null, sheet = null;
const persist = () => { if (!save()) toast('Máy không cho lưu dữ liệu. Kiểm tra chế độ ẩn danh hoặc bộ nhớ.'); };
const uName = (u, n) => `${n} ${u === 'sec' ? 'giây' : 'rep'}`;
let toastT; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); }

/* ---------- Hoạt hình ---------- */
const bcache = {}, calm = matchMedia('(prefers-reduced-motion: reduce)');
const fig = (id, cls = '', o = {}) => `<canvas class="fig ${cls}" data-ex="${id}" ${o.live ? 'data-live' : ''} ${o.bad ? 'data-bad' : ''} ${o.demo ? 'data-demo' : ''} role="img" aria-label="Hoạt hình bài ${EX[id].name}"></canvas>`;
function paint(cv, t) {
  const ex = EX[cv.dataset.ex], w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
  const r = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
  const ctx = cv.getContext('2d'); ctx.setTransform(r, 0, 0, r, 0, 0);
  const live = 'live' in cv.dataset && (!calm.matches || 'demo' in cv.dataset);
  const f = live ? phase(t, ex.tempo) : { p: ex.unit === 'sec' ? .6 : .8, n: 0 };
  const bad = 'bad' in cv.dataset, sd = ex.both ? f.n % 2 : 0;
  if (loaded()) draw3d(ctx, w, h, ex, f.p, sd, { bad, dpr: r, yaw: yawOf(ex) + (cv._yaw || 0) });
  else if (flat2d) draw(ctx, w, h, ex, f.p, sd, { bad, bounds: bcache[ex.id] ||= boundsOf(ex) });
}
let flat2d = false; // máy không có WebGL2 thì dùng hình 2D
load3d().catch(e => { console.warn(e); flat2d = true; }).then(() => paintStill());
const paintStill = () => document.querySelectorAll('canvas.fig:not([data-live])').forEach(c => paint(c, 0));
(function loop(t) { document.querySelectorAll('canvas.fig[data-live]').forEach(c => paint(c, t / 1000)); requestAnimationFrame(loop); })(0);
addEventListener('resize', paintStill);
// Kéo ngang để xoay người mẫu
let drag; document.addEventListener('pointerdown', e => { const c = e.target.closest('canvas[data-demo]'); if (c) { drag = { c, x: e.clientX, y0: c._yaw || 0 }; c.setPointerCapture?.(e.pointerId); } });
document.addEventListener('pointermove', e => { if (drag) drag.c._yaw = drag.y0 - (e.clientX - drag.x) * .6; });
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => { drag = null; });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { resetPalette(); paintStill(); });

/* ---------- Khung chung ---------- */
const I = {
  today: '<path d="M3 11.5 12 4l9 7.5M6 10v10h12V10"/>', plan: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>',
  lib: '<path d="M2 12h3M19 12h3M5 7v10M8 5v14M16 5v14M19 7v10M8 12h8"/>', me: '<path d="M4 20V11M10 20V4M16 20v-7M21 20H3"/>',
  flame: '<path d="M12 3c1 4 5 5.5 5 10.5a5 5 0 0 1-10 0C7 11 8.5 10 9 8c1.5 1 2 2 2.2 3C12.5 9 12.800 6 12 3z"/>', shield: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>',
  next: '<path d="M4 12h15M13 6l6 6-6 6"/>', x: '<path d="M5 5l14 14M19 5 5 19"/>', check: '<path d="M4 12.5 10 18 20 6"/>', cam: '<path d="M3 7h12v10H3zM15 11l6-3v8l-6-3"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', flip: '<path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2M20 4v4h-4M4 20v-4h4"/>',
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const TABS = [['today', 'Hôm nay'], ['plan', 'Giáo án'], ['lib', 'Bài tập'], ['me', 'Tiến bộ']];
function render(keep) {
  const s = st(), y = scrollY;
  if (!s.ready) { tabs.innerHTML = ''; view.innerHTML = onboard(); return; }
  tabs.innerHTML = TABS.map(([k, n]) => `<button data-act="tab" data-v="${k}" ${tab === k ? 'aria-current="page"' : ''}>${ic(k)}<span>${n}</span></button>`).join('');
  view.innerHTML = { today: vToday, plan: vPlan, lib: vLib, me: vMe }[tab]();
  paintStill(); scrollTo(0, keep ? y : 0);
}
const seg = (act, cur, opts) => `<div class="seg" role="group">${opts.map(([v, n]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${n}</button>`).join('')}</div>`;

/* ---------- Bắt đầu ---------- */
let ob = { level: 0, freq: 4, time: '18:00', anchor: '' };
const onboard = () => `<div class="ob">
  <div class="ob-top">${fig('pullup', 'ob-fig', { live: 1 })}<h1>Lên Xà</h1><p>Tự tập calisthenics ở nhà và công viên.</p></div>
  <section><h2>Hít đất liền một mạch được mấy cái?</h2>${seg('ob-level', ob.level, [[0, 'Dưới 5'], [1, '5–15'], [2, 'Trên 15']])}</section>
  <section><h2>Mỗi tuần tập mấy buổi?</h2>${seg('ob-freq', ob.freq, [[3, '3 buổi'], [4, '4 buổi'], [5, '5 buổi']])}<p class="mut">Chọn số buổi chắc chắn làm được. Đổi lại lúc nào cũng được.</p></section>
  <section><h2>Gắn buổi tập vào việc nào có sẵn?</h2>
    <label>Ngay sau khi<input id="ob-anchor" maxlength="60" placeholder="tắm nước ấm, tan làm về nhà…" value="${esc(ob.anchor)}"></label>
    <label>Thường vào lúc<input id="ob-time" type="time" value="${ob.time}"></label></section>
  <p class="mut">Đang có chấn thương hoặc bệnh tim mạch thì hỏi bác sĩ trước. Đau nhói khi tập: dừng ngay.</p>
  <button class="btn big" data-act="ob-go">Tạo giáo án</button></div>`;

/* ---------- Hôm nay ---------- */
function weekStrip(s, now) {
  const m = monday(now), done = new Set(s.log.map(l => l.date)), saved = new Set(streak(s).saved);
  return `<ol class="week">${DOW.map((n, i) => { const d = addDays(m, i), D = DAYS[dayOf(s, d)], c = done.has(d) ? 'done' : saved.has(d) ? 'saved' : d === now ? 'now' : d < now && d >= s.start && !D.rest ? 'miss' : movedFrom(s, d) ? 'moved' : D.rest ? 'rest' : ''; return `<li class="${c}"><i>${c === 'done' ? ic('check') : c === 'saved' ? ic('shield') : c === 'moved' ? ic('next') : c === 'miss' ? ic('x') : ''}</i><span>${i === 6 ? 'CN' : 'T' + (i + 2)}</span></li>`; }).join('')}</ol>`;
}
const hpBar = b => `<div class="hp" role="meter" aria-valuemin="0" aria-valuemax="${b.hp}" aria-valuenow="${b.left}" aria-label="Máu ${b.name}"><i style="width:${100 * b.left / b.hp}%"></i></div>`;
const bossRoad = b => `<ol class="road">${BOSSES.map((x, i) => { const c = i < b.beaten ? 'dead' : i === b.i ? 'cur' : 'lock'; return `<li class="${c}"><div>${bossSvg(x, { size: Math.round(x.size * .62) })}</div><b>${c === 'lock' ? '???' : x.name}</b><small>${c === 'dead' ? 'Đã hạ' : c === 'cur' ? `Còn ${b.left} máu` : `${x.hp} máu`}</small></li>`; }).join('')}</ol>`;
const itemRow = it => { const e = EX[it.ex]; return `<li><button class="row" data-act="ex" data-v="${it.ex}">${fig(it.ex, 'thumb')}<span><b>${e.name}</b><small>${it.sets > 1 ? it.sets + ' × ' : ''}${uName(e.unit, it.target)}${e.perSide && !it.warm ? ' mỗi bên' : ''}${it.kg ? ` · ${it.kg} kg` : ''}</small></span><em>${it.warm ? 'Khởi động' : e.mus.map(m => MUS[m]).join(', ')}</em></button></li>`; };
const eqPicker = loc => `<div class="eq">${Object.entries(EQ).filter(([k]) => (loc === 'home' ? ['db', 'bench'] : ['bar', 'lowbar', 'pbars', 'bench']).includes(k)).map(([k, n]) => `<button data-act="eq" data-v="${k}" data-loc="${loc}" aria-pressed="${st().eq[loc].includes(k)}">${n}</button>`).join('')}</div>`;
const vn = n => String(n).replace('.', ',');
const dName = (d, now = today()) => { const n = Math.round((parse(d) - parse(now)) / 864e5), x = parse(d); return `${n === 0 ? 'Hôm nay' : n === 1 ? 'Ngày mai' : n === -1 ? 'Hôm qua' : DOW[dow(d)]}, ${x.getDate()}/${x.getMonth() + 1}`; };
// Nhắc khi có buổi bị bỏ: boss lên tiếng, kèm cách gỡ
function guilt(s, now, G, doneToday) {
  if (G.idle >= 7 && !doneToday) return `<section class="guilt soft"><div class="g-t"><b>Quay lại là được</b><p>Nghỉ ${G.idle} ngày rồi. Không ai phạt thêm đâu, hôm nay chỉ cần làm bản ngắn cho cơ thể nhớ lại.</p></div></section>`;
  const m = G.open.at(-1); if (!m) return ''; const n = G.misses.length;
  return `<section class="guilt"><span class="boss-p">${bossSvg(G.boss, { size: 84 })}</span><div class="g-t"><small>${G.boss.name} nói</small><b>“${TAUNT[(n - 1) % TAUNT.length]}”</b></div>
    <p>${dName(m.date, now)} bỏ ${DAYS[m.id].name.toLowerCase()}${m.heal || m.xp ? `: ${[m.heal && `boss hồi ${m.heal} máu`, m.xp && `trừ ${m.xp} XP`].filter(Boolean).join(', ')}` : ''}. ${G.revenge && !doneToday && !DAYS[dayOf(s, now)].rest ? 'Tập hôm nay được cộng 50% XP phục thù. ' : ''}Tập bù thì xóa hết.</p>
    <button class="btn" data-act="mk" data-v="${m.date}">Xếp buổi tập bù</button></section>`;
}
function weekGoal(s, now, G) {
  const w = G.week, m = monday(now), done = new Set(s.log.map(l => l.date)), need = Math.max(0, w.goal - w.done); let left = 0; for (let i = dow(now); i < 7; i++) { const d = addDays(m, i); if (!done.has(d) && !DAYS[dayOf(s, d)].rest) left++; } if (!w.goal) return '';
  const nx = vn(multOf(G.combo + (w.hit ? 0 : 1)));
  return `<div class="goal"><b>${w.done}/${w.goal} buổi tuần này</b><p>${w.hit ? `Đủ mục tiêu: đã cộng ${RULE.week} XP, từ giờ mọi buổi nhân ${vn(G.mult)}.` : need > left ? `Đang hụt ${need - left} buổi. ${G.combo ? `Không bù kịp thì hệ số tụt còn ×${vn(multOf(G.combo - 1))}.` : 'Tập bù vào ngày nghỉ là vẫn kịp.'}` : need === left ? `Còn ${need} buổi và không còn ngày dự phòng. Đủ thì được ${RULE.week} XP, hệ số ×${nx}.` : `Còn ${need} buổi nữa được ${RULE.week} XP, hệ số ×${nx}.`}</p></div>`;
}
function vToday() {
  const s = st(), now = today(), id = dayOf(s, now), D = DAYS[id], w = weekNo(s.start, now), items = buildSession(id, s, { week: w }), k = streak(s), G = ledger(s, now), b = G.boss, qs = quests(s);
  const doneToday = k.done, main = items.find(i => !i.warm) || items[0], draft = s.draft?.date === now ? s.draft : null, d = parse(now), mv = movedFrom(s, now), mk = s.makeup?.[now];
  return `<header class="top"><p>${DOW[dow(now)]}, ${d.getDate()}/${d.getMonth() + 1}</p><div class="streak" aria-label="Chuỗi ${k.n} ngày tập, ${k.shields} khiên">${ic('flame')}<b>${k.n}</b>${k.shields ? `<span>${ic('shield').repeat(k.shields)}</span>` : ''}</div></header>
  ${guilt(s, now, G, doneToday)}
  <section class="hero ${doneToday ? 'won' : D.rest ? 'calm' : ''}"><div class="hero-t"><h1>${doneToday ? 'Xong rồi' : D.name}</h1><p>${doneToday ? 'Buổi hôm nay đã ghi. Ăn đủ đạm, ngủ đủ giấc.' : mk ? `Buổi bù cho ${dName(mk, now).toLowerCase()}. Tập xong là xóa án phạt.` : D.focus}</p></div>
    ${fig(main.ex, 'hero-f', { live: 1 })}
    <div class="hero-b">${draft ? `<button class="btn big ink" data-act="resume">Tập tiếp buổi dở</button><button class="btn ghost" data-act="drop">Bỏ buổi dở</button>` : `<button class="btn big ink" data-act="start">${doneToday ? 'Tập thêm' : D.rest ? 'Giãn cơ' : 'Bắt đầu'} · ${estMin(items)} phút</button>`}
    ${!D.rest && !doneToday && !draft ? `<div class="two"><button class="btn ghost" data-act="quick">Bản ${estMin(buildSession(id, s, { quick: true }))} phút</button><button class="btn ghost" data-act="mv" data-v="${now}">Bận, dời lịch</button></div>` : ''}
    ${mv && !doneToday ? `<div class="two"><p>Đã dời ${DAYS[mv.id].name.toLowerCase()} sang ${dName(mv.to, now).toLowerCase()}.</p><button class="btn ghost" data-act="undo" data-v="${now}">Hoàn tác</button></div>` : ''}</div></section>
  ${s.anchor && !doneToday && !D.rest ? `<p class="anchor">Ngay sau khi <b>${esc(s.anchor)}</b> thì tập, khoảng ${esc(s.time)}.</p>` : ''}
  ${k.saved.includes(addDays(now, -1)) ? `<p class="anchor">Hôm qua bỏ tập, khiên đã đỡ thay. ${k.shields ? `Còn ${k.shields} khiên.` : 'Hết khiên rồi, bỏ nữa là đứt chuỗi.'}</p>` : ''}
  ${weekStrip(s, now)}${weekGoal(s, now, G)}
  <section><button class="boss" data-act="road"><span class="boss-p">${bossSvg(b)}</span><span class="boss-t"><small>${b.no <= BOSSES.length ? `Boss ${b.no}/${BOSSES.length}` : `Boss ${b.no}`}</small><b>${b.name}</b>${hpBar(b)}<small>Còn ${b.left}/${b.hp} máu. Mỗi XP của buổi tập là 1 sát thương.</small></span></button></section>
  <section><h2>Nhiệm vụ hôm nay</h2><ul class="quests">${qs.map(q => `<li class="${q.done ? 'ok' : ''}"><i>${q.done ? ic('check') : ''}</i>${q.t}<b>+20</b></li>`).join('')}</ul></section>
  <section><div class="h"><h2>Bài hôm nay</h2>${seg('loc', s.loc, [['home', 'Ở nhà'], ['park', 'Công viên']])}</div>
    ${s.loc === 'park' ? `<p class="mut">Bài ở công viên chỉ đứng, treo xà hoặc tì ghế, không nằm hay quỳ xuống đất. Chạm vào thứ có ở đó:</p>${eqPicker('park')}${['pull', 'upper', 'full'].includes(id) && !s.eq.park.some(x => x === 'bar' || x === 'lowbar') ? '<p class="warn">Chưa chọn xà nào nên buổi này không có bài kéo lưng. Có xà thì chạm chọn ở trên, không thì tập ngày này ở nhà với tạ.</p>' : ''}` : ''}
    <ul class="list">${items.map(itemRow).join('')}</ul></section>`;
}
/* Bảng chọn ngày: dời buổi hoặc xếp buổi bù */
const slotBtn = (act, x, from, now, warn) => `<button class="btn line slot" data-act="${act}" data-v="${x.date}" data-from="${from}"><b>${dName(x.date, now)}</b><small>${warn && x.next ? 'Tuần sau, tuần này hụt 1' : 'Đang trống'}</small></button>`;
function openSheet(label, html) { sheet = 'move'; document.body.classList.add('lock'); layer.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${label}"><button class="ibtn close" data-act="close" aria-label="Đóng">${ic('x')}</button>${html}</div>`; $('.close', layer).focus(); }
function moveSheet(from) {
  const s = st(), now = today(), id = dayOf(s, from), left = movesLeft(s, from), sl = slotsFor(s, from, now), k = streak(s), can = left > 0 && sl.length;
  openSheet('Dời lịch', `<h1>Dời ${DAYS[id].name.toLowerCase()}</h1><p class="lead">${dName(from, now)} bận thì tập bù hôm khác. Báo trước nên không đứt chuỗi, không bị phạt.</p>
  ${can ? `<h2>Chuyển sang</h2>${sl.map(x => slotBtn('mv-to', x, from, now, true)).join('')}<p class="mut foot">Tuần này còn ${left}/${MOVES} lượt dời.</p>` : `<p class="warn">${left > 0 ? 'Không còn ngày nghỉ nào trong 6 ngày tới để dời sang.' : `Hết ${MOVES} lượt dời của tuần này rồi. Dời mãi thành bỏ.`}</p>`}
  ${from === now ? `<h2>Hoặc tập ngay bản ngắn</h2><button class="btn big" data-act="quick">Tập nhanh ${estMin(buildSession(id, s, { quick: true }))} phút, giữ chuỗi</button>` : ''}
  <h2>Nếu bỏ luôn</h2><ul class="notes"><li>${k.shields ? 'Mất 1 khiên, chuỗi vẫn giữ' : k.n ? `Chuỗi ${k.n} ngày về 0` : 'Chuỗi vẫn ở 0'}</li>${k.shields ? '' : `<li>Boss hồi tối đa ${RULE.heal} máu</li><li>Trừ tối đa ${RULE.xp} XP</li>`}<li>Tuần này khó đủ mục tiêu ${RULE.week} XP</li></ul>`);
}
function makeupSheet(miss) {
  const s = st(), now = today(), id = dayOf(s, miss), sl = slotsFor(s, now, now);
  openSheet('Tập bù', `<h1>Tập bù ${DAYS[id].name.toLowerCase()}</h1><p class="lead">Buổi bỏ ${dName(miss, now).toLowerCase()}. Tập xong thì XP bị trừ được trả lại và boss mất phần máu đã hồi.</p>${sl.length ? `<h2>Chọn ngày bù</h2>${sl.map(x => slotBtn('mk-to', x, miss, now)).join('')}` : '<p class="warn">6 ngày tới kín lịch tập rồi. Cứ tập đủ các buổi đó là ổn.</p>'}`);
}

/* ---------- Giáo án ---------- */
function vPlan() {
  const s = st(), now = today(), w = weekNo(s.start, now), f = freqAt(s, now), m = monday(now), G = ledger(s, now), done = new Set(s.log.map(l => l.date)); planOpen ??= dow(now);
  return `<header class="top"><h1>Tuần ${w}</h1><p>${isDeload(w) ? 'Tuần nhẹ' : `Tuần nhẹ sau ${4 - w % 4} tuần`}</p></header>
  <p class="lead">${isDeload(w) ? 'Mỗi bài chỉ 2 hiệp để cơ và khớp hồi lại.' : 'Đủ rep mọi hiệp với form tốt thì lần sau tự tăng rep, rồi tăng tạ, rồi lên bài khó hơn.'}</p>
  ${seg('loc', s.loc, Object.entries(WHERE))}<div class="gap"></div>
  ${seg('freq', f, [[3, '3 buổi'], [4, '4 buổi'], [5, '5 buổi']])}
  <ol class="days">${WEEKS[f].map((_, i) => { const d = addDays(m, i), id = dayOf(s, d), D = DAYS[id], it = buildSession(id, s, { week: w }), o = planOpen === i, dt = parse(d), dn = done.has(d), mv = movedFrom(s, d), ms = G.open.find(x => x.date === d), bk = G.booked.find(x => x.date === d);
    const note = dn ? 'Đã tập' : ms ? 'Đã bỏ' : bk ? 'Đã bỏ, đã xếp buổi bù' : mv ? `Đã dời ${DAYS[mv.id].name.toLowerCase()} sang ${dName(mv.to, now).toLowerCase()}` : s.makeup?.[d] && d >= now ? 'Buổi tập bù' : s.plan?.[d] && !D.rest ? 'Dời tới đây' : D.focus;
    return `<li class="${D.rest ? 'rest' : ''} ${d === now ? 'now' : ''} ${ms ? 'missed' : ''}"><button data-act="day" data-v="${i}" aria-expanded="${o}"><span class="dn">${i === 6 ? 'CN' : 'T' + (i + 2)}<small>${dt.getDate()}/${dt.getMonth() + 1}</small></span><span><b>${D.name}</b><small>${note}</small></span><em>${dn ? ic('check') : estMin(it) + '′'}</em></button>${o ? `${!dn && !D.rest && d >= now ? `<button class="btn line" data-act="mv" data-v="${d}">Bận hôm đó, dời ngày khác</button>` : ''}${ms ? `<button class="btn line" data-act="mk" data-v="${d}">Xếp buổi tập bù</button>` : ''}${mv && d >= now ? `<button class="btn line" data-act="undo" data-v="${d}">Hoàn tác dời lịch</button>` : ''}<ul class="list">${it.map(itemRow).join('')}</ul>` : ''}</li>`; }).join('')}</ol>
  <section><h2>Thang lên bậc, ${WHERE[s.loc].toLowerCase()}</h2><p class="mut">Bậc đang tập được tô đậm.</p>${[['push', 'Hít đất'], ['pull', 'Kéo xà'], ['squat', 'Squat'], ['hinge', 'Mông, đùi sau'], ['coreB', 'Bụng']].map(([k, n]) => { const c = s.tier[tierKey(s.loc, k)] ?? 0; return `<div class="ladder"><h3>${n}</h3><ol>${SLOTS[s.loc][k].map((t, i) => `<li class="${i === c ? 'on' : i < c ? 'past' : ''}">${EX[t[0]].name}</li>`).join('')}</ol></div>`; }).join('')}</section>`;
}

/* ---------- Bài tập ---------- */
function vLib() {
  where ??= st().loc; const list = Object.values(EX).filter(e => isAt(e, where)).filter(e => filter === 'all' || (filter === 'mob' ? e.warm : e.mus.includes(filter) && !e.warm));
  return `<header class="top"><h1>Bài tập</h1><p>${list.length} bài</p></header>
  ${seg('where', where, Object.entries(WHERE))}
  <div class="chips">${[['all', 'Tất cả'], ...Object.entries(MUS), ['mob', 'Khởi động, giãn']].map(([k, n]) => `<button data-act="filter" data-v="${k}" aria-pressed="${filter === k}">${n}</button>`).join('')}</div>
  <ul class="grid">${list.map(e => `<li><button data-act="ex" data-v="${e.id}">${fig(e.id, 'card')}<b>${e.name}</b><small>${e.track ? 'Có camera chấm' : 'Tự đếm'}</small></button></li>`).join('')}</ul>`;
}
function exSheet(id, bad) {
  const e = EX[id]; sheet = id;
  layer.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${e.name}"><button class="ibtn close" data-act="close" aria-label="Đóng">${ic('x')}</button>
  <div class="stage ${bad ? 'is-bad' : ''}">${fig(id, 'demo', { live: 1, demo: 1, bad })}</div>
  ${e.badTxt ? seg('demo', bad ? 1 : 0, [[0, 'Đúng'], [1, 'Lỗi hay gặp']]) : ''}
  <h1>${e.name}</h1>${bad ? `<p class="warn">${e.badTxt}</p>` : `<ol class="cues">${e.cues.map(c => `<li>${c}</li>`).join('')}</ol>`}
  <dl><dt>Cơ chính</dt><dd>${e.mus.map(m => MUS[m]).join(', ')}</dd>${e.sec.length ? `<dt>Cơ phụ</dt><dd>${e.sec.map(m => MUS[m]).join(', ')}</dd>` : ''}<dt>Mục tiêu</dt><dd>${e.r[0]}–${uName(e.unit, e.r[1])}</dd><dt>Tập ở</dt><dd>${['home', 'park'].filter(l => isAt(e, l)).map(l => WHERE[l]).join(', ')}</dd><dt>Dụng cụ</dt><dd>${e.need.length ? e.need.map(n => EQ[n]).join(', ') : 'Không cần'}</dd><dt>Camera</dt><dd>${e.track ? (e.track.view === 'front' ? 'Đếm và chấm form, đứng đối diện máy' : 'Đếm và chấm form, quay ngang người') : 'Không hỗ trợ, góc nhìn khó đo chính xác'}</dd></dl></div>`;
  document.body.classList.add('lock'); $('.close', layer).focus();
}

/* ---------- Tiến bộ ---------- */
function vMe() {
  const s = st(), now = today(), G = ledger(s, now), lv = levelOf(G.xp), a = xpFor(lv), b = xpFor(lv + 1), k = streak(s), m = monday(now), b0 = G.boss;
  const vol = {}; for (const l of s.log) if (l.date >= m) for (const x of l.sets) if (!x.warm) { const q = EX[x.ex].perSide ? .5 : 1; EX[x.ex].mus.forEach(u => vol[u] = (vol[u] || 0) + q); (EX[x.ex].sec || []).forEach(u => vol[u] = (vol[u] || 0) + q / 2); }
  const cnt = {}; s.log.forEach(l => cnt[l.date] = (cnt[l.date] || 0) + l.xp);
  const from = addDays(m, -77), cells = Array.from({ length: 84 }, (_, i) => { const d = addDays(from, i), x = cnt[d] || 0; return `<i class="${d > now ? 'fut' : x > 150 ? 'l3' : x > 80 ? 'l2' : x ? 'l1' : ''}" title="${d}: ${x} XP"></i>`; }).join('');
  const sc = s.log.filter(l => l.score != null).slice(-12);
  return `<header class="top"><h1>${rankOf(lv)}</h1><button class="ibtn" data-act="settings" aria-label="Cài đặt">${ic('gear')}</button></header>
  <section class="lv"><b>Cấp ${lv}</b><div class="bar"><i style="width:${100 * (G.xp - a) / (b - a)}%"></i></div><small>Còn ${b - G.xp} XP lên cấp ${lv + 1}</small></section>
  <dl class="stats"><div><dd>${k.n}</dd><dt>chuỗi hiện tại</dt></div><div><dd>${k.best}</dd><dt>chuỗi dài nhất</dt></div><div><dd>${s.log.length}</dd><dt>buổi đã tập</dt></div></dl>
  <section><h2>Thưởng và phạt</h2><p class="mut">Hệ số hiện tại ×${vn(G.mult)}. Mỗi tuần đủ mục tiêu cộng thêm 0,1, tối đa ×1,5. Tuần hụt thì lùi một nấc.</p>
    <ol class="wks">${G.weeks.slice(-6).map(x => `<li class="${x.hit ? 'hit' : x === G.week ? 'cur' : 'low'}"><i>${x.hit ? ic('check') : ''}</i><b>${x.done}/${x.goal}</b><small>${+x.m.slice(8)}/${+x.m.slice(5, 7)}</small></li>`).join('')}</ol>
    <dl class="rules"><dt>Đủ tuần</dt><dd>+${RULE.week} XP</dd><dt>Tập ngay sau khi lỡ</dt><dd>+50% XP phục thù</dd><dt>Bỏ một buổi</dt><dd>−${RULE.xp} XP, boss hồi ${RULE.heal} máu</dd><dt>Tập bù</dt><dd>Trả lại hết phần bị phạt</dd></dl>
    <p class="mut">Cứ 7 ngày tập được 1 khiên, đỡ thay một lần bỏ. Mỗi tuần phạt tối đa ${RULE.perWeek} lần, cấp không bao giờ tụt.</p></section>
  <section><h2>12 tuần gần đây</h2><div class="heat">${cells}</div></section>
  <section><h2>Số hiệp theo nhóm cơ, tuần này</h2><p class="mut">Vạch đứng là mốc 8 hiệp nên đạt. Cơ phụ tính nửa hiệp.</p><ul class="vol">${Object.entries(MUS).map(([u, n]) => `<li><span>${n}</span><div class="bar"><i style="width:${Math.min(100, (vol[u] || 0) / 16 * 100)}%"></i></div><b>${String(vol[u] || 0).replace('.', ',')}</b></li>`).join('')}</ul></section>
  <section><h2>Điểm form từng buổi</h2>${sc.length ? `<ol class="scores">${sc.map(l => `<li><i style="height:${l.score}%"></i><b>${l.score}</b><small>${+l.date.slice(8)}/${+l.date.slice(5, 7)}</small></li>`).join('')}</ol>` : '<p class="mut">Bật camera trong buổi tập để có điểm form đầu tiên.</p>'}</section>
  <section id="road"><h2>Đường săn boss</h2><p class="mut">Đã hạ ${b0.beaten} con. Con sau to hơn và trâu máu hơn con trước.</p>${bossRoad(b0)}</section>
  <section><h2>Huy hiệu</h2><ul class="badges">${BADGES.map(g => `<li class="${s.badges.includes(g.id) ? 'on' : ''}"><i>${g.n.match(/\d+/)?.[0] || ic(g.id.startsWith('boss') ? 'shield' : g.id === 'pull' || g.id === 'park' ? 'lib' : 'flame')}</i><b>${g.n}</b><small>${g.t}</small></li>`).join('')}</ul></section>`;
}
function settings() {
  const s = st(); sheet = 'settings'; document.body.classList.add('lock');
  layer.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="Cài đặt"><button class="ibtn close" data-act="close" aria-label="Đóng">${ic('x')}</button><h1>Cài đặt</h1>
  <h2>Dụng cụ ở nhà</h2>${eqPicker('home')}<h2>Dụng cụ ở công viên</h2>${eqPicker('park')}
  <h2>Nhắc tập</h2><label>Ngay sau khi<input id="set-anchor" maxlength="60" value="${esc(s.anchor)}"></label><label>Lúc<input id="set-time" type="time" value="${esc(s.time)}"></label>
  <button class="btn line" data-act="ics">Tải lịch nhắc vào điện thoại</button><p class="mut">Mở tệp vừa tải để thêm vào Lịch. Điện thoại sẽ báo trước giờ tập 10 phút.</p>
  <h2>Camera và giọng đọc</h2>${seg('voice', s.voice ? 1 : 0, [[1, 'Đọc rep và lỗi'], [0, 'Tắt tiếng']])}
  <button class="btn line" data-act="offline">Tải sẵn camera để tập không cần mạng (20 MB)</button><p class="mut">Hình từ camera chỉ xử lý trên máy, không lưu và không gửi đi đâu.</p>
  <h2>Dữ liệu</h2><p class="mut">Dữ liệu nằm trong trình duyệt này. Sao lưu trước khi đổi máy.</p><button class="btn line" data-act="export">Tải bản sao lưu</button><label class="btn line file">Khôi phục từ tệp<input type="file" id="restore" accept=".json,application/json"></label><button class="btn line danger" data-act="wipe">Xóa hết và làm lại</button></div>`;
}
const download = (name, type, txt) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
function ics() {
  const s = st(), f = freqAt(s, today()), t = s.time.replace(':', '') + '00', D = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'], ev = [];
  for (let i = 0; i < 7; i++) { const d = addDays(today(), i), id = baseDay(s, d); if (DAYS[id].rest) continue; ev.push(`BEGIN:VEVENT\r\nUID:lenxa-${f}-${D[dow(d)]}@local\r\nDTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}\r\nDTSTART:${d.replaceAll('-', '')}T${t}\r\nDURATION:PT40M\r\nRRULE:FREQ=WEEKLY;BYDAY=${D[dow(d)]}\r\nSUMMARY:Lên Xà: ${DAYS[id].name}\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:Tới giờ tập\r\nTRIGGER:-PT10M\r\nEND:VALARM\r\nEND:VEVENT`); }
  download('len-xa.ics', 'text/calendar', `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//LenXa//VI\r\n${ev.join('\r\n')}\r\nEND:VCALENDAR\r\n`);
}

/* ---------- Buổi tập ---------- */
let wake; const awake = async on => { try { if (on) wake = await navigator.wakeLock?.request('screen'); else { await wake?.release(); wake = null; } } catch { } };
document.addEventListener('visibilitychange', () => { if (S && document.visibilityState === 'visible') awake(true); });
function begin(quick) { $('#toast').classList.remove('on');
  const s = st(), id = dayOf(s, today()), items = buildSession(id, s, { quick, week: weekNo(s.start, today()) }), steps = [];
  for (const it of items) for (let i = 0; i < it.sets; i++) for (const side of EX[it.ex].perSide && !it.warm ? ['Chân trái', 'Chân phải'] : [null]) steps.push({ ...it, i, side });
  S = { date: today(), hour: new Date().getHours(), t0: Date.now(), day: id, quick: !!quick, loc: s.loc, steps, at: 0, sets: [], mode: 'work' }; awake(true); work();
}
function saveDraft() { const s = st(); s.draft = { ...S, timer: undefined, mode: 'work' }; persist(); }
const cur = () => S.steps[S.at];
function player(html, cls = '') { document.body.classList.add('lock'); layer.innerHTML = `<div class="player ${cls}" role="dialog" aria-modal="true" aria-label="Buổi tập">${html}</div>`; paintStill(); }
const pbar = () => `<div class="pbar"><button class="ibtn" data-act="quit" aria-label="Thoát buổi tập">${ic('x')}</button><div class="bar"><i style="width:${100 * S.at / S.steps.length}%"></i></div><small>${S.at + 1}/${S.steps.length}</small></div>`;
function work() {
  clearInterval(S.timer); S.mode = 'work'; const x = cur(), e = EX[x.ex]; S.val = x.target; S.kg = S.kgs?.[x.ex] ?? x.kg; S.bad = false; S.left = x.target;
  drawWork();
}
function drawWork() {
  const x = cur(), e = EX[x.ex], sec = e.unit === 'sec';
  player(`${pbar()}<div class="stage ${S.bad ? 'is-bad' : ''} ${e.badTxt ? 'has-pill' : ''}">${fig(x.ex, 'demo', { live: 1, demo: 1, bad: S.bad })}${e.badTxt ? `<button class="pill" data-act="p-bad" aria-pressed="${S.bad}">${S.bad ? 'Xem tư thế đúng' : 'Xem lỗi hay gặp'}</button>` : ''}</div>
  <div class="pinfo"><h1>${e.name}</h1><p class="setn">${x.warm ? 'Khởi động' : `Hiệp ${x.i + 1}/${x.sets}`}${x.side ? ` · ${x.side}` : ''}${e.db ? ` · <button class="kg" data-act="kg" data-v="-1" aria-label="Giảm tạ">−</button> <b>${S.kg} kg</b> <button class="kg" data-act="kg" data-v="1" aria-label="Tăng tạ">+</button>` : ''}</p>
  ${S.bad ? `<p class="warn">${e.badTxt}</p>` : `<ol class="cues">${e.cues.map(c => `<li>${c}</li>`).join('')}</ol>`}</div>
  <div class="pact">${sec ? `<div class="count" id="clock">${S.left}<small>giây</small></div><div class="two">${e.track ? `<button class="btn" data-act="cam">${ic('cam')}Camera</button>` : ''}<button class="btn ink" data-act="clock">${S.run ? 'Dừng' : 'Bấm giờ'}</button></div>`
    : `<div class="count"><button data-act="rep" data-v="-1" aria-label="Bớt một rep">−</button><span id="rv">${S.val}</span><button data-act="rep" data-v="1" aria-label="Thêm một rep">+</button></div><div class="two">${e.track ? `<button class="btn" data-act="cam">${ic('cam')}Camera</button>` : ''}<button class="btn ink" data-act="done">Xong hiệp</button></div>`}
  <button class="btn txt" data-act="skip">Bỏ qua bài này</button></div>`);
}
function clock() {
  if (S.run) { S.run = false; clearInterval(S.timer); const got = cur().target - S.left; if (got >= 5) return finishSet(got); return drawWork(); }
  S.run = true; const end = Date.now() + S.left * 1000; beep(); let prev = S.left; $('[data-act=clock]', layer).textContent = 'Dừng'; $('[data-act=cam]', layer)?.remove();
  S.timer = setInterval(() => { S.left = Math.max(0, Math.ceil((end - Date.now()) / 1000)); const c = $('#clock'); if (c) c.firstChild.data = S.left; if (S.left !== prev && S.left <= 3 && S.left) beep(520); prev = S.left; if (!S.left) { clearInterval(S.timer); S.run = false; beep(880, .35); finishSet(cur().target); } }, 200);
}
function finishSet(reps, score = null, faults) {
  const x = cur(); S.run = false; clearInterval(S.timer);
  if (reps > 0) S.sets.push({ ex: x.ex, slot: x.slot, reps, unit: EX[x.ex].unit, kg: EX[x.ex].db ? S.kg : 0, score, warm: !!x.warm || undefined, faults });
  S.at++; saveDraft(); if (S.at >= S.steps.length) return ending(); rest(score, faults);
}
function rest(score, faults) {
  const p = S.steps[S.at - 1], x = cur(), e = EX[x.ex]; let secs = p.warm ? 12 : x.side === 'Chân phải' ? 15 : ['coreA', 'coreB', 'calf', 'rear', 'delt'].includes(p.slot) ? 45 : 75;
  S.mode = 'rest'; S.end = Date.now() + secs * 1000; const top = faults && Object.entries(faults).sort((a, b) => b[1] - a[1])[0]?.[0];
  player(`${pbar()}<div class="restc"><p>Nghỉ</p><div class="count" id="rc">${secs}</div>${score != null ? `<p class="fscore"><b>${score}</b> điểm form${top ? `<span>Hiệp sau: ${top.toLowerCase()}</span>` : '<span>Form tốt, giữ vậy</span>'}</p>` : ''}</div>
  <div class="next">${fig(x.ex, 'nextf', { live: 1 })}<div><small>Tiếp theo</small><b>${e.name}</b><span>${uName(e.unit, x.target)}${x.side ? ` · ${x.side}` : ''}</span></div></div>
  <div class="pact"><div class="two"><button class="btn" data-act="more">+15 giây</button><button class="btn ink" data-act="go">Tập luôn</button></div></div>`, 'resting');
  let prev; S.timer = setInterval(() => { const l = Math.max(0, Math.ceil((S.end - Date.now()) / 1000)), c = $('#rc'); if (c) c.textContent = l; if (l !== prev && l <= 3 && l) beep(520); prev = l; if (!l) { beep(880, .3); work(); } }, 200);
}
/* camera */
let trk;
function camera(file) {
  const x = cur(), e = EX[x.ex], s = st(); trk?.stop(); clearInterval(S.timer); S.mode = 'cam';
  player(`<video id="cv" playsinline muted></video><canvas id="cc"></canvas>
  <div class="cam-top"><button class="ibtn" data-act="cam-x" aria-label="Tắt camera">${ic('x')}</button><b>${e.name}</b><button class="ibtn" data-act="flip" aria-label="Đổi camera trước, sau">${ic('flip')}</button></div>
  <div class="cam-n"><span id="cn">0</span><small>/${x.target}${e.unit === 'sec' ? ' giây' : ''}</small></div><div class="rom" aria-hidden="true"><i id="rom"></i></div>
  <div id="msg" class="cam-msg" role="status">Đang mở camera…</div>
  <div class="cam-b"><div class="pip">${fig(x.ex, 'pipf', { live: 1 })}</div><label class="btn file">Chấm video quay sẵn<input type="file" accept="video/*" id="vf"></label><button class="btn" data-act="cam-done">Xong hiệp</button></div>`, 'cam');
  const v = $('#cv'), c = $('#cc'), msg = $('#msg'); const face = file ? 'file' : s.face; for (const z of [v, c]) z.classList.toggle('mir', face === 'user');
  const show = (t, k = '') => { if (msg.textContent !== t) msg.textContent = t; msg.className = 'cam-msg ' + k; }; let hold = 0, fin = false, lastN = 0;
  const T = trk = new Tracker({ video: v, canvas: c, ex: e, facing: face, onFrame: (f, co) => {
    if (fin || trk !== T) return; $('#cn').textContent = f.count; $('#rom').style.height = 100 * f.p + '%'; const now = performance.now();
    for (const ev of f.events) {
      if (ev.type === 'ready') { beep(780); say('Bắt đầu', s.voice, true); show('Bắt đầu!', 'ok'); hold = now + 1200; }
      if (ev.type === 'rep') { say(ev.msg ? ev.msg : String(ev.n), s.voice, true); beep(ev.score >= 80 ? 880 : 560, .08); show(ev.msg ? ev.msg : ev.score >= 90 ? `Chuẩn! ${ev.score} điểm` : `${ev.score} điểm`, ev.msg ? 'bad' : 'ok'); hold = now + 1500; }
      if (ev.type === 'partial') { say(ev.msg, s.voice); show(ev.msg, 'bad'); hold = now + 1600; }
      if (ev.type === 'end') { fin = true; return camDone(); }
    }
    if (e.track.hold && f.count !== lastN) { lastN = f.count; if (lastN % 10 === 0) say(String(lastN), s.voice); }
    if (f.faults?.length && f.status === 'ok') { show(f.faults[0].msg, 'bad'); say(f.faults[0].msg, s.voice); hold = now + 700; }
    else if (now > hold) show(f.status === 'ok' ? 'Đang chấm' : f.msg || '');
    if (f.count >= x.target && !file) { fin = true; beep(1040, .4); say('Xong hiệp', s.voice, true); setTimeout(() => trk === T && camDone(), 900); }
  } });
  show(file ? 'Đang tải bộ nhận diện…' : e.track.view === 'front' ? 'Đặt máy cao ngang hông, lùi 2–3 m, đứng đối diện' : 'Đặt máy cao ngang hông, cách 2–3 m, quay ngang người');
  T.start(file).catch(er => { if (trk !== T) return; T.stop(); const n = er?.name; show(n === 'NotAllowedError' ? 'Chưa có quyền camera. Bật quyền cho trang này trong cài đặt trình duyệt rồi mở lại.' : n === 'NotFoundError' ? 'Máy này không có camera. Có thể chấm bằng video quay sẵn.' : navigator.onLine === false ? 'Chưa tải bộ nhận diện. Cần mạng cho lần đầu.' : er?.message || 'Không mở được camera.', 'bad'); console.error(er); });
}
function camDone() { const c = trk.coach, n = EX[cur().ex].unit === 'sec' ? Math.floor(c.goodMs / 1000) : c.count; trk.stop(); trk = null; if (!n) { toast('Chưa ghi được rep nào. Tự đếm hoặc thử lại góc máy.'); return work(); } finishSet(n, c.score, c.faultCount); }
/* kết buổi */
function ending() {
  clearInterval(S.timer); const real = S.sets.length; if (!real) { quit(); return toast('Chưa có hiệp nào nên buổi này không được ghi.'); }
  S.mode = 'feel'; player(`<div class="feel"><h1>Buổi này thấy sao?</h1><p>Câu trả lời quyết định lần sau tăng bao nhiêu.</p><button class="btn big" data-act="feel" data-v="easy">Dễ, còn sức</button><button class="btn big" data-act="feel" data-v="ok">Vừa sức</button><button class="btn big" data-act="feel" data-v="hard">Đuối</button></div>`);
}
function complete(feel) {
  const s = st(), sc = S.sets.filter(x => x.score != null), score = sc.length ? Math.round(sc.reduce((a, x) => a + x.score, 0) / sc.length) : null, date = S.date, G0 = ledger(s, date), lv = levelOf(G0.xp), bossWas = G0.boss, mob = DAYS[S.day].rest;
  const half = S.sets.length < S.steps.length / 2, base = sessionXp(S.sets, S.quick, mob, half), rev = G0.revenge && !mob && !half, xp = Math.round(base * (mob ? 1 : G0.mult) * (rev ? 1 + RULE.revenge : 1)); for (const x of S.sets) if (x.kg) s.kg[x.ex] = x.kg;
  const notes = S.quick ? [] : progress(s, S.sets, feel), faults = {}; for (const x of S.sets) for (const [k, n] of Object.entries(x.faults || {})) faults[k] = (faults[k] || 0) + n;
  s.log.push({ date, hour: S.hour, day: S.day, loc: S.loc, quick: S.quick, half, min: Math.max(1, Math.round((Date.now() - S.t0) / 6e4)), sets: S.sets.map(({ faults, ...x }) => x), xp, score, feel });
  const got = quests(s, date).filter(q => q.done && !(s.quest[date] || []).includes(q.id)); s.quest[date] = [...(s.quest[date] || []), ...got.map(q => q.id)]; const G = ledger(s, date), gain = G.xp - G0.xp; s.xp = G.xp;
  const nb = BADGES.filter(b => !s.badges.includes(b.id) && b.f(s)); s.badges.push(...nb.map(b => b.id)); delete s.draft; persist(); awake(false);
  const k = streak(s, date), paid = G.misses.find(m => m.paid === date && !G0.misses.find(x => x.date === m.date)?.paid), hitW = G.week.hit && !G0.week.hit, b = G.boss, nl = levelOf(G.xp), tf = Object.entries(faults).sort((a, c) => c[1] - a[1]).slice(0, 2); beep(660); setTimeout(() => beep(990, .3), 140);
  player(`<div class="sum"><h1>+${gain} XP</h1><p class="lead">${half ? 'Mới làm chưa tới nửa buổi nên thưởng ít hơn, nhưng chuỗi vẫn giữ. ' : ''}${nl > lv ? `Lên cấp ${nl}, ${rankOf(nl)}. ` : ''}Chuỗi ${k.n} ngày tập.</p>
  <ul class="bill"><li><span>Buổi tập</span><b>+${base}</b></li>${!mob && G0.combo ? `<li><span>Hệ số tuần ×${vn(G0.mult)}</span><b>+${Math.round(base * (G0.mult - 1))}</b></li>` : ''}${rev ? `<li><span>Phục thù sau hôm lỡ</span><b>+${xp - Math.round(base * G0.mult)}</b></li>` : ''}${got.length ? `<li><span>${got.length} nhiệm vụ</span><b>+${got.length * 20}</b></li>` : ''}${paid ? `<li><span>Trả nợ buổi ${dName(paid.date, date).toLowerCase()}</span><b>+${paid.xp}</b></li>` : ''}${hitW ? `<li><span>Đủ ${G.week.goal} buổi tuần này, hệ số ×${vn(G.mult)}</span><b>+${RULE.week}</b></li>` : ''}</ul>
  ${!hitW && !mob && G.week.goal > G.week.done ? `<p class="lead">Tuần này ${G.week.done}/${G.week.goal} buổi.</p>` : ''}
  ${Array.from({ length: b.beaten - bossWas.beaten }, (_, n) => bossAt(bossWas.beaten + n)).map(x => `<div class="boss fell"><span class="boss-p">${bossSvg(x, { cls: 'ko', size: Math.min(96, x.size) })}</span><span class="boss-t"><b>Hạ gục ${x.name}!</b></span></div>`).join('')}
  <div class="boss"><span class="boss-p">${bossSvg(b)}</span><span class="boss-t"><small>${b.beaten > bossWas.beaten ? 'Boss mới xuất hiện' : `Trúng đòn, −${xp} máu`}</small><b>${b.name}</b>${hpBar(b)}<small>Còn ${b.left}/${b.hp} máu</small></span></div>
  ${score != null ? `<p class="fscore"><b>${score}</b> điểm form cả buổi</p>` : ''}${tf.length ? `<h2>Cần sửa</h2><ul class="notes">${tf.map(([t, n]) => `<li>${t} (${n} lần)</li>`).join('')}</ul>` : ''}
  ${notes.length ? `<h2>Lần sau</h2><ul class="notes">${notes.map(n => `<li>${n}</li>`).join('')}</ul>` : ''}${nb.length ? `<h2>Huy hiệu mới</h2><ul class="notes">${nb.map(q => `<li>${q.n}: ${q.t}</li>`).join('')}</ul>` : ''}
  <button class="btn big ink" data-act="home">Về trang chính</button></div>`, 'done'); S = null;
}
function quitAsk() {
  clearInterval(S.timer); S.run = false; const left = S.steps.length - S.at, b = ledger(st()).boss;
  player(`<div class="feel ask">${bossSvg(b, { size: 150 })}<h1>“${QUIT[S.at % QUIT.length]}”</h1><p>Còn ${left} hiệp. Thoát lúc này thì buổi chưa được tính, hôm nay vẫn quay lại tập tiếp được.</p><button class="btn big" data-act="quit-no">Tập tiếp</button><button class="btn txt" data-act="quit-yes">Thoát, lát quay lại</button></div>`);
}
function quit() { clearInterval(S?.timer); trk?.stop(); trk = null; S = null; awake(false); closeLayer(); tab = 'today'; render(); }
function closeLayer() { layer.innerHTML = ''; sheet = null; document.body.classList.remove('lock'); }

/* ---------- Sự kiện ---------- */
const A = {
  road: () => { tab = 'me'; render(); $('#road')?.scrollIntoView({ block: 'start' }); },
  tab: v => { tab = v; render(); }, filter: v => { filter = v; render(1); }, where: v => { where = v; render(1); }, day: v => { planOpen = planOpen === +v ? -1 : +v; render(1); },
  'ob-level': v => { keepOb(); ob.level = +v; render(1); }, 'ob-freq': v => { keepOb(); ob.freq = +v; render(1); },
  'ob-go': () => { keepOb(); const s = st(); Object.assign(s, { ready: true, level: ob.level, start: today(), rules: today(), anchor: ob.anchor.trim(), time: ob.time || '18:00', freqLog: [{ from: today(), freq: ob.freq }], tier: [{}, { push: 1, squat: 1, hinge: 1 }, { push: 1, squat: 1, hinge: 1, press: 1, lunge: 1, coreB: 1, chest2: 1, pull: 1 }][ob.level] }); persist(); render(); navigator.storage?.persist?.(); },
  freq: v => { const s = st(), t = today(); s.freqLog = s.freqLog.filter(x => x.from < t); s.freqLog.push({ from: t, freq: +v }); for (const k of ['plan', 'makeup']) for (const d of Object.keys(s[k] || {})) if (d >= t) delete s[k][d]; s.moves = (s.moves || []).filter(m => m.from < t); persist(); render(1); },
  loc: v => { st().loc = v; persist(); render(1); },
  eq: (v, b) => { const s = st(), L = b.dataset.loc; s.eq[L] = s.eq[L].includes(v) ? s.eq[L].filter(x => x !== v) : [...s.eq[L], v]; persist(); if (sheet === 'settings') b.setAttribute('aria-pressed', s.eq[L].includes(v)); render(1); },
  ex: v => exSheet(v), demo: v => exSheet(sheet, v === '1'), close: () => { closeLayer(); render(1); }, settings,
  start: () => begin(false), quick: () => { closeLayer(); begin(true); }, resume: () => { S = { ...st().draft }; st().loc = S.loc; if (S.at >= S.steps.length) return ending(); awake(true); work(); },
  drop: () => { delete st().draft; persist(); render(1); },
  quit: () => { if (S.sets.some(x => !x.warm) || S.at > 1) return quitAsk(); quit(); },
  'quit-yes': () => { saveDraft(); toast('Đã lưu buổi dở. Hôm nay quay lại tập tiếp được.'); quit(); }, 'quit-no': () => work(),
  mv: v => moveSheet(v), mk: v => makeupSheet(v),
  'mv-to': (v, b) => { const s = st(), id = dayOf(s, b.dataset.from); if (moveDay(s, v, b.dataset.from, today())) { persist(); toast(`Đã dời ${DAYS[id].name.toLowerCase()} sang ${dName(v).toLowerCase()}.`); } closeLayer(); render(); },
  'mk-to': (v, b) => { if (planMakeup(st(), b.dataset.from, v)) { persist(); toast(`Đã xếp buổi bù vào ${dName(v).toLowerCase()}.`); } closeLayer(); render(); },
  undo: v => { toast(undoMove(st(), v, today()) ? 'Đã trả lịch về như cũ.' : 'Không hoàn tác được nữa vì ngày kia đã tập.'); persist(); render(1); },
  'p-bad': () => { if (S.run) return; S.bad = !S.bad; drawWork(); }, rep: v => { S.val = Math.max(0, S.val + +v); $('#rv').textContent = S.val; },
  kg: v => { S.kg = Math.max(1, Math.min(12, S.kg + +v)); (S.kgs ||= {})[cur().ex] = S.kg; drawWork(); }, clock, done: () => finishSet(S.val),
  skip: () => { clearInterval(S.timer); S.run = false; const id = cur().ex; while (S.at < S.steps.length && cur().ex === id) S.at++; saveDraft(); S.at >= S.steps.length ? ending() : work(); },
  more: () => { S.end += 15000; }, go: () => work(), cam: () => camera(), 'cam-x': () => { trk?.stop(); trk = null; work(); }, 'cam-done': () => camDone(),
  flip: () => { const s = st(); s.face = s.face === 'user' ? 'environment' : 'user'; persist(); camera(); }, feel: v => complete(v), home: () => { closeLayer(); tab = 'today'; render(); },
  voice: v => { st().voice = v === '1'; persist(); document.querySelectorAll('[data-act=voice]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); }, ics,
  offline: async (_, b) => { b.disabled = true; b.textContent = 'Đang tải…'; try { for (const f of MODEL_FILES) { const r = await fetch(f); if (!r.ok) throw 0; await r.arrayBuffer(); } b.textContent = 'Đã tải xong'; } catch { b.disabled = false; b.textContent = 'Tải lỗi, thử lại'; } },
  export: () => download(`len-xa-${today()}.json`, 'application/json', JSON.stringify(st())),
  wipe: (_, b) => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Chạm lần nữa để xóa, không lấy lại được'; return; } reset(); closeLayer(); tab = 'today'; render(); },
};
const keepOb = () => { ob.anchor = $('#ob-anchor')?.value ?? ob.anchor; ob.time = $('#ob-time')?.value || ob.time; };
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) A[b.dataset.act]?.(b.dataset.v, b); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheet) A.close(); });
document.addEventListener('change', async e => {
  if (e.target.id === 'vf' && e.target.files[0]) camera(e.target.files[0]);
  if (e.target.id === 'set-anchor') { st().anchor = e.target.value.trim(); persist(); } if (e.target.id === 'set-time' && e.target.value) { st().time = e.target.value; persist(); }
  if (e.target.id === 'restore' && e.target.files[0]) try { restore(await e.target.files[0].text()); closeLayer(); render(); toast('Đã khôi phục dữ liệu.'); } catch { toast('Không đọc được tệp này. Chọn đúng bản sao lưu của app.'); }
});
let shown = today(); document.addEventListener('visibilitychange', () => { if (!S && !sheet && today() !== shown) { shown = today(); render(); } });
if ('serviceWorker' in navigator && !new URLSearchParams(location.search).has('nosw')) navigator.serviceWorker.register('sw.js').catch(console.warn);
render();
