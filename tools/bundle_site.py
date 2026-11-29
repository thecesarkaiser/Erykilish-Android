"""Capture public static resources once, then build exclusively from the saved snapshot."""
import concurrent.futures, json, pathlib, re, shutil, sys, time, urllib.request, zipfile
ROOT=pathlib.Path(__file__).resolve().parent.parent
SNAP=ROOT/'site-source.zip'
DEST=ROOT/'app/src/main/assets/site'
BASE='https://fichaery.netlify.app/'
VENDOR={
 'vendor/supabase.js':'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js',
 'vendor/three.min.js':'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
 'vendor/GLTFLoader.js':'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js',
 'vendor/pdf.min.js':'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
 'vendor/pdf.worker.min.js':'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
}
def download(name):
 url=VENDOR.get(name,BASE+name)
 for attempt in range(3):
  try:
   req=urllib.request.Request(url,headers={'User-Agent':'Erykilish-Android-Build/0.7','Cache-Control':'no-cache'})
   with urllib.request.urlopen(req,timeout=35) as res:
    if res.status!=200: raise RuntimeError(str(res.status))
    data=res.read(32*1024*1024+1)
   if not data or len(data)>32*1024*1024: raise RuntimeError('invalid size')
   if name.endswith(('.js','.css','.json','.png','.webp','.jpg','.svg')) and re.match(rb'\s*(?:<!doctype\s+html|<html)',data,re.I): raise RuntimeError('HTML fallback instead of asset')
   if name.endswith('.png') and not data.startswith(b'\x89PNG\r\n\x1a\n'):raise RuntimeError('invalid PNG')
   if name.endswith('.webp') and not(data[:4]==b'RIFF' and data[8:12]==b'WEBP'):raise RuntimeError('invalid WebP')
   p=DEST/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data);return
  except Exception as ex:
   if attempt==2:raise RuntimeError(f'{name}: {ex}') from ex
   time.sleep(attempt+1)
def batch(names):
 names=sorted(set(names))
 with concurrent.futures.ThreadPoolExecutor(max_workers=12) as ex:
  list(ex.map(download,names))
 print('Captured',len(names),'resources',flush=True)
