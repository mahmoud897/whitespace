package com.whitespace.game;

import android.annotation.SuppressLint;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.provider.Settings;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.activity.OnBackPressedCallback;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.FileProvider;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewAssetLoader;

import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends AppCompatActivity {

    private static final String APP_URL = "https://appassets.androidplatform.net/assets/www/index.html";
    private WebView webView;
    private WebViewAssetLoader assetLoader;
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private File pendingApkFile = null;
    private boolean waitingForInstallPermission = false;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }

        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        applyImmersiveMode();

        assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#FAFAFC"));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setHorizontalScrollBarEnabled(false);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHapticFeedbackEnabled(true);

        // Disable long-press text selection so HOLD anchor targets feel like a native game
        webView.setLongClickable(false);
        webView.setOnLongClickListener(v -> true);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.addJavascriptInterface(new AndroidBridge(), "WhitespaceAndroid");
        webView.setWebViewClient(new WebViewClient() {
            @Nullable
            @Override
            public WebResourceResponse shouldInterceptRequest(@NonNull WebView view, @NonNull WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(@NonNull WebView view, @NonNull WebResourceRequest request) {
                Uri url = request.getUrl();
                String host = url.getHost();
                if ("appassets.androidplatform.net".equals(host)) {
                    return false;
                }
                openExternal(url.toString());
                return true;
            }
        });

        setContentView(webView);
        webView.loadUrl(APP_URL);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView == null) {
                    finish();
                    return;
                }
                webView.evaluateJavascript(
                        "(function(){return (window.WS && typeof window.WS.onAndroidBack==='function') ? String(window.WS.onAndroidBack()) : 'false';})()",
                        result -> {
                            if (result == null || "\"false\"".equals(result) || "false".equals(result)) {
                                moveTaskToBack(true);
                            }
                        }
                );
            }
        });
    }

    private void applyImmersiveMode() {
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            controller.hide(WindowInsetsCompat.Type.systemBars());
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyImmersiveMode();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
        }
        applyImmersiveMode();
        if (waitingForInstallPermission && pendingApkFile != null && pendingApkFile.exists()) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || getPackageManager().canRequestPackageInstalls()) {
                waitingForInstallPermission = false;
                launchApkInstaller(pendingApkFile);
            }
        }
    }

    @Override
    protected void onPause() {
        if (webView != null) {
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        executor.shutdownNow();
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private void notifyUpdaterProgress(int pct, String message) {
        final String jsMsg = JSONObject.quote(message == null ? "" : message);
        runOnUiThread(() -> {
            if (webView != null) {
                webView.evaluateJavascript(
                        "window.WS && window.WS.Updater && window.WS.Updater._onNativeProgress && window.WS.Updater._onNativeProgress(" + pct + "," + jsMsg + ");",
                        null
                );
            }
        });
    }

    private void openExternal(String url) {
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(intent);
        } catch (Exception ignored) {
        }
    }

    private void launchApkInstaller(File apkFile) {
        runOnUiThread(() -> {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !getPackageManager().canRequestPackageInstalls()) {
                    pendingApkFile = apkFile;
                    waitingForInstallPermission = true;
                    notifyUpdaterProgress(100, "Allow 'Install unknown apps' for WHITESPACE, then return to complete update.");
                    Intent permIntent = new Intent(
                            Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                            Uri.parse("package:" + getPackageName())
                    );
                    startActivity(permIntent);
                    return;
                }
                Uri uri = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", apkFile);
                Intent intent = new Intent(Intent.ACTION_VIEW);
                intent.setDataAndType(uri, "application/vnd.android.package-archive");
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                notifyUpdaterProgress(100, "Opening Android installer…");
                startActivity(intent);
                pendingApkFile = null;
                waitingForInstallPermission = false;
            } catch (Exception e) {
                notifyUpdaterProgress(-1, "Could not launch installer: " + e.getMessage());
            }
        });
    }

    private final class AndroidBridge {

        @JavascriptInterface
        public boolean isNativeAndroid() {
            return true;
        }

        @JavascriptInterface
        public String getVersionName() {
            return BuildConfig.VERSION_NAME;
        }

        @JavascriptInterface
        public int getVersionCode() {
            return BuildConfig.VERSION_CODE;
        }

        @JavascriptInterface
        public void openExternalUrl(String url) {
            if (url != null && (url.startsWith("https://") || url.startsWith("http://"))) {
                openExternal(url);
            }
        }

        @JavascriptInterface
        public void vibratePattern(String csvMs) {
            if (csvMs == null || csvMs.trim().isEmpty()) return;
            try {
                String[] parts = csvMs.split(",");
                long[] timings = new long[parts.length];
                for (int i = 0; i < parts.length; i++) {
                    timings[i] = Math.max(0L, Long.parseLong(parts[i].trim()));
                }
                Vibrator vibrator = null;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    VibratorManager vm = (VibratorManager) getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                    if (vm != null) vibrator = vm.getDefaultVibrator();
                } else {
                    vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                }
                if (vibrator == null || !vibrator.hasVibrator()) return;

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    if (timings.length == 1) {
                        long ms = Math.max(8L, timings[0]);
                        vibrator.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE));
                    } else {
                        long[] fullPattern = new long[timings.length + 1];
                        fullPattern[0] = 0L;
                        System.arraycopy(timings, 0, fullPattern, 1, timings.length);
                        vibrator.vibrate(VibrationEffect.createWaveform(fullPattern, -1));
                    }
                } else {
                    if (timings.length == 1) {
                        vibrator.vibrate(Math.max(8L, timings[0]));
                    } else {
                        long[] fullPattern = new long[timings.length + 1];
                        fullPattern[0] = 0L;
                        System.arraycopy(timings, 0, fullPattern, 1, timings.length);
                        vibrator.vibrate(fullPattern, -1);
                    }
                }
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public boolean exportBackupFile(String filename, String jsonText) {
            try {
                String safeName = (filename == null || filename.trim().isEmpty())
                        ? "whitespace-backup.json"
                        : filename.replaceAll("[^a-zA-Z0-9._-]", "_");
                File dir = new File(getCacheDir(), "backups");
                if (!dir.exists() && !dir.mkdirs()) {
                    return false;
                }
                File out = new File(dir, safeName);
                try (FileOutputStream fos = new FileOutputStream(out)) {
                    fos.write((jsonText == null ? "{}" : jsonText).getBytes(StandardCharsets.UTF_8));
                }
                Uri uri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".fileprovider", out);
                runOnUiThread(() -> {
                    Intent share = new Intent(Intent.ACTION_SEND);
                    share.setType("application/json");
                    share.putExtra(Intent.EXTRA_STREAM, uri);
                    share.putExtra(Intent.EXTRA_SUBJECT, safeName);
                    share.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(Intent.createChooser(share, "Save or share WHITESPACE backup"));
                });
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void downloadAndInstallApk(String apkUrl, String versionLabel) {
            if (apkUrl == null || !apkUrl.startsWith("https://")) {
                notifyUpdaterProgress(-1, "Invalid APK download URL.");
                return;
            }
            executor.execute(() -> {
                HttpURLConnection conn = null;
                try {
                    String label = (versionLabel == null || versionLabel.isEmpty()) ? "update" : versionLabel;
                    notifyUpdaterProgress(0, "Downloading v" + label + "…");

                    File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                    if (dir == null) {
                        dir = new File(getCacheDir(), "downloads");
                    }
                    if (!dir.exists()) {
                        //noinspection ResultOfMethodCallIgnored
                        dir.mkdirs();
                    }
                    File target = new File(dir, "WHITESPACE-update.apk");
                    if (target.exists()) {
                        //noinspection ResultOfMethodCallIgnored
                        target.delete();
                    }

                    URL url = new URL(apkUrl);
                    int redirects = 0;
                    while (redirects < 5) {
                        conn = (HttpURLConnection) url.openConnection();
                        conn.setInstanceFollowRedirects(true);
                        conn.setConnectTimeout(15000);
                        conn.setReadTimeout(30000);
                        conn.setRequestProperty("User-Agent", "WHITESPACE-Android/" + BuildConfig.VERSION_NAME);
                        int code = conn.getResponseCode();
                        if (code == HttpURLConnection.HTTP_MOVED_PERM
                                || code == HttpURLConnection.HTTP_MOVED_TEMP
                                || code == HttpURLConnection.HTTP_SEE_OTHER
                                || code == 307 || code == 308) {
                            String next = conn.getHeaderField("Location");
                            conn.disconnect();
                            if (next == null || next.isEmpty()) break;
                            url = new URL(next);
                            redirects++;
                            continue;
                        }
                        break;
                    }

                    if (conn == null || conn.getResponseCode() != HttpURLConnection.HTTP_OK) {
                        int code = conn == null ? 0 : conn.getResponseCode();
                        notifyUpdaterProgress(-1, "Download failed (HTTP " + code + ").");
                        return;
                    }

                    long total = conn.getContentLengthLong();
                    long received = 0;
                    int lastReported = -1;
                    byte[] buf = new byte[16384];

                    try (InputStream in = new BufferedInputStream(conn.getInputStream());
                         FileOutputStream out = new FileOutputStream(target)) {
                        int n;
                        while ((n = in.read(buf)) != -1) {
                            out.write(buf, 0, n);
                            received += n;
                            if (total > 0) {
                                int pct = (int) Math.min(99, (received * 100L) / total);
                                if (pct != lastReported && pct % 2 == 0) {
                                    lastReported = pct;
                                    notifyUpdaterProgress(pct, "Downloading v" + label + "… " + pct + "%");
                                }
                            }
                        }
                    }

                    if (target.length() < 100000) {
                        notifyUpdaterProgress(-1, "Downloaded APK looks incomplete. Please retry.");
                        return;
                    }

                    launchApkInstaller(target);
                } catch (Exception e) {
                    notifyUpdaterProgress(-1, "Update download error: " + e.getMessage());
                } finally {
                    if (conn != null) conn.disconnect();
                }
            });
        }
    }
}
