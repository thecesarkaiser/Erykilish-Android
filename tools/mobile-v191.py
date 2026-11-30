from pathlib import Path
import sys
p=Path(sys.argv[1])/'js/principal.js';s=p.read_text(encoding='utf-8')
def edit(a,b):
 global s
 assert s.count(a)==1,(a[:100],s.count(a))
 s=s.replace(a,b,1)
# Keep the original V189 DPR throughout motion; no timing-based canvas resize.
edit('m.dpr=Math.min(m.v190Dpr||2,window.devicePixelRatio||1);','m.dpr=Math.min(2,window.devicePixelRatio||1);')
a=s.index('// V190: sustained-frame-pressure adaptation, 2D mobile rendering only.')
b=s.index('\n};}',a)+4
assert 'function v190Budget(' in s[a:b] and 'm.v190Pending' in s[a:b]
s=s[:a]+'// V191: full-resolution canvas throughout interaction.\n'+s[b:]
edit("x.imageSmoothingQuality=mov?'low':'high';", "x.imageSmoothingQuality=mov?'medium':'high';")
edit(' mzBaseDraw(x,m,v,g,b);\n if(m.s.fo)', " mzBaseDraw(x,m,v,g,b);\n x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';\n if(m.s.fo)")
edit("function mzDraw(){\n const m=MZ;", '''// V191: bounded cache of already rasterized names. No loss of resolution.
const V191_LABELS=new Map();let V191_LABEL_PIXELS=0;
function v191LabelClear(){V191_LABELS.clear();V191_LABEL_PIXELS=0;}
if(document.fonts){document.fonts.ready.then(v191LabelClear);document.fonts.addEventListener?.('loadingdone',v191LabelClear);}
function v191Name(x,m,txt,px,py,allow){
 const direct=()=>{x.strokeText(txt,px,py);x.fillText(txt,px,py);};
 if(!allow||m.g3r||m.ph2||m.shot||m.rp||m.pinch||!v181Mobile(m)||document.fonts?.status==='loading'||x.globalAlpha!==1||x.globalCompositeOperation!=='source-over'||x.shadowBlur||x.shadowOffsetX||x.shadowOffsetY)return direct();
 const tr=x.getTransform(),scale=tr.a;
 if(!(scale>0)||Math.abs(tr.b)+Math.abs(tr.c)>1e-7||Math.abs(tr.d-scale)>1e-7||Math.abs(scale-m.dpr*m.v.z)>1e-6)return direct();
 const key=JSON.stringify([txt,x.font,x.lineWidth,x.strokeStyle,x.fillStyle,scale]);let e=V191_LABELS.get(key);
 if(!e){const met=x.measureText(txt),fs=parseFloat(x.font.match(/([\\d.]+)px/)?.[1]||'12'),pad=Math.ceil((fs*2+x.lineWidth)*scale),w=Math.ceil(met.width*scale)+pad*2,h=Math.ceil(fs*3*scale)+pad*2;
  if(w<1||h<1||w*h>220000)return direct();
  try{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');c.setTransform(scale,0,0,scale,w/2,pad);c.font=x.font;c.textAlign='center';c.textBaseline='top';c.lineJoin=x.lineJoin;c.lineWidth=x.lineWidth;c.strokeStyle=x.strokeStyle;c.fillStyle=x.fillStyle;c.strokeText(txt,0,0);c.fillText(txt,0,0);e={cv,w,h,pad};
   while(V191_LABELS.size>=96||V191_LABEL_PIXELS+w*h>1600000){const k=V191_LABELS.keys().next().value;if(k===undefined)break;const old=V191_LABELS.get(k);V191_LABEL_PIXELS-=old.w*old.h;V191_LABELS.delete(k);}
   V191_LABELS.set(key,e);V191_LABEL_PIXELS+=w*h;
  }catch{return direct();}
 }
 x.drawImage(e.cv,px-e.w/(2*scale),py-e.pad/scale,e.w/scale,e.h/scale);
}
function mzDraw(){
 const m=MZ;''')
edit("x.strokeText(nm,d.x,d.y+r+3/v.z);x.fillStyle='#ece4d2';x.fillText(nm,d.x,d.y+r+3/v.z);", "x.fillStyle='#ece4d2';v191Name(x,m,nm,d.x,d.y+r+3/v.z,!tsOn&&sq==null);")
p.write_text(s,encoding='utf-8');print('V191: fixed table resolution, sharp token filtering, bounded name cache')
