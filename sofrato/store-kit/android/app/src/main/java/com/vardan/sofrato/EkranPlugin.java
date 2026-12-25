package com.vardan.sofrato;

import android.view.Window;
import android.view.WindowManager;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Şefle pişirirken ve tarif okunurken (eller iş başındayken) ekran kararmaz; başka sayfada telefonun kendi süresi işler. */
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
}
