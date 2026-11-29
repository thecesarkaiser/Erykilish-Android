// V185 3D lightweight overlay for compatible V184 builds.
var V185_STEPPING=null;
const V185_SIGILS=new Map();
const V185_SPELLS=new Map(SP.map(p=>[p.id,p]));
function v185Lite(m){return !!(m?.g3x&&!m.rp);}
function v185RecordCast(m,a){
 if(!V185_SPELLS.has(+a.sp))return;
 const now=performance.now(),L=(m.v185Casts||[]).filter(e=>now-e.at<2600);
 L.push({a:{sp:+a.sp,tk:a.tk,h:Array.isArray(a.h)?a.h.slice(0,8):[],x:a.x,y:a.y,px:a.px,py:a.py,c:a.c},at:now});m.v185Casts=L.slice(-6);mz3Need();
}
function v185Sigil(id,m){
 const path=CHALK_ART[String(id)];if(!path)return null;
 let item=V185_SIGILS.get(id);if(!item){
  item={cv:null};V185_SIGILS.set(id,item);const im=new Image();
  im.onload=()=>{try{const cv=document.createElement('canvas');cv.width=cv.height=112;const ctx=cv.getContext('2d'),k=108/Math.max(im.naturalWidth,im.naturalHeight),w=im.naturalWidth*k,h=im.naturalHeight*k;ctx.drawImage(im,(112-w)/2,(112-h)/2,w,h);item.cv=cv;if(MZ===m)mzReq();}catch(_){} };im.src=path;
 }return item.cv;
}
function v185Point(m,G,id,x,y,over){
 const t=id&&mzTk(id),r=t&&G.tk[id];let z;if(id&&!t)return null;
 if(t){if(!v154Visible(t)||!r?.bb.visible||r.seen!==G.fn||!r.d)return null;x=r.d.x;y=r.d.y;z=r.y0+(over?r.H+Math.max(4,m.s.g.s*.12):Math.max(2,r.H*.12));}
 else{if(!Number.isFinite(x)||!Number.isFinite(y)||(!m.gm&&m.s.fo&&mzFogAt(x,y)))return null;z=n183Height(m,x,y)+m.s.g.s*.1;}
 const v=G.v4;v.set(x,z,y).project(G.cam);if(v.z < -1||v.z>1)return null;const X=(v.x+1)*m.W/2,Y=(1-v.y)*m.H/2;
 if(X< -60||X>m.W+60||Y< -60||Y>m.H+60)return null;return {x:X,y:Y};
}
function v185Text(g,txt,x,y,col,size=11){g.font='600 '+size+'px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=3;g.strokeStyle='#0b0c13';g.strokeText(txt,x,y);g.fillStyle=col;g.fillText(txt,x,y);}
function v185Overlay(m){
 const G=m.g3,g=m.cx;if(!v185Lite(m)||!G||m.shot||fxReduce())return;
 const stack=new Map(),nw=performance.now(),casts=(m.v185Casts||[]).filter(e=>nw-e.at<2600);m.v185Casts=casts;
 const L=[...(m.sfx||[]).filter(e=>e.live154||e.guardPassive||e.guardSeen).slice(-12),...casts.map(e=>({a:e.a,ct:(nw-e.at)/1000,cast185:true}))];if(!L.length)return;g.save();g.setTransform(m.dpr||1,0,0,m.dpr||1,0,0);g.globalCompositeOperation='source-over';g.shadowBlur=0;
 try{for(const e of L.slice(-16)){
  if(e.fail167||!e.a)continue;const a=e.a,sp=V185_SPELLS.get(+a.sp);if(!sp)continue;
  const age=Math.max(0,e.ct||e.t||0),ending=e.end154!=null,alpha=ending?Math.max(0,1-(age-e.end154)/.55):1;if(alpha<.02)continue;
  const ongoing=!!e.live154||!!e.guardPassive||!!e.guardSeen;
  const showCast=!!e.cast185&&age<2.2&&!ending;const id=showCast?a.tk:(a.h?.[0]||(!V154ZONE.has(+a.sp)?a.tk:null));
  const point=v185Point(m,G,id,showCast?a.x:a.px,showCast?a.y:a.py,true);if(!point)continue;
  const col=SYX(sp.el)?.color||a.c||'#d5dee3';const key=id||Math.round(point.x/32)+','+Math.round(point.y/32),slot=stack.get(key)||0;stack.set(key,slot+1);if(slot>2)continue;
  const x=point.x,y=point.y-24-slot*25;g.globalAlpha=alpha;
  if(showCast){const fade=Math.min(1,age/.18,Math.max(0,(2.2-age)/.35));g.globalAlpha=fade*alpha;const icon=v185Sigil(a.sp,m),r=30;
   g.save();g.translate(x,y-12);g.rotate(nw/3200);if(icon)g.drawImage(icon,-r,-r,r*2,r*2);else{g.strokeStyle=col;g.lineWidth=1.5;g.beginPath();g.arc(0,0,r*.8,0,Math.PI*2);g.stroke();g.strokeRect(-12,-12,24,24);}g.restore();
   const enc=Array.isArray(sp.enc)?sp.enc.join('… '):'';v185Text(g,sp.n,x,y-47,col,12);if(enc){const words=enc.split(/\s+/);let line='',lines=[];for(const w of words){if((line+' '+w).length>39&&line){lines.push(line);line=w;}else line+=(line?' ':'')+w;}if(line)lines.push(line);lines.slice(0,3).forEach((q,i)=>v185Text(g,q,x,y+24+i*13,'#eee8df',11));}
  }else if(ongoing){g.fillStyle=col;g.beginPath();g.arc(x,y,3,0,Math.PI*2);g.fill();v185Text(g,sp.n,x,y-11,col,11);}
  if(!ongoing&&age<2.6)for(const target of (a.h||[]).slice(0,8)){const p=v185Point(m,G,target,0,0,false);if(!p)continue;g.globalAlpha=alpha*Math.max(0,Math.min(1,(2.6-age)/.35));g.strokeStyle=col;g.lineWidth=1.5;g.beginPath();g.arc(p.x,p.y,7,0,Math.PI*2);g.stroke();}
 }}finally{g.restore();}
 if(casts.length)mz3Need();
}
{const render=mz3Render;mz3Render=function(m){const result=render.apply(this,arguments);try{v185Overlay(m);}catch(err){if(!m.v185Warn){m.v185Warn=true;console.warn('Erykilish: overlay 3D',err);}}return result;};}
