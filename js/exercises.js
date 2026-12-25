import { up, dn, add, mix, L } from './rig.js';
const D = 180 / Math.PI;
const torOf = (hip, sh) => Math.atan2(sh[0] - hip[0], sh[1] - hip[1]) * D;

// Họ tư thế chống tay: thân thẳng, chân cố định, vai lên xuống
function prone({ top = .59, bot = .25, fy = .188, hy = .04, kneel = false, sag = 19, ft = 75 }) {
  const A = [-1.25, kneel ? .08 : fy], len = kneel ? .94 : 1.36, leg = len - L.to;
  if (kneel) A[0] = -.86;
  const at = y => { const s = (y - A[1]) / len; return [Math.sqrt(1 - s * s), s]; };
  const d0 = at(top), hx = A[0] + len * d0[0] + .02;
  return (p, _s, bad) => {
    const d = at(mix(top, bot, p)), sh = add(A, d, len); let hip = add(A, d, leg);
    if (bad) { let t = torOf(hip, sh) - sag; while (sh[1] - .5 * Math.cos(t / D) < .1 && t < 90) t++; hip = add(sh, up(t), -L.to); }
    const tor = torOf(hip, sh), th = Math.atan2(A[0] - hip[0], hip[1] - A[1]) * D;
    return { hip, tor, hd: tor - 8, h: [hx, hy], ...(kneel ? { l: [th, -128], ft: 100 } : { f: A, ft }) };
  };
}
const M = 'side', F = 'front';
const body = { id: 'body', sag: 'Siết bụng, hông đang võng', pike: 'Hạ hông xuống cho thẳng người' };
const T = { slow: [2, .5, 1.2, .3], std: [1.7, .4, 1.1, .4], fast: [.35, .05, .35, .05], hold: [2.2, .3, 2.2, .3] };

/* Mỗi bài: mus = cơ chính, sec = cơ phụ, need = dụng cụ, unit = rep | sec, r = [thấp, cao]
   track = cấu hình camera: m = góc đo, rest/peak = góc lúc bắt đầu / hết biên độ, ori = thân ngang hay đứng */
