// يجلب بيانات الربط والفهرس فقط؛ صور المصحف تُجهّز عبر fetch-mushaf-images.mjs.
import fs from 'node:fs/promises';
import { pageUrl, slimPage } from '../src/slim.js';
import { PAGES, TOTAL_PAGES, TOTAL_AYAHS } from '../src/meta.js';

const out = 'public/data';
await fs.mkdir(`${out}/pages`, { recursive: true });

async function get(url, tries = 4) {
  for (let i = 1; i <= tries; i++) {
    try { const r = await fetch(url); if (r.ok) return r; throw new Error(`HTTP ${r.status}`); }
    catch (e) { if (i === tries) throw new Error(`${url} → ${e.message}`); await new Promise(r => setTimeout(r, 800 * i)); }
  }
}

// نثبت تخطيط QPC Tajweed V4؛ لا نمزج صفحات تخطيطين مختلفين.
const layout = 19;
async function fetchPage(n) {
  try {
    const j = await (await get(pageUrl(n, layout))).json();
    const d = slimPage(j, layout);
    if (d.v.length) return d;
  } catch (e) {
    throw new Error(`تعذّر جلب بيانات الصفحة ${n} من تخطيط التجويد QPC V4 (mushaf=19): ${e.message}`);
  }
  throw new Error(`بيانات الصفحة ${n} فارغة في تخطيط التجويد QPC V4`);
}
const all = new Array(TOTAL_PAGES + 1);
let next = 1, done = 0;
await Promise.all(Array.from({ length: 3 }, async () => {
  while (next <= TOTAL_PAGES) {
    const n = next++;
    all[n] = await fetchPage(n);
    await fs.writeFile(`${out}/pages/${n}.json`, JSON.stringify(all[n]));
    if (++done % 50 === 0) console.log(`  ${done}/${TOTAL_PAGES}`);
  }
}));

// 2) التحقق: 604 صفحة، 6236 آية، وبدايات السور في صفحاتها
const seen = new Set(); const firstPage = {};
for (let n = 1; n <= TOTAL_PAGES; n++) for (const v of all[n].v) { seen.add(v.k); if (v.n === 1) firstPage[+v.k.split(':')[0]] = n; }
if (seen.size !== TOTAL_AYAHS) throw new Error(`عدد الآيات ${seen.size} ≠ ${TOTAL_AYAHS}`);
const bad = PAGES.map((p, i) => [i + 1, p, firstPage[i + 1]]).filter(([, a, b]) => a !== b);
if (bad.length) console.warn('⚠ اختلاف في صفحات بدايات السور (سورة، المتوقع، الفعلي):', bad);
console.log(`✓ ${TOTAL_PAGES} صفحة، ${seen.size} آية`);

// 3) فهرس الأجزاء والأحزاب والأرباع (من بيانات الآيات نفسها)
const juz = {}, hizb = {}, rub = {};
for (let n = 1; n <= TOTAL_PAGES; n++) for (const v of all[n].v) { if (v.j && !juz[v.j]) juz[v.j] = [n, v.k]; if (v.h && !hizb[v.h]) hizb[v.h] = [n, v.k]; if (v.r && !rub[v.r]) rub[v.r] = [n, v.k]; }
if (Object.keys(juz).length !== 30 || Object.keys(hizb).length !== 60 || Object.keys(rub).length !== 240)
  throw new Error(`فهرس ناقص: أجزاء ${Object.keys(juz).length}/30، أحزاب ${Object.keys(hizb).length}/60، أرباع ${Object.keys(rub).length}/240`);
await fs.writeFile(`${out}/index.json`, JSON.stringify({ layout, juz, hizb, rub }));
console.log(`✓ index.json (أجزاء: ${Object.keys(juz).length}، أحزاب: ${Object.keys(hizb).length})`);

