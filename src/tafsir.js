// التفسير وأسباب النزول من مستودع tafsir_api (jsDelivr) مع تخزين في IndexedDB.
import { TAFSIR_BASE, MUFASSIR_BY_SLUG, MUFASSIR_KEYWORDS, ASBAB_REGEX, ASBAB_SLUG_OVERRIDE, FALLBACK_TAFSIR_SLUGS } from './config.js';
import { idbGet, idbSet } from './store.js';

let editionsP;
const isArabic = e => /arab/i.test(e.language_name || e.language || '') || /^ar-/.test(e.slug || '');
export function describe(e) {
  const hit = MUFASSIR_BY_SLUG[e.slug];
  if (hit) return { slug: e.slug, ...hit };
  const hay = `${e.slug} ${e.name} ${e.author_name}`;
  for (const [re, title, author] of MUFASSIR_KEYWORDS) if (re.test(hay)) return { slug: e.slug, title, author };
  return { slug: e.slug, title: e.name || e.slug, author: '' };
}
export function editions() {
  return editionsP ||= (async () => {
    let list = null;
    try { const r = await fetch(`${TAFSIR_BASE}/editions.json`); if (r.ok) list = await r.json(); } catch {}
    if (!Array.isArray(list)) list = (await idbGet('tafsir', 'editions')) || null; else idbSet('tafsir', 'editions', list);
    if (!Array.isArray(list)) list = FALLBACK_TAFSIR_SLUGS.map(slug => ({ slug, language_name: 'arabic', name: slug }));
    const ar = list.filter(isArabic);
    const asbab = ar.filter(e => ASBAB_REGEX.test(`${e.slug} ${e.name} ${e.author_name}`));
    const slugOverride = ASBAB_SLUG_OVERRIDE && { slug: ASBAB_SLUG_OVERRIDE, name: 'أسباب النزول' };
    return {
      tafsirs: ar.filter(e => !asbab.includes(e)).map(describe),
      asbab: slugOverride ? describe(slugOverride) : (asbab[0] ? describe(asbab[0]) : null)
    };
  })();
}
const clean = t => String(t || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<[^>]+>/g, '').trim();

export async function surahTafsir(slug, s) {           // تنزيل سورة كاملة (للاستخدام دون إنترنت)
  const key = `${slug}/${s}`; const cached = await idbGet('tafsir', key); if (cached) return cached;
  const r = await fetch(`${TAFSIR_BASE}/${slug}/${s}.json`); if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json(); const list = (j.ayahs || []).map(a => ({ ayah: a.ayah, text: clean(a.text) }));
  await idbSet('tafsir', key, list); return list;
}
// يعيد النص، أو null إذا لم يوجد، أو يرمي خطأ عند فشل الشبكة
export async function ayahTafsir(slug, s, a) {
  const cached = await idbGet('tafsir', `${slug}/${s}`);
  if (cached) { const x = cached.find(i => i.ayah === a); return x && x.text ? x.text : null; }
  const r = await fetch(`${TAFSIR_BASE}/${slug}/${s}/${a}.json`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const t = clean((await r.json()).text); return t || null;
}
