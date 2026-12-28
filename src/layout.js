// بناء سطور الصفحة (15 سطراً؛ الصفحتان 1 و2 ثمانية أسطر) مع مواضع ترويسة السورة والبسملة.
export function buildRows(verses, pageNo) {
  let total = pageNo <= 2 ? 8 : 15;
  for (const v of verses) for (const w of v.w) if (w[2] > total) total = w[2];
  const rows = Array.from({ length: total }, () => ({ type: 'text', words: [] }));
  for (const v of verses) v.w.forEach((w, i) => { if (w[2] >= 1) rows[w[2] - 1].words.push({ v, w, i }); });
  rows.forEach((row, idx) => {
    const f = row.words[0];
    if (!f || f.i !== 0 || f.v.n !== 1) return;
    const s = +f.v.k.split(':')[0];
    let r = idx - 1;
    if (s !== 1 && s !== 9 && r >= 0 && !rows[r].words.length) { rows[r].type = 'bsm'; r--; }
    if (r >= 0 && !rows[r].words.length) { rows[r].type = 'hdr'; rows[r].surah = s; }
  });
  rows.forEach((row, idx) => { if (!row.words.length && row.type === 'text') row.type = 'blank'; });
  return rows;
}
