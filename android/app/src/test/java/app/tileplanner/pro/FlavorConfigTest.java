package app.tileplanner.pro;

import org.junit.Test;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

public class FlavorConfigTest {
    @Test
    public void billingRemainsDisabledUntilPlayBillingLaunch() {
        assertFalse(BuildConfig.BILLING_ENABLED);
    }

    @Test
    public void flavorIsolationMatchesExpectedFirebaseTenantAndDatabase() {
        if (BuildConfig.IS_FOSS) {
            assertEquals("", BuildConfig.FIREBASE_TENANT_ID);
            assertEquals("", BuildConfig.FIRESTORE_DATABASE_ID);
            boolean hasGooglePlugin = true;
            try {
                Class.forName("app.tileplanner.pro.GoogleSignInPlugin");
            } catch (ClassNotFoundException expected) {
                hasGooglePlugin = false;
            }
            assertFalse("FOSS flavor must not include GoogleSignInPlugin", hasGooglePlugin);
        } else {
            assertEquals("tile-planner-r1hsz", BuildConfig.FIREBASE_TENANT_ID);
            assertEquals("tile", BuildConfig.FIRESTORE_DATABASE_ID);
            boolean hasGooglePlugin = false;
            try {
                Class.forName("app.tileplanner.pro.GoogleSignInPlugin");
                hasGooglePlugin = true;
            } catch (ClassNotFoundException ignored) {
                hasGooglePlugin = false;
            }
            assertTrue("Play flavor must include GoogleSignInPlugin", hasGooglePlugin);
        }
    }
}
