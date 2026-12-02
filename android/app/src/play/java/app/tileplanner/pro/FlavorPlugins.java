package app.tileplanner.pro;

import com.getcapacitor.BridgeActivity;

public final class FlavorPlugins {
    private FlavorPlugins() {}

    public static void register(BridgeActivity activity) {
        activity.registerPlugin(GoogleSignInPlugin.class);
    }
}
