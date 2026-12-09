package gr.campusmap.app;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.speech.tts.TextToSpeech;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.Locale;

/**
 * Campus Map: η σελίδα του χρήστη μέσα σε εφαρμογή Android.
 * Το περιεχόμενο φορτώνει από το GitHub Pages, άρα κάθε αλλαγή στα σημεία
 * φαίνεται αμέσως χωρίς νέα εγκατάσταση. Η γέφυρα "CampusApp" δίνει στη σελίδα
 * φωνή (Android TextToSpeech), οθόνη πάντα ανοιχτή, κοινοποίηση και αποθήκευση εικόνων.
 */
public class MainActivity extends Activity {
    static final String HOST = "andraschris.github.io";
    static final String BASE = "https://" + HOST + "/campus-map/";
    static final int REQ_LOCATION = 1;

    private WebView web;
    private View fullView;                                   // βίντεο σε πλήρη οθόνη
    private WebChromeClient.CustomViewCallback fullCallback;
    private GeolocationPermissions.Callback geoCallback;
    private String geoOrigin;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private boolean showingError = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        web.setBackgroundColor(Color.WHITE);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setGeolocationEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportMultipleWindows(false);
        s.setUserAgentString(s.getUserAgentString() + " CampusMapApp/" + BuildConfigVersion());

        web.addJavascriptInterface(new Bridge(), "CampusApp");

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                if (hasLocation()) { callback.invoke(origin, true, false); return; }
                geoOrigin = origin; geoCallback = callback;
                requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, REQ_LOCATION);
            }
            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                if (fullView != null) { callback.onCustomViewHidden(); return; }
                fullView = view; fullCallback = callback;
                view.setBackgroundColor(Color.BLACK);
                setContentView(view);
                getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
            }
            @Override
            public void onHideCustomView() { exitFullscreen(); }
        });

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (isOwnPage(u)) return false;           // σελίδες του χάρτη: μέσα στην εφαρμογή
                openExternal(u);                          // Google Maps, Waze, geo:, κ.λπ.
                return true;
            }
            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) showOffline();
            }
        });

        tts = new TextToSpeech(this, status -> ttsReady = (status == TextToSpeech.SUCCESS));

        String start = BASE;
        Uri data = getIntent() != null ? getIntent().getData() : null;
        if (data != null && isOwnPage(data)) start = data.toString();
        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl(start);
    }

    private static String BuildConfigVersion() { return "1"; }

    private boolean isOwnPage(Uri u) {
        return u != null && "https".equals(u.getScheme()) && HOST.equals(u.getHost())
                && u.getPath() != null && u.getPath().startsWith("/campus-map")
                && !u.getPath().toLowerCase(Locale.ROOT).endsWith(".pdf");   // τα PDF ανοίγουν στον προβολέα PDF του κινητού
    }

    private void openExternal(Uri u) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, u);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (ActivityNotFoundException e) {
            if ("geo".equals(u.getScheme())) {
                // χωρίς εφαρμογή χαρτών: άνοιγμα στο Google Maps στον browser
                String ll = u.getSchemeSpecificPart().split("\\?")[0];
                openExternal(Uri.parse("https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=" + ll));
            } else {
                Toast.makeText(this, "Δεν βρέθηκε εφαρμογή για αυτόν τον σύνδεσμο", Toast.LENGTH_SHORT).show();
            }
        }
    }

    private void showOffline() {
        if (showingError) return;
        showingError = true;
        String html = "<html><head><meta name=viewport content='width=device-width,initial-scale=1'></head>"
                + "<body style='font-family:sans-serif;text-align:center;padding:40px 20px;color:#14202b'>"
                + "<h2 style='color:#0f3d5e'>Δεν υπάρχει σύνδεση</h2><p>Ο χάρτης χρειάζεται internet.<br>No internet connection.</p>"
                + "<button style='font-size:18px;padding:14px 24px;border:0;border-radius:12px;background:#f08a24;color:#fff' "
                + "onclick=\"location.href='" + BASE + "'\">Δοκιμάστε ξανά / Retry</button></body></html>";
        web.loadDataWithBaseURL(BASE, html, "text/html", "utf-8", null);
        web.postDelayed(() -> showingError = false, 1500);
    }

    private boolean hasLocation() {
        return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_LOCATION && geoCallback != null) {
            geoCallback.invoke(geoOrigin, hasLocation(), false);
            geoCallback = null;
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        Uri data = intent.getData();
        if (data != null && isOwnPage(data)) web.loadUrl(data.toString());
    }

    private void exitFullscreen() {
        if (fullView == null) return;
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
        setContentView(web);
        if (fullCallback != null) fullCallback.onCustomViewHidden();
        fullView = null; fullCallback = null;
    }

    @Override
    public void onBackPressed() {
        if (fullView != null) { exitFullscreen(); return; }
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @Override
    protected void onPause() { super.onPause(); web.onPause(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); }

    @Override
    protected void onDestroy() {
        if (tts != null) { tts.stop(); tts.shutdown(); }
        web.destroy();
        super.onDestroy();
    }

    /** Λειτουργίες του κινητού που καλεί η σελίδα ως window.CampusApp.* */
    class Bridge {
        @JavascriptInterface public boolean isApp() { return true; }

        @JavascriptInterface public boolean canSpeak() { return ttsReady; }

        @JavascriptInterface public void speak(String text, String lang, boolean urgent) {
            if (!ttsReady || text == null) return;
            Locale loc = Locale.forLanguageTag(lang == null ? "el-GR" : lang);
            int r = tts.setLanguage(loc);
            if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) tts.setLanguage(Locale.getDefault());
            tts.speak(text, urgent ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD, null, "cm" + System.nanoTime());
        }

        @JavascriptInterface public void stopSpeaking() { if (tts != null) tts.stop(); }

        @JavascriptInterface public void keepScreenOn(boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface public void share(String title, String url) {
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("text/plain");
            i.putExtra(Intent.EXTRA_SUBJECT, title);
            i.putExtra(Intent.EXTRA_TEXT, title + "\n" + url);
            startActivity(Intent.createChooser(i, title));
        }

        /** Αποθήκευση εικόνας PNG (π.χ. QR code) στις Εικόνες του κινητού. */
        @JavascriptInterface public void saveImage(String base64, String name) {
            try {
                byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                String file = (name == null || name.isEmpty()) ? "campus-map.png" : name;
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Images.Media.DISPLAY_NAME, file);
                    v.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                    v.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/CampusMap");
                    Uri uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                    try (OutputStream os = getContentResolver().openOutputStream(uri)) { os.write(bytes); }
                    toast("Αποθηκεύτηκε στις Εικόνες / CampusMap");
                } else {
                    File dir = getExternalFilesDir(Environment.DIRECTORY_PICTURES);
                    File f = new File(dir, file);
                    try (FileOutputStream os = new FileOutputStream(f)) { os.write(bytes); }
                    toast("Αποθηκεύτηκε: " + f.getAbsolutePath());
                }
            } catch (Exception e) {
                toast("Η αποθήκευση απέτυχε");
            }
        }

        private void toast(String msg) { runOnUiThread(() -> Toast.makeText(MainActivity.this, msg, Toast.LENGTH_LONG).show()); }
    }
}
