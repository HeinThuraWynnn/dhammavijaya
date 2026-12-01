package org.dhammavijaya.demo;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String LOCAL_HOST = "appassets.androidplatform.net";

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);
        WebView web = new WebView(this);
        web.setBackgroundColor(Color.rgb(250, 246, 237));
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.setWebChromeClient(new android.webkit.WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, android.webkit.ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (pdfChoice != null) pdfChoice.onReceiveValue(null);
                pdfChoice = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("application/pdf");
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                try { startActivityForResult(intent, 2); }
                catch (ActivityNotFoundException error) { pdfChoice.onReceiveValue(null); pdfChoice = null; }
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("lotus-export".equals(uri.getScheme())) {
                    if (request.isForMainFrame() && request.hasGesture() && view.getUrl() != null
                            && isLocal(Uri.parse(view.getUrl()))) {
                        boolean share = "share".equals(uri.getHost());
                        view.evaluateJavascript("document.querySelector('.lotus-preview canvas')?.toDataURL('image/png').split(',')[1]", value -> {
                            if (value != null && value.length() < 2000002 && value.matches("\"[A-Za-z0-9+/=]+\""))
                                exportLotus(value.substring(1, value.length() - 1), share);
                        });
                    }
                    return true;
                }
                if (isLocal(uri)) return false;
                if (!request.isForMainFrame() && "https".equals(uri.getScheme())) return false;
                if (request.isForMainFrame() && "https".equals(uri.getScheme())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (ActivityNotFoundException error) {
                        Toast.makeText(MainActivity.this, "No browser available", Toast.LENGTH_SHORT).show();
                    }
                }
                return true;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String path = uri.getPath();
                if (!isLocal(uri) && !request.isForMainFrame() && "https".equals(uri.getScheme())) return null;
                if (!isLocal(uri) || path == null || path.contains("..")) return missing();
                String asset = path.equals("/") ? "index.html" : path.substring(1);
                try {
                    return new WebResourceResponse(contentType(asset), (asset.endsWith(".png") || asset.endsWith(".jpg")) ? null : "UTF-8",
                        getAssets().open("www/" + asset));
                } catch (IOException error) {
                    return missing();
                }
            }
        });
        if (Build.VERSION.SDK_INT >= 35) {
            web.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets bars = insets.getInsets(
                    WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
            });
        }
        setContentView(web);
        web.loadUrl("https://" + LOCAL_HOST + "/");
    }

    private android.webkit.ValueCallback<Uri[]> pdfChoice;
    private byte[] pendingImage;

    private void exportLotus(String encoded, boolean share) {
        try {
            byte[] image = android.util.Base64.decode(encoded, android.util.Base64.DEFAULT);
            if (image.length < 8 || image[0] != (byte) 137 || image[1] != 'P') return;
            if (share) {
                java.io.File file = java.io.File.createTempFile("lotus-", ".png", getCacheDir());
                try (java.io.OutputStream out = new java.io.FileOutputStream(file)) { out.write(image); }
                Uri uri = Uri.parse("content://org.dhammavijaya.demo.lotus/" + file.getName());
                Intent intent = new Intent(Intent.ACTION_SEND).setType("image/png");
                intent.putExtra(Intent.EXTRA_STREAM, uri);
                intent.setClipData(android.content.ClipData.newRawUri("Lotus", uri));
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivity(Intent.createChooser(intent, "Dhamma Vijaya"));
            } else {
                pendingImage = image;
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("image/png");
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.putExtra(Intent.EXTRA_TITLE, "dhamma-lotus.png");
                startActivityForResult(intent, 1);
            }
        } catch (Exception error) {
            Toast.makeText(this, "Could not export image", Toast.LENGTH_SHORT).show();
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == 2 && pdfChoice != null) {
            Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
            pdfChoice.onReceiveValue(uri != null && "content".equals(uri.getScheme()) ? new Uri[]{uri} : null);
            pdfChoice = null;
            return;
        }
        if (request != 1) return;
        try {
            if (result == RESULT_OK && data != null && pendingImage != null) {
                try (java.io.OutputStream out = getContentResolver().openOutputStream(data.getData())) {
                    out.write(pendingImage);
                }
            }
        } catch (IOException error) {
            Toast.makeText(this, "Could not save image", Toast.LENGTH_SHORT).show();
        } finally { pendingImage = null; }
    }

    private static boolean isLocal(Uri uri) {
        return "https".equals(uri.getScheme()) && LOCAL_HOST.equals(uri.getHost()) && uri.getPort() == -1;
    }

    private static String contentType(String asset) {
        if (asset.endsWith(".js") || asset.endsWith(".mjs")) return "text/javascript";
        if (asset.endsWith(".css")) return "text/css";
        if (asset.endsWith(".jpg")) return "image/jpeg";
        if (asset.endsWith(".png")) return "image/png";
        if (asset.endsWith(".webmanifest")) return "application/manifest+json";
        return "text/html";
    }

    private static WebResourceResponse missing() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
            Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
}
