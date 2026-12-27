package com.cs2tycoon.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Window;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/* Мобильное приложение CS2 Case Tycoon: WebView с браузерной версией игры на GitHub Pages.
   Игра сама включает мобильный режим (html.mob), приложение только даёт иконку и полноэкранное окно. */
public class MainActivity extends Activity {
    private static final String GAME_URL = "https://stabrovskija8-boop.github.io/cs2-case-tycoon/play/";
    private static final String HOST = "stabrovskija8-boop.github.io";
    private static final int BG = Color.parseColor("#0a0c11");
    private static final int BAR = Color.parseColor("#0d0f14");

    private WebView web;
    private FrameLayout root;
    private boolean errorShown = false;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Window w = getWindow();
        w.setStatusBarColor(BAR);
        w.setNavigationBarColor(BAR);

        root = new FrameLayout(this);
        root.setBackgroundColor(BG);
        web = new WebView(this);
        web.setBackgroundColor(BG);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUserAgentString(s.getUserAgentString() + " CS2TycoonApp/3.7");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (u == null) return false;
                /* свои страницы (игра, редирект на index.html) — внутри приложения, остальные ссылки — в браузер */
                if (HOST.equalsIgnoreCase(u.getHost())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (ActivityNotFoundException e) {
                    /* браузера нет — остаёмся в приложении */
                }
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                errorShown = false;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                if (req.isForMainFrame()) showOffline();
            }
        });

        web.loadUrl(GAME_URL);
    }

    /* нет интернета при запуске — простая страница с кнопкой «Повторить» */
    private void showOffline() {
        if (errorShown) return;
        errorShown = true;
        String html = "<!DOCTYPE html><html><head><meta charset='utf-8'>"
                + "<meta name='viewport' content='width=device-width,initial-scale=1'>"
                + "<style>html,body{margin:0;height:100%;background:#0a0c11;color:#e8edf5;font-family:sans-serif}"
                + "body{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;text-align:center}"
                + "h1{font-size:20px;margin:0}p{color:#8a94a8;font-size:14px;margin:0;line-height:1.5}"
                + "a{display:inline-block;padding:14px 34px;border-radius:12px;background:linear-gradient(180deg,#ffc14d,#ff9d18);"
                + "color:#1a1200;font-weight:800;text-decoration:none;font-size:16px}</style></head>"
                + "<body><h1>Нет подключения к интернету</h1>"
                + "<p>Игре нужен интернет, чтобы загрузиться.<br>Проверьте соединение и попробуйте снова.</p>"
                + "<a href='" + GAME_URL + "'>Повторить</a></body></html>";
        web.loadDataWithBaseURL(GAME_URL, html, "text/html", "utf-8", null);
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) {
            web.goBack();
            return;
        }
        super.onBackPressed();
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            root.removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
