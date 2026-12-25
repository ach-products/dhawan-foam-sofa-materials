package com.dhawanfoams.admin;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;
import java.util.List;

/**
 * Opens the customer's WhatsApp chat with the estimate picture attached. A website cannot do this
 * itself. Nothing is sent until the person taps send in WhatsApp.
 */
public class SendActivity extends Activity {
    private static final String[] APPS = {"com.whatsapp", "com.whatsapp.w4b"};
    private static final String[] NAMES = {"WhatsApp", "WhatsApp Business"};

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        // Any web page can open this screen, so accept only an Indian mobile number and a JPEG.
        String phone = getIntent().getStringExtra("phone");
        String image = getIntent().getStringExtra("image");
        if (phone == null || !phone.matches("91[6-9]\\d{9}") || image == null) { stop("This estimate could not be opened."); return; }
        Uri picture;
        try {
            byte[] bytes = Base64.decode(image, Base64.URL_SAFE);
            if (bytes.length < 4 || (bytes[0] & 0xFF) != 0xFF || (bytes[1] & 0xFF) != 0xD8) throw new IllegalArgumentException("Not a JPEG");
            File folder = new File(getCacheDir(), "estimate");
            if (!folder.isDirectory() && !folder.mkdirs()) throw new java.io.IOException("No space");
            // A new name each time: WhatsApp may still be reading the previous picture.
            File[] old = folder.listFiles();
            if (old != null) for (File f : old) if (System.currentTimeMillis() - f.lastModified() > 3600000L) f.delete();
            File file = new File(folder, "dhawan-estimate-" + System.currentTimeMillis() + ".jpg");
            try (FileOutputStream out = new FileOutputStream(file)) { out.write(bytes); }
            picture = FileProvider.getUriForFile(this, getPackageName() + ".files", file);
        } catch (Exception e) { stop("The picture could not be prepared. Use Share instead."); return; }

        List<Integer> found = new ArrayList<>();
        for (int i = 0; i < APPS.length; i++) {
            try { getPackageManager().getPackageInfo(APPS[i], 0); found.add(i); } catch (PackageManager.NameNotFoundException ignored) { }
        }
        if (found.isEmpty()) { stop("WhatsApp is not installed on this phone."); return; }
        if (found.size() == 1) { send(APPS[found.get(0)], phone, picture); return; }
        new AlertDialog.Builder(this).setTitle("Send with")
            .setItems(NAMES, (dialog, i) -> send(APPS[i], phone, picture))
            .setOnCancelListener(dialog -> finish()).show();
    }

    private void send(String app, String phone, Uri picture) {
        Intent intent = new Intent(Intent.ACTION_SEND).setType("image/jpeg").setPackage(app)
            .putExtra(Intent.EXTRA_STREAM, picture)
            .putExtra("jid", phone + "@s.whatsapp.net")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        intent.setClipData(ClipData.newRawUri("", picture));
        try { startActivity(intent); finish(); } catch (Exception e) { stop("WhatsApp did not open. Use Share instead."); }
    }

    private void stop(String message) { Toast.makeText(this, message, Toast.LENGTH_LONG).show(); finish(); }
}
