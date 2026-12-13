package com.routineking.designer;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.Message;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintDocumentInfo;
import android.print.PrintManager;
import android.text.InputType;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * Routine King - dizajneri plana treninga i ishrane na telefonu.
 *
 * Dizajneri (DIETS, WORKOUTS) su isti HTML/JS kao na racunaru, spakovani
 * u assets/www. Sluze se sa stalne https adrese (appassets.androidplatform.net),
 * pa localStorage (planovi, klijenti, sabloni, biblioteke) ostaje sacuvan
 * izmedju pokretanja i izmedju novih verzija aplikacije.
 */
public class MainActivity extends Activity {

    static final String HOST = "appassets.androidplatform.net";
    static final String BASE = "https://" + HOST + "/";

    static final int REQ_FILE = 11;
    static final int REQ_SAVE = 12;

    static final int NAVY = 0xFF13213B;
    static final int GOLD = 0xFFDEAE45;
    static final int CREAM = 0xFFF6F1E7;

    private FrameLayout root;
    private WebView web;
    private View popupLayer;
    private WebView popup;
    private ValueCallback<Uri[]> fileCallback;
    private String pendingSaveText;

    // ------------------------------------------------------------------ setup

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        root = new FrameLayout(this);
        root.setFitsSystemWindows(true);
        root.setBackgroundColor(NAVY);

