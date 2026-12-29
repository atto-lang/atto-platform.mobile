package dev.attolang.mobile;

import android.app.Activity;
import android.os.Bundle;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

public final class AttoActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String ROOT = "/atto/";
    private static final String CSP = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'";
    private WebView view;

    private static String mime(String name) {
        switch (name) {
            case "index.html": return "text/html";
            case "ui.mjs": case "controller.mjs": case "runtime.mjs":
            case "worker.mjs": case "guest.mjs": return "text/javascript";
            case "guest.wasm": return "application/wasm";
            default: return null;
        }
    }
    private static boolean local(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost())
            && uri.getPort() == -1 && uri.getUserInfo() == null && uri.getEncodedQuery() == null;
    }
    private static WebResourceResponse denied() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
            Collections.singletonMap("Cache-Control", "no-store"), new ByteArrayInputStream(new byte[0]));
    }
    private WebResourceResponse asset(WebResourceRequest request) {
        Uri uri = request.getUrl();
        if (!"GET".equals(request.getMethod()) || !local(uri)) return denied();
        String path = uri.getEncodedPath();
        if (path == null || !path.startsWith(ROOT)) return denied();
        String name = path.substring(ROOT.length());
        String type = mime(name);
        if (type == null) return denied();
        try {
            Map<String,String> headers = new HashMap<>();
            headers.put("Content-Security-Policy", CSP);
            headers.put("Cache-Control", "no-store");
            headers.put("X-Content-Type-Options", "nosniff");
            return new WebResourceResponse(type, type.equals("application/wasm") ? null : "UTF-8",
                200, "OK", headers, getAssets().open("atto/" + name));
        } catch (IOException e) { return denied(); }
    }
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        view = new WebView(this);
        view.getSettings().setJavaScriptEnabled(true);
        view.getSettings().setAllowFileAccess(false);
        view.getSettings().setAllowContentAccess(false);
        view.getSettings().setDomStorageEnabled(false);
        view.getSettings().setJavaScriptCanOpenWindowsAutomatically(false);
        view.getSettings().setSupportMultipleWindows(false);
        view.getSettings().setMixedContentMode(android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        view.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return asset(r);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return true; // this scalar shell never navigates
            }
        });
        setContentView(view);
        view.loadUrl("https://" + HOST + ROOT + "index.html");
    }
    @Override protected void onPause() {
        if (view != null) {
            view.evaluateJavascript("dispatchEvent(new Event('pagehide'))", null);
            view.onPause();
        }
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        if (view != null) {
            view.onResume();
            view.evaluateJavascript("dispatchEvent(new Event('pageshow'))", null);
        }
    }
    @Override protected void onDestroy() {
        if (view != null) {
            view.stopLoading();
            view.destroy();
            view = null;
        }
        super.onDestroy();
    }
}
