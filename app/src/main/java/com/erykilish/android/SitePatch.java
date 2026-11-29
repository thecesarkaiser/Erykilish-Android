package com.erykilish.android;

import android.content.Context;
import android.net.Uri;
import android.webkit.WebResourceResponse;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

final class SitePatch {
    private final String fx,lite;
    SitePatch(Context context) throws IOException {
        try(InputStream a=context.getAssets().open("ery-fx.js"); InputStream b=context.getAssets().open("v184-3d-lite.js")){
            fx=read(a,200000);lite=read(b,200000);
        }
    }
    static boolean allowed(Uri u){return u!=null&&"https".equals(u.getScheme())&&"fichaery.netlify.app".equals(u.getHost())&&(u.getPort()==-1||u.getPort()==443);}
    static String read(InputStream input,int max) throws IOException {
        ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] bytes=new byte[16384];int n;
        while((n=input.read(bytes))!=-1){if(out.size()+n>max)throw new IOException("Response too large");out.write(bytes,0,n);}
        return new String(out.toByteArray(),StandardCharsets.UTF_8);
    }
    WebResourceResponse intercept(Uri uri){
        if(!allowed(uri)||!"/js/principal.js".equals(uri.getPath()))return null;
        HttpURLConnection c=null;
        try{
            c=(HttpURLConnection)new URL(uri.toString()).openConnection();c.setInstanceFollowRedirects(false);c.setConnectTimeout(12000);c.setReadTimeout(15000);c.setRequestProperty("Accept-Encoding","identity");c.setRequestProperty("Cache-Control","no-cache");
            if(c.getResponseCode()!=200)return null;
            String script;try(InputStream in=c.getInputStream()){script=read(in,8*1024*1024);}
            String result=patch(script);
            Map<String,String> headers=new HashMap<>();headers.put("Cache-Control","no-store");headers.put("X-Content-Type-Options","nosniff");
            return new WebResourceResponse("application/javascript","UTF-8",200,"OK",headers,new ByteArrayInputStream(result.getBytes(StandardCharsets.UTF_8)));
        }catch(Exception e){android.util.Log.w("EryFX","Using unmodified site",e);return null;}
        finally{if(c!=null)c.disconnect();}
    }
    String patch(String source){
        if(source.contains("Erykilish native FX bridge v1"))return source;
        if(!source.contains("const V184BODY")||!source.contains("MSX[61]={noch:1")||!source.contains("function mzSfxDraw("))return source;
        String s=source,extra=fx;
        if(!s.contains("function v185Lite(")){
            String[][] edits={
                {"function fxE(S,x,y,vx,vy,l,s,k,g,d){if(S.P.length", "function fxE(S,x,y,vx,vy,l,s,k,g,d){if(S.a&&S===V185_STEPPING)return;if(S.P.length"},
                {" try{gvSfx(q,dq);}catch(e){}try{gvWk(dq);}catch(e){}let dl=0;", " if(q&&v185Lite(m)&&!fxReduce())v185RecordCast(m,q);\n try{gvSfx(q,dq);}catch(e){}try{gvWk(dq);}catch(e){}let dl=0;"},
                {"function mzSfxGround(x,v,gs){\n const m=MZ,L=m.sfx;if(!L)return;", "function mzSfxGround(x,v,gs){\n const m=MZ,L=m.sfx;if(!L||v185Lite(m))return;"},
                {"  try{COL_FT=colGod(e.a&&e.a.sp)?1:0;e.d.step(e,dt);}finally{COL_FT=0;}fxPart(dt,e);", "  if(v185Lite(m)){e.P.length=0;const dt185=e.at185==null?dt:Math.min(.10,Math.max(0,(nw-e.at185)/1000));if(e.at185==null||nw-e.at185>=66){e.at185=nw;V185_STEPPING=e;try{COL_FT=0;e.d.step(e,dt185);}finally{COL_FT=0;V185_STEPPING=null;}e.P.length=0;}const end=e.d.T(e);if(!Number.isFinite(end))throw new Error('Duração visual inválida');if(e.t>end){L.splice(i,1);continue;}alive=true;continue;}\n  e.at185=null;try{COL_FT=colGod(e.a&&e.a.sp)?1:0;e.d.step(e,dt);}finally{COL_FT=0;}fxPart(dt,e);"},
                {"  if(m.sfx)for(const e of m.sfx){if(e.d.bfg)return 1;if(e.d.gfg&&!mz171BodyLayer(e)&&e.tile177!==m.g3?.fn)return 1;}", "  if(!v185Lite(m)&&m.sfx)for(const e of m.sfx){if(e.d.bfg)return 1;if(e.d.gfg&&!mz171BodyLayer(e)&&e.tile177!==m.g3?.fn)return 1;}"}
            };
            boolean compatible=true;
            for(String[] e:edits){int i=s.indexOf(e[0]);if(i<0||s.indexOf(e[0],i+e[0].length())>=0){compatible=false;break;}s=s.replace(e[0],e[1]);}
            if(compatible)extra=lite+"\n"+fx;else s=source;
        }
        int end=s.lastIndexOf("})();");
        if(end<0||!s.substring(end+5).trim().isEmpty())return source;
        String joined=s.substring(0,end)+"\n"+extra+"\n"+s.substring(end);
        // A small breathing sigil and inexpensive halo, without canvas shadow blur.
        return joined.replace("g.save();g.translate(x,y-12);g.rotate(nw/3200);if(icon)",
          "g.save();g.translate(x,y-12+Math.sin(age*4)*2);g.rotate(nw/3200);const pulse185=1+.045*Math.sin(age*5);g.scale(pulse185,pulse185);if(icon){g.save();g.globalAlpha*=.16;g.drawImage(icon,-r*1.09,-r*1.09,r*2.18,r*2.18);g.restore();}if(icon)");
    }
}
