package com.vardan.mantia;

import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.IOException;

/**
 * Paylaşım düğmeleri: okuma kartını (önbellekteki görsel) ve kısa metni paylaşım menüsü açmadan doğrudan seçilen
 * uygulamaya (WhatsApp, Instagram, TikTok, Facebook, X) gönderir. Uygulama yüklü değilse "yok" ile reddeder, web
 * tarafı sıradaki paketi ya da bağlantıyı dener. Yalnız uygulamanın kendi önbelleğindeki dosyalar paylaşılır.
 */
@CapacitorPlugin(name = "HedefliPaylasim")
public class HedefliPaylasim extends Plugin {

    @PluginMethod
    public void paylas(PluginCall call) {
        String paket = call.getString("paket");
        String metin = call.getString("metin");
        String dosya = call.getString("dosya");
        String tur = call.getString("tur", "image/jpeg");
        if (paket == null || paket.isEmpty()) {
            call.reject("paket eksik");
            return;
        }
        Context ctx = getContext();
        Intent niyet = new Intent(Intent.ACTION_SEND);
        niyet.setPackage(paket);
        if (dosya != null && !dosya.isEmpty()) {
            Uri adres;
            try {
                adres = onbellekAdresi(ctx, dosya);
            } catch (IOException | IllegalArgumentException e) {
                call.reject("dosya okunamadı");
                return;
            }
            niyet.setType(tur != null && tur.startsWith("image/") ? tur : "image/jpeg");
            niyet.putExtra(Intent.EXTRA_STREAM, adres);
            niyet.setClipData(ClipData.newRawUri("", adres));
            niyet.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        } else {
            niyet.setType("text/plain");
        }
        if (metin != null && !metin.isEmpty()) niyet.putExtra(Intent.EXTRA_TEXT, metin);
        try {
            getActivity().startActivity(niyet);
            call.resolve();
        } catch (ActivityNotFoundException e) {
            call.reject("yok");
        } catch (SecurityException e) {
            call.reject("olmadi");
        }
    }

    /** Filesystem eklentisinin CACHE'e yazdığı dosyanın FileProvider adresi; önbellek dışındaki yollar reddedilir. */
    private static Uri onbellekAdresi(Context ctx, String dosya) throws IOException {
        Uri u = Uri.parse(dosya);
        String yol = "file".equals(u.getScheme()) ? u.getPath() : dosya;
        if (yol == null) throw new IllegalArgumentException("yol yok");
        File f = new File(yol).getCanonicalFile();
        String kok = ctx.getCacheDir().getCanonicalPath() + File.separator;
        if (!f.getPath().startsWith(kok) || !f.isFile()) throw new IllegalArgumentException("önbellekte değil");
        return FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", f);
    }
}
