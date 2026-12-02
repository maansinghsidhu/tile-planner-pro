package app.tileplanner.pro;

import android.app.Activity;

import androidx.annotation.NonNull;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.NoCredentialException;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.UUID;

@CapacitorPlugin(name = "GoogleSignIn")
public class GoogleSignInPlugin extends Plugin {

    @PluginMethod
    public void signIn(PluginCall call) {
        String serverClientId = call.getString("serverClientId");
        if (serverClientId == null || serverClientId.trim().isEmpty()) {
            call.reject("Missing Google Web Client ID.", "MISSING_CLIENT_ID");
            return;
        }

        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable for Google sign-in.", "NO_ACTIVITY");
            return;
        }

        String rawNonce = UUID.randomUUID().toString();
        String hashedNonce = sha256Hex(rawNonce);

        GetSignInWithGoogleOption googleOption = new GetSignInWithGoogleOption.Builder(serverClientId)
                .setNonce(hashedNonce)
                .build();

        GetCredentialRequest request = new GetCredentialRequest.Builder()
                .addCredentialOption(googleOption)
                .build();

        CredentialManager credentialManager = CredentialManager.create(activity);
        credentialManager.getCredentialAsync(
                activity,
                request,
                null,
                activity.getMainExecutor(),
                new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                    @Override
                    public void onResult(@NonNull GetCredentialResponse result) {
                        Credential credential = result.getCredential();
                        if (!(credential instanceof CustomCredential)) {
                            call.reject("Unexpected credential returned by Google.", "UNEXPECTED_CREDENTIAL");
                            return;
                        }
                        CustomCredential custom = (CustomCredential) credential;
                        if (!GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(custom.getType())) {
                            call.reject("Unexpected credential type returned by Google.", "UNEXPECTED_CREDENTIAL");
                            return;
                        }
                        try {
                            GoogleIdTokenCredential tokenCred = GoogleIdTokenCredential.createFrom(custom.getData());
                            JSObject ret = new JSObject();
                            ret.put("idToken", tokenCred.getIdToken());
                            ret.put("rawNonce", rawNonce);
                            ret.put("email", tokenCred.getId());
                            ret.put("displayName", tokenCred.getDisplayName());
                            call.resolve(ret);
                        } catch (Exception e) {
                            call.reject("Could not read Google ID token.", "PARSE_ERROR", e);
                        }
                    }

                    @Override
                    public void onError(@NonNull GetCredentialException e) {
                        if (e instanceof GetCredentialCancellationException) {
                            call.reject("Google sign-in was cancelled.", "CANCELLED", e);
                            return;
                        }
                        if (e instanceof NoCredentialException) {
                            call.reject(
                                    "No Google account is available on this device, or Google OAuth is not linked for this APK signing certificate yet. Sign in with email and password instead.",
                                    "NO_CREDENTIAL",
                                    e
                            );
                            return;
                        }
                        String detail = e.getMessage() != null ? e.getMessage() : "Google sign-in failed.";
                        call.reject(detail, "FAILED", e);
                    }
                }
        );
    }

    private static String sha256Hex(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(digest.length * 2);
            for (byte b : digest) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (NoSuchAlgorithmException e) {
            return input;
        }
    }
}
