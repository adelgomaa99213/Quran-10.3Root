// اختبار ذاتي للوحدات النقية (بدون شبكة): node scripts/selftest.mjs
import assert from 'node:assert/strict';
import { tajweedWords } from '../src/tajweed.js';
import { buildRows } from '../src/layout.js';
import { COUNTS, NAMES, PAGES, TOTAL_AYAHS, keyAfter, keyBefore } from '../src/meta.js';

assert.equal(NAMES.length, 114); assert.equal(PAGES.length, 114);
assert.equal(COUNTS.reduce((a, b) => a + b, 0), TOTAL_AYAHS);
assert.equal(keyAfter('2:286'), '3:1'); assert.equal(keyAfter('114:6'), null); assert.equal(keyBefore('3:1'), '2:286');

const tw = tajweedWords('بِسْمِ <tajweed class=ham_wasl>ٱ</tajweed>للَّهِ <tajweed class=ghunnah>نّ</tajweed> <span class=end>١</span>');
assert.equal(tw.length, 3); assert.ok(tw[1].includes('tj-ham_wasl')); assert.ok(tw[2].includes('tj-ghunnah'));
const spanning = tajweedWords('<tajweed class=idgham_ghunnah>ن م</tajweed> ب');
assert.equal(spanning.length, 3); assert.ok(spanning[1].startsWith('<i class="tj-idgham_ghunnah">'));

// صفحة 2 مصغّرة: ترويسة (سطر1) + بسملة (سطر2) + نص من السطر 3
const v = { k: '2:1', n: 1, w: [['a', 'الم', 3, 0, 2], ['b', '١', 3, 1, 2]] };
const rows = buildRows([v], 2);
assert.equal(rows.length, 8); assert.equal(rows[0].type, 'hdr'); assert.equal(rows[0].surah, 2); assert.equal(rows[1].type, 'bsm'); assert.equal(rows[2].words.length, 2);
const f = buildRows([{ k: '1:1', n: 1, w: [['a', 'x', 2, 0, 1]] }], 1);
assert.equal(f[0].type, 'hdr'); assert.equal(f[1].type, 'text');
const t = buildRows([{ k: '9:1', n: 1, w: [['a', 'x', 5, 0, 187]] }], 187);
assert.equal(t[3].type, 'hdr'); assert.equal(t[2].type, 'blank');
console.log('selftest OK');
