"""Prepare desktop from the exact source snapshot saved by Android CI. No Netlify access."""
import pathlib,sys,shutil,re,json
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools'))
import bundle_site as base
if not base.SNAP.is_file():raise SystemExit('Verified V189 snapshot missing: refusing to download from Netlify.')
base.capture()
D=ROOT/'desktop'/'site'
if D.exists():shutil.rmtree(D)
shutil.copytree(base.DEST,D)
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
 s=s.replace('</body>','<link rel="stylesheet" href="vendor/fonts.css"><link rel="stylesheet" href="desktop.css"><script src="desktop.js"></script></body>',1)
 return s
edit('index.html',html)
edit('js/inicio.js',lambda s:s.split('// V180 — release checks independent of the service worker',1)[0]+'\n// Desktop: no web release polling.\n')
(D/'sw.js').write_text("self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil(self.registration.unregister()));",encoding='utf-8')
for f in ['desktop.css','desktop.js']:shutil.copy2(ROOT/'desktop'/f,D/f)
s=(D/'js/principal.js').read_text(encoding='utf-8')
assert 'const V170=' in s and 'const V178Sessions=' in s and 'v189-quick' in s
assert 'Campanha V189' in s
for f in base.VENDOR:
 if not (D/f).is_file():raise SystemExit('Missing bundled library '+f)
print('Desktop ready from verified V189 snapshot,',len(list(D.rglob('*'))),'entries')
