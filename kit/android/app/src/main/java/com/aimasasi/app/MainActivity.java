package com.aimasasi.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Insets;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.widget.FrameLayout;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.speech.RecognizerIntent;
import android.speech.RecognitionListener;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.media.AudioManager;
import android.os.Handler;
import android.os.Looper;
import java.util.Locale;
import java.util.ArrayList;
import android.util.Base64;
import android.view.WindowManager;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.InputStreamReader;
import java.util.concurrent.ConcurrentHashMap;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Iterator;
import org.json.JSONObject;

public class MainActivity extends Activity {
    static final String HOST = "app.aimasasi.local";
    WebView web;
    ValueCallback<Uri[]> fileCb;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        final boolean night = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(night ? 0xFF161614 : 0xFFF6F5F1);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 30) {
            // Android 15+ draws apps edge-to-edge: keep content clear of status bar, nav bar and keyboard
            root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
                public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                    Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                    v.setPadding(i.left, i.top, i.right, i.bottom);
                    return WindowInsets.CONSUMED;
                }
            });
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                int m = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                c.setSystemBarsAppearance(night ? 0 : m, m);
            }
        }
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                String p = u.getPath();
                if (p == null || p.equals("/") || p.contains("..")) p = "/index.html";
                try {
                    return new WebResourceResponse(mime(p), "utf-8", getAssets().open("www" + p));
                } catch (Exception e) {
                    return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
                }
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
                return true;
            }
        });
        web.setDownloadListener(new DownloadListener() {
            public void onDownloadStart(String url, String ua, String cd, String mime, long len) {
                try { Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url)); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); startActivity(i); } catch (Exception e) { }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try { startActivityForResult(i, 7); } catch (Exception e) { fileCb = null; return false; }
                return true;
            }
        });
        web.loadUrl("https://" + HOST + "/index.html");
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED
                && !getPreferences(MODE_PRIVATE).getBoolean("askedNotif", false)) {
            getPreferences(MODE_PRIVATE).edit().putBoolean("askedNotif", true).apply();
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 5);
        }
    }

    static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".css")) return "text/css";
        return "application/octet-stream";
    }

    void voiceResult(String text) {
        final String js = text == null ? "window.__voice&&window.__voice(null)"
            : "window.__voice&&window.__voice('" + Base64.encodeToString(text.getBytes(java.nio.charset.StandardCharsets.UTF_8), Base64.NO_WRAP) + "')";
        web.evaluateJavascript(js, null);
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == 9) {
            String t = null;
            if (res == RESULT_OK && data != null) {
                ArrayList<String> r = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
                if (r != null && !r.isEmpty()) t = r.get(0);
            }
            voiceResult(t);
            return;
        }
        if (req != 7 || fileCb == null) return;
        Uri[] out = null;
        if (res == RESULT_OK && data != null) {
            ClipData c = data.getClipData();
            if (c != null && c.getItemCount() > 0) {
                out = new Uri[c.getItemCount()];
                for (int i = 0; i < out.length; i++) out[i] = c.getItemAt(i).getUri();
            } else if (data.getData() != null) {
                out = new Uri[]{data.getData()};
            }
        }
        fileCb.onReceiveValue(out);
        fileCb = null;
    }

    @Override
    protected void onDestroy() {
        try { stopService(new Intent(this, RunService.class)); } catch (Exception e) { }
        try { if (sr != null) sr.destroy(); } catch (Exception e) { }
        try { if (tts != null) tts.shutdown(); } catch (Exception e) { }
        setMute(false);
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        moveTaskToBack(true);
    }

    SpeechRecognizer sr;
    String pendingLang = "tr-TR";
    long lastRms = 0;
    TextToSpeech tts;
    boolean ttsReady = false;
    String ttsLang = "";
    final ArrayList<Runnable> ttsQueue = new ArrayList<Runnable>();
    int uttN = 0;

    static String b64(String s) {
        try { return Base64.encodeToString(s.getBytes("UTF-8"), Base64.NO_WRAP); } catch (Exception e) { return ""; }
    }
    void js(final String code) {
        runOnUiThread(new Runnable() { public void run() { web.evaluateJavascript(code, null); } });
    }
    void srEv(String type, String data) { js("window.__sr&&window.__sr('" + type + "','" + b64(data) + "')"); }
    void ttsEv(String type, String data) { js("window.__tts&&window.__tts('" + type + "','" + b64(data) + "')"); }

    // v3.0 mikrofon düzeltmesi: Android 13+ bölümlü oturum (konuşma arası susmalarda kapanmaz),
    // cihaz içi tanıma (varsa), eski Android'de doğru sessizlik ayarları, dinlerken bip seslerini kısma.
    boolean segActive = false;
    boolean muted = false;
    final Handler h = new Handler(Looper.getMainLooper());
    final Runnable unmuteR = new Runnable() { public void run() { setMute(false); } };

    void setMute(boolean on) {
        try {
            AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
            if (on == muted || am == null) return;
            int d = on ? AudioManager.ADJUST_MUTE : AudioManager.ADJUST_UNMUTE;
            am.adjustStreamVolume(AudioManager.STREAM_SYSTEM, d, 0);
            am.adjustStreamVolume(AudioManager.STREAM_NOTIFICATION, d, 0);
            muted = on;
        } catch (Exception e) { }
    }
    void srDone() { segActive = false; h.removeCallbacks(unmuteR); h.postDelayed(unmuteR, 2500); }

    boolean useOnDevice() {
        if (Build.VERSION.SDK_INT < 33) return false;
        if (getPreferences(MODE_PRIVATE).getBoolean("onDevBad", false)) return false;
        try { return SpeechRecognizer.isOnDeviceRecognitionAvailable(this); } catch (Exception e) { return false; }
    }

    void makeSr(boolean onDevice) {
        try { if (sr != null) sr.destroy(); } catch (Exception e) { }
        sr = onDevice ? SpeechRecognizer.createOnDeviceSpeechRecognizer(this) : SpeechRecognizer.createSpeechRecognizer(this);
        final boolean od = onDevice;
        sr.setRecognitionListener(new RecognitionListener() {
            public void onReadyForSpeech(Bundle b) { srEv("ready", ""); if (od) getPreferences(MODE_PRIVATE).edit().putBoolean("onDevOk", true).apply(); }
            public void onBeginningOfSpeech() { srEv("begin", ""); }
            public void onRmsChanged(float v) {
                long n = System.currentTimeMillis();
                if (n - lastRms > 70) { lastRms = n; js("window.__srRms&&window.__srRms(" + v + ")"); }
            }
            public void onBufferReceived(byte[] b) { }
            public void onEndOfSpeech() { if (!segActive) srEv("end", ""); }
            public void onError(int e) {
                // Cihaz içi tanıma bu dili / cihazı desteklemiyorsa bir kez buluta geç ve hatırla
                if (od && !getPreferences(MODE_PRIVATE).getBoolean("onDevOk", false) && (e == 12 || e == 13 || e == 5 || e == 10)) {
                    getPreferences(MODE_PRIVATE).edit().putBoolean("onDevBad", true).apply();
                    segActive = false; makeSr(false); startSr(pendingLang); return;
                }
                srDone(); srEv("error", String.valueOf(e));
            }
            public void onResults(Bundle b) {
                ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                srDone(); srEv("final", r != null && !r.isEmpty() ? r.get(0) : "");
            }
            public void onPartialResults(Bundle b) {
                ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                if (r != null && !r.isEmpty() && r.get(0).length() > 0) srEv("partial", r.get(0));
            }
            // Android 13+: bölümlü oturumda her cümle ayrı gelir; uygulama bunları birleştirir
            public void onSegmentResults(Bundle b) {
                ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                if (r != null && !r.isEmpty() && r.get(0).length() > 0) srEv("final", r.get(0));
            }
            public void onEndOfSegmentedSession() { srDone(); srEv("error", "6"); }
            public void onEvent(int t, Bundle b) { }
        });
    }

    void startSr(String lang) {
        try {
            if (segActive) return; // oturum sürüyor: tekrar başlatma (yanıp sönmenin sebebi buydu)
            if (!SpeechRecognizer.isRecognitionAvailable(this)) { srEv("error", "unavailable"); return; }
            boolean od = useOnDevice();
            if (sr == null) makeSr(od);
            Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang);
            i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
            i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
            if (Build.VERSION.SDK_INT >= 33) {
                // Oturum, 30 sn tam sessizlik olana kadar açık kalır
                i.putExtra(RecognizerIntent.EXTRA_SEGMENTED_SESSION, RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS);
                i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 30000L);
                segActive = true;
            } else {
                // Not: anahtarlar "android.speech.extras..." — eski sürümdeki yanlış yazım düzeltildi
                i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2500L);
                i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 2000L);
                i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 3000L);
            }
            h.removeCallbacks(unmuteR); setMute(true);
            try { sr.cancel(); } catch (Exception e) { }
            sr.startListening(i);
        } catch (Exception e) {
            segActive = false; srDone();
            srEv("error", "unavailable");
        }
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        if (req == 11) {
            if (res.length > 0 && res[0] == android.content.pm.PackageManager.PERMISSION_GRANTED) startSr(pendingLang);
            else srEv("error", "perm");
        }
    }

    void withTts(final String lang, final Runnable r) {
        if (tts == null) {
            ttsReady = false;
            tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
                public void onInit(int status) {
                    ttsReady = status == TextToSpeech.SUCCESS;
                    if (!ttsReady) { ttsEv("nolang", ""); ttsQueue.clear(); return; }
                    tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                        public void onStart(String id) { if (!id.startsWith("END_")) ttsEv("start", ""); }
                        public void onDone(String id) { if (id.startsWith("END_")) ttsEv("done", id.substring(4)); }
                        public void onError(String id) { if (id.startsWith("END_")) ttsEv("done", id.substring(4)); }
                    });
                    tts.setSpeechRate(1.05f);
                    for (Runnable q : ttsQueue) q.run();
                    ttsQueue.clear();
                }
            });
        }
        Runnable job = new Runnable() { public void run() {
            if (!lang.equals(ttsLang)) {
                ttsLang = lang;
                int rr = tts.setLanguage(Locale.forLanguageTag(lang));
                if (rr == TextToSpeech.LANG_MISSING_DATA || rr == TextToSpeech.LANG_NOT_SUPPORTED) ttsEv("nolang", lang);
            }
            r.run();
        }};
        if (ttsReady) job.run(); else ttsQueue.add(job);
    }

    final ConcurrentHashMap<String, HttpURLConnection> live = new ConcurrentHashMap<String, HttpURLConnection>();

    void post(String id, String type, String data) {
        String b;
        try { b = Base64.encodeToString(data.getBytes("UTF-8"), Base64.NO_WRAP); } catch (Exception e) { b = ""; }
        final String js = "window.__sc&&window.__sc['" + id + "']&&window.__sc['" + id + "']('" + type + "','" + b + "')";
        runOnUiThread(new Runnable() { public void run() { web.evaluateJavascript(js, null); } });
    }

    static byte[] readAll(InputStream in) throws Exception {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        if (in == null) return b.toByteArray();
        byte[] buf = new byte[16384];
        int n;
        while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
        in.close();
        return b.toByteArray();
    }

    class Bridge {
        @JavascriptInterface
        public void http(final String id, final String url, final String method, final String headers, final String body) {
            new Thread(new Runnable() {
                public void run() {
                    int code = -1;
                    byte[] out;
                    try {
                        if (!url.startsWith("https://")) throw new Exception("yalnizca https");
                        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                        c.setRequestMethod(method);
                        c.setConnectTimeout(30000);
                        c.setReadTimeout(900000);
                        JSONObject h = new JSONObject(headers == null || headers.length() == 0 ? "{}" : headers);
                        Iterator<String> it = h.keys();
                        while (it.hasNext()) { String k = it.next(); c.setRequestProperty(k, h.getString(k)); }
                        if (!"GET".equals(method) && body != null && body.length() > 0) {
                            c.setDoOutput(true);
                            OutputStream o = c.getOutputStream();
                            o.write(body.getBytes("UTF-8"));
                            o.close();
                        }
                        code = c.getResponseCode();
                        out = readAll(code >= 400 ? c.getErrorStream() : c.getInputStream());
                    } catch (Exception e) {
                        code = -1;
                        out = String.valueOf(e.getMessage() == null ? e.toString() : e.getMessage()).getBytes();
                    }
                    final String safeId = id.replaceAll("[^A-Za-z0-9]", "");
                    final String js = "window.__cb&&window.__cb['" + safeId + "']&&window.__cb['" + safeId + "'](" + code + ",'" + Base64.encodeToString(out, Base64.NO_WRAP) + "')";
                    runOnUiThread(new Runnable() { public void run() { web.evaluateJavascript(js, null); } });
                }
            }).start();
        }

        // Kalıcı veri deposu: uygulamanın kendi dosya alanı (güncellemelerde silinmez)
        @JavascriptInterface
        public String kvGet(String k) {
            try {
                File f = new File(getFilesDir(), "kv_" + k.replaceAll("[^A-Za-z0-9_]", "_") + ".json");
                if (!f.exists()) return "";
                return new String(readAll(new FileInputStream(f)), "UTF-8");
            } catch (Exception e) { return ""; }
        }

        @JavascriptInterface
        public void kvSet(String k, String v) {
            synchronized (MainActivity.this) {
                try {
                    String n = "kv_" + k.replaceAll("[^A-Za-z0-9_]", "_");
                    File tmp = new File(getFilesDir(), n + ".tmp");
                    FileOutputStream o = new FileOutputStream(tmp);
                    o.write(v.getBytes("UTF-8"));
                    o.getFD().sync();
                    o.close();
                    File f = new File(getFilesDir(), n + ".json");
                    if (!tmp.renameTo(f)) { f.delete(); tmp.renameTo(f); }
                } catch (Exception e) { }
            }
        }

        @JavascriptInterface
        public String srStart(final String lang) {
            pendingLang = lang;
            if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission("android.permission.RECORD_AUDIO") != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                runOnUiThread(new Runnable() { public void run() { requestPermissions(new String[]{"android.permission.RECORD_AUDIO"}, 11); } });
                return "perm";
            }
            runOnUiThread(new Runnable() { public void run() { startSr(lang); } });
            return "ok";
        }

        @JavascriptInterface
        public void srStop() {
            runOnUiThread(new Runnable() { public void run() { try { if (sr != null) sr.stopListening(); } catch (Exception e) { } srDone(); } });
        }

        @JavascriptInterface
        public void srCancel() {
            runOnUiThread(new Runnable() { public void run() { try { if (sr != null) sr.cancel(); } catch (Exception e) { } srDone(); } });
        }

        @JavascriptInterface
        public void ttsSpeak(final String text, final String lang) {
            runOnUiThread(new Runnable() { public void run() {
                withTts(lang, new Runnable() { public void run() {
                    try { tts.speak(text, TextToSpeech.QUEUE_ADD, null, "u" + (uttN++)); } catch (Exception e) { }
                }});
            }});
        }

        @JavascriptInterface
        public void ttsEnd(final String token) {
            runOnUiThread(new Runnable() { public void run() {
                withTts(ttsLang.length() > 0 ? ttsLang : "tr-TR", new Runnable() { public void run() {
                    try { tts.playSilentUtterance(60, TextToSpeech.QUEUE_ADD, "END_" + token); } catch (Exception e) { ttsEv("done", token); }
                }});
            }});
        }

        @JavascriptInterface
        public void ttsStop() {
            runOnUiThread(new Runnable() { public void run() { try { if (tts != null) tts.stop(); } catch (Exception e) { } } });
        }

        @JavascriptInterface
        public void openUrl(final String u) {
            runOnUiThread(new Runnable() { public void run() {
                try {
                    Uri x = Uri.parse(u);
                    String sc = x.getScheme() == null ? "" : x.getScheme().toLowerCase();
                    if (!sc.equals("http") && !sc.equals("https") && !sc.equals("mailto") && !sc.equals("tel")) return;
                    Intent i = new Intent(Intent.ACTION_VIEW, x);
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(i);
                } catch (Exception e) { }
            }});
        }

        @JavascriptInterface
        public void busy(final boolean on) {
            runOnUiThread(new Runnable() { public void run() {
                try {
                    Intent i = new Intent(MainActivity.this, RunService.class);
                    if (on) {
                        if (Build.VERSION.SDK_INT >= 26) startForegroundService(i); else startService(i);
                    } else {
                        stopService(i);
                    }
                } catch (Exception e) { }
            }});
        }

        @JavascriptInterface
        public void httpStream(final String id, final String url, final String method, final String headers, final String body) {
            final String sid = id.replaceAll("[^A-Za-z0-9]", "");
            new Thread(new Runnable() {
                public void run() {
                    HttpURLConnection c = null;
                    try {
                        if (!url.startsWith("https://")) throw new Exception("yalnizca https");
                        c = (HttpURLConnection) new URL(url).openConnection();
                        live.put(sid, c);
                        c.setRequestMethod(method);
                        c.setConnectTimeout(30000);
                        c.setReadTimeout(300000);
                        c.setRequestProperty("Accept", "text/event-stream");
                        JSONObject h = new JSONObject(headers == null || headers.length() == 0 ? "{}" : headers);
                        Iterator<String> it = h.keys();
                        while (it.hasNext()) { String k = it.next(); c.setRequestProperty(k, h.getString(k)); }
                        if (!"GET".equals(method) && body != null && body.length() > 0) {
                            c.setDoOutput(true);
                            OutputStream o = c.getOutputStream();
                            o.write(body.getBytes("UTF-8"));
                            o.close();
                        }
                        int code = c.getResponseCode();
                        if (code >= 400) {
                            post(sid, "e", code + "\n" + new String(readAll(c.getErrorStream()), "UTF-8"));
                            return;
                        }
                        BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"));
                        StringBuilder sb = new StringBuilder();
                        long last = 0;
                        String line;
                        while ((line = r.readLine()) != null) {
                            sb.append(line).append('\n');
                            long now = System.currentTimeMillis();
                            if (now - last > 60) { post(sid, "d", sb.toString()); sb.setLength(0); last = now; }
                        }
                        if (sb.length() > 0) post(sid, "d", sb.toString());
                        post(sid, "end", "");
                    } catch (Exception e) {
                        if (live.containsKey(sid)) post(sid, "x", String.valueOf(e.getMessage() == null ? e.toString() : e.getMessage()));
                    } finally {
                        live.remove(sid);
                        if (c != null) try { c.disconnect(); } catch (Exception e) { }
                    }
                }
            }).start();
        }

        @JavascriptInterface
        public void cancel(String id) {
            final HttpURLConnection c = live.remove(id.replaceAll("[^A-Za-z0-9]", ""));
            if (c != null) new Thread(new Runnable() { public void run() { try { c.disconnect(); } catch (Exception e) { } } }).start();
        }

        @JavascriptInterface
        public String listen(final String lang) {
            runOnUiThread(new Runnable() { public void run() {
                try {
                    Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                    i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                    i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
                    i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang);
                    i.putExtra(RecognizerIntent.EXTRA_PROMPT, "Konuşun…");
                    i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
                    startActivityForResult(i, 9);
                } catch (Exception e) {
                    web.evaluateJavascript("window.__voice&&window.__voice(null);window.__voiceMissing&&window.__voiceMissing()", null);
                }
            }});
            return "ok";
        }

        @JavascriptInterface
        public String saveFile(String name, String b64, String mimeType) {
            try {
                byte[] d = Base64.decode(b64, Base64.DEFAULT);
                name = name.replaceAll("[\\\\/:*?\"<>|]", "_");
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                    v.put(MediaStore.MediaColumns.MIME_TYPE, mimeType);
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, "Download/AI Masasi");
                    Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    OutputStream o = getContentResolver().openOutputStream(u);
                    o.write(d);
                    o.close();
                    return "İndirilenler/AI Masasi/" + name;
                }
                File dir = getExternalFilesDir(null);
                File f = new File(dir, name);
                FileOutputStream o = new FileOutputStream(f);
                o.write(d);
                o.close();
                return f.getAbsolutePath();
            } catch (Exception e) {
                return "HATA: " + e.getMessage();
            }
        }

        @JavascriptInterface
        public void share(String text) {
            try {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_TEXT, text.length() > 90000 ? text.substring(0, 90000) : text);
                startActivity(Intent.createChooser(i, "Paylaş"));
            } catch (Exception e) { }
        }
    }
}
