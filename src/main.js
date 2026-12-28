import './style.css';
import { S, save, bookmarks, addBookmark, removeBookmark, idbKeys, idbDelete } from './store.js';
import { NAMES, COUNTS, PAGES, JUZ_PAGES, TOTAL_PAGES, arDigits, parseKey, juzOfPage } from './meta.js';
import { loadPage, loadIndex, getVerse, cachedPageOf, pageOf, searchQuran } from './data.js';
import { Reader } from './reader.js';
import { Player } from './player.js';
import { editions, ayahTafsir, surahTafsir } from './tafsir.js';
import { copyText, shareCard } from './share.js';
import { APP_NAME, DEV_SITE, DEV_WHATSAPP, RECITERS, audioUrl } from './config.js';
import { createChrome } from './chrome.js';
import { paintIcons, setIcon } from './icons.js';
import { isFullscreen, onFullscreenChange, toggleFullscreen } from './immersive.js';

const $ = s => document.querySelector(s);
const scroller = $('#scroller'), app = $('#app');
paintIcons();
// أزرار القراءة العائمة: تختفي بعد 3 ثوانٍ من عدم التفاعل أو عند التمرير، ولمس الصفحة يبدّل ظهورها.
const chrome = createChrome({ apply: v => app.classList.toggle('chrome-hidden', !v) });
let page = S.lastPage || 1, curAyah = null, currentPageData = null;

