from pathlib import Path
import sys, hashlib
p=Path(sys.argv[1])/'js/principal.js'
s=p.read_text(encoding='utf-8')
start='// ───────────── 60 · Âncora do Real ─────────────'
stop='// ───────────── 61 · Cárcere do Segundo ─────────────'
a=s.index(start);b=s.index(stop,a)
old=s[a:b]
assert hashlib.sha256(old.encode()).hexdigest()=='42f8d88d9481f955009487702c1ecaebbea66e8a2e706a560f2916adb17a7149', 'Unexpected Anchor source; refusing to change mechanics'
helpers='''// V194: visual original V155 exclusivamente para Âncora do Real.
function v194AnchorPool(g,x,y,rx,col,al){if(al<=0||rx<=0)return;g.save();g.translate(x,y);g.scale(1,V4E);const r=g.createRadialGradient(0,0,0,0,0,rx);r.addColorStop(0,fxA(col,.7*al));r.addColorStop(.6,fxA(col,.25*al));r.addColorStop(1,fxA(col,0));g.globalCompositeOperation='lighter';g.fillStyle=r;g.beginPath();g.arc(0,0,rx,0,V4T);g.fill();g.restore();}
function v194AnchorPath(g,pass,pts,col,al,w,core){
 if(al<=0||pts.length<2)return;
 const ok=i=>!pass||((pts[i].d+pts[i+1].d>=0)===(pass===2));
 g.save();g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';
 for(const L of [[col,.18,w*3],[col,.85,w],[core||'#ffffff',.55,w*.38]]){
  g.strokeStyle=L[0];g.globalAlpha=v4c(al*L[1]);g.lineWidth=L[2];
  for(let i=0;i<pts.length-1;){if(!ok(i)){i++;continue;}let j=i;g.beginPath();g.moveTo(pts[i].x,pts[i].y);while(j<pts.length-1&&ok(j)){g.lineTo(pts[j+1].x,pts[j+1].y);j++;}g.stroke();i=j;}
 }
 g.restore();
}
function v194AnchorGlow(g,x,y,r,color,alpha){
 if(r<=0||alpha<=0)return;let cv=V150GLOW.get(color);if(!cv){cv=document.createElement('canvas');cv.width=cv.height=96;const c=cv.getContext('2d'),q=c.createRadialGradient(48,48,0,48,48,48);q.addColorStop(0,'#ffffff');q.addColorStop(.16,color);q.addColorStop(.44,color+'66');q.addColorStop(1,color+'00');c.fillStyle=q;c.fillRect(0,0,96,96);if(V150GLOW.size>=96)V150GLOW.delete(V150GLOW.keys().next().value);V150GLOW.set(color,cv);}g.save();g.globalAlpha=v150Clamp(alpha);g.drawImage(cv,x-r,y-r,r*2,r*2);g.restore();
}
'''
new=helpers+old.replace('v181Blur(7)','7').replace('v181Blur(6)','6').replace('v4Path(','v194AnchorPath(').replace('v150Glow(','v194AnchorGlow(').replace('v4Pool(','v194AnchorPool(')
assert hashlib.sha256(new.encode()).hexdigest()=='510cbdcfa508734d8cd0cd533c0e1802420be80b635685997850d3d74ba87359', 'Patched Anchor differs from site V194'
p.write_text(s[:a]+new+s[b:],encoding='utf-8')
print('V194 Anchor matches site exactly; all surrounding code preserved')
