// الإعدادات والإشارات المرجعية (localStorage) + مخزن IndexedDB صغير للصفحات والتفاسير.
const SK = 'qm-settings', BK = 'qm-bookmarks';
const defaults = {
  theme: 'day', reciter: 'Alafasy_128kbps', tafsir: 'ar-tafsir-muyassar',
  speed: 4, lastPage: 1, scope: 'continuous', ayahRepeat: 1, rangeRepeat: 1, wake: true
};
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
export const S = { ...defaults, ...read(SK, {}) };
export const save = () => { try { localStorage.setItem(SK, JSON.stringify(S)); } catch {} };

export const bookmarks = () => read(BK, []);
export const addBookmark = b => { const l = bookmarks(); l.unshift({ id: Date.now(), date: new Date().toISOString(), ...b }); localStorage.setItem(BK, JSON.stringify(l)); };
export const removeBookmark = id => localStorage.setItem(BK, JSON.stringify(bookmarks().filter(b => b.id !== id)));

let dbp;
const db = () => dbp ||= new Promise((res, rej) => {
  const r = indexedDB.open('qm-db', 1);
  r.onupgradeneeded = () => { ['pages', 'tafsir'].forEach(n => r.result.createObjectStore(n)); };
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
export async function idbGet(store, key) {
  try { const d = await db(); return await new Promise(res => { const q = d.transaction(store).objectStore(store).get(key); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); }); }
  catch { return undefined; }
}
export async function idbSet(store, key, val) {
  try { const d = await db(); await new Promise(res => { const t = d.transaction(store, 'readwrite'); t.objectStore(store).put(val, key); t.oncomplete = res; t.onerror = res; }); } catch {}
}
export async function idbKeys(store) {
  try { const d = await db(); return await new Promise(res => { const q = d.transaction(store).objectStore(store).getAllKeys(); q.onsuccess = () => res(q.result); q.onerror = () => res([]); }); }
  catch { return []; }
}
export async function idbDelete(store, key) {
  try { const d = await db(); await new Promise(res => { const t = d.transaction(store, 'readwrite'); t.objectStore(store).delete(key); t.oncomplete = res; t.onerror = res; }); } catch {}
}
