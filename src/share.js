// نسخ الآية بالتشكيل وبطاقة صورة عالية الدقة عبر Canvas.
import { NAMES, arDigits, parseKey } from './meta.js';
import { getVerse } from './data.js';
import { APP_NAME } from './config.js';

export function verseText(key) {
  const v = getVerse(key); if (!v) return '';
  return v.w.filter(w => !w[3]).map(w => w[1]).join(' ');
}
export function citation(key) { const [s, a] = parseKey(key); return `﴿${verseText(key)}﴾ [${NAMES[s - 1]}: ${arDigits(a)}]`; }
export async function copyText(key) {
  const t = citation(key);
  try { await navigator.clipboard.writeText(t); return true; } catch {
    const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch {} ta.remove(); return ok;
  }
}
export async function shareCard(key) {
  const [s, a] = parseKey(key), W = 1080, pad = 90, maxW = W - pad * 2;
  const words = verseText(key).split(' '), size = words.length > 40 ? 46 : words.length > 20 ? 56 : 68, lh = size * 1.9;
  const probe = document.createElement('canvas').getContext('2d'); probe.font = `${size}px Noto Naskh Arabic, Amiri, serif`; probe.direction = 'rtl';
  const lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (probe.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  const H = Math.max(900, 330 + lines.length * lh + 160), c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.direction = 'rtl'; x.textAlign = 'center';
  x.fillStyle = '#FFFDF6'; x.fillRect(0, 0, W, H);
  x.lineWidth = 14; x.strokeStyle = '#B91C1C'; x.strokeRect(20, 20, W - 40, H - 40);
  x.lineWidth = 4; x.strokeStyle = '#C9A227'; x.strokeRect(44, 44, W - 88, H - 88);
  x.fillStyle = '#14532D'; x.fillRect(70, 70, W - 140, 130);
  x.fillStyle = '#FFFDF6'; x.font = '64px Noto Naskh Arabic, Amiri, serif'; x.fillText(`سورة ${NAMES[s - 1]}`, W / 2, 158);
  x.fillStyle = '#111'; x.font = `${size}px Noto Naskh Arabic, Amiri, serif`;
  lines.forEach((l, i) => x.fillText(l, W / 2, 330 + i * lh));
  x.fillStyle = '#7A5C00'; x.font = '44px Noto Naskh Arabic, Amiri, serif'; x.fillText(`﴿ ${arDigits(a)} ﴾`, W / 2, 330 + lines.length * lh + 20);
  x.fillStyle = '#555'; x.font = '30px sans-serif'; x.fillText(APP_NAME, W / 2, H - 80);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const file = new File([blob], `ayah-${s}-${a}.png`, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text: citation(key) }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancel'; } }
  const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = file.name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  return 'downloaded';
}
