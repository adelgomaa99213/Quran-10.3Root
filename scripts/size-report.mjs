// تقرير أحجام لمعرفة سبب كبر الحزمة. الاستخدام: node scripts/size-report.mjs [مجلد_android_اختياري]
import fs from 'node:fs/promises';
import path from 'node:path';
async function size(p) {
  try { const st = await fs.stat(p); if (!st.isDirectory()) return st.size;
    let t = 0; for (const e of await fs.readdir(p)) t += await size(path.join(p, e)); return t; } catch { return 0; }
}
const mb = x => (x / 1048576).toFixed(1).padStart(7) + ' MiB';
const rows = [['صور المصحف public/mushaf', 'public/mushaf'], ['بيانات الصفحات public/data/pages', 'public/data/pages'], ['خرائط الآيات ayah-boxes.json', 'public/data/ayah-boxes.json'],
  ['كل public/data', 'public/data'], ['ناتج الويب dist', 'dist']];
console.log('| البند | الحجم |\n|---|---|');
for (const [l, p] of rows) console.log(`| ${l} | ${mb(await size(p)).trim()} |`);
const out = process.argv[2] || 'android/app/build/outputs';
for (const sub of ['apk/release', 'bundle/release']) {
  try { for (const f of await fs.readdir(path.join(out, sub))) if (/\.(apk|aab)$/.test(f)) console.log(`| ${f} | ${mb(await size(path.join(out, sub, f))).trim()} |`); } catch {}
}
