package com.vardan.sofrato;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.media.AudioDeviceCallback;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.WindowManager;
import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.PluginHandle;

public class MainActivity extends BridgeActivity {

    // Canlı derste WebView mikrofonu açınca Android sesi "görüşme" moduna (MODE_IN_COMMUNICATION) alır
    // ve hocanın sesi ahizeden, telefonu kulağa tutar gibi kısık gelir. Ders masada, telefon bir bardağa
    // yaslı yapıldığı için kulaklık ya da Bluetooth takılı değilse ses hoparlöre yönlendirilir.
    private AudioManager ses;
    private final Handler ana = new Handler(Looper.getMainLooper());
    private AudioManager.OnModeChangedListener modDinleyici;
    private AudioManager.OnCommunicationDeviceChangedListener cihazSecimDinleyici;
    private int zorlama = 0;
    private long zorlamaT = 0;
    private CubukZeminiPlugin cubuk;

    private final Runnable yokla = new Runnable() {
        @Override
        public void run() {
            hoparloreYonlendir();
            if (cubuk != null) cubuk.denetle();
            ana.postDelayed(this, 1000);
        }
    };

    private final AudioDeviceCallback cihazDinleyici = new AudioDeviceCallback() {
        @Override
        public void onAudioDevicesAdded(AudioDeviceInfo[] eklenen) {
            hoparloreYonlendir();
        }

        @Override
        public void onAudioDevicesRemoved(AudioDeviceInfo[] cikan) {
            hoparloreYonlendir();
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Uygulamaya özel eklentiler köprü kurulmadan önce kaydedilir.
        registerPlugin(YasSinyaliPlugin.class);
        registerPlugin(CubukZeminiPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        PluginHandle cubukEklentisi = getBridge() == null ? null : getBridge().getPlugin("CubukZemini");
        if (cubukEklentisi != null) cubuk = (CubukZeminiPlugin) cubukEklentisi.getInstance();
        // Canlı derste eller iş başındayken ekran kararmasın.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        ses = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
    }

    @Override
    public void onResume() {
        super.onResume();
        if (ses == null) return;
        ses.registerAudioDeviceCallback(cihazDinleyici, ana);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            modDinleyici = mod -> hoparloreYonlendir();
            cihazSecimDinleyici = cihaz -> hoparloreYonlendir();
            ses.addOnModeChangedListener(getMainExecutor(), modDinleyici);
            ses.addOnCommunicationDeviceChangedListener(getMainExecutor(), cihazSecimDinleyici);
        }
        // Dinleyicilerin kaçırdığı durumlar için (ve Android 12 öncesinde tek yol) saniyede bir bakılır.
        ana.removeCallbacks(yokla);
        ana.post(yokla);
    }

    @Override
    public void onPause() {
        if (ses != null) {
            ses.unregisterAudioDeviceCallback(cihazDinleyici);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (modDinleyici != null) ses.removeOnModeChangedListener(modDinleyici);
                if (cihazSecimDinleyici != null) ses.removeOnCommunicationDeviceChangedListener(cihazSecimDinleyici);
            }
            ana.removeCallbacks(yokla);
        }
        super.onPause();
    }

    // Yarıda kalan izin isteğinde (izin penceresi açıkken ana ekrana çıkıp uygulamayı simgesinden yeniden açmak gibi)
    // Android boş sonuç bildirir. Capacitor boş sonucu "izin verildi" sayıyor; "Fotoğraf çek"te kamera izinsiz açılmaya
    // kalkınca uygulama çöküyordu. Boş sonuç yerine izinlerin gerçek durumu iletilir. Kamera izni verilmezse sayfaya
    // haber gider: "Fotoğraf çek" o zaman hiçbir şey söylemeden kapanıyor.
    @Override
    public void onRequestPermissionsResult(int istek, @NonNull String[] izinler, @NonNull int[] sonuclar) {
        if (izinler.length == 0) {
            izinler = new String[] { Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO };
            sonuclar = new int[] { checkSelfPermission(izinler[0]), checkSelfPermission(izinler[1]) };
        } else if (getBridge() != null) {
            for (int i = 0; i < izinler.length; i++) {
                boolean verildi = sonuclar[i] == PackageManager.PERMISSION_GRANTED;
                if (Manifest.permission.CAMERA.equals(izinler[i]) && !verildi) getBridge().triggerWindowJSEvent("kameraIzniYok");
            }
        }
        super.onRequestPermissionsResult(istek, izinler, sonuclar);
    }

    private void hoparloreYonlendir() {
        if (ses == null) return;
        try {
            if (ses.getMode() != AudioManager.MODE_IN_COMMUNICATION) return;
            boolean kulaklik = kulaklikVar();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                AudioDeviceInfo simdiki = ses.getCommunicationDevice();
                boolean hoparlorde = simdiki != null && simdiki.getType() == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER;
                if (kulaklik) {
                    // Kulaklık takılınca seçimi sisteme bırak (önceden hoparlöre çevirdiysek geri al).
                    if (hoparlorde) ses.clearCommunicationDevice();
                    return;
                }
                if (hoparlorde || !izinVar()) return;
                for (AudioDeviceInfo c : ses.getAvailableCommunicationDevices()) {
                    if (c.getType() == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) {
                        ses.setCommunicationDevice(c);
                        return;
                    }
                }
            } else {
                if (!kulaklik && !ses.isSpeakerphoneOn() && izinVar()) ses.setSpeakerphoneOn(true);
                else if (kulaklik && ses.isSpeakerphoneOn()) ses.setSpeakerphoneOn(false);
            }
        } catch (RuntimeException e) {
            // Ses yönlendirmesi dersin kendisini asla durdurmasın.
        }
    }

    /** WebView seçimi geri alırsa sonsuz döngü olmasın: 10 saniyede en çok 6 kez çevrilir. */
    private boolean izinVar() {
        long simdi = SystemClock.elapsedRealtime();
        if (simdi - zorlamaT > 10_000) {
            zorlamaT = simdi;
            zorlama = 0;
        }
        return ++zorlama <= 6;
    }

    private boolean kulaklikVar() {
        for (AudioDeviceInfo c : ses.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
            switch (c.getType()) {
                case AudioDeviceInfo.TYPE_WIRED_HEADSET:
                case AudioDeviceInfo.TYPE_WIRED_HEADPHONES:
                case AudioDeviceInfo.TYPE_BLUETOOTH_SCO:
                case AudioDeviceInfo.TYPE_BLUETOOTH_A2DP:
                case AudioDeviceInfo.TYPE_USB_HEADSET:
                case AudioDeviceInfo.TYPE_HEARING_AID:
                case AudioDeviceInfo.TYPE_BLE_HEADSET:
                case AudioDeviceInfo.TYPE_BLE_SPEAKER:
                    return true;
                default:
                    break;
            }
        }
        return false;
    }
}
