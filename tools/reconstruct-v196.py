"""Reconstruct the uploaded V196 web source from the verified V189 snapshot.
Compressed deltas are Zstandard frames with the corresponding original file as dictionary.
All source hashes and the full runtime manifest (RGBA pixels for generated icon tiles)
are checked before Android-specific adaptation. No Netlify requests.
"""
from pathlib import Path
import ctypes as C
import ctypes.util
import json, hashlib, base64, sys
from PIL import Image

HERE=Path(__file__).resolve().parent
root=Path(sys.argv[1])
def sha(b):return hashlib.sha256(b).hexdigest()
lib=C.CDLL(ctypes.util.find_library("zstd") or "libzstd.so.1")
lib.ZSTD_createDCtx.restype=C.c_void_p
lib.ZSTD_freeDCtx.argtypes=[C.c_void_p]
lib.ZSTD_getFrameContentSize.argtypes=[C.c_void_p,C.c_size_t]
lib.ZSTD_getFrameContentSize.restype=C.c_ulonglong
lib.ZSTD_decompress_usingDict.argtypes=[C.c_void_p,C.c_void_p,C.c_size_t,C.c_void_p,C.c_size_t,C.c_void_p,C.c_size_t]
lib.ZSTD_decompress_usingDict.restype=C.c_size_t
lib.ZSTD_isError.argtypes=[C.c_size_t]
lib.ZSTD_isError.restype=C.c_uint
def decode(frame,old):
    size=lib.ZSTD_getFrameContentSize(frame,len(frame))
    if not 0<size<=8*1024*1024:raise RuntimeError("Invalid delta frame length")
    out=C.create_string_buffer(size)
    ctx=lib.ZSTD_createDCtx()
    if not ctx:raise RuntimeError("Zstd context unavailable")
    try:
        n=lib.ZSTD_decompress_usingDict(ctx,out,size,frame,len(frame),old,len(old))
        if lib.ZSTD_isError(n) or n!=size:raise RuntimeError("Delta decode failed")
        return out.raw[:n]
    finally:lib.ZSTD_freeDCtx(ctx)
for name,old_hash,new_hash,b64 in json.loads((HERE/"v196-delta.json").read_text()):
    p=root/name
    old=p.read_bytes() if p.exists() else b""
    if sha(old)!=old_hash:raise RuntimeError("Unexpected V189 file: "+name)
    if b64.startswith("@"):b64=(HERE/b64[1:]).read_text().strip()
    new=decode(base64.b64decode(b64,validate=True),old)
    if sha(new)!=new_hash:raise RuntimeError("V196 checksum mismatch: "+name)
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_bytes(new)
# Match the 313 tiles introduced by the web V193 build; use pixels for comparison,
# as PNG compression may vary by platform.
folder=root/"img/icones-giz"
atlas=Image.open(folder/"atlas.png").convert("RGBA")
assert atlas.size==(2016,2016)
tiles=folder/"v193"
tiles.mkdir(exist_ok=True)
for i in range(313):
    x=i%18*112;y=i//18*112
    alpha=atlas.crop((x,y,x+112,y+112)).resize((80,80),Image.Resampling.LANCZOS).getchannel("A")
    rgba=Image.new("RGBA",(80,80),(255,255,255,255));rgba.putalpha(alpha)
    rgba.save(tiles/f"{i}.png",optimize=True)
names="index.html manifest.json release.json icon-180.png icon-192.png icon-512.png icon-maskable-512.png atualizar.html".split()
names += [p.relative_to(root).as_posix() for folder in ("js","css","img") for p in (root/folder).rglob("*") if p.is_file()]
h=hashlib.sha256()
for name in sorted(names):
    p=root/name
    data=Image.open(p).convert("RGBA").tobytes() if name.startswith("img/icones-giz/v193/") else p.read_bytes()
    h.update(name.encode()+b"\0"+hashlib.sha256(data).digest())
assert len(names)==1131 and h.hexdigest()=="7f9b5896853d980d440db2c2abfc32fe15e4bb6a6ab716972472002c136a2dae",(len(names),h.hexdigest())
print("V196 verified: 1131 runtime files match uploaded release (icon pixels verified).")
