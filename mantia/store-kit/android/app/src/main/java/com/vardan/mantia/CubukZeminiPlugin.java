package com.vardan.mantia;

import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.LayerDrawable;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import androidx.core.graphics.ColorUtils;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Durum ve gezinme çubuklarının rengi. Android 15'ten beri StatusBar eklentisinin arka plan çağrısı etkisizdir:
 * sayfa çubukların altına uzanmıyorsa (eski WebView) orada pencerenin zemini görünür. Burada o zemin uygulamanın
 * rengiyle boyanır; saat ve simgelerin açık ya da koyu olması zeminin parlaklığından seçilir.
 *
 * <p>Açılış ekranı kapanırken ve telefonun bir ayarı değişince sistem simge rengini temanınkine döndürür (açık
 * zeminde beyaz, görünmeyen saat). MainActivity saniyede bir {@link #denetle} ile uygulamanınkini geri koyar.
 */
@CapacitorPlugin(name = "CubukZemini")
public class CubukZeminiPlugin extends Plugin {

    private Integer ust;
    private int alt;

    /** { ust, alt }: üst ve alt çubuğun zemini, "#RRGGBB". */
    @PluginMethod
    public void boya(PluginCall call) {
        final int yeniUst;
        final int yeniAlt;
        try {
            yeniUst = Color.parseColor(call.getString("ust", ""));
            yeniAlt = Color.parseColor(call.getString("alt", ""));
        } catch (RuntimeException e) {
            call.reject("Renk okunamadı");
            return;
        }
        getBridge().executeOnMainThread(() -> {
            ust = yeniUst;
            alt = yeniAlt;
            uygula();
            call.resolve();
        });
    }

    /** Sistem simge rengini değiştirdiyse geri koyar. Ana iş parçacığında çağrılır. */
    void denetle() {
        if (ust == null || getActivity() == null) return;
        WindowInsetsControllerCompat c = cubuklar();
        if (c.isAppearanceLightStatusBars() != acikRenk(ust) || c.isAppearanceLightNavigationBars() != acikRenk(alt)) uygula();
    }

    @Override
    protected void handleOnConfigurationChanged(Configuration yeni) {
        super.handleOnConfigurationChanged(yeni);
        // Capacitor'ün SystemBars eklentisi aynı anda zemini ve simgeleri temaya döndürür; ondan sonra boyanır.
        if (ust == null) return;
        View pencere = getActivity().getWindow().getDecorView();
        pencere.post(() -> pencere.post(this::uygula));
        pencere.postDelayed(this::uygula, 100);
    }

    private void uygula() {
        if (ust == null || getActivity() == null) return;
        View pencere = getActivity().getWindow().getDecorView();
        WindowInsetsCompat paylar = ViewCompat.getRootWindowInsets(pencere);
        int ustPay = paylar == null
            ? 0
            : paylar.getInsets(WindowInsetsCompat.Type.statusBars() | WindowInsetsCompat.Type.displayCutout()).top;
        LayerDrawable zemin = new LayerDrawable(new Drawable[] { new ColorDrawable(alt), new ColorDrawable(ust) });
        zemin.setLayerGravity(1, Gravity.TOP);
        zemin.setLayerHeight(1, ustPay);
        // Zemin değişince Android pencerenin kenar paylarını sıfırlar. Eski WebView'da sayfayı çubukların altından
        // çıkaran, Capacitor'ün verdiği bu paylardır: korunur ve yeniden hesaplatılır, yoksa sayfa yukarı kayar.
        int sol = pencere.getPaddingLeft();
        int yukari = pencere.getPaddingTop();
        int sag = pencere.getPaddingRight();
        int asagi = pencere.getPaddingBottom();
        pencere.setBackground(zemin);
        pencere.setPadding(sol, yukari, sag, asagi);
        ViewCompat.requestApplyInsets(pencere);
        WindowInsetsControllerCompat c = cubuklar();
        c.setAppearanceLightStatusBars(acikRenk(ust));
        c.setAppearanceLightNavigationBars(acikRenk(alt));
    }

    private WindowInsetsControllerCompat cubuklar() {
        Window pencere = getActivity().getWindow();
        return WindowCompat.getInsetsController(pencere, pencere.getDecorView());
    }

    private static boolean acikRenk(int renk) {
        return ColorUtils.calculateLuminance(renk) > 0.5;
    }
}
