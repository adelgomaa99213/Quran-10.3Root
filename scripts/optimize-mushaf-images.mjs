// تحسين حجم صفحات المصحف (WebP) أثناء البناء دون المساس بالجودة.
//  • مصدر lossless  ← إعادة ترميز lossless بأعلى جهد؛ تُقبل فقط إذا كانت البكسلات مطابقة 100% وحجمها أصغر.
//  • مصدر lossy     ← لا يُعاد ضغطه افتراضياً (إعادة الضغط تُضيف فقداً جديداً).
//                     يمكن تفعيله صراحةً: MUSHAF_IMAGE_OPT=lossy، ولا يُقبل إلا إذا PSNR ≥ MUSHAF_MIN_PSNR (الافتراضي 46dB).
//  • MUSHAF_IMAGE_OPT=off لتعطيل الخطوة. إن لم تتوفر sharp تُتخطّى الخطوة بتحذير ولا يتوقف البناء.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

const DIR = process.env.MUSHAF_OUT_DIR || 'public/mushaf';
const WIDTH = 740, HEIGHT = 1150, TOTAL = 604;
const MODE = (process.env.MUSHAF_IMAGE_OPT || 'lossless').toLowerCase();
const LOSSY_Q = Number(process.env.MUSHAF_LOSSY_QUALITY || 88);
const MIN_PSNR = Number(process.env.MUSHAF_MIN_PSNR || 46);
const MIN_GAIN = 0.03;   // لا نستبدل الملف إلا إذا وفّرنا ≥ 3%

if (MODE === 'off') { console.log('تحسين الصور: معطّل (MUSHAF_IMAGE_OPT=off).'); process.exit(0); }
let sharp;
try { sharp = (await import('sharp')).default; }
catch { console.warn('⚠ مكتبة sharp غير متوفرة: تُخطّى خطوة تحسين الصور (الصور الأصلية تبقى كما هي).'); process.exit(0); }

// يحدد نوع ترميز WebP عبر المرور على الـ chunks: 'lossless' | 'lossy' | null
function webpKind(b) {
  if (b.length < 20 || b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null;
  for (let o = 12; o + 8 <= b.length;) {
    const tag = b.toString('ascii', o, o + 4), size = b.readUInt32LE(o + 4);
    if (tag === 'VP8L') return 'lossless';
    if (tag === 'VP8 ') return 'lossy';
    o += 8 + size + (size & 1);
  }
  return null;
}
function psnr(a, b) {
  if (a.length !== b.length) return 0;
  let se = 0; for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; se += d * d; }
  return se === 0 ? Infinity : 10 * Math.log10(255 * 255 / (se / a.length));
}
const rawOf = async input => { const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, info }; };

const stats = { lossless: 0, lossy: 0, replaced: 0, kept: 0, before: 0, after: 0, rejected: 0 };
const files = [];
for (let n = 1; n <= TOTAL; n++) files.push(path.join(DIR, `${String(n).padStart(3, '0')}.webp`));

async function optimizeOne(file) {
  let src;
  try { src = await fs.readFile(file); } catch { throw new Error(`صفحة مفقودة: ${file}`); }
  stats.before += src.length;
  const kind = webpKind(src);
  if (!kind) throw new Error(`${file}: ليس WebP صالحاً.`);
  stats[kind]++;
  const meta = await sharp(src).metadata();
  if (meta.width !== WIDTH || meta.height !== HEIGHT) throw new Error(`${file}: الأبعاد ${meta.width}×${meta.height} ≠ ${WIDTH}×${HEIGHT}.`);
  let best = null;
  if (kind === 'lossless') {
    const orig = await rawOf(src);
    const out = await sharp(orig.data, { raw: orig.info }).webp({ lossless: true, effort: 6 }).toBuffer();
    const back = await rawOf(out);
    if (back.data.equals(orig.data)) best = out; else stats.rejected++;       // لا نقبل أي اختلاف بكسل واحد
  } else if (MODE === 'lossy') {
    const orig = await rawOf(src);
    const out = await sharp(orig.data, { raw: orig.info }).webp({ quality: LOSSY_Q, effort: 6, smartSubsample: true }).toBuffer();
    const back = await rawOf(out);
    if (back.info.width === WIDTH && back.info.height === HEIGHT && psnr(orig.data, back.data) >= MIN_PSNR) best = out; else stats.rejected++;
  }
  if (best && best.length <= src.length * (1 - MIN_GAIN)) {
    const tmp = file + '.tmp'; await fs.writeFile(tmp, best); await fs.rename(tmp, file);
    stats.replaced++; stats.after += best.length;
  } else { stats.kept++; stats.after += src.length; }
}

const queue = [...files]; let done = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length) { await optimizeOne(queue.shift()); if (++done % 100 === 0) console.log(`  تحسين الصور ${done}/${TOTAL}`); }
}));

// تحديث manifest (الحجم والبصمات)
const mf = path.join(DIR, 'manifest.json');
try {
  const m = JSON.parse(await fs.readFile(mf, 'utf8')); let total = 0;
  for (let n = 1; n <= TOTAL; n++) { const b = await fs.readFile(files[n - 1]); m.sha256[n] = createHash('sha256').update(b).digest('hex'); total += b.length; }
  m.bytes = total; m.optimized = { mode: MODE, lossless: stats.lossless, lossy: stats.lossy, replaced: stats.replaced };
  await fs.writeFile(mf, JSON.stringify(m, null, 2));
} catch {}

const mb = x => (x / 1048576).toFixed(1);
console.log(`✓ تحسين الصور: مصادر lossless=${stats.lossless}، lossy=${stats.lossy}؛ استُبدل ${stats.replaced}، أُبقي ${stats.kept}، رُفض ${stats.rejected}`);
console.log(`  الحجم: ${mb(stats.before)} MiB ← ${mb(stats.after)} MiB (توفير ${mb(stats.before - stats.after)} MiB)`);
if (stats.lossy && MODE !== 'lossy') console.log(`  ملاحظة: ${stats.lossy} صورة مصدرها lossy تُركت كما هي حفاظاً على الجودة (لتفعيل ضغط إضافي مع حدّ PSNR: MUSHAF_IMAGE_OPT=lossy).`);
