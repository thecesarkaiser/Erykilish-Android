package com.erykilish.android;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.graphics.Color;
import android.widget.FrameLayout;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import androidx.webkit.JavaScriptReplyProxy;
import org.json.JSONObject;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String HOME = "https://fichaery.netlify.app/";
    private static final int FILE_PICK = 101;
    private WebView web;
    private ValueCallback<Uri[]> chooser;
    private NativeFxView nativeFx;
    private JavaScriptReplyProxy reply;
    private SitePatch sitePatch;
    private boolean nativeAllowed;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(16,17,22));
        FrameLayout root = new FrameLayout(this);
        root.addView(web,new FrameLayout.LayoutParams(-1,-1));
        nativeFx=new NativeFxView(this,new NativeFxView.Listener(){
            @Override public void ready(boolean ok){sendReady();}
            @Override public void fps(int value){send("{\"kind\":\"fps\",\"value\":"+value+"}");}
        });
        root.addView(nativeFx,new FrameLayout.LayoutParams(-1,-1));
        setContentView(root);
        try {sitePatch=new SitePatch(this);}catch(Exception e){android.util.Log.w("EryFX","Patch unavailable",e);}
        nativeAllowed=sitePatch!=null&&WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER);
        if(nativeAllowed){
            WebViewCompat.addWebMessageListener(web,"EryFX",Collections.singleton("https://fichaery.netlify.app"),
                (view,message,sourceOrigin,isMainFrame,proxy)->{
                    if(!isMainFrame||!SitePatch.allowed(sourceOrigin)||!SitePatch.allowed(Uri.parse(web.getUrl()==null?"":web.getUrl())))return;
                    String data=message.getData();
                    if(data==null||data.length()>10000)return;
                    try{
                        JSONObject obj=new JSONObject(data);String kind=obj.optString("kind");
                        if("hello".equals(kind)){reply=proxy;sendReady();}
                        else if("clear".equals(kind)){nativeFx.clear();}
                        else if("frame".equals(kind)&&nativeFx.ready())nativeFx.submit(new NativeFxView.Frame(obj));
                    }catch(Exception e){nativeFx.clear();}
                });
        }
        if(sitePatch!=null){
            ServiceWorkerController controller=ServiceWorkerController.getInstance();
            controller.getServiceWorkerWebSettings().setCacheMode(WebSettings.LOAD_NO_CACHE);
            controller.setServiceWorkerClient(new ServiceWorkerClient(){
                @Override public WebResourceResponse shouldInterceptRequest(WebResourceRequest req){
                    return "GET".equals(req.getMethod())?sitePatch.intercept(req.getUrl()):null;
                }
            });
        }
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setSupportMultipleWindows(false);
        CookieManager.getInstance().setAcceptCookie(true);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req){
                return sitePatch!=null&&"GET".equals(req.getMethod())?sitePatch.intercept(req.getUrl()):null;
            }
            @Override public void onPageStarted(WebView view,String url,android.graphics.Bitmap favicon){
                reply=null;nativeFx.clear();super.onPageStarted(view,url,favicon);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (!request.isForMainFrame()) return false;
                Uri uri = request.getUrl();
                if ("https".equals(uri.getScheme()) && "fichaery.netlify.app".equals(uri.getHost())) return false;
                if ("https".equals(uri.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (Exception ignored) {}
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (chooser != null) chooser.onReceiveValue(null);
                chooser = cb;
                try { startActivityForResult(params.createIntent(), FILE_PICK); }
                catch (Exception e) { chooser.onReceiveValue(null); chooser = null; }
                return true;
            }
        });
        if (state == null || web.restoreState(state) == null) web.loadUrl(HOME);
    }
    private void send(String json){
        if(reply!=null)try{reply.postMessage(json);}catch(Exception e){reply=null;nativeFx.clear();}
    }
    private void sendReady(){send("{\"kind\":\"ready\",\"ok\":"+(nativeAllowed&&nativeFx.ready())+"}");}
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == FILE_PICK && chooser != null) {
            chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
            chooser = null;
        }
    }
    @Override protected void onSaveInstanceState(Bundle state) { web.saveState(state); super.onSaveInstanceState(state); }
    @Override protected void onPause() { nativeFx.clear(); web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else new AlertDialog.Builder(this).setMessage("Fechar Erykilish?").setNegativeButton("Cancelar", null).setPositiveButton("Fechar", (d,w) -> finish()).show();
    }
    @Override protected void onDestroy() {
        if (chooser != null) { chooser.onReceiveValue(null); chooser = null; }
        reply=null;nativeFx.clear();web.destroy(); super.onDestroy();
    }
}
