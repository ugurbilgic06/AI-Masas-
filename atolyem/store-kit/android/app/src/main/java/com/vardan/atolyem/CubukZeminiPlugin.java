package com.vardan.atolyem;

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
 * Durum ve gezinme çubuğu: arkaları sayfanın rengiyle boyanır, saat ve simgeler o renge göre koyu ya da açık olur.
 *
 * <p>Açılış ekranı kapanırken ve telefonun gece modu değişince sistem simge rengini temanınkine döndürür: açık sayfada
 * beyaz, görünmeyen saat. Android 15'ten beri StatusBar eklentisinin arka plan çağrısı da etkisizdir; sayfa çubukların
 * altına uzanmıyorsa (eski WebView) orada pencerenin zemini görünür. MainActivity saniyede bir {@link #denetle} ile
 * sayfanınkini geri koyar.
 */
@CapacitorPlugin(name = "CubukZemini")
public class CubukZeminiPlugin extends Plugin {

    private Integer ust;
    private int alt;
    private int ustPay = -1;
    private Drawable zemin;

    /** { ust, alt }: üst ve alt çubuğun arkası, "#RRGGBB". */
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
            zemin = null;
            denetle();
            call.resolve();
        });
    }

    /** Sistem çubukları değiştirdiyse sayfanınkini geri koyar. Ana iş parçacığında çağrılır. */
    void denetle() {
        if (ust == null || getActivity() == null) return;
        Window pencere = getActivity().getWindow();
        View kok = pencere.getDecorView();
        WindowInsetsCompat paylar = ViewCompat.getRootWindowInsets(kok);
        int pay = paylar == null ? 0 : paylar.getInsets(WindowInsetsCompat.Type.statusBars() | WindowInsetsCompat.Type.displayCutout()).top;
        if (zemin == null || kok.getBackground() != zemin || pay != ustPay) {
            LayerDrawable katmanlar = new LayerDrawable(new Drawable[] { new ColorDrawable(alt), new ColorDrawable(ust) });
            katmanlar.setLayerGravity(1, Gravity.TOP);
            katmanlar.setLayerHeight(1, pay);
            ustPay = pay;
            zemin = katmanlar;
            // Zemin değişince Android pencerenin kenar paylarını sıfırlar. WebView 140'tan eskiyse sayfayı çubukların
            // altından çıkaran, Capacitor'ün verdiği bu paylardır: korunur ve yeniden hesaplatılır, yoksa sayfa saatin
            // altına kayar.
            int sol = kok.getPaddingLeft();
            int yukari = kok.getPaddingTop();
            int sag = kok.getPaddingRight();
            int asagi = kok.getPaddingBottom();
            kok.setBackground(katmanlar);
            kok.setPadding(sol, yukari, sag, asagi);
            ViewCompat.requestApplyInsets(kok);
        }
        WindowInsetsControllerCompat cubuk = WindowCompat.getInsetsController(pencere, kok);
        if (cubuk.isAppearanceLightStatusBars() != acikRenk(ust)) cubuk.setAppearanceLightStatusBars(acikRenk(ust));
        if (cubuk.isAppearanceLightNavigationBars() != acikRenk(alt)) cubuk.setAppearanceLightNavigationBars(acikRenk(alt));
    }

    @Override
    protected void handleOnConfigurationChanged(Configuration yeni) {
        super.handleOnConfigurationChanged(yeni);
        // Capacitor'ün SystemBars eklentisi aynı anda zemini ve simgeleri temaya döndürür; ondan sonra bakılır.
        if (ust != null && getActivity() != null) getActivity().getWindow().getDecorView().postDelayed(this::denetle, 100);
    }

    private static boolean acikRenk(int renk) {
        return ColorUtils.calculateLuminance(renk) > 0.5;
    }
}
