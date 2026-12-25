package com.vardan.enstruman;

import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;
import android.view.Window;
import android.view.WindowManager;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Derste, akortta ve metronomda (eller çalgıdayken) ekran kararmaz; başka sayfada telefonun kendi süresi işler. Mikrofon izni
 *  reddedilmişse uygulamanın ayarlar sayfasını açar. */
@CapacitorPlugin(name = "Ekran")
public class EkranPlugin extends Plugin {

    /** { acik }: true ise uygulama öndeyken ekran kapanmaz. */
    @PluginMethod
    public void acikTut(PluginCall call) {
        boolean acik = Boolean.TRUE.equals(call.getBoolean("acik", false));
        getBridge().executeOnMainThread(() -> {
            Window pencere = getActivity().getWindow();
            if (acik) pencere.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else pencere.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            call.resolve();
        });
    }

    /** Telefonun ayarlarında bu uygulamanın sayfası: izin iki kez reddedilince Android yalnız oradan verilmesine izin verir. */
    @PluginMethod
    public void ayarlar(PluginCall call) {
        Uri uygulama = Uri.fromParts("package", getContext().getPackageName(), null);
        try {
            getActivity().startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, uygulama));
            call.resolve();
        } catch (RuntimeException e) {
            call.reject("Ayarlar açılamadı", e);
        }
    }
}
