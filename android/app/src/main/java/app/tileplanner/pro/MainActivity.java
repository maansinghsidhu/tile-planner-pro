package app.tileplanner.pro;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;

import androidx.core.splashscreen.SplashScreen;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void attachBaseContext(Context newBase) {
        super.attachBaseContext(AppLocaleManager.wrapContext(newBase));
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        registerPlugin(AppLocalePlugin.class);
        FlavorPlugins.register(this);
        super.onCreate(savedInstanceState);
        applyShortcutRoute(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        applyShortcutRoute(intent);
    }

    private void applyShortcutRoute(Intent intent) {
        if (intent == null || this.bridge == null || this.bridge.getWebView() == null) {
            return;
        }
        String route = intent.getStringExtra("tpp_route");
        if ("calculator".equals(route) || "layout".equals(route) || "camera".equals(route)) {
            this.bridge.getWebView().post(() ->
                this.bridge.getWebView().evaluateJavascript(
                    "window.location.hash='#/" + route + "'", null
                )
            );
        }
    }
}
