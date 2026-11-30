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

// V192: continuous shared sigil; keep both endpoints alive until the final handoff.
;(()=>{
 if(typeof grMorph!=='function'||typeof grRect!=='function'||typeof mzSpells!=='function')return;
 const style=document.createElement('style');style.textContent=
 '#mzgr.eryMorph192 .gr-wrap{pointer-events:none!important}'+
 '#mzgr.eryMorph192 .gr-ghostwrap{pointer-events:none!important}'+
 '.gr-morph-layer.eryMorph192Layer{isolation:isolate}'+
 '.eryMorph192Layer .gr-morph-stage{transform-origin:0 0;will-change:transform}'+
 '.eryMorph192Layer .gr-morph-stage > :is(svg,img){transform:none!important;scale:1!important;translate:none!important;animation:none!important;transition:none!important;object-fit:contain;opacity:1}';
 document.head.append(style);
 const frame=()=>new Promise(r=>requestAnimationFrame(r)),ease='cubic-bezier(.22,.75,.25,1)';
 const ready=el=>el?.tagName==='IMG'&&el.decode?Promise.race([el.decode().catch(()=>{}),new Promise(r=>setTimeout(r,180))]):Promise.resolve();
 const artCopy=(node,css)=>{const el=node.cloneNode(true);el.removeAttribute('id');el.setAttribute('aria-hidden','true');Object.assign(el.style,{color:css.color,filter:css.filter,opacity:'1',visibility:'visible',pointerEvents:'none'});return el;};
 const visual=node=>{const c=getComputedStyle(node);return {color:c.color,filter:c.filter};};
 grMorph=async function(root,m,id,opening,source){
  if(!root||root._lifting||root._turning)return;
  const change=()=>{m.gb=opening?id:0;m.gFl='';m.gEnter=0;mzSpells();};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!source?.animate){change();return;}
  const before=grRect(source),oldWrap=source.closest('.gr-wrap'),oldRect=grRect(oldWrap),oldSc=root.querySelector('.gr-sc');
  if(!before||!oldRect||!oldSc){change();return;}
  const oldVisual=visual(source),oldBg=getComputedStyle(oldSc).background;
  const animations=[];let newWrap,destination,layer,backdrop,stage,from,to,parts=[],swapped=false;
  const animate=(el,frames,duration,delay=0)=>{const a=el.animate(frames,{duration,delay,fill:'both',easing:ease});animations.push(a);return a;};
  const wait=(a,ms)=>{let timer;return Promise.race([Promise.allSettled(a.map(x=>x.finished)),new Promise(r=>{timer=setTimeout(r,ms+120);})]).finally(()=>clearTimeout(timer));};
  root._lifting=true;root.classList.add('gr-morphing','eryMorph192');
  try{
   layer=document.createElement('div');layer.className='gr-morph-layer eryMorph192Layer';layer.setAttribute('aria-hidden','true');
   stage=document.createElement('div');stage.className='gr-morph-stage';from=artCopy(source,oldVisual);stage.append(from);layer.append(stage);
   Object.assign(stage.style,{left:before.left+'px',top:before.top+'px',width:before.width+'px',height:before.height+'px'});
   document.body.append(layer);
   root._morphRender=true;try{change();swapped=true;}finally{root._morphRender=false;}
   newWrap=root.querySelector('.gr-wrap');destination=opening?grArt(newWrap?.querySelector('.sr-circle')):grBookArt(root,id);
   const after=grRect(destination);
   if(!after||!newWrap||newWrap===oldWrap)return;
   const targetVisual=visual(destination);to=artCopy(destination,targetVisual);to.style.opacity='0';
   oldWrap.classList.add('gr-ghostwrap');oldWrap.inert=true;
   Object.assign(oldWrap.style,{position:'fixed',left:oldRect.left+'px',top:oldRect.top+'px',width:oldRect.width+'px',height:oldRect.height+'px',maxWidth:'none',maxHeight:'none',margin:'0',pointerEvents:'none',zIndex:'3'});
   backdrop=document.createElement('div');backdrop.className='gr-morph-backdrop';backdrop.style.background=oldBg;root.append(backdrop,oldWrap);
   source.classList.add('gr-morph-hidden');destination.classList.add('gr-morph-hidden');
   newWrap.style.opacity='0';
   if(opening){parts=[...newWrap.querySelectorAll('.sr-upper,.sr-lower,.sr-col,.sr-aura,.sr-rib,.sr-base,.sr-pt,.sr-rp,.sr-hint')];parts.forEach(n=>n.classList.add('gr-bloom-pending'));}
   const start='translate('+(before.left-after.left)+'px,'+(before.top-after.top)+'px) scale('+before.width/after.width+','+before.height/after.height+')';
   Object.assign(stage.style,{left:after.left+'px',top:after.top+'px',width:after.width+'px',height:after.height+'px',transform:start});stage.append(to);
   await ready(to);await frame();
   if(MZ!==m||root.hidden||!root.isConnected)return;
   const D=opening?560:530;
   const travel=animate(stage,[{transform:start},{transform:'translate(0px,0px) scale(1,1)'}],D);
   const fade=[animate(oldWrap,[{opacity:1},{opacity:0}],D),animate(backdrop,[{opacity:1},{opacity:0}],D),animate(newWrap,[{opacity:0},{opacity:1}],D)];
   const blend=animate(to,[{opacity:0},{opacity:1}],180,D-180);
   await wait([travel,...fade,blend],D);
   if(MZ!==m||root.hidden)return;
   newWrap.style.opacity='1';destination.classList.remove('gr-morph-hidden');
   await frame();await frame();
   layer.remove();layer=null;oldWrap.remove();backdrop.remove();
   if(opening){const reveal=parts.map((n,i)=>{n.classList.remove('gr-bloom-pending');return animate(n,[{opacity:0,transform:'scale(.96)'},{opacity:1,transform:'scale(1)'}],240,Math.min(60,i*8));});await wait(reveal,300);}
  }finally{
   parts.forEach(n=>n.classList.remove('gr-bloom-pending'));
   destination?.classList.remove('gr-morph-hidden');source?.classList.remove('gr-morph-hidden');
   layer?.remove();backdrop?.remove();if(swapped&&oldWrap!==newWrap&&newWrap)oldWrap.remove();
   if(newWrap)newWrap.style.removeProperty('opacity');animations.forEach(a=>a.cancel());
   root.classList.remove('gr-morphing','eryMorph192');root._lifting=false;
   // Do not reconstruct the book immediately after handing off the artwork.
  }
 };
})();
