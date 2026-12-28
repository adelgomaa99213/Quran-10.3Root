// Build-time only. Source: MoKhawatmi/tajweed-mushaf-verse-maps (master).
// Images and polygon maps are one matched edition; never mix with QCF or other scans.
// Local override: assets/mushaf-mokhawatmi/001.webp ... 604.webp (أو p_1.webp ... p_604.webp)
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { COUNTS, TOTAL_AYAHS } from '../src/meta.js';

const ROOT = 'https://raw.githubusercontent.com/MoKhawatmi/tajweed-mushaf-verse-maps/master';
const IMAGE_BASE = `${ROOT}/Quran%20Pages%20Images`;
const MAP_URL = `${ROOT}/versePolygons.min.json`;
const OUT = 'public/mushaf';
const LOCAL = 'assets/mushaf-mokhawatmi';
const LOCAL_MAP = path.join(LOCAL,'versePolygons.min.json');
const EDITION = 'mokhawatmi-tajweed-740x1150-v1';
const EXPECTED = 604, WIDTH = 740, HEIGHT = 1150;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const validWebp = b => b.length >= 16 && b.toString('ascii',0,4)==='RIFF' && b.toString('ascii',8,12)==='WEBP';
function webpSize(b) {
  const chunk=b.toString('ascii',12,16);
  if(chunk==='VP8X' && b.length>=30) return {width:1+b[24]+(b[25]<<8)+(b[26]<<16),height:1+b[27]+(b[28]<<8)+(b[29]<<16)};
  if(chunk==='VP8L' && b.length>=25 && b[20]===0x2f) return {width:1+b[21]+((b[22]&0x3f)<<8),height:1+((b[22]>>6)|(b[23]<<2)|((b[24]&0x0f)<<10))};
  if(chunk==='VP8 ' && b.length>=30 && b[23]===0x9d && b[24]===0x01 && b[25]===0x2a) return {width:(b[26]|(b[27]<<8))&0x3fff,height:(b[28]|(b[29]<<8))&0x3fff};
  return null;
}
async function get(url, label) {
  let last;
  for (let attempt=1; attempt<=4; attempt++) {
    try {
      const r=await fetch(url,{redirect:'follow'});
      if(!r.ok) throw new Error(`HTTP ${r.status}`);
      return new Uint8Array(await r.arrayBuffer());
    } catch(e) { last=e; if(attempt<4) await sleep(500*attempt); }
  }
  throw new Error(`${label}: ${last?.message || 'فشل التنزيل'}`);
}
function keyFromSerial(serial) {
  let n=serial;
  for(let s=0;s<COUNTS.length;s++) { if(n<=COUNTS[s]) return `${s+1}:${n}`; n-=COUNTS[s]; }
  throw new Error(`رقم آية تسلسلي خارج المصحف: ${serial}`);
}
await fs.mkdir(OUT,{recursive:true});
let mapBytes;
try { mapBytes=await fs.readFile(LOCAL_MAP); }
catch {
  try { mapBytes=await get(MAP_URL,'versePolygons.min.json'); }
  catch(e) { throw new Error(`${e.message}\nضع ملف الخرائط المطابق في ${LOCAL_MAP} والصفحات (001.webp…604.webp أو p_1.webp…p_604.webp) في ${LOCAL}/ ثم أعد البناء. لا يوجد بديل بخط عثماني.`); }
}
let raw;
try { raw=JSON.parse(new TextDecoder().decode(mapBytes)); } catch { throw new Error('ملف خرائط الآيات ليس JSON صالحاً.'); }
if(raw.w!==WIDTH || raw.h!==HEIGHT || !raw.p || typeof raw.p!=='object')
  throw new Error(`أبعاد/بنية خريطة الآيات غير متوقعة؛ المتوقع ${WIDTH}×${HEIGHT}.`);
