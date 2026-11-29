"""Prepare desktop from the exact source snapshot saved by Android CI. No Netlify access."""
import pathlib,sys,shutil,re,json,hashlib,zipfile,subprocess
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools'))
import bundle_site as base
if not base.SNAP.is_file():raise SystemExit('Verified V189 snapshot missing: refusing to download from Netlify.')
D=ROOT/'desktop'/'site'
if D.exists():shutil.rmtree(D)
D.mkdir(parents=True)
with zipfile.ZipFile(base.SNAP) as z:
 for name in z.namelist():
  p=pathlib.PurePosixPath(name)
  if p.is_absolute() or '..' in p.parts or '\\' in name or ':' in name:raise SystemExit('Unsafe snapshot path')
 z.extractall(D)
names=base.ROOT_FILES+[p.relative_to(D).as_posix() for folder in ('js','css','img') for p in (D/folder).rglob('*') if p.is_file()]
h=hashlib.sha256()
for n in sorted(names):h.update(n.encode()+b'\0'+hashlib.sha256((D/n).read_bytes()).digest())
if len(names)!=816 or h.hexdigest()!=base.EXPECTED:raise SystemExit('V189 snapshot integrity failed: '+h.hexdigest())
print('V189 exact: 816 runtime files verified')
def edit(p,fn):
 p=D/p;s=p.read_text(encoding='utf-8');p.write_text(fn(s),encoding='utf-8')
for p in ['js/principal.js','index.html']:
 def vendor(s):
  for name,url in base.VENDOR.items():s=s.replace(url,name)
  return s.replace('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/','vendor/')
 edit(p,vendor)
def html(s):
 s=re.sub(r'<link\b[^>]*href=["\']https://(?:fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net)[^"\']*["\'][^>]*>','',s,flags=re.I)
 s=re.sub(r'<script\b[^>]*\bsrc=["\']js/(?:desafios-v170|sessoes-v178)\.js[^"\']*["\'][^>]*>\s*</script>','',s,flags=re.I)
 s=s.replace('<head>','<head><base href="/">',1)
 s=s.replace('</body>','<link rel="stylesheet" href="vendor/fonts.css"><link rel="stylesheet" href="desktop.css"><script src="desktop.js"></script></body>',1)
 s=s.replace('<body class="sp-wait">','<body>',1)
 return s
edit('index.html',html)
# Remove the web splash's fixed 1.5s minimum and load-event dependency.
(D/'js/carregamento.js').write_text("(()=>{const done=()=>{document.body.classList.remove('sp-wait');document.getElementById('splash')?.remove()};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',done,{once:true});else done()})();",encoding='utf-8')
# Existing splash should not cover a fully loaded login.
(D/'css/estilos-8.css').write_text((D/'css/estilos-8.css').read_text(encoding='utf-8')+'\n#splash{display:none!important}body.sp-wait>*:not(#splash){opacity:1!important}\n',encoding='utf-8')
subprocess.run([sys.executable,str(ROOT/'desktop'/'prepare-icons.py'),str(D)],check=True)
edit('js/inicio.js',lambda s:s.split('// V180 — release checks independent of the service worker',1)[0]+'\n// Desktop: no web release polling.\n')
(D/'sw.js').write_text("self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil(self.registration.unregister()));",encoding='utf-8')
for f in ['desktop.css','desktop.js']:shutil.copy2(ROOT/'desktop'/f,D/f)
s=(D/'js/principal.js').read_text(encoding='utf-8')
assert 'const V170=' in s and 'const V178Sessions=' in s and 'v189-quick' in s
assert 'Campanha V189' in s
for f in base.VENDOR:
 if not (D/f).is_file():raise SystemExit('Missing bundled library '+f)
print('Desktop ready from verified V189 snapshot,',len(list(D.rglob('*'))),'entries')
