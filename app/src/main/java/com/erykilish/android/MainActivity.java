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
    private boolean campaignRouteAtStart;
    private static final String CAMPAIGN_ROUTE="(function(){if(window.__eryCampaignRoute187)return;window.__eryCampaignRoute187=true;document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('#mesa .mzr .mzr-t[data-k]');if(!t)return;var k=t.dataset.k;if(k!=='v170'&&k!=='sessions178')return;var rail=t.closest('.mzr'),original=document.querySelector('#mesa .mtb [data-m=\"'+k+'\"]');if(!original||original.disabled)return;e.preventDefault();e.stopImmediatePropagation();rail.querySelectorAll('.mzr-p.show').forEach(p=>p.classList.remove('show'));rail.querySelectorAll('[data-g]').forEach(b=>{b.classList.remove('sel');b.setAttribute('aria-expanded','false');});original.click();},true);})();";
    private static final String REFRESH_CODE="(async function(){try{if(localStorage.getItem('ery-apk-code-cache')==='6')return;if(location.hash)return;localStorage.setItem('ery-apk-code-cache','6');if(!window.caches)return;let removed=false;for(const k of await caches.keys()){if(!/^shell-v[0-9]+-ficha$/.test(k))continue;const c=await caches.open(k);for(const r of await c.keys()){const u=new URL(r.url);if(u.origin===location.origin&&['/js/principal.js','/js/extra-4.js'].includes(u.pathname))removed=(await c.delete(r))||removed;}}if(removed)location.reload();}catch(_){}})();";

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
        campaignRouteAtStart=WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT);
        if(campaignRouteAtStart){
            WebViewCompat.addDocumentStartJavaScript(web,CAMPAIGN_ROUTE,Collections.singleton("https://fichaery.netlify.app"));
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
            @Override public void onPageFinished(WebView view,String url){
                super.onPageFinished(view,url);
                if(!SitePatch.allowed(Uri.parse(url)))return;
                if(!campaignRouteAtStart)view.evaluateJavascript(CAMPAIGN_ROUTE,null);
                view.evaluateJavascript(REFRESH_CODE,null);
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
