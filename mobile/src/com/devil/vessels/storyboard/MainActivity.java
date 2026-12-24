package com.devil.vessels.storyboard;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.IOException;

/**
 * VESSELS Storyboard & 16-Bit RPG — Native Offline Android App
 * Wraps the complete unabridged 27-chapter animated storyboard book, manga grid,
 * 5-map playable top-down RPG open world, and 215-minute expressive female neural
 * voice audiobook inside a fullscreen hardware-accelerated WebView backed by an
 * embedded loopback HTTP Byte-Range server (zero external network required).
 */
public class MainActivity extends Activity {
    private WebView webView;
    private AssetHttpServer server;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window win = getWindow();
        win.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        win.setStatusBarColor(Color.parseColor("#070709"));
        win.setNavigationBarColor(Color.parseColor("#070709"));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            win.setDecorFitsSystemWindows(true);
        }

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#070709"));
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setAllowContentAccess(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);

        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient());
        setContentView(webView);

        server = new AssetHttpServer(getAssets());
        try {
            int port = server.start();
            webView.loadUrl("http://127.0.0.1:" + port + "/index.html");
        } catch (IOException e) {
            webView.loadData(
                    "<html><body style='background:#070709;color:#ece5d8;font-family:sans-serif;padding:24px'>"
                            + "<h1>VESSELS failed to initialize local media server</h1>"
                            + "<p>" + e.getMessage() + "</p></body></html>",
                    "text/html", "UTF-8");
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (webView != null) webView.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    public void onBackPressed() {
        if (webView != null) {
            // Gracefully close open modal dialogs or return to cover inside the web app first
            webView.evaluateJavascript(
                    "(function(){"
                            + "const openDlg = document.querySelector('dialog[open]');"
                            + "if (openDlg) { openDlg.close(); return 'handled'; }"
                            + "const rpg = document.getElementById('rpg-dialogue');"
                            + "if (rpg && !rpg.hidden) { document.getElementById('btn-rpg-close-dialogue')?.click(); return 'handled'; }"
                            + "const cover = document.getElementById('cover-screen');"
                            + "if (cover && cover.hidden) { document.getElementById('btn-back-cover')?.click(); return 'handled'; }"
                            + "return 'exit';"
                            + "})()",
                    value -> {
                        if (value == null || value.contains("exit")) {
                            MainActivity.super.onBackPressed();
                        }
                    });
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (server != null) {
            server.stop();
            server = null;
        }
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
