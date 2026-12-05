package app.tileplanner.pro;

import android.app.Activity;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "AppLocale")
public class AppLocalePlugin extends Plugin {

    @PluginMethod
    public void getLocale(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("tag", AppLocaleManager.getSelectedLocaleTag(getContext()));
        call.resolve(ret);
    }

    @PluginMethod
    public void setLocale(PluginCall call) {
        String tag = call.getString("tag", AppLocaleManager.SYSTEM_DEFAULT_TAG);
        Activity activity = getActivity();
        if (activity != null) {
            activity.runOnUiThread(() ->
                    AppLocaleManager.setApplicationLocale(activity, tag != null ? tag : AppLocaleManager.SYSTEM_DEFAULT_TAG, false)
            );
        }
        JSObject ret = new JSObject();
        ret.put("tag", AppLocaleManager.normalizeSupportedTag(tag));
        call.resolve(ret);
    }

    @PluginMethod
    public void getLaunchRoute(PluginCall call) {
        JSObject ret = new JSObject();
        String route = MainActivity.consumePendingShortcutRoute();
        ret.put("route", route != null ? route : "");
        call.resolve(ret);
    }
}
