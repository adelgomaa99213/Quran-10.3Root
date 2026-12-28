// ملء الشاشة: في تطبيق أندرويد عبر إضافة Immersive (تخفي أشرطة النظام وتمدّ المحتوى خلف نوتش الكاميرا)،
// وفي المتصفح عبر Fullscreen API.
import { Capacitor, registerPlugin } from '@capacitor/core';

const native = Capacitor.isNativePlatform();
const Immersive = native ? registerPlugin('Immersive') : null;
let nativeOn = false;
const listeners = new Set();
const emit = () => listeners.forEach(fn => fn(isFullscreen()));

export const isFullscreen = () => (native ? nativeOn : !!document.fullscreenElement);
export const onFullscreenChange = fn => { listeners.add(fn); return () => listeners.delete(fn); };
if (!native && typeof document !== 'undefined') document.addEventListener('fullscreenchange', emit);

// يعيد false إن لم يدعم الجهاز/المتصفح ملء الشاشة.
export async function toggleFullscreen() {
  if (native) {
    const next = !nativeOn;
    try { await Immersive.set({ enabled: next }); } catch { return false; }
    nativeOn = next; emit(); return true;
  }
  if (document.fullscreenElement) { await document.exitFullscreen(); return true; }
  const el = document.documentElement;
  if (!el.requestFullscreen) return false;
  try { await el.requestFullscreen({ navigationUI: 'hide' }); } catch { return false; }
  return true;
}
