package com.vardan.mantia;

import android.app.Activity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.agesignals.AgeSignalsAccessRequest;
import com.google.android.play.agesignals.AgeSignalsManager;
import com.google.android.play.agesignals.AgeSignalsManagerFactory;
import com.google.android.play.agesignals.AgeSignalsRequest;
import com.google.android.play.agesignals.ApplicableAgeFeaturesRequest;
import com.google.android.play.agesignals.model.AgeSignalsStatus;
import com.google.android.play.agesignals.model.ApplicableAgeFeature;

/**
 * Google Play'in yaş sinyali (Play Age Signals): ABD eyalet yaş yasaları (Texas SB 2420, 1 Ocak 2027'den beri California
 * AB 1043 ve sonrakiler). Mantia 18+; yasanın mağazaya yaş sordurduğu yerde uygulama yanıtı okumak zorunda.
 *
 * <p>Yalnız Play "bu kullanıcıda yaş paylaşımı zorunlu" derse (MANDATORY_SHARING) yaş aralığı istenir;
 * diğer kullanıcılara hiçbir şey göstermez. Yanıt: { uygulanir, durum, alt?, ust? }; telefondan çıkmaz.
 */
@CapacitorPlugin(name = "YasSinyali")
public class YasSinyaliPlugin extends Plugin {

    @PluginMethod
    public void kontrol(PluginCall call) {
        final AgeSignalsManager yonetici;
        try {
            yonetici = AgeSignalsManagerFactory.create(getContext());
        } catch (RuntimeException e) {
            call.resolve(sonuc(false, "hata"));
            return;
        }
        yonetici
            .getApplicableAgeFeatures(ApplicableAgeFeaturesRequest.builder().build())
            .addOnSuccessListener(ozellikler -> {
                if (!ozellikler.features().contains(ApplicableAgeFeature.MANDATORY_SHARING)) {
                    call.resolve(sonuc(false, "yok"));
                    return;
                }
                Activity etkinlik = getActivity();
                if (etkinlik == null) {
                    call.resolve(sonuc(true, "hata"));
                    return;
                }
                yonetici
                    .requestAgeSignalsAccess(AgeSignalsAccessRequest.builder().setActivity(etkinlik).build())
                    .addOnSuccessListener(erisim -> {
                        Integer durum = erisim.ageSignalsStatus();
                        if (durum != null && durum == AgeSignalsStatus.SHARED) {
                            yasAraligi(yonetici, call);
                        } else if (durum != null && durum == AgeSignalsStatus.VERIFICATION_REQUIRED) {
                            call.resolve(sonuc(true, "dogrulama"));
                        } else {
                            call.resolve(sonuc(true, "reddetti"));
                        }
                    })
                    .addOnFailureListener(e -> call.resolve(sonuc(true, "hata")));
            })
            .addOnFailureListener(e -> call.resolve(sonuc(false, "hata")));
    }

    private void yasAraligi(AgeSignalsManager yonetici, PluginCall call) {
        yonetici
            .checkAgeSignals(AgeSignalsRequest.builder().build())
            .addOnSuccessListener(r -> {
                JSObject s = sonuc(true, "paylasildi");
                Integer alt = r.ageLower();
                Integer ust = r.ageUpper();
                if (alt != null) s.put("alt", alt.intValue());
                if (ust != null) s.put("ust", ust.intValue());
                call.resolve(s);
            })
            .addOnFailureListener(e -> call.resolve(sonuc(true, "hata")));
    }

    private static JSObject sonuc(boolean uygulanir, String durum) {
        JSObject s = new JSObject();
        s.put("uygulanir", uygulanir);
        s.put("durum", durum);
        return s;
    }
}
