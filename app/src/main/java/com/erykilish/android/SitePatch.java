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
    private final String fx,lite,login186,challenges186,sessions186;
    SitePatch(Context context) throws IOException {
        try(InputStream a=context.getAssets().open("ery-fx.js"); InputStream b=context.getAssets().open("v184-3d-lite.js")){
            fx=read(a,200000);lite=read(b,200000);
        }
        try(InputStream a=context.getAssets().open("login186.js");
            InputStream b=context.getAssets().open("desafios-v170.js");
            InputStream c=context.getAssets().open("sessoes-v178.js")){
            login186=read(a,200000);challenges186=read(b,200000);sessions186=read(c,200000);
        }
    }
    // JVM smoke test constructor; no Android API is required for patch().
    SitePatch(String fx,String lite,String login,String challenges,String sessions){
        this.fx=fx;this.lite=lite;this.login186=login;this.challenges186=challenges;this.sessions186=sessions;
    }
    static boolean allowed(Uri u){return u!=null&&"https".equals(u.getScheme())&&"fichaery.netlify.app".equals(u.getHost())&&(u.getPort()==-1||u.getPort()==443);}
    static String read(InputStream input,int max) throws IOException {
        ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] bytes=new byte[16384];int n;
        while((n=input.read(bytes))!=-1){if(out.size()+n>max)throw new IOException("Response too large");out.write(bytes,0,n);}
        return new String(out.toByteArray(),StandardCharsets.UTF_8);
    }
    WebResourceResponse intercept(Uri uri){
        if(!allowed(uri))return null;
        boolean rail="/js/extra-4.js".equals(uri.getPath());
        if(!rail&&!"/js/principal.js".equals(uri.getPath()))return null;
        HttpURLConnection c=null;
        try{
            c=(HttpURLConnection)new URL(uri.toString()).openConnection();c.setInstanceFollowRedirects(false);c.setConnectTimeout(12000);c.setReadTimeout(15000);c.setRequestProperty("Accept-Encoding","identity");c.setRequestProperty("Cache-Control","no-cache");
            if(c.getResponseCode()!=200)return null;
            String script;try(InputStream in=c.getInputStream()){script=read(in,8*1024*1024);}
            String result=rail?patchRail(script):patch(script);
            Map<String,String> headers=new HashMap<>();headers.put("Cache-Control","no-store");headers.put("X-Content-Type-Options","nosniff");
            return new WebResourceResponse("application/javascript","UTF-8",200,"OK",headers,new ByteArrayInputStream(result.getBytes(StandardCharsets.UTF_8)));
        }catch(Exception e){android.util.Log.w("EryFX","Using unmodified site",e);return null;}
        finally{if(c!=null)c.disconnect();}
    }
    static String patchRail(String source){
        return source.replace("if(k==='v170'||k==='sessions178'){e.preventDefault();e.stopPropagation();mzAct(k,t);}else by[k].click();","by[k].click();");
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
        s=upgrade186(s);
        if(!s.contains("const V170=")&&challenges186.contains("const V170="))extra=challenges186+"\n"+extra;
        if(!s.contains("const V178Sessions=")&&sessions186.contains("const V178Sessions="))extra=sessions186+"\n"+extra;
        int end=s.lastIndexOf("})();");
        if(end<0||!s.substring(end+5).trim().isEmpty())return source;
        String joined=s.substring(0,end)+"\n"+extra+"\n"+s.substring(end);
        // A small breathing sigil and inexpensive halo, without canvas shadow blur.
        return joined.replace("g.save();g.translate(x,y-12);g.rotate(nw/3200);if(icon)",
          "g.save();g.translate(x,y-12+Math.sin(age*4)*2);g.rotate(nw/3200);const pulse185=1+.045*Math.sin(age*5);g.scale(pulse185,pulse185);if(icon){g.save();g.globalAlpha*=.16;g.drawImage(icon,-r*1.09,-r*1.09,r*2.18,r*2.18);g.restore();}if(icon)");
    }

    private String upgrade186(String s) {
        if(s.contains("function lgLinkEmail(")||s.contains("const LG186URL="))return s;
        if(!s.contains("let LGM='in',LBUSY=false;")||!s.contains("async function boot(){"))return s;
        String start="$('#lgs').onclick=()=>lgMode(LGM==='in'?'up':'in');";
        String stop="async function saveCardPhoto(";
        int a=s.indexOf(start),b=s.indexOf(stop);
        String hook=" setInterval(poll,15000);";
        if(a<0||b<=a||s.indexOf(start,a+start.length())>=0||s.indexOf(hook)<0||s.indexOf(hook)!=s.lastIndexOf(hook))return s;
        String recovery="\\n";
        recovery="\n const h186=new URLSearchParams(location.hash.slice(1)),kind186=h186.get('type');\n"
          +" if(['recovery','signup','email_change','invite','magiclink'].includes(kind186)&&h186.has('access_token')&&h186.has('refresh_token')){\n"
          +" history.replaceState(history.state,'',location.pathname+location.search);\n"
          +" try{const r=await SB.auth.setSession({access_token:h186.get('access_token'),refresh_token:h186.get('refresh_token')});if(r.error||!r.data.session)throw r.error||Error('Sessão inválida');if(kind186==='recovery'){showLogin();LG186REC=true;lgMode('reset');return;}await enter(r.data.session.user);return;}catch(_){showLogin('Link inválido ou expirado. Solicite um novo.');return;}\n"
          +" }\n if(h186.has('error')||h186.has('error_code')){history.replaceState(history.state,'',location.pathname+location.search);showLogin('Link inválido ou expirado. Solicite um novo.');return;}\n";
        String patched=s.substring(0,a)+login186+"\n"+s.substring(b);
        patched=patched.replace(hook,hook+recovery);
        patched=patched.replace("let un=(user.email||'').split('@')[0];","let un=user.user_metadata?.username||(user.email||'').split('@')[0];");
        patched=patched.replace("ME={id:user.id,username:un||'Jogador'};","ME={id:user.id,username:un||'Jogador',email:user.email||''};");

        return patched;
    }
}
