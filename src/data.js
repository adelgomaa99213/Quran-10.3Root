// تحميل بيانات الصفحة: محلي (يُنشأ وقت البناء) ← IndexedDB ← API مباشرة.
import { pageUrl, slimPage, API } from './slim.js';
import { idbGet, idbSet } from './store.js';

const mem = new Map();          // page → {m, v}
const keyPage = new Map();      // "s:a" → page
let indexJson = null;

async function tryJson(url) { try { const r = await fetch(url); if (!r.ok) return null; return await r.json(); } catch { return null; } }
const remember = (n, d) => { mem.set(n, d); d.v.forEach(v => keyPage.set(v.k, n)); return d; };

export async function loadPage(n) {
  if (mem.has(n)) return mem.get(n);
  let d = await tryJson(`./data/pages/${n}.json`);
  if (!d || !d.v) d = await idbGet('pages', n);
  if (!d || !d.v) {
    for (const m of [19, 1]) {
      const j = await tryJson(pageUrl(n, m));
      if (j && j.verses && j.verses.length) { d = slimPage(j, m); idbSet('pages', n, d); break; }
    }
  }
  if (!d || !d.v) throw new Error('تعذّر تحميل الصفحة ' + n + ' — تحقّق من الاتصال بالإنترنت.');
  return remember(n, d);
}
export const getVerse = k => { const p = keyPage.get(k); return p ? mem.get(p).v.find(v => v.k === k) : null; };
export const cachedPageOf = k => keyPage.get(k);
export async function pageOf(k) {
  if (keyPage.has(k)) return keyPage.get(k);
  const j = await tryJson(`${API}/verses/by_key/${k}?mushaf=19`);
  const p = j && j.verse && j.verse.page_number;
  if (p) { keyPage.set(k, p); return p; }
  throw new Error('تعذّر تحديد صفحة الآية ' + k);
}
export async function loadIndex() { return indexJson ??= (await tryJson('./data/index.json')) || {}; }

export async function searchQuran(q) {
  const j = await tryJson(`${API}/search?q=${encodeURIComponent(q)}&size=20&language=ar`);
  return j && j.search ? j.search.results || [] : null;
}
