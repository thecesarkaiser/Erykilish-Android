// Erykilish native FX bridge v1. Only the clock layer of spell 61 is accelerated.
;(()=>{
 if(typeof MSX==='undefined'||!MSX[61]?.ring||typeof mzDraw!=='function'||!window.EryFX)return;
 const bridge=window.EryFX,D=MSX[61],original=D.ring,base=mzDraw;
 let ready=false,frame=null,rect=null,last=0,active=false;
 function send(o){try{bridge.postMessage(JSON.stringify(o));return true;}catch(_){ready=false;return false;}}
 function clear(){if(active){active=false;send({kind:'clear'});}}
 bridge.onmessage=ev=>{try{const d=JSON.parse(ev.data);if(d.kind!=='ready')return;ready=!!d.ok;if(!ready)clear();if(typeof mzReq==='function'&&MZ)mzReq();}catch(_){}};
 send({kind:'hello'});
 setTimeout(()=>{if(!ready)send({kind:'hello'});},700);
 function eligible(m,g){return ready&&m&&!m.sp&&!m.g3x&&!m.g3r&&!m.rp&&!m.shot&&!m.ph2&&!m.s.fo&&!(m.s.wl||[]).length&&m.cv?.isConnected&&g===m.cx&&!document.hidden;}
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

  }
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 window.addEventListener('pagehide',clear);
 setInterval(()=>{if(active&&(!MZ?.cv?.isConnected||!eligible(MZ,MZ.cx)||!MZ.sfx?.some(e=>e.a?.sp===61)))clear();},180);
})();

// V0.4: compositor-only shared-sigil transition, scoped to the original book UI.
;(()=>{
 if(typeof grMorph!=='function'||typeof grRect!=='function'||typeof mzSpells!=='function')return;
 const style=document.createElement('style');
 style.textContent=`
 #mzgr.eryMorphFast .gr-wrap {will-change:opacity}
 #mzgr.eryMorphFast .gr-bloom-pending {opacity:0!important}
 #mzgr.eryMorphFast .at-sigil :is(.sr-art,.sr-ring),
 #mzgr.eryMorphFast .sr-circle :is(.sr-art,.sr-ring) {filter:none!important}
 #mzgr.eryMorphFast .gr-ghostwrap {contain:layout paint}
 .eryMorphFastLayer .gr-morph-stage {will-change:transform;transform-origin:0 0}
 .eryMorphFastLayer .gr-morph-stage > :is(svg,img) {filter:none!important}
 `;
 (document.head||document.documentElement).appendChild(style);
 const raf=()=>new Promise(r=>requestAnimationFrame(r));
 const ease='cubic-bezier(.22,.75,.25,1)';
 grMorph=async function(root,m,id,opening,source){
  if(!root||root._lifting||root._turning)return;
  const change=()=>{m.gb=opening?id:0;m.gFl='';m.gEnter=0;mzSpells();};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!source?.animate){change();return;}
  root._lifting=true;root.classList.add('gr-morphing','eryMorphFast');
  let oldWrap=source.closest('.gr-wrap'),newWrap,destination,layer,ghostBackdrop,stage;
  const anims=[],pending=[];
  const animate=(el,frames,duration,delay=0)=>{const a=el.animate(frames,{duration,delay,easing:ease,fill:'both'});anims.push(a);return a;};
  const wait=(aa,ms)=>Promise.race([Promise.allSettled(aa.map(a=>a.finished)),new Promise(r=>setTimeout(r,ms+80))]);
  const peripheral=w=>[...w.querySelectorAll('.sr-upper,.sr-lower,.sr-col,.sr-aura,.sr-rib,.sr-base,.sr-pt,.sr-rp,.sr-hint')];
  try{
   const before=grRect(source),oldRect=grRect(oldWrap),oldColour=getComputedStyle(source).color;
   const oldBackground=getComputedStyle(root.querySelector('.gr-sc')).background;
   root._morphRender=true;try{change();}finally{root._morphRender=false;}
   newWrap=root.querySelector('.gr-wrap');destination=opening?grArt(newWrap?.querySelector('.sr-circle')):grBookArt(root,id);
   const after=grRect(destination);
   if(!before||!oldRect||!after||!newWrap||newWrap===oldWrap)return;
   oldWrap.classList.add('gr-ghostwrap');
   Object.assign(oldWrap.style,{position:'fixed',left:oldRect.left+'px',top:oldRect.top+'px',width:oldRect.width+'px',height:oldRect.height+'px',maxWidth:'none',maxHeight:'none',margin:'0',pointerEvents:'none',zIndex:'3'});
   ghostBackdrop=document.createElement('div');ghostBackdrop.className='gr-morph-backdrop';ghostBackdrop.style.background=oldBackground;root.append(ghostBackdrop,oldWrap);
   layer=document.createElement('div');layer.className='gr-morph-layer eryMorphFastLayer';layer.setAttribute('aria-hidden','true');
   stage=document.createElement('div');stage.className='gr-morph-stage';
   Object.assign(stage.style,{left:after.left+'px',top:after.top+'px',width:after.width+'px',height:after.height+'px'});
   const art=source.cloneNode(true);art.style.color=oldColour;art.style.filter='none';art.style.opacity='1';
   stage.append(art);layer.append(stage);
   const start='translate('+(before.left-after.left)+'px,'+(before.top-after.top)+'px) scale('+before.width/after.width+','+before.height/after.height+')';
   stage.style.transform=start;document.body.append(layer);
   source.classList.add('gr-morph-hidden');destination.classList.add('gr-morph-hidden');
   if(opening){pending.push(...peripheral(newWrap));pending.forEach(n=>n.classList.add('gr-bloom-pending'));}
   else newWrap.style.opacity='0';
   // Let the browser commit both final rectangles before starting GPU transforms.
   await raf();await raf();
   const D=opening?540:490;
   const travel=animate(stage,[{transform:start},{transform:'translate(0px,0px) scale(1,1)'}],D);
   const fade=[animate(oldWrap,[{opacity:1},{opacity:0}],180),animate(ghostBackdrop,[{opacity:1},{opacity:0}],220)];
   if(!opening)animate(newWrap,[{opacity:0},{opacity:1}],260,100);
   await wait(fade,220);
   oldWrap.remove();ghostBackdrop.remove();
   await wait([travel],D);
   destination.classList.remove('gr-morph-hidden');layer.remove();layer=null;
   if(opening){
    // Reveal content as groups rather than animating every chip and measuring each glyph.
    const reveal=[];
    for(const n of pending){n.classList.remove('gr-bloom-pending');reveal.push(animate(n,[{opacity:0,transform:'scale(.94)'},{opacity:1,transform:'scale(1)'}],260));}
    await wait(reveal,260);
   }
  }finally{
   pending.forEach(n=>n.classList.remove('gr-bloom-pending'));
   destination?.classList.remove('gr-morph-hidden');source?.classList.remove('gr-morph-hidden');
   layer?.remove();ghostBackdrop?.remove();if(oldWrap&&newWrap&&oldWrap!==newWrap)oldWrap.remove();
   if(newWrap)newWrap.style.removeProperty('opacity');anims.forEach(a=>a.cancel());
   root.classList.remove('eryMorphFast','gr-morphing');root._lifting=false;
   if(MZ===m&&m.sp&&!root.hidden)mzSpells();
  }
 };
})();
