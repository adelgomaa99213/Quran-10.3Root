// منطق إظهار/إخفاء أزرار القراءة: تختفي بعد مهلة من آخر تفاعل، واللمس على الصفحة يبدّل ظهورها.
// منطق خالص (بدون DOM) ليُختبر في Node: المؤقّت يُحقن من الخارج.
export const CHROME_HIDE_MS = 3000;
export function createChrome({ apply, delay = CHROME_HIDE_MS, setTimer = setTimeout, clearTimer = clearTimeout }) {
  let visible = false, timer = null;
  const arm = () => {
    if (timer !== null) { clearTimer(timer); timer = null; }
    if (visible) timer = setTimer(() => { timer = null; set(false); }, delay);
  };
  function set(v) { visible = !!v; apply(visible); arm(); }
  return {
    get visible() { return visible; },
    show: () => set(true),
    hide: () => set(false),
    toggle: () => set(!visible),
    touch: () => { if (visible) arm(); }   // تفاعل مع الأزرار نفسها: يعيد بدء المهلة
  };
}
