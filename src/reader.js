// Image-only mushaf reader. Long-press hit-testing is enabled only with verified,
// edition-matched coordinates in public/data/ayah-boxes.json.
import { clientToImagePoint, findAyahAt } from './ayah-geometry.js';

const IMAGE = n => `./mushaf/${String(n).padStart(3,'0')}.webp`;
const COORD_URL = './data/ayah-boxes.json';
const EDITION = 'mokhawatmi-tajweed-740x1150-v1';
const HOLD_MS = 520, MOVE_CANCEL_PX = 12;

export class Reader {
  constructor(root, { onAyah, onTap, onHoldMissing }) {
    this.root=root; this.onAyah=onAyah; this.onTap=onTap; this.onHoldMissing=onHoldMissing; this.page=0;
    this.coords=null; this.pointer=null; this.holdTimer=0; this.didHold=false;
    this.coordsReady=this.loadCoordinates();
    root.addEventListener('pointerdown',e=>this.pointerDown(e));
    root.addEventListener('pointermove',e=>this.pointerMove(e));
    root.addEventListener('pointerup',e=>this.pointerEnd(e));
    root.addEventListener('pointercancel',()=>this.cancelHold());
    root.addEventListener('contextmenu',e=>e.preventDefault());
  }
  async loadCoordinates() {
    try {
      const r=await fetch(COORD_URL);
      if(!r.ok) return;
      const d=await r.json();
      if(d.edition===EDITION && d.coordinateSystem==='image-pixels' && d.pages) this.coords=d;
    } catch {}
  }
  async show(n) {
    const token=this.token=Symbol();
    this.root.classList.add('loading');
    const img=new Image();
    img.className='mushaf-image'; img.alt=`صفحة المصحف ${n}`;
    img.draggable=false; img.decoding='async'; img.src=IMAGE(n);
    await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error(`تعذّر تحميل صورة الصفحة ${n}. أعد تشغيل npm run fetch-mushaf-images.`));});
    if(token!==this.token) return null;
    this.page=n;
    this.root.innerHTML='';
    const stage=document.createElement('div'); stage.className='image-stage'; stage.append(img);
    const overlay=document.createElement('div'); overlay.className='ayah-overlay'; stage.append(overlay);
    this.root.append(stage);
    this.root.dataset.page=String(n);
    this.root.classList.remove('loading');
    this.image=img; this.stage=stage; this.overlay=overlay;
    this.paintHighlight(null);
    return {page:n};
  }
  async prefetch(n) {
    if(n<1||n>604) return;
    const img=new Image(); img.src=IMAGE(n); try { await img.decode(); } catch {}
  }
  pointerDown(e) {
    if(!this.image || e.button!==0) return;
    const p={id:e.pointerId,x:e.clientX,y:e.clientY};
    this.pointer=p; this.didHold=false;
    this.holdTimer=setTimeout(async()=>{
      await this.coordsReady;
      if(this.pointer?.id!==p.id) return;
      const hit=this.hitTest(p.x,p.y);
      if(hit) { this.didHold=true; this.paintHighlight(hit); this.onAyah?.(hit.key,hit); }
      else if(!this.coords?.pages?.[this.page] || !this.geometryMatches(this.coords.pages[this.page])) { this.didHold=true; this.onHoldMissing?.(); }
    },HOLD_MS);
  }
  pointerMove(e) {
    if(!this.pointer || e.pointerId!==this.pointer.id) return;
    if(Math.hypot(e.clientX-this.pointer.x,e.clientY-this.pointer.y)>MOVE_CANCEL_PX) this.cancelHold();
  }
  pointerEnd(e) {
    if(!this.pointer || e.pointerId!==this.pointer.id) return;
    const held=this.didHold, x=e.clientX,y=e.clientY;
    this.cancelHold();
    if(!held) this.onTap?.(x,y);
  }
  cancelHold() { clearTimeout(this.holdTimer); this.holdTimer=0; this.pointer=null; }
  geometryMatches(page) {
    return !!page && this.image?.naturalWidth===page.width && this.image?.naturalHeight===page.height;
  }
  hitTest(clientX,clientY) {
    const page=this.coords?.pages?.[this.page];
    if(!page || !this.image) return null;
    if(!this.geometryMatches(page)) return null;
    const point=clientToImagePoint(clientX,clientY,this.image.getBoundingClientRect(),page.width,page.height);
    return point ? findAyahAt(page,point.x,point.y) : null;
  }
  paintHighlight(ayah) {
    if(!this.overlay) return;
    this.overlay.innerHTML='';
    if(!ayah) return;
    const page=this.coords?.pages?.[this.page]; if(!page) return;
    for(const polygon of (ayah.segments||[])) {
      const el=document.createElement('i'); el.className='ayah-hit-highlight';
      const points=polygon.points.map(p=>`${100*p.x/page.width}% ${100*p.y/page.height}%`).join(',');
      el.style.left='0'; el.style.top='0'; el.style.width='100%'; el.style.height='100%';
      el.style.clipPath=`polygon(${points})`;
      this.overlay.append(el);
    }
  }
  highlight(key) {
    const p=this.coords?.pages?.[this.page];
    this.paintHighlight(p?.ayahs?.find(a=>a.key===key)||null);
  }
}
