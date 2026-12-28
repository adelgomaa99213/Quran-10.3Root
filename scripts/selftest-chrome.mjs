// اختبار منطق أزرار القراءة: إخفاء تلقائي بعد 3 ثوانٍ، واللمس يبدّل الظهور.
import assert from 'node:assert/strict';
import { createChrome, CHROME_HIDE_MS } from '../src/chrome.js';

let now = 0, seq = 0; const timers = new Map(); const states = [];
const setTimer = (fn, ms) => { timers.set(++seq, { fn, at: now + ms }); return seq; };
const clearTimer = id => timers.delete(id);
const advance = ms => { now += ms; for (const [id, t] of [...timers]) if (t.at <= now) { timers.delete(id); t.fn(); } };
const c = createChrome({ apply: v => states.push(v), setTimer, clearTimer });

assert.equal(CHROME_HIDE_MS, 3000);
c.show(); assert.equal(c.visible, true);
advance(2999); assert.equal(c.visible, true, 'تبقى ظاهرة قبل انقضاء 3 ثوانٍ');
advance(1); assert.equal(c.visible, false, 'تختفي بعد 3 ثوانٍ من عدم التفاعل');

c.toggle(); assert.equal(c.visible, true, 'اللمس يُظهرها فوراً');
c.toggle(); assert.equal(c.visible, false, 'اللمس مرة أخرى يخفيها فوراً');
assert.equal(timers.size, 0, 'لا مؤقّت معلّق وهي مخفية');

c.show(); advance(2000); c.touch(); advance(2000);
assert.equal(c.visible, true, 'التفاعل مع الأزرار يعيد بدء المهلة');
advance(1000); assert.equal(c.visible, false);

c.show(); c.hide(); advance(5000); assert.equal(c.visible, false, 'الإخفاء عند التمرير لا يعيد إظهارها');
c.touch(); assert.equal(timers.size, 0);
assert.deepEqual(states.slice(0, 4), [true, false, true, false]);
console.log('chrome selftest OK');
