"""V200 source: reconstruct exact web scripts from V196 and rerender dice art.
The browser renderer is the same one shipped in V200; font/raster differences
between build hosts may affect generated static PNG/WebP bytes.
"""
from pathlib import Path
import runpy,sys,json,hashlib,base64,io,os,shutil
from PIL import Image
from playwright.sync_api import sync_playwright
HERE=Path(__file__).resolve().parent
root=Path(sys.argv[1])
ctx=runpy.run_path(str(HERE/'reconstruct-v196.py'))
decode=ctx['decode']
def sha(b):return hashlib.sha256(b).hexdigest()
for name,oldhash,newhash,b64 in json.loads((HERE/'v200-delta.json').read_text()):
 p=root/name
 old=p.read_bytes()
 assert sha(old)==oldhash,('unexpected V196 file',name)
 new=decode(base64.b64decode(b64,validate=True),old)
 assert sha(new)==newhash,('V200 checksum mismatch',name)
 p.write_bytes(new)
# Validate every non-dice runtime asset against the uploaded V200.
names="index.html manifest.json release.json icon-180.png icon-192.png icon-512.png icon-maskable-512.png atualizar.html".split()
names += [p.relative_to(root).as_posix() for folder in ('js','css','img') for p in (root/folder).rglob('*') if p.is_file()]
h=hashlib.sha256()
for name in sorted(names):
 if name.startswith(('img/dice-colors/','img/dice-master/die-','img/dice-master/porcelain/','img/die-')):continue
 p=root/name
 data=Image.open(p).convert('RGBA').tobytes() if name.startswith('img/icones-giz/v193/') else p.read_bytes()
 h.update(name.encode()+b'\0'+hashlib.sha256(data).digest())
assert h.hexdigest()=='b15e5fafa1e8ea68a8b5f5c05e539f70e2ae5aaa8289c9437cfc65ec6212f0df',h.hexdigest()
print('V200 source scripts and non-dice runtime resources match uploaded ZIP.',flush=True)
# Same generation procedure as the V200 web package.
s=(root/'js/dice3d.js').read_text()
anchor="setInterval(sync,2000);window.addEventListener('online',sync);sync();"
assert s.count(anchor)==1
s=s.replace(anchor,"window.__test200={die,previewPose,previewCanvas,qrot,trajectory,paint,upper};")
faces=[4,6,8,10,12,20,100]
with sync_playwright() as p:
 browser=p.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
 page=browser.new_page()
 page.set_content('<html></html>')
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.add_script_tag(content=s)
 print(page.evaluate("""()=>{const {die,previewPose,qrot,trajectory,upper}=__test200;let results=[];for(const n of [4,6,8,10,12,20]){const d=die(n);if(d.faces.length!==n)throw Error('wrong face count');for(const f of d.faces){const q=previewPose(d,f,false);if(upper(d,q).value!==f.value)throw Error('wrong face');if(n===6){const points=f.points.map(x=>qrot(q,x));for(let i=0;i<4;i++){const a=points[i],b=points[(i+1)%4];if(Math.min(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]))>1e-6)throw Error('cube tilted');}}}for(let seed=1;seed<=8;seed++){const plan=trajectory(d,seed);if(upper(d,plan.rest).value!==plan.value)throw Error('bad result');}results.push({die:n,faces:d.faces.length,vertices:d.vertices.length});}return results;}"""),flush=True)
 def art(f,style,color,master,size=384):
  data=page.evaluate("({f,style,color,master,size})=>__test200.previewCanvas(f,style,color,master,undefined,size).toDataURL('image/png')",dict(f=f,style=style,color=color,master=master,size=size))
  im=Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGBA')
  assert im.getbbox() is not None
  return im
 count=0
 for folder in [root/'img/dice-master',*(root/'img/dice-colors').iterdir(),root/'img']:
  if not folder.is_dir():continue
  master=folder.name=='dice-master'
  color='#262626' if master or folder==root/'img' else '#'+folder.name
  for f in faces:
   path=folder/f'die-{f}.{"png" if folder==root/"img" else "webp"}'
   if not path.exists():continue
   with Image.open(path) as original:size=original.size
   im=art(f,'classic',color,master).resize(size,Image.Resampling.LANCZOS)
   if path.suffix=='.webp':im.save(path,quality=95,method=5,lossless=True)
   else:im.save(path,optimize=True)
   count+=1
 folder=root/'img/dice-master/porcelain';folder.mkdir(exist_ok=True)
 for f in faces:
  art(f,'porcelain','#262626',True).resize((240,240),Image.Resampling.LANCZOS).save(folder/f'die-{f}.webp',lossless=True,method=5)
  count+=1
 assert count==119,count
 assert not errors,errors
 browser.close()
names="index.html manifest.json release.json icon-180.png icon-192.png icon-512.png icon-maskable-512.png atualizar.html".split()
names += [p.relative_to(root).as_posix() for folder in ('js','css','img') for p in (root/folder).rglob('*') if p.is_file()]
assert len(names)==1138,len(names)
print('V200: 119 regenerated dice images, 1138 runtime resources, geometry and seeded trajectory tests passed.',flush=True)
