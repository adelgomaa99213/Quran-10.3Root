// اختبار منطق التكرار في Player بمحاكاة Audio.
import assert from 'node:assert/strict';
const played = [];
globalThis.Audio = class { constructor() { this.listeners = {}; } play() { played.push(this.src); return Promise.resolve(); } pause() {} };
const { Player } = await import('../src/player.js');

async function run(opts) {
  played.length = 0;
  const p = new Player(() => {}, e => { throw new Error(e); });
  p.start({ folder: 'X', ...opts });
  let guard = 0;
  while (p.playing && guard++ < 500) p.a.onended();
  return played.filter(u => u && u.includes('/X/')).map(u => u.split('/').pop().replace('.mp3', ''));
}
// آية واحدة × 3
assert.deepEqual(await run({ from: '1:2', to: '1:2', ayahRepeat: 3, rangeRepeat: 1 }), ['001002', '001002', '001002']);
// نطاق 1:1..1:3، كل آية ×2، النطاق ×2
const r = await run({ from: '1:1', to: '1:3', ayahRepeat: 2, rangeRepeat: 2 });
assert.equal(r.length, 12); assert.deepEqual(r.slice(0, 6), ['001001', '001001', '001002', '001002', '001003', '001003']);
// سورة الإخلاص كاملة مرتين
assert.equal((await run({ from: '112:1', to: '112:4', ayahRepeat: 1, rangeRepeat: 2 })).length, 8);
// عبور حدود السور
assert.deepEqual(await run({ from: '1:7', to: '2:1', ayahRepeat: 1, rangeRepeat: 1 }), ['001007', '002001']);
// ∞ (0) ثم إيقاف يدوي
const p = new Player(() => {}, () => {}); p.start({ folder: 'X', from: '1:1', to: '1:1', ayahRepeat: 0, rangeRepeat: 1 });
for (let i = 0; i < 20; i++) p.a.onended(); assert.ok(p.playing && p.aRep > 15); p.stop(); assert.equal(p.playing, false);
console.log('player selftest OK');
