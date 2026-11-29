from pathlib import Path
import sys
root=Path(sys.argv[1]);p=root/'js/principal.js';s=p.read_text(encoding='utf-8')
def edit(a,b):
 global s
 assert s.count(a)==1,(a[:100],s.count(a))
 s=s.replace(a,b,1)
edit('if(ng&&!n183Path(ng,ox,oy,nx,ny,rad))return false;const lim=', 'if(ng&&!n183Path(ng,ox,oy,nx,ny,rad))return false;/* V190: no collision work on open ground */if(!(MZ?.s.wl||[]).some(w=>!(w.d&&w.o)))return true;const lim=')
edit('D.live=mzMoveDistPx(t)/g;const r=Math.round(D.live*10);if(r!==D.lr){D.lr=r;try{mzTurnUI();}catch(e){}}','D.live=mzMoveDistPx(t)/g;const r=Math.round(D.live*10),now=performance.now();if(r!==D.lr&&(D.v190Ui==null||now-D.v190Ui>=90)){D.lr=r;D.v190Ui=now;try{mzTurnUI(true);}catch(e){}}')
edit("function mzTurnUI(){\n try{v188QuickDraw();}catch(e){}", "function mzTurnUI(preview=false){\n if(!preview)try{v188QuickDraw();}catch(e){}")
edit("el.classList.toggle('c',!!MZTC);el.dataset.fr=m.free?'1':'0';el.dataset.lk=t.lk?'1':'0';", "el.classList.toggle('c',!!MZTC);const fr=m.free?'1':'0',lkd=t.lk?'1':'0';if(el.dataset.fr!==fr)el.dataset.fr=fr;if(el.dataset.lk!==lkd)el.dataset.lk=lkd;")
edit("el.hidden=false;m.o?.dispatchEvent(new Event('oc-focus-update'));", "if(el.hidden)el.hidden=false;if(!preview)m.o?.dispatchEvent(new Event('oc-focus-update'));")
edit("m.drag=null;cv.classList.remove('gr');mzReq();}\n  if(m.wtap)", "m.drag=null;cv.classList.remove('gr');mzTurnUI();mzReq();}\n  if(m.wtap)")
edit("if(q===t||q.k==='img'||q.k==='prop'||!mzSeen(q)||!mzLos(t.x,t.y,q.x,q.y))continue;for(const x of z147Copies(q))", "if(q===t||q.k==='img'||q.k==='prop'||!q.fx?.some(f=>f.s===121&&f.copies147>0)||!mzSeen(q)||!mzLos(t.x,t.y,q.x,q.y))continue;for(const x of z147Copies(q))")
edit("sel=mzTk(m.sel||m.ic),own=m.s.tk.filter(t=>t.k==='pc'&&mzCan(t));if(sel?.iv", "sel=mzTk(m.sel||m.ic);if(sel?.iv")
edit("return sel&&mzCan(sel)?sel:!m.gm?(own.find(t=>t.ref===m.sc)||own.find(t=>rows(t).length)||own[0]):null;}", "if(sel&&mzCan(sel))return sel;if(m.gm)return null;const own=m.s.tk.filter(t=>t.k==='pc'&&mzCan(t));return own.find(t=>t.ref===m.sc)||own.find(t=>rows(t).length)||own[0];}")
edit("m.dpr=Math.min(2,window.devicePixelRatio||1);const pw=", "m.dpr=Math.min(m.v190Dpr||2,window.devicePixelRatio||1);const pw=")
edit("try{gd153Restore(m);v154Restore(m);}catch(er){console.error(er);}", "try{if(m.sfx?.length||m.s.zn.length||m.s.tk.some(t=>t.fx?.length||t.v160Echo)){gd153Restore(m);v154Restore(m);}}catch(er){console.error(er);}")
addon='''\n// V190: sustained-frame-pressure adaptation, 2D mobile rendering only.
function v190Budget(q,cost,gap,eligible,dpr){
 if(!eligible)return {slow:0,fast:0,level:q.level};
 const slow=cost>21||(gap>27&&gap<110),fast=cost<11&&gap>0&&gap<20;
 const n={slow:slow?q.slow+1:0,fast:fast?q.fast+1:0,level:q.level};
 if(n.slow>=5&&dpr>1.01){n.level=Math.max(1,dpr-.25);n.slow=0;n.fast=0;}
 if(n.fast>=150&&q.level){n.level=0;n.fast=0;n.slow=0;}
 return n;
}
{const draw190=mzDraw;mzDraw=function(){const m=MZ;if(!m)return;
 const mobile=v181Mobile(m),eligible=mobile&&!m.g3x&&!m.ph2&&!m.shot&&!m.rp&&!document.hidden&&!!(m.drag||m.pan||m.pinch);
 const now=performance.now(),q=m.v190Budget||{slow:0,fast:0,level:0},gap=eligible&&m.v190At?now-m.v190At:0;
 if(!m.g3x&&!m.ph2&&!m.shot&&!m.rp&&m.v190Pending!=null){m.v190Dpr=m.v190Pending||0;m.v190Pending=null;const dpr=Math.min(m.v190Dpr||2,window.devicePixelRatio||1);if(m.W>0&&m.H>0&&m.dpr!==dpr){m.dpr=dpr;m.cv.width=Math.round(m.W*dpr);m.cv.height=Math.round(m.H*dpr);if(m.baseFrame)m.baseFrame.key=null;}}
 try{return draw190.apply(this,arguments);}finally{if(MZ===m){m.v190At=eligible?now:0;const n=v190Budget(q,performance.now()-now,gap,eligible,m.dpr);m.v190Budget=n;if(n.level!==q.level){m.v190Pending=n.level;mzReq();}}}
};}
'''
end=s.rfind('})();');assert end>0 and not s[end+5:].strip();s=s[:end]+addon+s[end:];p.write_text(s,encoding='utf-8')
print('V190 patched',p)