def capture():
 if DEST.exists():shutil.rmtree(DEST)
 DEST.mkdir(parents=True)
 if SNAP.exists():
  with zipfile.ZipFile(SNAP) as z:
   if any(pathlib.PurePosixPath(n).is_absolute() or '..' in pathlib.PurePosixPath(n).parts for n in z.namelist()):raise RuntimeError('Unsafe snapshot')
   z.extractall(DEST)
  print('Using saved snapshot, no Netlify requests',flush=True)
  return
 batch(['index.html','manifest.json','release.json','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png','atualizar.html','js/principal.js','js/extra-4.js','js/desafios-v170.js','js/sessoes-v178.js'])
 index=(DEST/'index.html').read_text()
 release=json.loads((DEST/'release.json').read_text())
 if int(release['version'])<184:raise RuntimeError('Published source too old for compatibility patches')
 scripts=set(re.findall(r'(?:src|href)=["\']((?:js|css)/[A-Za-z0-9_.-]+\.(?:js|css))',index))
 batch(scripts-set(str(p.relative_to(DEST)) for p in DEST.rglob('*') if p.is_file()))
 source='\n'.join(p.read_text(errors='ignore') for folder in ['js','css'] for p in (DEST/folder).glob('*') if p.is_file())
 stems=set(re.findall(r'img/circulos-svg/([\w-]+)\.svg',source))
 if len(stems)<100:raise RuntimeError('Incomplete spell art index')
 names=set(re.findall(r'img/(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_-]+\.(?:png|webp|svg|jpe?g)',source))
 names.update(f'img/{folder}/{stem}.{ext}' for stem in stems for folder,ext in [('circulos-svg','svg'),('circulos-svg-mini','svg'),('circulos-ficha','webp')])
 names.update('img/'+n for n in 'arc-chalk-end.svg arc-chalk-fill.svg arc-chalk-ring.svg atlas-ornament.svg col-fly-9f241532.webp col-k-1c008ec0.webp col-src-7711be78.webp die-10.png die-100.png die-12.png die-20.png die-4.png die-6.png die-8.png fam-f-41b12b05.webp fam-p-441de009.webp gato-f-9bc3ce6b.webp gato-p-ae217a93.webp guardiao-movimento-v153.webp guardiao-parado-v153.webp margem-arcana.svg master-tray-emblem.webp sigilo-espaco-v3.webp sigilo-fogo-v2.webp sigilo-mente-v2.webp'.split())
 names.update('img/classes/'+n for n in '01-guerreiro.svg 02-esgrimista.svg 03-atirador.svg 04-conjurador.svg cristal-giz-liso.svg cristal-giz.svg mira-giz.svg slot-giz.svg superacao-phrase.png superacao-title.png'.split())
 names.update('img/classes/superacao-glyph-'+n+'.png' for n in '0 1 2 3 4 5 6 7 8 9 P V minus'.split())
 names.update('img/elementos/'+n+'.webp' for n in 'agua ar corporal espacial espiritual flora fogo ilusoria invocacao mental raio temporal terra'.split())
 names.update('img/ritmo/d'+str(n)+'-giz.svg' for n in [6,8,10,12])
 names.update('img/icones-giz/'+n+'.png' for n in ['atlas','grao'])
 names.update('img/sistemas/'+s+'-'+n+'.svg' for s in ['alfa','omega'] for n in ['compact','giz-sem-anel','giz'])
 dice=[4,6,8,10,12,20,100]
 names.update('img/dice-master/die-'+str(n)+'.webp' for n in dice)
 names.update('img/dice-master/'+n+'.webp' for n in ['relic-20','relic-8','relic-face-20','relic-face-8'])
 names.update(f'img/dice-colors/{c}/die-{n}.webp' for c in 'f3f1e8 7fb2ff 5cae6f 3fc1b0 c9a15a e6c84a 4fa3d1 9fe0ff e02b2b 6c7bff 9b5de5 e8893a ef6f9b c660d6'.split() for n in dice)
 names.update(f'img/nexus/galaxy-pulse-{i}.webp' for i in range(6))
 names.update(f'img/nexus/growth-{i}-{j}.webp' for i in range(6) for j in range(1,7))
 names.update(f'img/nexus/whole-{i}-{j}.webp' for i in range(6) for j in range(7))
 batch(names|set(VENDOR))
 # Reject changes to the published release during capture.
 before=(DEST/'release.json').read_bytes()
 download('release.json')
 if before!=(DEST/'release.json').read_bytes():raise RuntimeError('Site changed during capture; retry')
 with zipfile.ZipFile(SNAP,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
  for p in sorted(DEST.rglob('*')):
   if p.is_file():z.write(p,p.relative_to(DEST))
 print('Saved original public release',release['version'],'for future offline builds',flush=True)
def finish():
 p=DEST/'js/principal.js'
 s=p.read_text()
 # Existing PatchSmoke has already integrated native FX, auth and the campaign modules.
 assert 'const V170=' in s and 'const V178Sessions=' in s
 assert 'Erykilish native FX bridge v1' in s
 if 'v189-quick' not in s:
  end=s.rfind('})();')
  if end<0 or s[end+5:].strip():raise RuntimeError('Unrecognized main script')
  s=s[:end]+'\n'+(ROOT/'tools/v189-addon.js').read_text()+'\n'+s[end:]
 for name,url in VENDOR.items():s=s.replace(url,name)
 s=s.replace('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/','vendor/')
 # Remove the legacy Reverso box only when its complete known anchors exist.
 start=s.find("   const rt=m.s.tk.find(t=>t.k==='pc'&&t.ref===D.key)")
 if start>=0:
  end=s.find('\n   const who=',start)
  if end>start and end-start<4000 and 'body=hd+who+rv+' in s:
   s=s[:start]+s[end:];s=s.replace('body=hd+who+rv+','body=hd+who+',1)
 p.write_text(s)
 idx=DEST/'index.html';h=idx.read_text()
 # Modules already live inside the main lexical scope.
 h=re.sub(r'<script\b[^>]*\bsrc=["\']js/(?:desafios-v170|sessoes-v178)\.js[^"\']*["\'][^>]*>\s*</script>','',h,flags=re.I)
 h=h.replace(VENDOR['vendor/supabase.js'],'vendor/supabase.js')
 h=re.sub(r'(name="erykilish-release"\s+content=")\d+(")',r'\g<1>189\2',h)
 idx.write_text(h)
 # The Android package is versioned by APK; don't install a remote PWA service worker.
 ini=DEST/'js/inicio.js'
 if ini.exists():
  t=ini.read_text()
  t=re.sub(r'(const version\s*=\s*\d+\s*,\s*sw\s*=\s*navigator\.serviceWorker)',r"if(location.pathname.startsWith('/__eryapp__/'))return;\n \1",t,count=1)
  ini.write_text(t)
 # Even old worker registrations receive an inert local worker.
 (DEST/'sw.js').write_text("self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil(self.registration.unregister()));")
 (DEST/'release.json').write_text('{"version":189,"label":"V189 Android"}')
 print('Local bundle finalized:',len([p for p in DEST.rglob('*') if p.is_file()]),'files',flush=True)
if __name__=='__main__':
 if sys.argv[1]=='capture':capture()
 elif sys.argv[1]=='finish':finish()
 else:raise RuntimeError('Unknown phase')
