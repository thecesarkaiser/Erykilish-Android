package com.erykilish.android;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.graphics.Color;
import android.widget.*;
import java.io.*;

public final class MainActivity extends Activity {
    private static final String HOME = "https://fichaery.netlify.app/";
    private static final int FILE_PICK = 101;
    private static final int ARENA_PICK = 102;
    private boolean loadingArena;
    private WebView web;
    private ValueCallback<Uri[]> chooser;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(16,17,22));
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.rgb(16,17,22));
        Button nativeButton = new Button(this);
        nativeButton.setText("Mesa nativa · laboratório");
        nativeButton.setAllCaps(false);
        nativeButton.setOnClickListener(v -> new AlertDialog.Builder(this)
            .setTitle("Laboratório Godot (offline)")
            .setItems(new String[]{"Arena de teste", "Importar arena .glb"}, (dialog, choice) -> {
                if (choice == 0) launchMesa(null);
                else {
                    Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    pick.setType("*/*");
                    pick.addCategory(Intent.CATEGORY_OPENABLE);
                    try { startActivityForResult(pick, ARENA_PICK); }
                    catch (Exception e) { Toast.makeText(this,"Seletor de arquivos indisponível",Toast.LENGTH_LONG).show(); }
                }
            }).setNegativeButton("Cancelar",null).show());
        root.addView(nativeButton,new LinearLayout.LayoutParams(-1,-2));
        root.addView(web,new LinearLayout.LayoutParams(-1,0,1f));
        setContentView(root);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setSupportMultipleWindows(false);
        CookieManager.getInstance().setAcceptCookie(true);
        web.setWebViewClient(new WebViewClient() {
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
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == ARENA_PICK) {
            if (result == RESULT_OK && data != null && data.getData() != null && !loadingArena) importArena(data.getData());
            return;
        }
        if (request == FILE_PICK && chooser != null) {
            chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
            chooser = null;
        }
    }
    private void launchMesa(String path) {
        if (isFinishing() || isDestroyed()) return;
        Intent intent = new Intent(this,MesaActivity.class);
        if (path != null) intent.putExtra("command_line_params", new String[]{"--","--arena",path});
        startActivity(intent);
    }

    private void importArena(Uri uri) {
        loadingArena = true;
        Toast.makeText(this,"Preparando modelo local...",Toast.LENGTH_SHORT).show();
        new Thread(() -> {
            File file = new File(getCacheDir(),"arena-preview.glb");
            File tmp = new File(getCacheDir(),"arena-preview.tmp");
            try (InputStream in = getContentResolver().openInputStream(uri);
                 OutputStream out = new FileOutputStream(tmp)) {
                if (in == null) throw new IOException("Arquivo indisponível");
                byte[] header = new byte[12];
                int offset = 0;
                while (offset < header.length) {
                    int n = in.read(header,offset,header.length-offset);
                    if (n < 0) throw new IOException("Arquivo incompleto");
                    offset += n;
                }
                if (header[0]!='g'||header[1]!='l'||header[2]!='T'||header[3]!='F'||header[4]!=2||header[5]!=0||header[6]!=0||header[7]!=0)
                    throw new IOException("Selecione o arquivo GLB 2.0, não o ZIP.");
                long declared = (header[8]&255L)|((header[9]&255L)<<8)|((header[10]&255L)<<16)|((header[11]&255L)<<24);
                if (declared < 12 || declared > 64L*1024*1024) throw new IOException("Modelo acima de 64 MB.");
                out.write(header);
                long total = header.length;
                byte[] buffer = new byte[65536];
                int n;
                while ((n=in.read(buffer)) != -1) {
                    total += n;
                    if (total > declared) throw new IOException("GLB inválido.");
                    out.write(buffer,0,n);
                }
                if (total != declared) throw new IOException("GLB incompleto.");
            } catch (Exception e) {
                tmp.delete();
                runOnUiThread(() -> { loadingArena=false; Toast.makeText(this,"Importação: "+e.getMessage(),Toast.LENGTH_LONG).show(); });
                return;
            }
            if (file.exists()) file.delete();
            if (!tmp.renameTo(file)) {
                tmp.delete();
                runOnUiThread(() -> { loadingArena=false; Toast.makeText(this,"Falha ao salvar o modelo",Toast.LENGTH_LONG).show(); });
                return;
            }
            runOnUiThread(() -> { loadingArena=false; launchMesa(file.getAbsolutePath()); });
        },"erykilish-import").start();
    }

    @Override protected void onSaveInstanceState(Bundle state) { web.saveState(state); super.onSaveInstanceState(state); }
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else new AlertDialog.Builder(this).setMessage("Fechar Erykilish?").setNegativeButton("Cancelar", null).setPositiveButton("Fechar", (d,w) -> finish()).show();
    }
    @Override protected void onDestroy() {
        if (chooser != null) { chooser.onReceiveValue(null); chooser = null; }
        web.destroy(); super.onDestroy();
    }
}