/* ───────── أدوات واجهة ───────── */
const toast = (msg, ms = 3200) => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), ms); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function sheet(title, html, after) {
  const root = $('#sheetRoot');
  root.innerHTML = `<div class="shade"></div><section class="sheet" role="dialog" aria-label="${esc(title)}"><header><h2>${esc(title)}</h2><button class="x" aria-label="إغلاق">✕</button></header><div class="sbody">${html}</div></section>`;
  const close = () => { root.innerHTML = ''; };
  root.querySelector('.shade').onclick = close; root.querySelector('.x').onclick = close;
  after && after(root.querySelector('.sbody'), close);
  return close;
}
const optionList = (obj, sel) => Object.entries(obj).map(([k, v]) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(k)}</option>`).join('');
const surahOptions = sel => NAMES.map((n, i) => `<option value="${i + 1}" ${i + 1 === sel ? 'selected' : ''}>${arDigits(i + 1)}. ${n}</option>`).join('');
const ayahOptions = (s, sel) => Array.from({ length: COUNTS[s - 1] }, (_, i) => `<option value="${i + 1}" ${i + 1 === sel ? 'selected' : ''}>${arDigits(i + 1)}</option>`).join('');

/* ───────── المظهر ───────── */
const applyTheme = () => { document.documentElement.dataset.theme = S.theme; document.querySelector('meta[name=theme-color]').content = { day: '#14532D', paper: '#7A5C00', night: '#0B0F0D' }[S.theme]; };
applyTheme();

/* ───────── القارئ ───────── */
const reader = new Reader($('#page'), {
  onAyah: key => openAyah(key),
  onTap: () => chrome.toggle(),
  onHoldMissing: () => toast('بيانات تحديد الآيات غير متوفرة لهذه الطبعة؛ لم يتم استخدام إحداثيات طبعة مختلفة.')
});
$('#legend').hidden = true;

async function goPage(n, { top = true } = {}) {
  n = Math.max(1, Math.min(TOTAL_PAGES, n));
  try {
    const [data, meta] = await Promise.all([reader.show(n), loadPage(n)]);
    if (!data) return;
    page = n; currentPageData = meta; S.lastPage = n; save();
    const first = parseKey(meta.v[0].k)[0];
    $('#title').textContent = `${NAMES[first - 1]} · ج${arDigits(meta.v[0].j || juzOfPage(n))} · ح${arDigits(meta.v[0].h || '—')} · ر${arDigits(meta.v[0].r || '—')} · ص ${arDigits(n)}`;
    if (top) { scroller.scrollTop = 0; sc.pos = 0; }
    if (player.key) reader.highlight(player.key);
    [n + 1, n - 1].filter(x => x >= 1 && x <= TOTAL_PAGES).forEach(x => reader.prefetch(x).catch(() => {}));
  } catch (e) { toast(e.message, 5000); }
}

/* ───────── التلاوة ───────── */
const player = new Player(st => {
  setIcon($('#playBtn'), st.playing ? 'pause' : 'play');
  const st2 = $('#status');
  if (st.key) {
    const [s, a] = parseKey(st.key);
    st2.hidden = false;
    st2.textContent = `${NAMES[s - 1]} · آية ${arDigits(a)}` + (st.aTot !== 1 ? ` · تكرار الآية ${arDigits(st.aRep)}/${st.aTot === 0 ? '∞' : arDigits(st.aTot)}` : '') + (st.rTot !== 1 ? ` · الدورة ${arDigits(st.rRep)}/${st.rTot === 0 ? '∞' : arDigits(st.rTot)}` : '');
    follow(st.key);
  } else { st2.hidden = true; reader.highlight(null); }
  if (st.playing) wake(); 
}, msg => toast(msg, 5000));
async function follow(key) {
  try {
    let p = cachedPageOf(key); if (p === undefined) p = await pageOf(key);
    if (p !== page) await goPage(p);
    const v=getVerse(key); if(v) { const su=parseKey(key)[0]; $('#title').textContent = `${NAMES[su-1]} · ج${arDigits(v.j || juzOfPage(page))} · ح${arDigits(v.h || '—')} · ر${arDigits(v.r || '—')} · ص ${arDigits(page)}`; }
    reader.highlight(key);
  } catch (e) { toast(e.message); }
}
function startPlay({ scope, key, to, ayahRepeat, rangeRepeat }) {
  const [s] = parseKey(key);
  let from = key, end = key;
  if (scope === 'surah') { from = `${s}:1`; end = `${s}:${COUNTS[s - 1]}`; }
  else if (scope === 'range') end = to;
  else if (scope === 'continuous') end = '114:6';
  player.start({ from, to: end, ayahRepeat, rangeRepeat, folder: S.reciter });
}
const firstKeyOnPage = () => currentPageData?.v?.[0]?.k || '1:1';
$('#playBtn').onclick = () => {
  if (player.key) return player.toggle();
  startPlay({ scope: S.scope === 'continuous' ? 'continuous' : S.scope, key: curAyah || firstKeyOnPage(), to: curAyah || firstKeyOnPage(), ayahRepeat: S.ayahRepeat, rangeRepeat: S.rangeRepeat });
};

/* ───────── التمرير التلقائي ───────── */
const sc = { on: false, pos: 0, last: 0, hold: false, raf: 0, surah: 1 };
const pps = () => 12 + S.speed * 12;                    // بكسل/ثانية (المستوى 1..20)
function tick(t) {
  if (!sc.on) return;
  const dt = Math.min(0.1, (t - sc.last) / 1000); sc.last = t;
  if (!sc.hold && !sc.busy) {
    if (Math.abs(scroller.scrollTop - sc.pos) > 2) sc.pos = scroller.scrollTop;
    sc.pos += pps() * dt;
    const max = scroller.scrollHeight - scroller.clientHeight;
    if (sc.pos >= max + pps() * 1.2) {
      const nextSurahPage = PAGES[sc.surah] || TOTAL_PAGES + 1;
      if (page < TOTAL_PAGES && page + 1 < nextSurahPage) {
        sc.busy = true; goPage(page + 1).finally(() => { sc.busy = false; sc.pos = 0; });
      } else setScroll(false);
    } else scroller.scrollTop = Math.min(sc.pos, max);
  }
  sc.raf = requestAnimationFrame(tick);
}
function setScroll(on) {
  sc.on = on; cancelAnimationFrame(sc.raf);
  setIcon($('#scrollPlay'), on ? 'pause' : 'play'); $('#scrollBtn').classList.toggle('on', on);
  if (on) { sc.surah = parseKey(firstKeyOnPage())[0]; sc.pos = scroller.scrollTop; sc.last = performance.now(); sc.raf = requestAnimationFrame(tick); wake(); }
}
const setSpeed = v => { S.speed = Math.max(1, Math.min(20, v)); save(); $('#speedVal').textContent = arDigits(S.speed); $('#speedRange').value = S.speed; };
$('#scrollBtn').onclick = () => $('#scrollPanel').classList.toggle('open');
$('#scrollPlay').onclick = () => setScroll(!sc.on);
$('#speedMinus').onclick = () => setSpeed(S.speed - 1);
$('#speedPlus').onclick = () => setSpeed(S.speed + 1);
$('#speedRange').oninput = e => setSpeed(+e.target.value);
setSpeed(S.speed);
scroller.addEventListener('touchstart', () => { sc.hold = true; }, { passive: true });
scroller.addEventListener('touchend', () => { sc.hold = false; sc.pos = scroller.scrollTop; }, { passive: true });
scroller.addEventListener('wheel', () => { sc.pos = scroller.scrollTop; chrome.hide(); }, { passive: true });

/* ───────── التنقل: أزرار، لمس، لوحة المفاتيح ───────── */
$('#prev').onclick = () => goPage(page - 1);
$('#next').onclick = () => goPage(page + 1);
let tx = 0, ty = 0;
scroller.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
scroller.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
  if (Math.abs(dx) > 90 && Math.abs(dx) > Math.abs(dy) * 2) goPage(page + (dx > 0 ? 1 : -1));
}, { passive: true });
scroller.addEventListener('touchmove', e => {              // سحب حقيقي (لا ارتعاش لمسة): أخفِ الأزرار
  const t = e.touches[0]; if (chrome.visible && Math.hypot(t.clientX - tx, t.clientY - ty) > 12) chrome.hide();
}, { passive: true });
document.querySelectorAll('.chrome').forEach(el => ['pointerdown', 'input', 'focusin'].forEach(t => el.addEventListener(t, () => chrome.touch())));
addEventListener('keydown', e => { if (e.key === 'Tab') chrome.show(); });
addEventListener('keydown', e => { if (e.target.closest('input,select,textarea')) return; if (e.key === 'ArrowLeft') goPage(page + 1); if (e.key === 'ArrowRight') goPage(page - 1); });

/* ───────── منع انطفاء الشاشة وملء الشاشة ───────── */
let lock = null;
async function wake() { if (!S.wake || !('wakeLock' in navigator) || lock) return; try { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => { lock = null; }; } catch {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (sc.on || player.playing)) wake(); });
const syncFull = full => {
  app.classList.toggle('fullscreen-reading', full);
  const btn = $('#fullBtn');
  setIcon(btn, full ? 'fullscreenExit' : 'fullscreen');
  btn.setAttribute('aria-label', full ? 'الخروج من ملء الشاشة' : 'ملء الشاشة');
  btn.setAttribute('aria-pressed', String(full));
  chrome.show();
};
onFullscreenChange(syncFull);
const toggleFull = async () => {
  try { if (!(await toggleFullscreen())) toast('ملء الشاشة غير مدعوم في هذا المتصفح. أضف التطبيق إلى الشاشة الرئيسية ليعمل بكامل الشاشة.', 5000); }
  catch { toast('تعذّر تفعيل ملء الشاشة.'); }
};

/* ───────── نافذة الآية: تفسير | أسباب النزول | مشاركة ───────── */
function openAyah(key) {
  curAyah = key; reader.highlight(key, false);
  const [s, a] = parseKey(key);
  sheet(`${NAMES[s - 1]} — الآية ${arDigits(a)}`, `
    <div class="row wrap"><button id="aPlay">▶ استماع</button><button id="aRepeat">🔁 تكرار</button><button id="aBm">☆ إشارة</button></div>
    <div class="tabs"><button data-t="tafsir" class="on">التفسير</button><button data-t="asbab">أسباب النزول</button><button data-t="share">مشاركة</button></div>
    <div id="tabBody" class="tabbody"></div>`, (body, close) => {
    body.querySelector('#aPlay').onclick = () => { close(); startPlay({ scope: 'continuous', key, ayahRepeat: S.ayahRepeat, rangeRepeat: 1 }); };
    body.querySelector('#aRepeat').onclick = () => { close(); openRepeat(key); };
    body.querySelector('#aBm').onclick = () => { addBookmark({ name: `${NAMES[s - 1]} ${arDigits(a)}`, key, page }); toast('أُضيفت الإشارة المرجعية'); };
    const tb = body.querySelector('#tabBody');
    const show = t => {
      body.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
      if (t === 'tafsir') tafsirTab(tb, s, a); else if (t === 'asbab') asbabTab(tb, s, a); else shareTab(tb, key);
    };
    body.querySelectorAll('.tabs button').forEach(b => b.onclick = () => show(b.dataset.t));
    show('tafsir');
  });
}
async function tafsirTab(tb, s, a) {
  tb.innerHTML = '<p class="muted">جارٍ تحميل قائمة التفاسير…</p>';
  const ed = await editions();
  if (!ed.tafsirs.length) { tb.innerHTML = '<p class="muted">لا توجد إصدارات تفسير متاحة حالياً.</p>'; return; }
  if (!ed.tafsirs.some(t => t.slug === S.tafsir)) S.tafsir = ed.tafsirs[0].slug;
  tb.innerHTML = `<select id="tsel">${ed.tafsirs.map(t => `<option value="${t.slug}" ${t.slug === S.tafsir ? 'selected' : ''}>${esc(t.title)}</option>`).join('')}</select><p id="tauth" class="author"></p><div id="ttext" class="ttext"></div>`;
  const load = async () => {
    const t = ed.tafsirs.find(x => x.slug === S.tafsir);
    tb.querySelector('#tauth').textContent = t.author ? `المفسِّر: ${t.author}` : '';
    const out = tb.querySelector('#ttext'); out.textContent = 'جارٍ التحميل…';
    try { const txt = await ayahTafsir(t.slug, s, a); out.textContent = txt || 'لا يوجد نص لهذه الآية في هذا التفسير (قد يكون مشمولاً بتفسير آية مجاورة).'; }
    catch { out.innerHTML = '<span class="muted">تعذّر التحميل. تحقّق من الاتصال، أو نزّل تفسير السورة من الإعدادات للاستخدام دون إنترنت.</span>'; }
  };
  tb.querySelector('#tsel').onchange = e => { S.tafsir = e.target.value; save(); load(); };
  load();
}
async function asbabTab(tb, s, a) {
  tb.innerHTML = '<p class="muted">جارٍ البحث عن أسباب النزول…</p>';
  const { asbab } = await editions();
  if (!asbab) { tb.innerHTML = '<p>لم يُعثر على إصدار عربي لأسباب النزول في مصدر البيانات الحالي.</p><p class="muted">يمكنك تحديد المصدر في <code>ASBAB_SLUG_OVERRIDE</code> داخل <code>src/config.js</code>.</p>'; return; }
  tb.innerHTML = `<p class="author">${esc(asbab.title)}${asbab.author ? ' — ' + esc(asbab.author) : ''}</p><div id="atext" class="ttext">جارٍ التحميل…</div>`;
  try { const t = await ayahTafsir(asbab.slug, s, a); tb.querySelector('#atext').textContent = t || 'لا يوجد سبب نزول مروي لهذه الآية.'; }
  catch { tb.querySelector('#atext').textContent = 'تعذّر التحميل. تحقّق من الاتصال بالإنترنت.'; }
}
function shareTab(tb, key) {
  tb.innerHTML = `<div class="ttext quran">${esc(getVerse(key) ? getVerse(key).w.filter(w => !w[3]).map(w => w[1]).join(' ') : '')}</div>
    <div class="row wrap"><button id="cp">📋 نسخ بالتشكيل</button><button id="img">🖼️ بطاقة صورة</button></div>`;
  tb.querySelector('#cp').onclick = async () => toast(await copyText(key) ? 'تم النسخ' : 'تعذّر النسخ');
  tb.querySelector('#img').onclick = async () => { try { const r = await shareCard(key); toast(r === 'downloaded' ? 'تم حفظ البطاقة' : r === 'shared' ? 'تمت المشاركة' : ''); } catch { toast('تعذّر إنشاء البطاقة'); } };
}

/* ───────── لوحة التكرار ───────── */
const stepper = (id, v) => `<div class="stepper" data-id="${id}"><button data-d="-1">−</button><b>${v === 0 ? '∞' : arDigits(v)}</b><button data-d="1">+</button></div>`;
function openRepeat(key) {
  key = key || curAyah || firstKeyOnPage();
  const [s0, a0] = parseKey(key);
  const st = { scope: S.scope === 'continuous' ? 'ayah' : S.scope, ar: S.ayahRepeat, rr: S.rangeRepeat };
  sheet('تكرار التلاوة', `
    <label>نطاق التكرار</label>
    <select id="scope"><option value="ayah">الآية المحددة</option><option value="range">من آية إلى آية</option><option value="surah">السورة كاملة</option><option value="continuous">متابعة بلا تكرار حتى نهاية المصحف</option></select>
    <div id="rangeBox" class="row"><select id="rs">${surahOptions(s0)}</select><span>من</span><select id="rf">${ayahOptions(s0, a0)}</select><span>إلى</span><select id="rt">${ayahOptions(s0, a0)}</select></div>
    <div class="row between"><span>عدد تكرار الآية</span>${stepper('ar', st.ar)}</div>
    <div class="row between"><span>عدد تكرار النطاق/السورة</span>${stepper('rr', st.rr)}</div>
    <p class="muted">الصفر (∞) يعني التكرار بلا نهاية حتى الإيقاف.</p>
    <label>القارئ</label><select id="rec">${optionList(RECITERS, S.reciter)}</select>
    <div class="row"><button class="primary" id="go">▶ ابدأ</button><button id="stop">⏹ إيقاف</button></div>`, (b, close) => {
    const $b = q => b.querySelector(q);
    $b('#scope').value = st.scope;
    const sync = () => { $b('#rangeBox').style.display = st.scope === 'range' ? 'flex' : 'none'; };
    $b('#scope').onchange = e => { st.scope = e.target.value; sync(); }; sync();
    $b('#rs').onchange = e => { const s = +e.target.value; $b('#rf').innerHTML = ayahOptions(s, 1); $b('#rt').innerHTML = ayahOptions(s, COUNTS[s - 1]); $b('#rt').value = COUNTS[s - 1]; };
    $b('#rt').value = a0;
    b.querySelectorAll('.stepper').forEach(sp => sp.onclick = e => {
      const d = +e.target.dataset.d; if (!d) return;
      const id = sp.dataset.id; st[id] = Math.max(0, Math.min(99, st[id] + d)); sp.querySelector('b').textContent = st[id] === 0 ? '∞' : arDigits(st[id]);
    });
    $b('#stop').onclick = () => { player.stop(); close(); };
    $b('#go').onclick = () => {
      S.reciter = $b('#rec').value; S.scope = st.scope; S.ayahRepeat = st.ar; S.rangeRepeat = st.rr; save();
      const s = +$b('#rs').value, f = +$b('#rf').value, t = +$b('#rt').value;
      if (st.scope === 'range' && t < f) return toast('نهاية النطاق قبل بدايته');
      const k = st.scope === 'range' ? `${s}:${f}` : key;
      startPlay({ scope: st.scope, key: k, to: `${s}:${t}`, ayahRepeat: st.ar, rangeRepeat: st.scope === 'continuous' ? 1 : st.rr });
      close();
    };
  });
}
$('#repeatBtn').onclick = () => openRepeat();

/* ───────── الفهرس ───────── */
async function openIndex() {
  const idx = await loadIndex();
  const juzEntry = j => (idx.juz && idx.juz[j] ? idx.juz[j] : [JUZ_PAGES[j - 1], null]);
  sheet('الفهرس', `<div class="tabs"><button data-t="s" class="on">السور</button><button data-t="j">الأجزاء</button><button data-t="h">الأحزاب</button><button data-t="r">الأرباع</button></div>
    <div class="row"><input id="pg" type="number" min="1" max="604" placeholder="اذهب إلى صفحة…" inputmode="numeric"><button id="gopg">اذهب</button></div><div id="list" class="list"></div>`, (b, close) => {
    const go = (p,k) => { close(); goPage(p).then(()=>{ if(k){ curAyah=k; reader.highlight(k); } }); };
    const render = t => {
      b.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x.dataset.t === t));
      const L = b.querySelector('#list');
      if (t === 's') L.innerHTML = NAMES.map((n, i) => `<button data-p="${PAGES[i]}" data-k="${i+1}:1"><b>${arDigits(i + 1)}</b> ${n}<small>${arDigits(COUNTS[i])} آية · ص ${arDigits(PAGES[i])}</small></button>`).join('');
      if (t === 'j') L.innerHTML = Array.from({ length: 30 }, (_, i) => { const v=juzEntry(i+1); return `<button data-p="${v[0]}" data-k="${v[1]||''}">الجزء ${arDigits(i + 1)}<small>ص ${arDigits(v[0])}</small></button>`; }).join('');
      if (t === 'h') L.innerHTML = idx.hizb ? Array.from({ length: 60 }, (_, i) => { const v=idx.hizb[i+1]; return v ? `<button data-p="${v[0]}" data-k="${v[1]}">الحزب ${arDigits(i + 1)}<small>ص ${arDigits(v[0])}</small></button>` : ''; }).join('') : '<p class="muted">بيانات الأحزاب غير متاحة.</p>';
      if (t === 'r') L.innerHTML = idx.rub ? Array.from({ length: 240 }, (_, i) => { const v=idx.rub[i+1]; return v ? `<button data-p="${v[0]}" data-k="${v[1]}">الربع ${arDigits(i + 1)}<small>ص ${arDigits(v[0])}</small></button>` : ''; }).join('') : '<p class="muted">بيانات الأرباع غير متاحة؛ أعد تشغيل تجهيز بيانات الفهرس.</p>';
      L.querySelectorAll('button').forEach(x => x.onclick = () => go(+x.dataset.p,x.dataset.k));
    };
    b.querySelectorAll('.tabs button').forEach(x => x.onclick = () => render(x.dataset.t));
    b.querySelector('#gopg').onclick = () => { const v = +b.querySelector('#pg').value; if (v >= 1 && v <= 604) go(v); };
    render('s');
  });
}
$('#menuBtn').onclick = openIndex;

/* ───────── البحث ───────── */
$('#searchBtn').onclick = () => sheet('بحث في القرآن', `<div class="row"><input id="q" placeholder="اكتب كلمة أو أكثر…"><button id="sq" class="primary">بحث</button></div><div id="res" class="list"></div>`, (b, close) => {
  const run = async () => {
    const q = b.querySelector('#q').value.trim(); if (!q) return;
    const R = b.querySelector('#res'); R.innerHTML = '<p class="muted">جارٍ البحث…</p>';
    const r = await searchQuran(q);
    if (r === null) { R.innerHTML = '<p class="muted">يتطلب البحث اتصالاً بالإنترنت.</p>'; return; }
    if (!r.length) { R.innerHTML = '<p class="muted">لا نتائج.</p>'; return; }
    R.innerHTML = r.map(x => { const [s, a] = parseKey(x.verse_key); return `<button data-k="${x.verse_key}"><small>${NAMES[s - 1]} · ${arDigits(a)}</small><span class="quran">${String(x.text || '').replace(/<(?!\/?em\b)[^>]+>/g, '')}</span></button>`; }).join('');
    R.querySelectorAll('button').forEach(x => x.onclick = async () => { try { const k = x.dataset.k, p = await pageOf(k); close(); await goPage(p); curAyah = k; reader.highlight(k); } catch (e) { toast(e.message); } });
  };
  b.querySelector('#sq').onclick = run; b.querySelector('#q').onkeydown = e => e.key === 'Enter' && run();
});

/* ───────── الإشارات المرجعية ───────── */
$('#bmBtn').onclick = () => sheet('الإشارات المرجعية', `<div class="row"><input id="bn" placeholder="اسم الإشارة (اختياري)"><button id="badd" class="primary">إضافة هنا</button></div><div id="bl" class="list"></div>`, (b, close) => {
  const draw = () => {
    const l = bookmarks(); const L = b.querySelector('#bl');
    L.innerHTML = l.length ? l.map(x => `<div class="bm"><button data-id="${x.id}" class="go"><b>${esc(x.name)}</b><small>ص ${arDigits(x.page)} · ${new Date(x.date).toLocaleDateString('ar')}</small></button><button class="del" data-id="${x.id}" aria-label="حذف">🗑️</button></div>`).join('') : '<p class="muted">لا توجد إشارات بعد.</p>';
    L.querySelectorAll('.go').forEach(x => x.onclick = () => { const bk = l.find(i => i.id == x.dataset.id); close(); goPage(bk.page).then(() => { if (bk.key) { curAyah = bk.key; reader.highlight(bk.key); } }); });
    L.querySelectorAll('.del').forEach(x => x.onclick = () => { removeBookmark(+x.dataset.id); draw(); });
  };
  b.querySelector('#badd').onclick = () => {
    const key = curAyah || firstKeyOnPage(), [s, a] = parseKey(key);
    addBookmark({ name: b.querySelector('#bn').value.trim() || `${NAMES[s - 1]} ${arDigits(a)}`, key, page }); b.querySelector('#bn').value = ''; draw();
  };
  draw();
});

/* ───────── الإعدادات والتحميلات ───────── */
$('#settingsBtn').onclick = async () => {
  const ed = await editions();
  sheet('الإعدادات', `
    <label>المظهر</label><div class="seg" id="theme"><button data-v="day">نهاري</button><button data-v="paper">ورقي</button><button data-v="night">ليلي</button></div>
    <label>القارئ</label><select id="rec">${optionList(RECITERS, S.reciter)}</select>
    <label>التفسير الافتراضي</label><select id="tsel">${ed.tafsirs.map(t => `<option value="${t.slug}" ${t.slug === S.tafsir ? 'selected' : ''}>${esc(t.title)}${t.author ? ' — ' + esc(t.author) : ''}</option>`).join('')}</select>
    <label class="check"><input type="checkbox" id="wake" ${S.wake ? 'checked' : ''}> إبقاء الشاشة مضاءة أثناء القراءة والتلاوة</label>
    <div class="row"><button id="full">⛶ ملء الشاشة</button></div>
    <h3>التحميل للاستخدام دون إنترنت</h3>
    <div class="row wrap"><button id="dlMushaf">المصحف كاملاً (604 صفحة)</button></div>
    <div class="row"><select id="dlS">${surahOptions(1)}</select></div>
    <div class="row wrap"><button id="dlAudio">تلاوة السورة</button><button id="dlTafsir">تفسير السورة</button></div>
    <div id="dlProg" class="prog" hidden><div></div><span></span></div>
    <p class="muted" id="usage"></p><div class="row"><button id="clear" class="danger">حذف كل التحميلات</button></div>
    <h3>المزيد من تطبيقات المطور</h3>
    <div class="row wrap"><a class="btn primary" href="${DEV_SITE}" target="_blank" rel="noopener">🌐 موقع المطور — المزيد من التطبيقات</a><a class="btn" href="${DEV_WHATSAPP}" target="_blank" rel="noopener">واتساب</a></div>
    <p class="muted">${APP_NAME} — بلا إعلانات. انظر ملف LICENSES.md لمصادر الصور والبيانات.</p>`, b => {
    const $b = q => b.querySelector(q);
    const seg = (id, key, after) => { const box = $b(id); const mark = () => box.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === S[key])); mark(); box.onclick = e => { const v = e.target.dataset && e.target.dataset.v; if (!v) return; S[key] = v; save(); mark(); after && after(); }; };
    seg('#theme', 'theme', applyTheme);
    $b('#rec').onchange = e => { S.reciter = e.target.value; save(); };
    $b('#tsel').onchange = e => { S.tafsir = e.target.value; save(); };
    $b('#wake').onchange = e => { S.wake = e.target.checked; save(); };
    $b('#full').onclick = toggleFull;
    const prog = (i, n, label) => { const p = $b('#dlProg'); p.hidden = false; p.firstElementChild.style.width = (100 * i / n) + '%'; p.lastElementChild.textContent = `${label} ${arDigits(i)}/${arDigits(n)}`; };
    const pool = async (items, fn, label) => { let i = 0, done = 0, fail = 0; await Promise.all(Array.from({ length: 3 }, async () => { while (i < items.length) { const it = items[i++]; try { await fn(it); } catch { fail++; } prog(++done, items.length, label); } })); return fail; };
    $b('#dlMushaf').onclick = async () => { const f = await pool(Array.from({ length: TOTAL_PAGES }, (_, i) => i + 1), n => reader.prefetch(n), 'صفحة'); toast(f ? `اكتمل مع ${arDigits(f)} إخفاق` : 'اكتمل تحميل المصحف'); usage(); };
    $b('#dlAudio').onclick = async () => {
      const s = +$b('#dlS').value, cache = await caches.open('qm-audio');
      const f = await pool(Array.from({ length: COUNTS[s - 1] }, (_, i) => i + 1), async a => {
        const u = audioUrl(S.reciter, s, a); if (await cache.match(u)) return;
        let r; try { r = await fetch(u); if (!r.ok) throw 0; } catch { r = await fetch(u, { mode: 'no-cors' }); }
        await cache.put(u, r);
      }, 'آية');
      toast(f ? `اكتمل مع ${arDigits(f)} إخفاق` : 'اكتمل تحميل التلاوة'); usage();
    };
    $b('#dlTafsir').onclick = async () => { const s = +$b('#dlS').value; prog(0, 1, 'تفسير'); try { await surahTafsir(S.tafsir, s); prog(1, 1, 'تفسير'); toast('اكتمل تحميل التفسير'); } catch { toast('تعذّر تحميل التفسير'); } usage(); };
    $b('#clear').onclick = async () => { await caches.delete('qm-audio'); for (const st of ['pages', 'tafsir']) for (const k of await idbKeys(st)) await idbDelete(st, k); toast('تم الحذف'); usage(); };
    const usage = async () => { try { const e = await navigator.storage.estimate(); $b('#usage').textContent = `المساحة المستخدمة: ${(e.usage / 1048576).toFixed(1)} م.ب`; } catch {} };
    usage();
  });
};

/* ───────── تشغيل ───────── */
$('#fullBtn').onclick = toggleFull;
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
chrome.show();
goPage(page);
