package app.tileplanner.pro;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;

import androidx.core.splashscreen.SplashScreen;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static volatile String pendingShortcutRoute = null;

    public static String consumePendingShortcutRoute() {
        String route = pendingShortcutRoute;
        pendingShortcutRoute = null;
        return route;
    }

    @Override
    protected void attachBaseContext(Context newBase) {
        super.attachBaseContext(AppLocaleManager.wrapContext(newBase));
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        registerPlugin(AppLocalePlugin.class);
        registerPlugin(AppExportPlugin.class);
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
        if (intent == null) {
            return;
        }
        String route = intent.getStringExtra("tpp_route");
        if ("calculator".equals(route) || "layout".equals(route) || "camera".equals(route) || "account".equals(route)) {
            pendingShortcutRoute = route;
            if (this.bridge != null && this.bridge.getWebView() != null) {
                this.bridge.getWebView().post(() ->
                    this.bridge.getWebView().evaluateJavascript(
                        "window.location.hash='#/" + route + "'", null
                    )
                );
            }
        }
    }
}
