// مشغّل التلاوة: آية بآية مع تكرار الآية وتكرار النطاق/السورة.
import { audioUrl } from './config.js';
import { keyAfter, parseKey } from './meta.js';

export class Player {
  constructor(onState, onError) {
    this.a = new Audio(); this.a.preload = 'auto';
    this.onState = onState; this.onError = onError; this.playing = false;
    this.a.onended = () => this.advance();
    this.a.onerror = () => { this.playing = false; this.emit(); this.onError && this.onError('تعذّر تشغيل التلاوة (تحقّق من الاتصال أو غيّر القارئ).'); };
  }
  // opts: {from, to, ayahRepeat, rangeRepeat, folder}  (التكرار 0 = بلا نهاية)
  start(opts) {
    Object.assign(this, { from: opts.from, to: opts.to, ayahRepeat: opts.ayahRepeat, rangeRepeat: opts.rangeRepeat, folder: opts.folder });
    this.key = this.from; this.aRep = 1; this.rRep = 1; this.playing = true; this.load();
  }
  load() {
    const [s, a] = parseKey(this.key);
    this.a.src = audioUrl(this.folder, s, a);
    this.a.play().catch(() => {});
    this.emit(); this.preload();
    if ('mediaSession' in navigator) try { navigator.mediaSession.metadata = new MediaMetadata({ title: `آية ${a}`, artist: 'مصحف التجويد المحفظ' }); } catch {}
  }
  preload() { const n = keyAfter(this.key); if (n && this.key !== this.to) { const [s, a] = parseKey(n); new Audio().src = audioUrl(this.folder, s, a); } }
  advance() {
    if (!this.playing) return;
    if (this.ayahRepeat === 0 || this.aRep < this.ayahRepeat) { this.aRep++; return this.load(); }
    this.aRep = 1;
    if (this.key === this.to) {
      if (this.rangeRepeat === 0 || this.rRep < this.rangeRepeat) { this.rRep++; this.key = this.from; return this.load(); }
      return this.stop();
    }
    this.key = keyAfter(this.key); this.load();
  }
  toggle() { if (!this.key) return; if (this.playing) { this.a.pause(); this.playing = false; } else { this.playing = true; this.a.play().catch(() => {}); } this.emit(); }
  stop() { this.a.pause(); this.playing = false; this.key = null; this.emit(); }
  emit() { this.onState && this.onState({ playing: this.playing, key: this.key, aRep: this.aRep, aTot: this.ayahRepeat, rRep: this.rRep, rTot: this.rangeRepeat, from: this.from, to: this.to }); }
}
