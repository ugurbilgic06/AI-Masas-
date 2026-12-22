package com.vardan.enstruman;

import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.Drawable;
import android.view.View;
import android.view.Window;
import androidx.core.graphics.ColorUtils;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Durum ve gezinme çubuğu: arkaları sayfanın rengiyle boyanır, saat ve simgeler o renge göre koyu ya da açık olur.
 *
 * <p>Açılış ekranı kapanırken ve telefonun gece modu değişince sistem simge rengini temanınkine döndürür: sayfanın rengi
 * temadan değil uygulamanın kendi ayarından geldiği için saat görünmeyebilir. MainActivity saniyede bir {@link #denetle}
 * ile sayfanınkini geri koyar. Android 15'ten beri StatusBar eklentisinin arka plan çağrısı da etkisizdir; sayfa çubukların
 * altına uzanmıyorsa (eski WebView) orada pencerenin zemini görünür.
 */
@CapacitorPlugin(name = "CubukZemini")
public class CubukZeminiPlugin extends Plugin {

    private Integer zemin;

    /** { zemin }: sayfanın rengi, "#RRGGBB". */
    @PluginMethod
    public void boya(PluginCall call) {
        final int renk;
        try {
            renk = Color.parseColor(call.getString("zemin", ""));
        } catch (RuntimeException e) {
            call.reject("Renk okunamadı");
            return;
        }
        getBridge().executeOnMainThread(() -> {
            zemin = renk;
            denetle();
            call.resolve();
        });
    }

    /** Sistem çubukları değiştirdiyse sayfanınkini geri koyar. Ana iş parçacığında çağrılır. */
    void denetle() {
        if (zemin == null || getActivity() == null) return;
        Window pencere = getActivity().getWindow();
        View kok = pencere.getDecorView();
        Drawable arka = kok.getBackground();
        if (!(arka instanceof ColorDrawable) || ((ColorDrawable) arka).getColor() != zemin) kok.setBackgroundColor(zemin);
        boolean acik = ColorUtils.calculateLuminance(zemin) > 0.5;
        WindowInsetsControllerCompat cubuk = WindowCompat.getInsetsController(pencere, kok);
        if (cubuk.isAppearanceLightStatusBars() != acik) cubuk.setAppearanceLightStatusBars(acik);
        if (cubuk.isAppearanceLightNavigationBars() != acik) cubuk.setAppearanceLightNavigationBars(acik);
    }

    @Override
    protected void handleOnConfigurationChanged(Configuration yeni) {
        super.handleOnConfigurationChanged(yeni);
        // Capacitor'ün SystemBars eklentisi aynı anda zemini ve simgeleri temaya döndürür; ondan sonra bakılır.
        if (zemin != null) getActivity().getWindow().getDecorView().postDelayed(this::denetle, 100);
    }
}
