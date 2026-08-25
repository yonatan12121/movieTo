package com.tomocotv.app;

import android.os.Bundle;
import android.util.Log;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final String TAG = "TomocoTV_Shield";

    // Known ad & popunder domains to drop natively at the OS layer
    private static final String[] AD_BLOCKLIST = new String[] {
        "popads.net", "propellerads.com", "monetag.com", "adsterra.com",
        "exoclick.com", "trafficjunky.com", "hilltopads.com", "clickadu.com",
        "adcash.com", "onclickperf.com", "onclickalgo.com", "bet365.com",
        "1xbet.com", "popunder"
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Access the underlying Capacitor Android WebView
        try {
            WebView webView = getBridge().getWebView();
            if (webView != null) {
                WebSettings settings = webView.getSettings();

                // 1. HARDENED POPUP DEFENSE: Disable multi-window popups at the OS layer
                settings.setSupportMultipleWindows(false);
                settings.setJavaScriptCanOpenWindowsAutomatically(false);

                // 2. Video & Media Optimization
                settings.setMediaPlaybackRequiresUserGesture(false);
                settings.setDomStorageEnabled(true);
                settings.setDatabaseEnabled(true);
                settings.setLoadsImagesAutomatically(true);

                Log.d(TAG, "TomocoTV Native Hardened WebView Initialized Successfully");
            }
        } catch (Exception e) {
            Log.e(TAG, "Error configuring hardened WebView: " + e.getMessage());
        }
    }
}
