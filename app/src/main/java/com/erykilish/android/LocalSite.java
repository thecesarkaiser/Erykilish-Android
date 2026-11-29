package com.erykilish.android;
import android.content.Context;
import android.net.Uri;
import android.webkit.WebResourceResponse;
import java.io.*;
import java.util.*;
final class LocalSite {
    private final Context context;
    LocalSite(Context c){context=c;}
    static boolean allowed(Uri u){return u!=null&&"https".equals(u.getScheme())&&"fichaery.netlify.app".equals(u.getHost())&&(u.getPort()==-1||u.getPort()==443);}
    WebResourceResponse intercept(Uri u){
        if(!allowed(u))return null;
        String p=u.getPath();
        if(p==null)p="/";
        if(p.startsWith("/__eryapp__/"))p=p.substring("/__eryapp__/".length());else if(p.startsWith("/"))p=p.substring(1);
        if(p.isEmpty())p="index.html";
        if(p.contains("..")||p.contains("\\")||p.startsWith("/"))return missing();
        String ext=p.substring(p.lastIndexOf('.')+1).toLowerCase(Locale.ROOT),mime;
        switch(ext){
            case "html":mime="text/html";break;case "js":mime="application/javascript";break;case "css":mime="text/css";break;case "json":mime="application/json";break;
            case "svg":mime="image/svg+xml";break;case "webp":mime="image/webp";break;case "png":mime="image/png";break;case "jpg":case "jpeg":mime="image/jpeg";break;case "woff2":mime="font/woff2";break;default:mime="application/octet-stream";
        }
        try{
            InputStream in=context.getAssets().open("site/"+p);
            Map<String,String> h=new HashMap<>();h.put("Cache-Control","no-store");h.put("X-Content-Type-Options","nosniff");
            String enc=mime.startsWith("text/")||ext.equals("js")||ext.equals("json")||ext.equals("svg")?"UTF-8":null;
            return new WebResourceResponse(mime,enc,200,"OK",h,in);
        }catch(IOException e){return missing();}
    }
    static WebResourceResponse missing(){return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.singletonMap("Cache-Control","no-store"),new ByteArrayInputStream(new byte[0]));}
}
