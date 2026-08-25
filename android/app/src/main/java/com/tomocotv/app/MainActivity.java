package com.tomocotv.app;

import android.os.Bundle;
import android.util.Log;
import android.webkit.CookieManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final String TAG = "TomocoTV_Shield";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        try {
            WebView webView = getBridge().getWebView();
            if (webView != null) {
                WebSettings settings = webView.getSettings();

                // 1. HARDENED POPUP DEFENSE: Disable multi-window popups at the OS layer
                settings.setSupportMultipleWindows(false);
                settings.setJavaScriptCanOpenWindowsAutomatically(false);

                // 2. CRITICAL FOR VIDEO EMBEDS: Enable Third-Party Cookies & Storage
                // Embed iframes (VidLink, MegaCloud, VidSrc) require cookies to authenticate stream sessions
                CookieManager cookieManager = CookieManager.getInstance();
                cookieManager.setAcceptCookie(true);
                cookieManager.setAcceptThirdPartyCookies(webView, true);

                // 3. Clean Chrome Mobile User-Agent (Strips WebView token to avoid provider bot blocks)
                String originalUA = settings.getUserAgentString();
                if (originalUA != null) {
                    String cleanUA = originalUA.replace("; wv", "").replaceAll("Version/\\d+\\.\\d+\\s*", "");
                    settings.setUserAgentString(cleanUA);
                    Log.d(TAG, "Configured Clean User-Agent: " + cleanUA);
                }

                // 4. Video, Audio & Performance Optimizations
                settings.setMediaPlaybackRequiresUserGesture(false);
                settings.setDomStorageEnabled(true);
                settings.setDatabaseEnabled(true);
                settings.setLoadsImagesAutomatically(true);
                settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
                settings.setAllowFileAccess(true);
                settings.setAllowContentAccess(true);

                Log.d(TAG, "TomocoTV Native Hardened Video WebView Initialized Successfully");
            }
        } catch (Exception e) {
            Log.e(TAG, "Error configuring hardened WebView: " + e.getMessage());
        }
    }
}
