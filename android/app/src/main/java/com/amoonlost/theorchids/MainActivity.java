package com.amoonlost.theorchids;

import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.view.View;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebSettings;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.MimeTypeMap;
import android.widget.Toast;

import androidx.documentfile.provider.DocumentFile;

import java.io.InputStream;
import java.io.ByteArrayInputStream;
import java.util.Collections;

public class MainActivity extends Activity {

    private WebView gameView;

    private static final int PICK_FOLDER = 100;
    private static final String PREFS = "AmoonLostSettings";
    private static final String FOLDER_URI = "game_folder";

    private static final String GAME_URL =
        "https://amoonlost.local/";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_FULLSCREEN |
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY |
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE
        );

        gameView = new WebView(this);

        WebSettings settings = gameView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);

        gameView.setWebViewClient(new WebViewClient() {

            @Override
            public WebResourceResponse shouldInterceptRequest(
                WebView view,
                WebResourceRequest request
            ) {
                Uri url = request.getUrl();

                if (!"amoonlost.local".equals(url.getHost())) {
                    return null;
                }

                return loadLocalFile(url);
            }
        });

        setContentView(gameView);

        SharedPreferences prefs =
            getSharedPreferences(PREFS, MODE_PRIVATE);

        String savedUri = prefs.getString(FOLDER_URI, null);

        if (savedUri == null) {
            chooseGameFolder();
        } else {
            loadGame();
        }
    }

    private void chooseGameFolder() {
        Intent intent = new Intent(
            Intent.ACTION_OPEN_DOCUMENT_TREE
        );

        intent.addFlags(
            Intent.FLAG_GRANT_READ_URI_PERMISSION |
            Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION
        );

        startActivityForResult(intent, PICK_FOLDER);
    }

    @Override
    protected void onActivityResult(
        int requestCode,
        int resultCode,
        Intent data
    ) {
        super.onActivityResult(
            requestCode,
            resultCode,
            data
        );

        if (requestCode == PICK_FOLDER) {

            if (resultCode == RESULT_OK && data != null) {

                Uri uri = data.getData();

                try {
                    getContentResolver()
                        .takePersistableUriPermission(
                            uri,
                            Intent.FLAG_GRANT_READ_URI_PERMISSION
                        );

                    getSharedPreferences(
                        PREFS,
                        MODE_PRIVATE
                    ).edit()
                     .putString(FOLDER_URI, uri.toString())
                     .apply();

                    loadGame();

                } catch (Exception e) {
                    Toast.makeText(
                        this,
                        "Gagal mengakses folder game",
                        Toast.LENGTH_LONG
                    ).show();
                }

            } else {
                Toast.makeText(
                    this,
                    "Folder game belum dipilih",
                    Toast.LENGTH_LONG
                ).show();
            }
        }
    }

    private WebResourceResponse loadLocalFile(Uri url) {

        try {
            String savedUri = getSharedPreferences(
                PREFS,
                MODE_PRIVATE
            ).getString(FOLDER_URI, null);

            if (savedUri == null) return null;

            DocumentFile current =
                DocumentFile.fromTreeUri(
                    this,
                    Uri.parse(savedUri)
                );

            if (current == null) return null;

            for (String segment : url.getPathSegments()) {

                if (segment.equals("..") ||
                    segment.equals(".")) {
                    return null;
                }

                current = current.findFile(segment);

                if (current == null) return null;
            }

            if (!current.isFile()) return null;

            InputStream stream =
                getContentResolver().openInputStream(
                    current.getUri()
                );

            if (stream == null) return null;

            String name = current.getName();
            String extension = "";

            if (name != null && name.contains(".")) {
                extension = name.substring(
                    name.lastIndexOf(".") + 1
                ).toLowerCase();
            }

            String mime = MimeTypeMap.getSingleton()
                .getMimeTypeFromExtension(extension);

            if (mime == null) {
                mime = "application/octet-stream";
            }

            return new WebResourceResponse(
                mime,
                "UTF-8",
                stream
            );

        } catch (Exception e) {
            return null;
        }
    }

    private void loadGame() {

        SharedPreferences prefs =
            getSharedPreferences(PREFS, MODE_PRIVATE);

        String savedUri = prefs.getString(FOLDER_URI, null);

        if (savedUri == null) {
            chooseGameFolder();
            return;
        }

        DocumentFile folder =
            DocumentFile.fromTreeUri(
                this,
                Uri.parse(savedUri)
            );

        if (folder == null ||
            folder.findFile("index.html") == null) {

            Toast.makeText(
                this,
                "index.html tidak ditemukan!",
                Toast.LENGTH_LONG
            ).show();

            chooseGameFolder();
            return;
        }

        gameView.clearCache(true);
        gameView.loadUrl(GAME_URL + "index.html");
    }

    @Override
    public void onBackPressed() {
        if (gameView.canGoBack()) {
            gameView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
