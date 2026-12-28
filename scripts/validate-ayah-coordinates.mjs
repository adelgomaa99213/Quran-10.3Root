// Validate exact-edition polygons for every page and every Quran verse.
import fs from 'node:fs/promises';
const file='public/data/ayah-boxes.json', edition='mokhawatmi-tajweed-740x1150-v1';
let d;
try { d=JSON.parse(await fs.readFile(file,'utf8')); }
catch { throw new Error(`ملف خرائط الآيات غير موجود: ${file}. شغّل npm run fetch-mushaf-images؛ لن نستخدم إحداثيات طبعة أخرى.`); }
if(d.edition!==edition||d.coordinateSystem!=='image-pixels') throw new Error('إصدار خرائط الآيات لا يطابق صور MoKhawatmi.');
const seen=new Set();
for(let n=1;n<=604;n++) {
 const p=d.pages?.[String(n)];
 if(!p||p.width!==740||p.height!==1150||!Array.isArray(p.ayahs)) throw new Error(`بيانات الصفحة ${n} ناقصة أو أبعادها خاطئة.`);
 for(const a of p.ayahs) {
  if(!/^\d{1,3}:\d{1,3}$/.test(a.key)||seen.has(a.key)) throw new Error(`مفتاح آية مفقود/مكرر: ${a.key}`);
  seen.add(a.key);
  if(!Array.isArray(a.segments)||!a.segments.length) throw new Error(`مضلعات الآية ${a.key} مفقودة.`);
  for(const poly of a.segments) {
   if(!Array.isArray(poly.points)||poly.points.length<3||poly.points.some(q=>!Number.isFinite(q.x)||!Number.isFinite(q.y)||q.x<0||q.y<0||q.x>p.width||q.y>p.height)) throw new Error(`مضلع خارج حدود الصفحة أو غير صالح: ${a.key} / ${n}`);
  }
 }
}
if(seen.size!==6236) throw new Error(`تغطية الخرائط ${seen.size}/6236 آية.`);
console.log('✓ خرائط 6,236 آية و604 صفحة صالحة ومطابقة لإصدار الصور.');
