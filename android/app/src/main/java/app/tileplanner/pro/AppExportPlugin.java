package app.tileplanner.pro;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

@CapacitorPlugin(name = "AppExport")
public class AppExportPlugin extends Plugin {

    @PluginMethod
    public void saveFile(PluginCall call) {
        String filename = call.getString("filename", "tile-planner-export.bin");
        String mimeType = call.getString("mimeType", "application/octet-stream");
        String base64Data = call.getString("base64Data", "");

        if (filename == null || filename.trim().isEmpty()) {
            filename = "tile-planner-export.bin";
        }
        String safeName = filename.replaceAll("[^a-zA-Z0-9._-]", "-");
        if (base64Data == null || base64Data.isEmpty()) {
            call.reject("Missing export payload");
            return;
        }

        byte[] bytes;
        try {
            bytes = Base64.decode(base64Data, Base64.DEFAULT);
        } catch (IllegalArgumentException e) {
            call.reject("Invalid base64 payload", e);
            return;
        }

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentResolver resolver = getContext().getContentResolver();
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, safeName);
                values.put(MediaStore.MediaColumns.MIME_TYPE, mimeType);
                values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/TilePlannerPro");
                Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (uri == null) {
                    call.reject("Could not create Downloads entry");
                    return;
                }
                try (OutputStream out = resolver.openOutputStream(uri)) {
                    if (out == null) {
                        call.reject("Could not open output stream");
                        return;
                    }
                    out.write(bytes);
                    out.flush();
                }
                JSObject ret = new JSObject();
                ret.put("saved", true);
                ret.put("filename", safeName);
                ret.put("uri", uri.toString());
                call.resolve(ret);
                return;
            }

            File dir = getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            if (dir == null) {
                dir = getContext().getFilesDir();
            }
            if (!dir.exists() && !dir.mkdirs()) {
                call.reject("Could not create export directory");
                return;
            }
            File outFile = new File(dir, safeName);
            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                fos.write(bytes);
                fos.flush();
            }
            JSObject ret = new JSObject();
            ret.put("saved", true);
            ret.put("filename", safeName);
            ret.put("uri", Uri.fromFile(outFile).toString());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to save export file", e);
        }
    }
}
