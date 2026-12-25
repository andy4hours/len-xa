import { test } from 'node:test'; import assert from 'node:assert/strict';
import { EX } from '../js/exercises.js'; import { pose3, V } from '../js/pose3.js'; import { check } from '../tools/collide.mjs';
export const run = part => Object.entries(EX).filter((_, i) => i % 3 === part).forEach(([id, e]) => {
  test(`người mẫu ${id}: không xuyên tay, thân, sàn, dụng cụ; tay không tuột`, () => { for (const s of e.both ? [0, 1] : [0]) for (const p of [0, .25, .5, .75, 1]) assert.deepEqual(check(e, p, s).out, {}, `p=${p} bên=${s}`); });
  test(`người mẫu ${id}: chuyển động liền mạch, khớp trong giới hạn`, () => {
    for (const s of e.both ? [0, 1] : [0]) { let old; for (let i = 0; i <= 50; i++) { const R = pose3(e, i / 50, s); for (const S of ['L', 'R']) { const f = R.info[S]; assert.ok(f.elbow <= 180.01 && f.elbow > 25, `khuỷu ${f.elbow}`); assert.ok(f.ankle >= -35.01 && f.ankle <= 72.01, `cổ chân ${f.ankle}`); }
      if (old) for (const [n, b] of Object.entries(R.bones)) { const d = Math.max(...[0, 1, 2].map(k => Math.acos(Math.min(1, V.d(b.R[k], old[n].R[k]))) * 180 / Math.PI)); assert.ok(d < 14, `${n} giật ${d.toFixed(0)}° ở p=${i / 50}`); } old = R.bones; } }
  });
});
