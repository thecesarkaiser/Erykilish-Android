// Erykilish native FX bridge v1. Only the clock layer of spell 61 is accelerated.
;(()=>{
 if(typeof MSX==='undefined'||!MSX[61]?.ring||typeof mzDraw!=='function'||!window.EryFX)return;
 const bridge=window.EryFX,D=MSX[61],original=D.ring,base=mzDraw;
 let ready=false,enabled=true,frame=null,rect=null,last=0,active=false,button=null,stats=0;
 function send(o){try{bridge.postMessage(JSON.stringify(o));return true;}catch(_){ready=false;return false;}}
 function clear(){if(active){active=false;send({kind:'clear'});}}
 bridge.onmessage=ev=>{try{const d=JSON.parse(ev.data);if(d.kind==='ready')ready=!!d.ok;if(d.kind==='fps')stats=+d.value||0;if(!ready)clear();if(typeof mzReq==='function'&&MZ)mzReq();}catch(_){}};
 send({kind:'hello'});
 function eligible(m,g){return ready&&enabled&&m&&!m.g3x&&!m.g3r&&!m.rp&&!m.shot&&!m.ph2&&!m.s.fo&&!(m.s.wl||[]).length&&m.cv?.isConnected&&g===m.cx&&!document.hidden;}
 D.ring=function(e,g,c){
  if(frame&&eligible(MZ,g)&&c&&rect&&frame.length<6){
   const tr=g.getTransform(),r=c.W*1.3,px=(tr.a*c.X+tr.c*c.foot+tr.e)*rect.width/MZ.cv.width+rect.left,py=(tr.b*c.X+tr.d*c.foot+tr.f)*rect.height/MZ.cv.height+rect.top;
   const rx=Math.abs(tr.a*r)*rect.width/MZ.cv.width,ry=Math.abs(tr.d*r*V4E)*rect.height/MZ.cv.height;
   if([px,py,rx,ry,e.t].every(Number.isFinite)&&rx>=2&&ry>=1&&rx<innerWidth*2&&ry<innerHeight*2){
    frame.push({x:px/innerWidth,y:py/innerHeight,rx:rx/innerWidth,ry:ry/innerHeight,t:e.t});
    return;
   }
  }
  return original.apply(this,arguments);
 };
 function ui(m){
  if(!m?.o?.isConnected){if(button)button.remove();button=null;return;}
  if(!button?.isConnected){
   const bar=m.o;
   button=document.createElement('button');button.type='button';
   button.style.cssText='padding:4px 7px;font:600 10px system-ui;color:#c8e8df;background:#192521;border:1px solid #597c73;border-radius:6px;white-space:nowrap;position:absolute;bottom:10px;right:10px;z-index:16;opacity:.88;';
   button.addEventListener('click',()=>{enabled=!enabled;clear();mzReq();});
   bar.appendChild(button);
  }
  button.hidden=!!(m.shot||m.ph2);\n  const label=!ready?'FX: web':(!enabled?'FX: original':(m.g3x?'FX: 3D leve':(m.s.fo||(m.s.wl||[]).length?'FX: web (recorte)':'FX: GL'+(stats?' '+stats+'fps':''))));
  if(button.textContent!==label)button.textContent=label;
 }
 mzDraw=function(){
  const m=MZ;frame=null;rect=null;
  if(m&&eligible(m,m.cx)&&m.sfx?.some(e=>e.a?.sp===61&&!e.fail167)){
   rect=m.cv.getBoundingClientRect();if(rect.width>0&&rect.height>0)frame=[];
  }
  try{return base.apply(this,arguments);}
  finally{
   const a=frame,b=rect;frame=null;rect=null;
   if(a?.length&&b&&MZ===m){
    const now=performance.now();
    if(!active||now-last>=32){
     last=now;active=send({kind:'frame',clip:[Math.max(0,b.left/innerWidth),Math.max(0,b.top/innerHeight),Math.min(1,b.right/innerWidth),Math.min(1,b.bottom/innerHeight)],effects:a});
    }
   }else clear();
   ui(MZ);
  }
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 window.addEventListener('pagehide',clear);
 setInterval(()=>{if(active&&(!MZ?.cv?.isConnected||!eligible(MZ,MZ.cx)||!MZ.sfx?.some(e=>e.a?.sp===61)))clear();},180);
})();
