"""Windows-only: small embedded chalk masks with original vector fallback."""
from pathlib import Path
from PIL import Image
import base64, io, json, sys
D=Path(sys.argv[1]); atlas=Image.open(D/'img/icones-giz/atlas.png').convert('RGBA')
assert atlas.size==(2016,2016)
tiles=[]
for i in range(313):
 x=(i%18)*112;y=(i//18)*112
 im=atlas.crop((x,y,x+112,y+112)).resize((80,80),Image.Resampling.LANCZOS).getchannel('A')
 rgba=Image.new('RGBA',im.size,(255,255,255,255));rgba.putalpha(im)
 out=io.BytesIO();rgba.save(out,format='PNG',optimize=True)
 tiles.append('data:image/png;base64,'+base64.b64encode(out.getvalue()).decode('ascii'))
p=D/'js/icones-v142.js';s=p.read_text(encoding='utf-8')
s='const CHALK_DESKTOP_TILES='+json.dumps(tiles,separators=(',',':'))+';\n'+s
s=s.replace("if(id===undefined){svg.classList.add('chalk142-grain');return;}","if(id===undefined||!CHALK_DESKTOP_TILES[id])return;")
old=next(line for line in s.splitlines() if "ink.style.setProperty('--chalk142-position'" in line)
s=s.replace(old,"  const tile=CHALK_DESKTOP_TILES[id];let pending=decoded.get(id);if(!pending){const im=new Image();im.src=tile;pending=im.decode().then(()=>true,()=>false);decoded.set(id,pending);}\n  pending.then(ok=>{if(!ok||!svg.isConnected)return;ink.style.setProperty('--chalk-desktop-tile','url('+tile+')');svg.appendChild(ink);svg.classList.add('chalk142-icon');});")
s=s.replace(' const seen=new WeakSet();',' const seen=new WeakSet(),decoded=new Map();')
old="const src=new URL('img/icones-giz/atlas.png',document.baseURI).href,img=new Image();img.onload=()=>{if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();};img.src=src;"
assert old in s;s=s.replace(old,"if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();")
assert 'pending.then(ok' in s and 'id===undefined||!CHALK_DESKTOP_TILES[id]' in s
p.write_text(s,encoding='utf-8')
p=D/'css/icones-v142.css';s=p.read_text(encoding='utf-8')
s=s.replace("url('../img/icones-giz/atlas.png')","var(--chalk-desktop-tile,none)").replace('1800% 1800%','100% 100%').replace('var(--chalk142-position)','center')
selector='svg.chalk142-icon:not(:is(#mzsp,#mzpk,.gr-wrap,.pr-wrap,#dice-tray,#mzhud,[data-arcane-wheel],.nexus-art,.affinity-art,.rune,.mana-zoom,.sr-circle,.gr-card) *)'
s+='\nhtml.ery-vector-icons '+selector+' > :not(.chalk142-ink){visibility:visible!important}html.ery-vector-icons '+selector+' > .chalk142-ink{display:none!important;visibility:hidden!important}html.ery-vector-icons svg.chalk142-grain{mask-image:none!important;-webkit-mask-image:none!important}\n'
p.write_text(s,encoding='utf-8')
print('313 embedded chalk masks generated; original vectors retained on decode failure')