        web = new WebView(this);
        podesi(web);
        web.addJavascriptInterface(new Most(), "RKAndroid");
        web.setWebViewClient(new GlavniKlijent());
        web.setWebChromeClient(new Chrome(true));
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));

        setContentView(root);

        if (savedInstanceState == null || web.restoreState(savedInstanceState) == null) {
            web.loadUrl(BASE + "index.html");
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();
    }

    private void podesi(WebView w) {
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setSupportMultipleWindows(true);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(false);
        s.setSupportZoom(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(w, true);
    }

    // ------------------------------------------------------- serviranje assets

    private static final Map<String, String> MIME = new HashMap<>();
    static {
        MIME.put("html", "text/html");
        MIME.put("js", "text/javascript");
        MIME.put("css", "text/css");
        MIME.put("json", "application/json");
        MIME.put("svg", "image/svg+xml");
        MIME.put("png", "image/png");
        MIME.put("jpg", "image/jpeg");
        MIME.put("ico", "image/x-icon");
        MIME.put("woff2", "font/woff2");
    }

    private WebResourceResponse posluzi(Uri u) {
        String path = u.getPath();
        if (path == null || path.isEmpty() || path.equals("/")) path = "/index.html";
        if (path.endsWith("/")) path += "index.html";
        if (path.contains("..")) return nemaFajla();

        String ext = path.substring(path.lastIndexOf('.') + 1).toLowerCase();
        String mime = MIME.containsKey(ext) ? MIME.get(ext) : "application/octet-stream";

        try {
            InputStream in = getAssets().open("www" + path);
            if ("text/html".equals(mime)) {
                String html = new String(procitaj(in), StandardCharsets.UTF_8);
                in = new ByteArrayInputStream(ubaci(html).getBytes(StandardCharsets.UTF_8));
            }
            WebResourceResponse r = new WebResourceResponse(mime, "utf-8", in);
            Map<String, String> h = new HashMap<>();
            h.put("Cache-Control", "no-cache");
            h.put("Access-Control-Allow-Origin", "*");
            r.setResponseHeaders(h);
            return r;
        } catch (IOException e) {
            return nemaFajla();
        }
    }

    private WebResourceResponse nemaFajla() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
    }

    /** Ubacuje Android most na pocetak <head> i mobilni CSS na kraj <head>. */
    private static String ubaci(String html) {
        html = html.replaceFirst("(?i)<head>",
                "<head>\n<script src=\"/rkandroid/bridge.js\"></script>");
        html = html.replaceFirst("(?i)</head>",
                "<link rel=\"stylesheet\" href=\"/rkandroid/mobile.css\">\n</head>");
        return html;
    }

    private static byte[] procitaj(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] b = new byte[16384];
        int n;
        while ((n = in.read(b)) > 0) out.write(b, 0, n);
        in.close();
        return out.toByteArray();
    }

    // ----------------------------------------------------------- WebView klijenti

    private class GlavniKlijent extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (HOST.equals(u.getHost())) return posluzi(u);
            return null;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (HOST.equals(u.getHost())) return false;
            otvoriSpolja(u);
            return true;
        }
    }

    /** Prozor za Google skriptu (Tabela za klijenta). */
    private class PopupKlijent extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (ostajeUProzoru(u)) return false;
            otvoriSpolja(u);
            if (v.getUrl() == null || "about:blank".equals(v.getUrl())) zatvoriPopup();
            return true;
        }
    }

    private static boolean ostajeUProzoru(Uri u) {
        String h = u.getHost() == null ? "" : u.getHost();
        return h.equals("script.google.com") || h.endsWith("script.googleusercontent.com")
                || h.equals("accounts.google.com") || "about".equals(u.getScheme());
    }

    private class Chrome extends WebChromeClient {
        final boolean glavni;
        Chrome(boolean glavni) { this.glavni = glavni; }

        @Override
        public boolean onCreateWindow(WebView v, boolean isDialog, boolean isUserGesture, Message msg) {
            WebView novi = new WebView(MainActivity.this);
            podesi(novi);
            if (glavni) {
                // forma target=_blank ka Google skripti ili window.open: prikazi u prozoru
                novi.setWebViewClient(new PopupKlijent());
                novi.setWebChromeClient(new Chrome(false));
                prikaziPopup(novi);
            } else {
                // link iz rezultata skripte (Otvori tabelu) - otvori u Sheets / pregledacu
                novi.setWebViewClient(new WebViewClient() {
                    @Override
                    public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest req) {
                        otvoriSpolja(req.getUrl());
                        w.destroy();
                        return true;
                    }
                });
            }
            WebView.WebViewTransport t = (WebView.WebViewTransport) msg.obj;
            t.setWebView(novi);
            msg.sendToTarget();
            return true;
        }

        @Override
        public void onCloseWindow(WebView w) {
            if (w == popup) zatvoriPopup();
        }

        @Override
        public boolean onJsAlert(WebView v, String url, String message, final JsResult result) {
            new AlertDialog.Builder(MainActivity.this)
                    .setMessage(message)
                    .setPositiveButton("OK", (d, i) -> result.confirm())
                    .setOnCancelListener(d -> result.confirm())
                    .show();
            return true;
        }

        @Override
        public boolean onJsConfirm(WebView v, String url, String message, final JsResult result) {
            new AlertDialog.Builder(MainActivity.this)
                    .setMessage(message)
                    .setPositiveButton("Da", (d, i) -> result.confirm())
                    .setNegativeButton("Ne", (d, i) -> result.cancel())
                    .setOnCancelListener(d -> result.cancel())
                    .show();
            return true;
        }

        @Override
        public boolean onJsPrompt(WebView v, String url, String message, String def, final JsPromptResult result) {
            final EditText e = new EditText(MainActivity.this);
            e.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
            e.setText(def == null ? "" : def);
            e.setSelectAllOnFocus(true);
            FrameLayout box = new FrameLayout(MainActivity.this);
            int p = dp(20);
            box.setPadding(p, dp(8), p, 0);
            box.addView(e);
            new AlertDialog.Builder(MainActivity.this)
                    .setMessage(message)
                    .setView(box)
                    .setPositiveButton("OK", (d, i) -> result.confirm(e.getText().toString()))
                    .setNegativeButton("Otkaži", (d, i) -> result.cancel())
                    .setOnCancelListener(d -> result.cancel())
                    .show();
            return true;
        }

        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
            if (fileCallback != null) fileCallback.onReceiveValue(null);
            fileCallback = cb;
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("*/*");
            try {
                startActivityForResult(i, REQ_FILE);
            } catch (ActivityNotFoundException ex) {
                fileCallback = null;
                return false;
            }
            return true;
        }
    }

    // ---------------------------------------------------------------- popup

    private void prikaziPopup(WebView w) {
        zatvoriPopup();
        popup = w;

        LinearLayout sloj = new LinearLayout(this);
        sloj.setOrientation(LinearLayout.VERTICAL);
        sloj.setBackgroundColor(Color.WHITE);

        LinearLayout traka = new LinearLayout(this);
        traka.setBackgroundColor(NAVY);
        traka.setGravity(Gravity.CENTER_VERTICAL);
        traka.setPadding(dp(14), dp(6), dp(6), dp(6));

        TextView naslov = new TextView(this);
        naslov.setText("Google tabela");
        naslov.setTextColor(CREAM);
        naslov.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        traka.addView(naslov, new LinearLayout.LayoutParams(0, -2, 1f));

        TextView zatvori = new TextView(this);
        zatvori.setText("Zatvori ✕");
        zatvori.setTextColor(GOLD);
        zatvori.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        zatvori.setPadding(dp(12), dp(10), dp(12), dp(10));
        zatvori.setOnClickListener(x -> zatvoriPopup());
        traka.addView(zatvori);

        sloj.addView(traka, new LinearLayout.LayoutParams(-1, -2));
        sloj.addView(w, new LinearLayout.LayoutParams(-1, 0, 1f));

        popupLayer = sloj;
        root.addView(sloj, new FrameLayout.LayoutParams(-1, -1));
    }

    private void zatvoriPopup() {
        if (popupLayer != null) {
            root.removeView(popupLayer);
            popupLayer = null;
        }
        if (popup != null) {
            popup.stopLoading();
            popup.destroy();
            popup = null;
        }
    }

    // --------------------------------------------------------------- back

    @Override
    public void onBackPressed() {
        if (popupLayer != null) {
            if (popup != null && popup.canGoBack()) popup.goBack();
            else zatvoriPopup();
            return;
        }
        web.evaluateJavascript("window.__rkZatvoriModal ? window.__rkZatvoriModal() : false", r -> {
            if (r != null && !"false".equals(r) && !"null".equals(r)) return; // zatvoren prozor dizajnera
            if (web.canGoBack()) web.goBack();
            else finish();
        });
    }

    // ------------------------------------------------------------ spolja

    private void otvoriSpolja(Uri u) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, u);
            i.addCategory(Intent.CATEGORY_BROWSABLE);
            startActivity(i);
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "Nema aplikacije za: " + u, Toast.LENGTH_LONG).show();
        }
    }

    // ------------------------------------------------------ JS most (RKAndroid)

    private class Most {
        @JavascriptInterface
        public void print(final String naslov) {
            runOnUiThread(() -> stampaj(naslov));
        }

        @JavascriptInterface
        public void saveFile(final String ime, final String tekst, final String tip) {
            runOnUiThread(() -> sacuvajIliPodeli(ime, tekst, tip));
        }
    }

    /** PDF preko Android stampe. 'afterprint' tek kad se ceo posao zavrsi. */
    private void stampaj(String naslov) {
        final String ime = (naslov == null || naslov.trim().isEmpty()) ? "Routine King" : naslov.trim();
        final PrintDocumentAdapter unutra = web.createPrintDocumentAdapter(ime);
        PrintDocumentAdapter omot = new PrintDocumentAdapter() {
            @Override
            public void onStart() { unutra.onStart(); }

            @Override
            public void onLayout(PrintAttributes stari, PrintAttributes novi, CancellationSignal cs,
                                 LayoutResultCallback cb, Bundle extras) {
                unutra.onLayout(stari, novi, cs, cb, extras);
            }

            @Override
            public void onWrite(PageRange[] strane, ParcelFileDescriptor fd, CancellationSignal cs,
                                WriteResultCallback cb) {
                unutra.onWrite(strane, fd, cs, cb);
            }

            @Override
            public void onFinish() {
                unutra.onFinish();
                web.evaluateJavascript("window.dispatchEvent(new Event('afterprint'))", null);
            }
        };
        PrintAttributes attrs = new PrintAttributes.Builder()
                .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                .setColorMode(PrintAttributes.COLOR_MODE_COLOR)
                .build();
        PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
        pm.print(ime, omot, attrs);
    }

    private void sacuvajIliPodeli(final String ime, final String tekst, final String tip) {
        new AlertDialog.Builder(this)
                .setTitle(ime)
                .setItems(new CharSequence[]{"Sačuvaj kao fajl", "Podeli (poruka, mejl, bot...)", "Kopiraj tekst"},
                        (d, which) -> {
                            if (which == 0) {
                                pendingSaveText = tekst;
                                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                                i.addCategory(Intent.CATEGORY_OPENABLE);
                                i.setType(tip == null || tip.isEmpty() ? "application/json" : tip);
                                i.putExtra(Intent.EXTRA_TITLE, ime);
                                try {
                                    startActivityForResult(i, REQ_SAVE);
                                } catch (ActivityNotFoundException ex) {
                                    Toast.makeText(this, "Nije moguće otvoriti čuvanje fajla", Toast.LENGTH_LONG).show();
                                }
                            } else if (which == 1) {
                                Intent s = new Intent(Intent.ACTION_SEND);
                                s.setType("text/plain");
                                s.putExtra(Intent.EXTRA_SUBJECT, ime);
                                s.putExtra(Intent.EXTRA_TEXT, tekst);
                                startActivity(Intent.createChooser(s, ime));
                            } else {
                                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                                cm.setPrimaryClip(ClipData.newPlainText(ime, tekst));
                                Toast.makeText(this, "Kopirano", Toast.LENGTH_SHORT).show();
                            }
                        })
                .show();
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == REQ_FILE) {
            if (fileCallback != null) {
                Uri u = (res == RESULT_OK && data != null) ? data.getData() : null;
                fileCallback.onReceiveValue(u == null ? null : new Uri[]{u});
                fileCallback = null;
            }
        } else if (req == REQ_SAVE) {
            String tekst = pendingSaveText;
            pendingSaveText = null;
            if (res != RESULT_OK || data == null || data.getData() == null || tekst == null) return;
            try (OutputStream out = getContentResolver().openOutputStream(data.getData(), "wt")) {
                if (out == null) throw new IOException("nema izlaza");
                out.write(tekst.getBytes(StandardCharsets.UTF_8));
                Toast.makeText(this, "Sačuvano", Toast.LENGTH_SHORT).show();
            } catch (IOException e) {
                Toast.makeText(this, "Čuvanje nije uspelo: " + e.getMessage(), Toast.LENGTH_LONG).show();
            }
        }
    }

    @Override
    protected void onDestroy() {
        zatvoriPopup();
        if (web != null) {
            ((ViewGroup) web.getParent()).removeView(web);
            web.destroy();
        }
        super.onDestroy();
    }

    private int dp(int v) {
        return (int) (v * getResources().getDisplayMetrics().density + 0.5f);
    }
}
