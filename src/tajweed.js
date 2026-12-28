// تقسيم نص التجويد (HTML من API) إلى كلمات مع الحفاظ على وسوم الألوان.
export function tajweedWords(html) {
  if (!html) return null;
  const s = html
    .replace(/<span class=["']?end["']?>.*?<\/span>/g, '')
    .replace(/<tajweed class=["']?([\w-]+)["']?>/g, (_, c) => `\u0001${c}\u0002`)
    .replace(/<\/tajweed>/g, '\u0003')
    .replace(/<[^>]+>/g, '')
    .trim();
  if (!s) return null;
  let cur = null;
  return s.split(/\s+/).map(tok => {
    let h = cur ? `<i class="tj-${cur}">` : '';
    for (const part of tok.split(/(\u0001[\w-]+\u0002|\u0003)/)) {
      if (!part) continue;
      if (part[0] === '\u0001') { cur = part.slice(1, -1); h += `<i class="tj-${cur}">`; }
      else if (part === '\u0003') { cur = null; h += '</i>'; }
      else h += part;
    }
    if (cur) h += '</i>';
    return h;
  });
}