export const EX = {
  // ===== ĐẨY =====
  incline_pushup: { g: { w: .30, fl: .9, hand: 'flat', yaw: 40 }, at: 'hp', name: 'Hít đất tay cao', mus: ['chest'], sec: ['triceps', 'shoulder', 'core'], need: ['bench'], unit: 'rep', r: [8, 15], tempo: T.std,
    pose: prone({ top: 1.0, bot: .68, hy: .46 }), props: [{ t: 'box', x: .0, y: .43, w: .42 }],
    cues: ['Tay chống mép ghế, rộng hơn vai một chút', 'Người thẳng một đường từ đầu tới gót', 'Hạ ngực chạm gần mép ghế rồi đẩy lên'], badTxt: 'Hông võng xuống, lưng dưới chịu lực thay bụng.',
    track: { m: 'elbow', rest: 158, peak: 85, checks: [body] } },
  knee_pushup: { g: { w: .28, fl: .9, hand: 'flat', st: .09, yaw: 40 }, at: 'h', name: 'Hít đất chống gối', mus: ['chest'], sec: ['triceps', 'shoulder'], need: [], unit: 'rep', r: [8, 15], tempo: T.std,
    pose: prone({ kneel: true }), cues: ['Gối, hông, vai thẳng một đường', 'Khuỷu tay chếch 45°, không xòe ngang', 'Ngực xuống gần sát sàn'], badTxt: 'Hông võng: ngực chưa xuống mà bụng đã chạm sàn.',
    track: { m: 'elbow', rest: 158, peak: 85, ori: 'flat', flatMin: 32, checks: [{ ...body, id: 'bodyKnee' }] } },
  pushup: { g: { w: .28, fl: .9, hand: 'flat', st: .08, yaw: 40 }, at: 'h', name: 'Hít đất', mus: ['chest'], sec: ['triceps', 'shoulder', 'core'], need: [], unit: 'rep', r: [6, 15], tempo: T.std,
    pose: prone({}), cues: ['Siết bụng và mông, người cứng như tấm ván', 'Khuỷu tay chếch 45° so với thân', 'Xuống tới khi ngực cách sàn một nắm tay'], badTxt: 'Hông võng: bụng thả lỏng nên lưng dưới bị ép.',
    track: { m: 'elbow', rest: 158, peak: 85, ori: 'flat', checks: [body] } },
  decline_pushup: { g: { w: .28, fl: .9, hand: 'flat', st: .08, yaw: 40 }, at: 'h', name: 'Hít đất chân cao', mus: ['chest', 'shoulder'], sec: ['triceps', 'core'], need: ['bench'], unit: 'rep', r: [6, 12], tempo: T.std,
    pose: prone({ fy: .62, ft: 84 }), props: [{ t: 'box', x: -1.25, y: .43, w: .42 }],
    cues: ['Mũi chân đặt trên ghế chắc chắn', 'Siết bụng, đừng để hông rơi', 'Hạ chậm 2 giây, đẩy lên dứt khoát'], badTxt: 'Hông rơi xuống thấp hơn đường vai–gót.',
    track: { m: 'elbow', rest: 158, peak: 85, ori: 'flat', checks: [body] } },
  pike_pushup: { g: { w: .27, fl: .6, hand: 'flat', st: .12, yaw: 30 }, at: 'h', name: 'Hít đất chữ V', mus: ['shoulder'], sec: ['triceps', 'core'], need: [], unit: 'rep', r: [5, 12], tempo: T.std,
    pose: (p) => ({ hip: [mix(-.45, -.24, p), mix(.86, .70, p)], tor: mix(130, 135, p), h: [.08, .04], f: [-.85, .182], ft: 60 }),
    cues: ['Đẩy mông lên cao thành chữ V ngược', 'Đỉnh đầu hạ xuống phía trước hai tay', 'Khuỷu tay chĩa ra sau, không xòe'], track: { m: 'elbow', rest: 142, peak: 85, checks: [{ id: 'hipHigh', max: 135, msg: 'Đẩy mông cao hơn' }] } },
  db_press: { g: { w: .27, fl: .9, palm: 'pro', yaw: 55 }, at: 'h', name: 'Đẩy tạ qua đầu', mus: ['shoulder'], sec: ['triceps', 'core'], need: ['db'], db: 'h', unit: 'rep', r: [8, 15], kg: 6, tempo: [1.1, .3, 1.7, .4],
    pose: (p, _s, bad) => { const t = bad ? -20 * (.4 + .6 * p) : 0; const hip = [bad ? .06 : 0, .935], sh = add(hip, up(t), L.to); return { hip, tor: t, h: [sh[0] + mix(.12, .02, p), sh[1] + mix(.06, .545, p)], f: [0, .08] }; },
    cues: ['Siết mông và bụng trước khi đẩy', 'Đẩy tạ thẳng lên, tay sát tai', 'Hạ về ngang vai có kiểm soát'], badTxt: 'Ngả lưng ra sau để đẩy: ép lưng dưới. Giảm tạ.',
    track: { m: 'elbow', rest: 60, peak: 155, ori: 'up', checks: [{ id: 'lean', max: 14, msg: 'Đừng ngả lưng, siết bụng' }] } },
  db_floor_press: { g: { w: .27, fl: .8, palm: 'pro', st: .14, yaw: 20, el: 24 }, at: 'h', name: 'Đẩy ngực nằm sàn', mus: ['chest'], sec: ['triceps', 'shoulder'], need: ['db'], db: 'h', unit: 'rep', r: [8, 15], kg: 10, tempo: [1.1, .3, 1.7, .4],
    pose: (p) => ({ hip: [0, .11], tor: -90, h: [mix(-.24, -.5, p), mix(.37, .65, p)], f: [.55, .08] }),
    cues: ['Nằm ngửa, co gối, lưng áp sàn', 'Khuỷu tay chếch 45° so với thân', 'Đẩy tạ lên thẳng trên ngực, hạ tới khi khuỷu chạm sàn'], track: { m: 'elbow', rest: 95, peak: 155, ori: 'flat', checks: [] } },
  chair_dip: { g: { w: .25, fl: .1, hand: 'flat', yaw: -28 }, at: 'hp', name: 'Nhún tay sau với ghế', mus: ['triceps'], sec: ['chest', 'shoulder'], need: ['bench'], unit: 'rep', r: [8, 15], tempo: T.std,
    pose: (p) => ({ hip: [mix(.12, .16, p), mix(.50, .34, p)], tor: mix(-15, -12, p), h: [-.10, .46], f: [.88, .08], ft: -25 }), props: [{ t: 'box', x: -.24, y: .43, w: .42 }],
    cues: ['Lưng sát mép ghế', 'Khuỷu gập thẳng ra sau tới khoảng 90°', 'Vai hạ xa tai, đau vai thì dừng'], track: { m: 'elbow', rest: 145, peak: 98, checks: [{ id: 'lean', max: 38, msg: 'Giữ lưng thẳng, sát ghế' }] } },
  bar_dip: { g: { w: .29, fl: .15, free: 1, yaw: 42 }, at: 'p', name: 'Nhún xà kép', mus: ['chest', 'triceps'], sec: ['shoulder'], need: ['pbars'], unit: 'rep', r: [4, 12], tempo: T.std,
    pose: (p) => { const t = mix(5, 22, p), sh = [mix(0, .12, p), mix(1.68, 1.45, p)]; return { hip: add(sh, up(t), -L.to), tor: t, h: [0, 1.15], l: [8, -65], ft: 30 }; }, props: [{ t: 'rail', x: 0, y: 1.12, w: 1 }],
    cues: ['Khóa vai xuống, ngực hơi đổ về trước', 'Hạ tới khi khuỷu khoảng 90°', 'Đẩy lên thẳng tay, không đung đưa'], track: { m: 'elbow', rest: 155, peak: 95, ori: 'up', checks: [{ id: 'lean', max: 45, msg: 'Bớt đổ người về trước' }] } },
  db_triceps: { g: { fl: .35, gz: -1, palm: 'two', yaw: -32 }, at: 'h', name: 'Duỗi tay sau qua đầu', mus: ['triceps'], sec: ['core'], need: ['db'], db: 'h', unit: 'rep', r: [10, 15], kg: 6, tempo: [1.1, .3, 1.7, .4],
    pose: (p) => ({ hip: [0, .935], tor: 0, a: [172, mix(288, 177, p)], f: [0, .08] }),
    cues: ['Cầm một quả bằng hai tay, khuỷu sát tai', 'Chỉ cẳng tay di chuyển', 'Hạ sau gáy rồi duỗi thẳng hết'], track: { m: 'elbow', rest: 95, peak: 155, ori: 'up', checks: [{ id: 'lean', max: 14, msg: 'Đừng ngả lưng' }] } },
  lateral_raise: { g: { yaw: 72 }, at: 'h', name: 'Dang tạ ngang vai', mus: ['shoulder'], sec: [], need: ['db'], db: 'h', unit: 'rep', r: [10, 15], kg: 3, tempo: [1.1, .4, 1.8, .3],
    pose: (p) => ({ view: 'front', hip: [0, .94], abd: mix(17, 88, p), bend: -8, leg: 4 }),
    cues: ['Khuỷu hơi gập, dẫn bằng khuỷu', 'Nâng tới ngang vai là đủ', 'Hạ chậm gấp đôi lúc nâng'], track: { view: F, m: 'abd', rest: 16, peak: 80, ori: 'up', checks: [{ id: 'abdMax', max: 108, msg: 'Nâng ngang vai thôi' }, { id: 'sym', max: 24, msg: 'Hai tay nâng đều nhau' }] } },
  // ===== KÉO =====
  db_row: { g: { w: .30, fl: .25, yaw: -38, el: 20 }, at: 'h', name: 'Chèo tạ gập người', mus: ['back'], sec: ['biceps', 'shoulder'], need: ['db'], db: 'h', unit: 'rep', r: [8, 15], kg: 12, tempo: [1.1, .5, 1.7, .3],
    pose: (p, _s, bad) => { const t = bad ? mix(62, 36, p) : 65; return { hip: [-.16, .88], tor: t, curve: bad ? .07 : 0, hd: t - 10, a: [mix(0, bad ? -84 : -92, p), mix(0, -6, p)], f: [0, .08] }; },
    cues: ['Đẩy hông ra sau, lưng phẳng', 'Kéo khuỷu về phía hông, không kéo bằng tay', 'Ép hai bả vai lại 1 nhịp trên cùng'], badTxt: 'Cong lưng và giật thân lên để lấy đà.',
    track: { m: 'elbow', rest: 158, peak: 112, checks: [{ id: 'leanMin', min: 38, msg: 'Gập người thêm, giữ lưng phẳng' }, { id: 'swing', max: 17, msg: 'Đừng giật lưng lấy đà' }] } },
  db_pullover: { g: { fl: .3, gz: -1, palm: 'two', st: .14, yaw: 14, el: 26 }, at: 'h', name: 'Kéo tạ qua đầu nằm sàn', mus: ['back'], sec: ['chest', 'triceps'], need: ['db'], db: 'h', unit: 'rep', r: [10, 15], kg: 8, tempo: T.slow,
    pose: (p) => ({ hip: [0, .11], tor: -90, a: [mix(180, 252, p), mix(176, 250, p)], f: [.55, .08] }),
    cues: ['Cầm một quả bằng hai tay, khuỷu hơi cong', 'Hạ tạ ra sau đầu, sườn không bật lên', 'Kéo về bằng cơ xô, bên hông lưng'], track: { m: 'shoulder', rest: 95, peak: 150, ori: 'flat', checks: [] } },
  db_curl: { g: { w: .285, fl: .05, palm: 'supin', yaw: 48 }, at: 'h', name: 'Cuốn tạ tay trước', mus: ['biceps'], sec: [], need: ['db'], db: 'h', unit: 'rep', r: [8, 15], kg: 8, tempo: [1.1, .4, 1.8, .3],
    pose: (p, _s, bad) => ({ hip: [bad ? .07 * p : 0, .935], tor: bad ? -16 * p : 0, a: [mix(0, bad ? 48 : 10, p), mix(5, bad ? 150 : 138, p)], f: [0, .08] }),
    cues: ['Khuỷu ghim sát sườn', 'Cuốn hết tầm, siết một nhịp', 'Hạ chậm 2 giây, duỗi hết tay'], badTxt: 'Vung khuỷu ra trước và ngả lưng: đà làm hết việc.',
    track: { m: 'elbow', rest: 155, peak: 62, ori: 'up', checks: [{ id: 'armPin', max: 33, msg: 'Ghim khuỷu sát sườn' }, { id: 'lean', max: 12, msg: 'Đừng ngả lưng' }] } },
  prone_y: { g: { w: .42, st: .10, yaw: 26, el: 34, free: 1 }, at: 'h', name: 'Nằm sấp nâng tay chữ Y', mus: ['shoulder', 'back'], sec: [], need: [], unit: 'rep', r: [8, 15], tempo: [1.2, .8, 1.5, .3],
    pose: (p) => ({ hip: [0, .148], tor: mix(90, 86, p), hd: 76, a: [mix(90, 116, p), mix(88, 114, p)], l: [-89, -89], ft: 180 }),
    cues: ['Trán gần sàn, ngón cái chĩa lên trời', 'Nâng tay bằng bả vai, không ngóc cổ', 'Giữ 1 giây trên cùng'], track: null },
  superman: { g: { w: .24, palm: 'pro', st: .11, yaw: 24, el: 30, free: 1 }, at: 'h', name: 'Siêu nhân', mus: ['back', 'glute'], sec: ['ham'], need: [], unit: 'rep', r: [8, 15], tempo: [1.2, 1, 1.3, .3],
    pose: (p) => ({ hip: [0, .148], tor: mix(90, 76, p), hd: mix(78, 66, p), a: [mix(90, 108, p), mix(88, 106, p)], l: [mix(-89, -103, p), mix(-89, -105, p)], ft: 180 }),
    cues: ['Nâng cùng lúc tay, ngực và đùi', 'Mắt nhìn xuống sàn, cổ thẳng', 'Giữ 1 giây rồi hạ êm'], track: null },
  aussie_row: { g: { w: .29, fl: .7, palm: 'pro', free: 1, yaw: -30, el: 16 }, at: 'p', name: 'Kéo xà thấp', mus: ['back'], sec: ['biceps', 'core'], need: ['lowbar'], unit: 'rep', r: [6, 15], tempo: [1.1, .4, 1.8, .3],
    pose: (p) => { const y = mix(.42, .765, p), A = [1.3, .08], s = (y - .08) / 1.36, d = [-Math.sqrt(1 - s * s), s]; const hip = add(A, d, .86); return { hip, tor: torOf(hip, add(A, d, 1.36)), h: [.13, .96], f: A, ft: -70 }; }, props: [{ t: 'bar', x: .13, y: .98 }],
    cues: ['Người thẳng từ gót tới vai', 'Kéo ngực chạm xà', 'Xà càng thấp càng khó'], track: { m: 'elbow', rest: 155, peak: 80, checks: [{ ...body, up: true, sag: 'Nâng hông lên cho thẳng người', pike: 'Hạ hông cho thẳng người' }] } },
  neg_pullup: { g: { w: .33, fl: 1.1, palm: 'pro', free: 1, yaw: -52, el: 6 }, at: 'p', name: 'Hít xà hạ chậm', mus: ['back'], sec: ['biceps'], need: ['bar'], unit: 'rep', r: [3, 6], tempo: [4.5, .4, .8, .5],
    pose: (p) => ({ ...pull(1 - p) }), props: [{ t: 'bar', x: .1, y: 2.22 }],
    cues: ['Bật nhảy hoặc bước lên để cằm qua xà', 'Hạ xuống thật chậm, 4–5 giây', 'Thẳng tay hết rồi mới làm rep sau'], track: { m: 'elbow', rest: 62, peak: 152, ori: 'up', slow: 2.5, checks: [{ id: 'lean', max: 28, msg: 'Đừng đung đưa' }] } },
  pullup: { g: { w: .33, fl: 1.1, palm: 'pro', free: 1, yaw: -52, el: 6 }, at: 'p', name: 'Hít xà đơn', mus: ['back'], sec: ['biceps', 'core'], need: ['bar'], unit: 'rep', r: [3, 10], tempo: [1.1, .3, 1.9, .4],
    pose: (p, _s, bad) => pull(bad ? p * .5 : p), props: [{ t: 'bar', x: .1, y: 2.22 }],
    cues: ['Treo thẳng tay, hạ vai xuống trước', 'Kéo khuỷu về phía túi quần, cằm qua xà', 'Hạ chậm có kiểm soát'], badTxt: 'Kéo nửa vời: cằm chưa qua xà, rep này không được tính.',
    track: { m: 'elbow', rest: 152, peak: 68, ori: 'up', checks: [{ id: 'lean', max: 28, msg: 'Đừng đung đưa' }] } },
  dead_hang: { g: { w: .28, palm: 'pro', free: 1, yaw: -52, el: 6 }, at: 'p', name: 'Treo người trên xà', mus: ['back'], sec: ['shoulder'], need: ['bar'], unit: 'sec', r: [15, 45], tempo: T.hold,
    pose: (p) => pull(p * .015), props: [{ t: 'bar', x: .1, y: 2.22 }], cues: ['Nắm chắc, treo thẳng tay', 'Kéo nhẹ bả vai xuống, đừng thả lỏng vai', 'Thở đều'], track: null },
  // ===== CHÂN =====
  squat: { g: { w: [.28, .2], palm: 'pro', st: .20, ko: .45, toe: 20, yaw: 42 }, at: 'hp', name: 'Squat', mus: ['quad', 'glute'], sec: ['core'], need: [], unit: 'rep', r: [12, 20], tempo: T.std,
    pose: (p, _s, bad) => ({ hip: [mix(0, bad ? -.40 : -.30, p), mix(.93, bad ? .52 : .43, p)], tor: mix(0, bad ? 66 : 38, p), curve: bad ? .06 * p : 0, a: [mix(5, 88, p), mix(8, 90, p)], f: [0, .08] }),
    cues: ['Chân rộng bằng vai, mũi chân hơi xoay ra', 'Ngồi xuống như có ghế sau lưng, ngực mở', 'Đùi song song sàn, gối theo hướng mũi chân'], badTxt: 'Đổ gập người về trước, lưng cong, chưa đủ sâu.',
    track: { m: 'knee', rest: 162, peak: 88, checks: [{ id: 'lean', max: 54, msg: 'Nâng ngực lên' }] } },
  goblet_squat: { g: { fl: .3, gz: 1, palm: 'two', st: .22, ko: .62, toe: 20, yaw: 42 }, at: 'h', name: 'Squat ôm tạ', mus: ['quad', 'glute'], sec: ['core'], need: ['db'], db: 'v', unit: 'rep', r: [10, 20], kg: 12, tempo: T.std,
    pose: (p, _s, bad) => ({ hip: [mix(0, bad ? -.40 : -.29, p), mix(.93, bad ? .52 : .43, p)], tor: mix(0, bad ? 62 : 32, p), curve: bad ? .06 * p : 0, hr: [.23, mix(-.09, -.02, p)], f: [0, .08] }),
    cues: ['Ôm tạ dọc sát ngực', 'Khuỷu tay chạm mặt trong gối khi xuống', 'Đạp cả bàn chân để đứng lên'], badTxt: 'Đổ người về trước, tạ kéo cong lưng.',
    track: { m: 'knee', rest: 162, peak: 88, checks: [{ id: 'lean', max: 50, msg: 'Nâng ngực lên' }] } },
  reverse_lunge: { g: { w: .275, st: .10, yaw: 38 }, at: 'hp', name: 'Chùng chân lùi', mus: ['quad', 'glute'], sec: ['ham', 'core'], need: [], unit: 'rep', r: [8, 14], both: true, tempo: T.std,
    pose: (p, s, bad) => { const f = [0, .08], b = [-.80 * p, .08 + .09 * p + .1 * Math.sin(p * Math.PI)]; const base = { hip: [mix(0, -.28, p), mix(.93, .50, p)], tor: mix(0, bad ? 48 : 8, p), a: [mix(0, 5, p), mix(4, 40, p)] }; return s ? { ...base, f: b, ft: 55 * p, f2: f } : { ...base, f, f2: b, ft2: 55 * p }; },
    cues: ['Bước lùi dài, hạ thẳng xuống', 'Gối sau gần chạm sàn', 'Đạp gót chân trước để đứng lên, đổi chân mỗi rep'], badTxt: 'Đổ người về trước: mất lực mông, dễ mất thăng bằng.',
    track: { m: 'kneeMin', rest: 158, peak: 98, checks: [{ id: 'lean', max: 32, msg: 'Giữ thân thẳng đứng' }] } },
  bulgarian: { g: { w: .275, st: .10, yaw: 38 }, at: 'hp', name: 'Squat một chân gác ghế', mus: ['quad', 'glute'], sec: ['ham'], need: ['bench'], unit: 'rep', r: [6, 12], perSide: true, tempo: T.std,
    pose: (p) => ({ hip: [mix(0, -.06, p), mix(.90, .53, p)], tor: mix(4, 16, p), a: [mix(0, 0, p), 3], f: [.16, .08], f2: [-.60, .515], ft2: 165 }), props: [{ t: 'box', x: -.78, y: .43, w: .42 }],
    cues: ['Mu bàn chân sau gác lên ghế', 'Dồn lực vào chân trước', 'Hạ thẳng xuống tới khi đùi trước song song sàn'], track: { m: 'kneeFront', rest: 145, peak: 95, checks: [{ id: 'lean', max: 38, msg: 'Giữ ngực mở, bớt đổ người' }] } },
  db_rdl: { g: { w: .23, palm: 'pro', st: .12, yaw: -34 }, at: 'h', name: 'Gập hông với tạ', mus: ['ham', 'glute'], sec: ['back'], need: ['db'], db: 'h', unit: 'rep', r: [10, 15], kg: 12, tempo: T.slow,
    pose: (p, _s, bad) => ({ hip: [mix(0, bad ? -.08 : -.24, p), mix(.93, .885, p)], tor: mix(0, bad ? 82 : 74, p), curve: bad ? .11 * p : 0, hd: mix(0, bad ? 105 : 66, p), a: [mix(19, -8, p), mix(17, -8, p)], f: [0, .08] }),
    cues: ['Gối hơi chùng và giữ nguyên', 'Đẩy mông ra sau, tạ trượt sát đùi', 'Lưng phẳng, xuống tới khi căng đùi sau'], badTxt: 'Cong lưng để cúi: phải đẩy hông ra sau thay vì gập lưng.',
    track: { m: 'hip', rest: 162, peak: 102, checks: [{ id: 'kneeMinA', min: 128, msg: 'Đừng gập gối, đẩy hông ra sau' }] } },
  glute_bridge: { g: { w: .27, palm: 'pro', st: .14, yaw: -18, el: 12 }, at: 'h', name: 'Cầu mông', mus: ['glute'], sec: ['ham', 'core'], need: [], unit: 'rep', r: [12, 20], tempo: [1.1, .9, 1.4, .3],
    pose: (p, _s, bad) => { const f = mix(0, bad ? 14 : 34, p) / D; return { hip: [-.5 + .5 * Math.cos(f), .11 + .5 * Math.sin(f)], tor: -90 - f * D, hd: mix(-90, -80, p), a: [88, 88], f: [.36, .08] }; },
    cues: ['Nằm ngửa, co gối, bàn chân gần mông', 'Đẩy hông lên tới khi vai–hông–gối thẳng hàng', 'Siết mông 1 giây trên cùng'], badTxt: 'Đẩy nửa vời, hông chưa mở hết.',
    track: { m: 'hip', rest: 128, peak: 158, ori: 'flat', checks: [] } },
  calf_raise: { g: { w: .24, yaw: -48 }, at: 'hp', name: 'Nhón bắp chân', mus: ['calf'], sec: [], need: [], unit: 'rep', r: [15, 25], tempo: [1, .7, 1.5, .3],
    pose: (p) => ({ hip: [.03 * p, mix(.938, 1.03, p)], tor: 0, a: [3, 8], f: [mix(0, .03, p), mix(.08, .175, p)], ft: 38 * p }),
    cues: ['Nhón cao hết cỡ, dồn lực vào ngón cái', 'Giữ 1 nhịp trên cùng', 'Hạ gót thật chậm'], track: null },
  // ===== BỤNG =====
  plank: { g: { w: .20, fl: 0, palm: 'pro', st: .08, yaw: 40 }, at: 'h', name: 'Plank', mus: ['core'], sec: ['shoulder', 'glute'], need: [], unit: 'sec', r: [20, 60], tempo: T.hold,
    pose: (p, s, bad) => { const q = prone({ top: .395, bot: .388 })(p, s, bad); delete q.h; return { ...q, a: [0, 90] }; },
    cues: ['Khuỷu ngay dưới vai', 'Siết bụng, siết mông, thở đều', 'Người thẳng một đường, mắt nhìn sàn'], badTxt: 'Hông võng: bụng hết lực, lưng dưới gánh.',
    track: { hold: true, ori: 'flat', checks: [body] } },
  dead_bug: { g: { w: .20, st: .10, free: 1, yaw: 24, el: 24 }, at: 'h', name: 'Con bọ ngửa', mus: ['core'], sec: [], need: [], unit: 'rep', r: [8, 14], both: true, tempo: [1.6, .5, 1.3, .2],
    pose: (p, s) => { const e = [mix(178, 104, p), mix(88, 96, p)], r = [178, 88], ae = [mix(180, 248, p), mix(180, 246, p)], ar = [180, 180]; return { hip: [0, .11], tor: -90, l: s ? r : e, l2: s ? e : r, a: s ? ae : ar, a2: s ? ar : ae, ft: -60, ft2: -60 }; },
    cues: ['Lưng dưới ép sát sàn suốt bài', 'Duỗi tay và chân đối bên cùng lúc', 'Chậm, thở ra khi duỗi'], track: null },
  leg_raise: { g: { w: .27, palm: 'pro', st: .07, free: 1, yaw: 24, el: 24 }, at: 'h', name: 'Nằm nâng chân', mus: ['core'], sec: [], need: [], unit: 'rep', r: [8, 15], tempo: [1.1, .3, 2, .2],
    pose: (p) => ({ hip: [0, .11], tor: -90, a: [88, 88], l: [mix(95, 172, p), mix(95, 170, p)], ft: -50 }),
    cues: ['Lưng dưới ép sát sàn', 'Nâng chân tới vuông góc', 'Hạ chậm, gót không chạm sàn'], track: { m: 'hip', rest: 165, peak: 108, ori: 'flat', checks: [{ id: 'kneeMinA', min: 135, msg: 'Duỗi thẳng chân hơn' }] } },
  mountain_climber: { g: { w: .24, fl: .2, hand: 'flat', st: .09, yaw: 40 }, at: 'h', name: 'Leo núi', mus: ['core'], sec: ['shoulder', 'quad'], need: [], unit: 'sec', r: [20, 45], tempo: T.fast,
    pose: (p, s) => { const q = prone({})(0), A = q.f, sh = add(q.hip, up(q.tor), L.to), u = Math.sin(p * Math.PI), hip = [q.hip[0], q.hip[1] + .06 * u + .05 * p], th = mix(-76, 60, p), k = [th, th - mix(2, 142, p) - 48 * u], b = { ...q, hip, tor: torOf(hip, sh) }; return s ? { ...b, l2: k, fr2: 15, ft: 75 } : { ...b, f: null, l: k, fr: 15, f2: A, ft2: 75 }; },
    cues: ['Vai ngay trên cổ tay', 'Kéo gối về ngực, hông thấp', 'Giữ nhịp đều, đừng nín thở'], track: null },
  knee_raise: { g: { w: .28, palm: 'pro', free: 1, st: .09, yaw: 46, el: 6 }, at: 'p', name: 'Treo xà nâng gối', mus: ['core'], sec: ['back'], need: ['bar'], unit: 'rep', r: [6, 15], tempo: [1.1, .3, 1.6, .3],
    pose: (p) => ({ ...pull(0), l: [mix(4, 104, p), mix(-6, 8, p)], tor: mix(0, -8, p), hip: [mix(.07, .14, p), 1.17] }), props: [{ t: 'bar', x: .1, y: 2.22 }],
    cues: ['Treo thẳng tay, siết vai', 'Cuộn gối lên ngang hông, không vung', 'Hạ chậm'], track: { m: 'hip', rest: 160, peak: 95, ori: 'up', checks: [{ id: 'lean', max: 25, msg: 'Đừng đung đưa' }] } },
  // ===== KHỞI ĐỘNG / GIÃN =====
  jumping_jack: { g: { yaw: 72 }, at: 'hp', name: 'Bật nhảy dang tay', mus: ['calf', 'shoulder'], sec: ['quad'], need: [], unit: 'rep', r: [20, 40], warm: true, tempo: [.4, .05, .4, .05],
    pose: (p) => ({ view: 'front', hip: [0, .945 - .05 * p + .05 * Math.sin(p * Math.PI)], abd: mix(12, 160, p), bend: 6, leg: mix(2, 20, p) }),
    cues: ['Tiếp đất nhẹ bằng mũi chân', 'Tay vươn qua đầu', 'Giữ nhịp vừa phải để nóng người'], track: { view: F, m: 'abd', rest: 35, peak: 130, ori: 'up', free: true, checks: [] } },
  cat_cow: { g: { w: .20, hand: 'flat', st: .11, free: 1, yaw: 30 }, at: 'h', name: 'Mèo – bò', mus: ['back'], sec: ['core'], need: [], unit: 'sec', r: [30, 40], warm: true, tempo: [1.8, .4, 1.8, .4],
    pose: (p) => ({ hip: [0, .5], tor: 84, curve: mix(-.07, .1, p), hd: mix(58, 128, p), h: [.5, .04], l: [0, -88], ft: 180 }),
    cues: ['Hít vào: võng lưng, ngẩng đầu', 'Thở ra: cong lưng, cúi đầu', 'Di chuyển theo nhịp thở'], track: null },
  cobra: { g: { w: .25, hand: 'flat', st: .09, free: 1, yaw: 36 }, at: 'h', name: 'Rắn hổ mang', mus: ['core'], sec: ['back'], need: [], unit: 'sec', r: [30, 40], warm: true, tempo: T.hold,
    pose: (p) => ({ hip: [0, .137], tor: mix(80, 42, p), hd: mix(80, 22, p), h: [.40, .04], l: [-89, -89], ft: 180, curve: -.05 * p }),
    cues: ['Hông ở lại trên sàn', 'Đẩy ngực lên, vai xa tai', 'Đau lưng thì hạ thấp lại'], track: null },
  child_pose: { g: { w: .20, palm: 'pro', st: .12, free: 1, yaw: 26, el: 26 }, at: 'h', name: 'Tư thế em bé', mus: ['back'], sec: ['shoulder'], need: [], unit: 'sec', r: [30, 45], warm: true, tempo: T.hold,
    pose: (p) => ({ hip: [-.30, mix(.23, .21, p)], tor: mix(94, 97, p), hd: 96, a: [mix(82, 86, p), 88], l: [70, -92], ft: 180 }),
    cues: ['Mông ngồi về gót chân', 'Vươn dài hai tay', 'Thở sâu vào lưng'], track: null },
  hip_flexor: { g: { w: .20, palm: 'pro', st: .11, yaw: 40 }, at: 'h', name: 'Giãn hông quỳ một gối', mus: ['quad'], sec: ['glute'], need: [], unit: 'sec', r: [30, 40], warm: true, perSide: true, tempo: T.hold,
    pose: (p) => { const a = mix(18, 40, p) / D; return { hip: [-.25 + .44 * Math.sin(a), .06 + .44 * Math.cos(a)], tor: 0, f: [.42, .08], l2: [-a * D, -90], ft2: 170, hr: [.21, -.29] }; },
    cues: ['Siết mông chân sau', 'Đẩy hông về trước, lưng không ưỡn', 'Căng ở mặt trước đùi sau, đổi bên giữa giờ'], track: null },
  deep_squat: { g: { fl: .9, palm: 'two', st: .22, ko: .7, toe: 24, yaw: 48 }, at: 'hp', name: 'Ngồi xổm sâu', mus: ['glute'], sec: ['quad', 'calf'], need: [], unit: 'sec', r: [30, 45], warm: true, tempo: T.hold,
    pose: (p) => ({ hip: [mix(-.24, -.23, p), mix(.33, .30, p)], tor: 24, hr: [.29, -.03], f: [0, .08] }),
    cues: ['Gót chân chạm sàn', 'Khuỷu tay đẩy nhẹ hai gối ra', 'Ngực mở, thở đều'], track: null },
  // ===== CÔNG VIÊN: chỉ có bàn chân chạm đất =====
  wall_pushup: { g: { w: .28, fl: .8, hand: 'flat', wall: 1, st: .10, yaw: -10, el: 8 }, at: 'p', name: 'Chống đẩy vào tường, thân cây', mus: ['chest'], sec: ['triceps', 'shoulder'], need: [], unit: 'rep', r: [12, 25], tempo: T.std,
    pose: (p) => { const t = mix(11, 21.5, p), hip = add([-.62, .10], up(t), .86); return { hip, tor: t, h: [.17, 1.30], f: [-.62, .10], ft: 14 }; }, props: [{ t: 'wall', x: .19 }],
    cues: ['Hai tay ngang ngực, rộng hơn vai', 'Người thẳng một đường, nhón nhẹ gót', 'Đứng càng xa tường càng nặng'], track: { m: 'elbow', rest: 150, peak: 85, checks: [body] } },
  bench_pike: { g: { w: .27, fl: .6, hand: 'flat', st: .12, yaw: 30 }, at: 'p', name: 'Hít đất chữ V trên ghế', mus: ['shoulder'], sec: ['triceps', 'core'], need: ['bench'], unit: 'rep', r: [5, 12], tempo: T.std,
    pose: (p) => ({ hip: [mix(-.50, -.36, p), mix(.90, .84, p)], tor: mix(88, 101, p), hd: mix(95, 112, p), h: [.16, .47], f: [-.80, .11], ft: 14 }), props: [{ t: 'box', x: .24, y: .43, w: .42 }],
    cues: ['Tay chống mép ghế, mông đẩy cao', 'Hạ đầu về phía trước hai tay', 'Đẩy vai ra xa tai khi lên'], track: null },
  step_up: { g: { w: .275, st: .10, yaw: 38 }, at: 'p', name: 'Bước lên ghế', mus: ['quad', 'glute'], sec: ['calf'], need: ['bench'], unit: 'rep', r: [8, 15], perSide: true, tempo: [1.2, .4, 1.5, .4],
    pose: (p) => ({ hip: [mix(-.24, .12, p), mix(.90, 1.36, p)], tor: mix(12, 2, p), a: [mix(-10, 5, p), mix(5, 25, p)], f: [.14, .51], f2: [mix(-.36, .06, Math.max(0, (p - .4) / .6)), mix(.125, .62, Math.min(1, p / .75))], ft2: mix(18, 10, p) }), props: [{ t: 'box', x: .16, y: .43, w: .46 }],
    cues: ['Đặt cả bàn chân lên ghế', 'Đạp bằng chân trên, đừng bật chân dưới', 'Bước xuống chậm, có kiểm soát'], track: null },
  sl_rdl: { g: { w: .275, st: .06, yaw: -36, free: 1 }, at: 'p', name: 'Gập hông một chân', mus: ['ham', 'glute'], sec: ['core', 'back'], need: [], unit: 'rep', r: [8, 12], perSide: true, tempo: T.slow,
    pose: (p) => ({ hip: [mix(0, -.12, p), mix(.93, .91, p)], tor: mix(0, 76, p), hd: mix(0, 68, p), a: [mix(0, -4, p), mix(3, -2, p)], f: [0, .08], l2: [mix(-2, -78, p), mix(-30, -84, p)], fr2: mix(-25, 12, p) }),
    cues: ['Chân trụ hơi chùng gối', 'Thân và chân sau thành một đường thẳng', 'Khó giữ thăng bằng thì vịn nhẹ vào ghế'], track: null },
  chinup: { g: { w: .20, fl: .2, palm: 'sup', free: 1, yaw: 44, el: 6 }, at: 'p', name: 'Hít xà ngửa tay', mus: ['biceps', 'back'], sec: ['core'], need: ['bar'], unit: 'rep', r: [3, 10], tempo: [1.1, .3, 1.9, .4],
    pose: (p) => pull(p), props: [{ t: 'bar', x: .1, y: 2.22 }], cues: ['Lòng bàn tay hướng về mặt, rộng bằng vai', 'Kéo tới khi cằm qua xà', 'Chưa kéo nổi thì nhảy lên và hạ thật chậm'],
    track: { m: 'elbow', rest: 152, peak: 68, ori: 'up', checks: [{ id: 'lean', max: 28, msg: 'Đừng đung đưa' }] } },
  knee_drive: { g: { w: .24, st: .10, yaw: 44 }, at: 'p', name: 'Đứng nâng gối', mus: ['core'], sec: ['quad'], need: [], unit: 'rep', r: [16, 30], both: true, tempo: [.7, .4, .8, .2],
    pose: (p, s) => { const u = { l: [mix(2, 98, p), mix(-2, 6, p)], ft: 0 }, d = { l: [2, -3], ft: 0 }, a = [mix(0, 28, p), mix(10, 105, p)], b = [mix(0, -30, p), mix(10, 60, p)]; return s ? { hip: [0, .938], tor: 0, l: d.l, l2: u.l, ft: 0, ft2: 0, a, a2: b } : { hip: [0, .938], tor: 0, l: u.l, l2: d.l, ft: 0, ft2: 0, a: b, a2: a }; },
    cues: ['Đứng thẳng, siết bụng', 'Kéo gối lên ngang hông, giữ một nhịp', 'Đổi chân, không ngả lưng'], track: null },
  fwd_fold: { g: { w: .20, st: .11, yaw: -36 }, at: 'p', name: 'Đứng gập người', mus: ['ham'], sec: ['back', 'calf'], need: [], unit: 'sec', r: [30, 40], warm: true, tempo: T.hold,
    pose: (p) => ({ hip: [mix(-.10, -.13, p), .92], tor: mix(90, 102, p), hd: mix(104, 128, p), a: [mix(-6, -12, p), mix(6, 10, p)], f: [0, .08], curve: .04 }),
    cues: ['Gối hơi chùng', 'Thả lỏng cổ và hai tay', 'Thở ra, để người rơi sâu dần'], track: null },
  lunge_stretch: { g: { w: .20, palm: 'pro', st: .11, yaw: 40 }, at: 'p', name: 'Đứng tấn giãn hông', mus: ['quad'], sec: ['calf', 'glute'], need: [], unit: 'sec', r: [30, 40], warm: true, perSide: true, tempo: T.hold,
    pose: (p) => ({ hip: [mix(-.10, -.06, p), mix(.76, .70, p)], tor: 0, f: [.36, .08], f2: [-.68, .16], ft2: 48, hr: [.14, -.37] }),
    cues: ['Bước dài, gối sau không chạm đất', 'Siết mông chân sau, đẩy hông tới', 'Đổi bên giữa giờ'], track: null },
  reach: { g: { w: [.28, .17], st: .13, yaw: 46 }, at: 'p', name: 'Vươn tay mở ngực', mus: ['shoulder', 'chest'], sec: ['core'], need: [], unit: 'sec', r: [30, 40], warm: true, tempo: T.hold,
    pose: (p) => ({ hip: [mix(0, .05, p), .935], tor: mix(0, -9, p), hd: mix(0, -20, p), a: [mix(10, 184, p), mix(16, 190, p)], f: [0, .08] }),
    cues: ['Hít vào, vươn hai tay qua đầu', 'Mở ngực, siết mông giữ lưng dưới', 'Thở ra, hạ tay xuống'], track: null },
};
function pull(p) { return { hip: [mix(.08, -.045, p) - .05 * Math.sin(p * Math.PI), mix(1.16, 1.53, p)], tor: mix(0, -4, p), h: [.1, 2.2], l: [6, mix(-15, -35, p)], fr: 34, hd: mix(0, -12, p) }; }
for (const [id, e] of Object.entries(EX)) e.id = id;

export const MUS = { chest: 'Ngực', back: 'Lưng', shoulder: 'Vai', biceps: 'Tay trước', triceps: 'Tay sau', core: 'Bụng', glute: 'Mông', quad: 'Đùi trước', ham: 'Đùi sau', calf: 'Bắp chân' };
export const WHERE = { home: 'Ở nhà', park: 'Công viên' };
export const isAt = (e, loc) => e.at.includes(loc === 'park' ? 'p' : 'h');
export const EQ = { db: 'Tạ đơn (tối đa 12 kg)', bench: 'Ghế, bục chắc chắn', bar: 'Xà đơn cao', lowbar: 'Xà thấp ngang hông', pbars: 'Xà kép' };