const seen=new Set(), normalized={edition:EDITION,coordinateSystem:'image-pixels',source:MAP_URL,pages:{}};
for(let page=1;page<=EXPECTED;page++) {
  const entries=raw.p[String(page)];
  if(!entries || typeof entries!=='object') throw new Error(`خريطة الصفحة ${page} مفقودة.`);
  const ayahs=[];
  for(const [serialText,polys] of Object.entries(entries)) {
    const serial=Number(serialText);
    if(!Number.isInteger(serial)||serial<1||serial>TOTAL_AYAHS||seen.has(serial)) throw new Error(`رقم آية غير صالح/مكرر: ${serialText}`);
    if(!Array.isArray(polys)||!polys.length) throw new Error(`مضلعات الآية ${serial} مفقودة.`);
    const segments=polys.map((flat,idx)=>{
      if(!Array.isArray(flat)||flat.length<6||flat.length%2) throw new Error(`مضلع غير صالح للآية ${serial} (${idx}).`);
      const points=[];
      for(let i=0;i<flat.length;i+=2) {
        const x=Number(flat[i]),y=Number(flat[i+1]);
        if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>WIDTH||y>HEIGHT) throw new Error(`نقطة خارج الصورة للآية ${serial}.`);
        points.push({x,y});
      }
      return {points};
    });
    const all=segments.flatMap(s=>s.points), xs=all.map(p=>p.x), ys=all.map(p=>p.y);
    const bbox={x:Math.min(...xs),y:Math.min(...ys),width:Math.max(...xs)-Math.min(...xs),height:Math.max(...ys)-Math.min(...ys)};
    ayahs.push({key:keyFromSerial(serial),serial,bbox,segments}); seen.add(serial);
  }
  ayahs.sort((a,b)=>a.serial-b.serial);
  normalized.pages[String(page)]={width:WIDTH,height:HEIGHT,ayahs};
}
if(Object.keys(raw.p).length!==EXPECTED) throw new Error(`عدد صفحات الخرائط ${Object.keys(raw.p).length}/${EXPECTED}.`);
if(seen.size!==TOTAL_AYAHS) throw new Error(`تغطية الآيات ${seen.size}/${TOTAL_AYAHS}.`);
for(let n=1;n<=EXPECTED;n++) {
  const filename=`p_${n}.webp`, local=path.join(LOCAL,`${String(n).padStart(3,'0')}.webp`), localAlt=path.join(LOCAL,filename), dest=path.join(OUT,`${String(n).padStart(3,'0')}.webp`);
  let bytes;
  try { bytes=await fs.readFile(local).catch(()=>fs.readFile(localAlt)); }
  catch {
    try { bytes=await get(`${IMAGE_BASE}/${encodeURIComponent(filename)}`,filename); }
    catch(e) { throw new Error(`${e.message}\nإذا تعذر التنزيل، ضع الصفحة في ${local} (أو ${localAlt}) ثم أعد البناء. لا يوجد بديل بخط عثماني.`); }
  }
  if(!validWebp(Buffer.from(bytes))) throw new Error(`${filename}: الملف ليس WebP صالحاً؛ المسار المحلي المتوقع ${local} أو ${localAlt}`);
  const size=webpSize(Buffer.from(bytes));
  if(!size||size.width!==WIDTH||size.height!==HEIGHT) throw new Error(`${filename}: أبعاد الصورة ${size?.width||'?'}×${size?.height||'?'} لا تطابق ${WIDTH}×${HEIGHT}؛ تحقق من ${local}`);
  await fs.writeFile(dest,bytes);
  if(n%50===0||n===EXPECTED) console.log(`صور مصحف التجويد: ${n}/${EXPECTED}`);
}
await fs.mkdir('public/data',{recursive:true});
await fs.writeFile('public/data/ayah-boxes.json',JSON.stringify(normalized));
const hashes={}; let total=0;
for(let n=1;n<=EXPECTED;n++) { const b=await fs.readFile(path.join(OUT,`${String(n).padStart(3,'0')}.webp`)); hashes[n]=createHash('sha256').update(b).digest('hex'); total+=b.length; }
await fs.writeFile(path.join(OUT,'manifest.json'),JSON.stringify({edition:EDITION,totalPages:EXPECTED,width:WIDTH,height:HEIGHT,format:'webp',source:IMAGE_BASE,coordinateSource:MAP_URL,bytes:total,sha256:hashes},null,2));
console.log(`✓ اكتملت الصور والخرائط: 604 صفحة و${seen.size} آية (${(total/1048576).toFixed(1)} MiB).`);
console.warn('تنبيه ترخيص: المستودع لا يعرض ملف LICENSE واضحاً؛ لا تنشر الصور المضمّنة قبل الحصول على إذن إعادة التوزيع من صاحب الحقوق.');
