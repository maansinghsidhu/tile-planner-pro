package app.tileplanner.pro;

import android.os.Bundle;

import androidx.core.splashscreen.SplashScreen;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // The launch theme is a splash screen theme. Without this the system
        // draws its own plain window and the app's mark never appears while
        // the app loads.
        SplashScreen.installSplashScreen(this);
        registerPlugin(GoogleSignInPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
