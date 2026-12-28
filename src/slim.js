// تحويل استجابة API إلى صيغة مضغوطة. يعمل في المتصفح وفي Node (بدون DOM).
// العرض الآن بالصور فقط، فلا نخزّن أكواد الخط ولا HTML التجويد؛ نُبقي مواضع الحقول ثابتة للتوافق.
export const API = 'https://api.quran.com/api/v4';
export const pageUrl = (n, m = 19) =>
  `${API}/verses/by_page/${n}?words=true&per_page=300&mushaf=${m}` +
  `&word_fields=text_uthmani,line_number` +
  `&fields=hizb_number,rub_el_hizb_number,juz_number`;

// w = ['', textUthmani, lineNumber, isEnd(0|1), 0]   (الفهارس 0 و4 محجوزة وفارغة)
export function slimPage(json, m = 19) {
  return {
    m,
    v: (json.verses || []).map(v => ({
      k: v.verse_key, n: v.verse_number, t: '',
      h: v.hizb_number, r: v.rub_el_hizb_number, j: v.juz_number,
      w: (v.words || []).map(w => ['', w.text_uthmani || '', w.line_number, w.char_type_name === 'end' ? 1 : 0, 0])
    }))
  };
}
