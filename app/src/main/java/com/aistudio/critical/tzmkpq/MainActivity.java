package com.aistudio.critical.tzmkpq;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.Handler;
import android.os.Looper;
import android.webkit.CookieManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import com.google.android.libraries.identity.googleid.GetGoogleIdOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

import org.json.JSONObject;

import java.util.Collections;
import java.util.concurrent.Executor;

public final class MainActivity extends Activity {
    private static final int FILE_CHOOSER_REQUEST_CODE = 4107;
    private static final String LOCAL_ASSET_HOST = "appassets.androidplatform.net";
    private static final String LOCAL_ORIGIN = "https://" + LOCAL_ASSET_HOST;

    private WebView webView;
    private WebViewAssetLoader assetLoader;
    private ValueCallback<Uri[]> filePathCallback;
    private boolean googleSignInInProgress;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setSafeBrowsingEnabled(true);

        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, false);
        configureNativeGoogleBridge();

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public android.webkit.WebResourceResponse shouldInterceptRequest(
                    WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();

                // Keep the privileged WebView on its packaged HTTPS origin only.
                // External HTTPS links are handed to the system browser, never rendered
                // inside the app's JavaScript-enabled WebView.
                if ("https".equalsIgnoreCase(uri.getScheme())
                        && !LOCAL_ASSET_HOST.equalsIgnoreCase(uri.getHost())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (Exception ignored) {
                        // No browser is available; safely block the navigation.
                    }
                    return true;
                }

                return !"https".equalsIgnoreCase(uri.getScheme())
                        || !LOCAL_ASSET_HOST.equalsIgnoreCase(uri.getHost());
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                    WebView view,
                    ValueCallback<Uri[]> callback,
                    FileChooserParams params) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;

                try {
                    Intent pickerIntent = params.createIntent();
                    startActivityForResult(pickerIntent, FILE_CHOOSER_REQUEST_CODE);
                    return true;
                } catch (Exception error) {
                    filePathCallback = null;
                    callback.onReceiveValue(null);
                    return false;
                }
            }
        });

        webView.loadUrl(LOCAL_ORIGIN + "/index.html");
    }

    private void configureNativeGoogleBridge() {
        // WebMessageListener restricts the bridge to the packaged app origin and
        // main frame. Never expose a JavaScript interface to arbitrary web frames.
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            return;
        }

        WebViewCompat.addWebMessageListener(
                webView,
                "criticalNativeBridge",
                Collections.singleton(LOCAL_ORIGIN),
                (view, message, sourceOrigin, isMainFrame, replyProxy) -> {
                    if (!isMainFrame || !LOCAL_ORIGIN.equals(sourceOrigin.toString())) {
                        return;
                    }
                    if ("google_sign_in".equals(message.getData())) {
                        startNativeGoogleSignIn(replyProxy);
                    }
                });
    }

    private void startNativeGoogleSignIn(JavaScriptReplyProxy replyProxy) {
        if (googleSignInInProgress) {
            sendBridgeError(replyProxy, "GOOGLE_SIGN_IN_IN_PROGRESS");
            return;
        }

        if (BuildConfig.GOOGLE_WEB_CLIENT_ID == null
                || BuildConfig.GOOGLE_WEB_CLIENT_ID.trim().isEmpty()) {
            sendBridgeError(replyProxy, "GOOGLE_SIGN_IN_NOT_CONFIGURED");
            return;
        }

        googleSignInInProgress = true;
        GetGoogleIdOption googleIdOption = new GetGoogleIdOption.Builder()
                .setServerClientId(BuildConfig.GOOGLE_WEB_CLIENT_ID)
                .setFilterByAuthorizedAccounts(false)
                .setAutoSelectEnabled(false)
                .build();

        GetCredentialRequest request = new GetCredentialRequest.Builder()
                .addCredentialOption(googleIdOption)
                .build();

        CredentialManager credentialManager = CredentialManager.create(this);
        // Context.getMainExecutor() is API 28+; use a Handler executor to retain minSdk 26 support.
        Executor mainExecutor = command -> new Handler(Looper.getMainLooper()).post(command);
        credentialManager.getCredentialAsync(
                this,
                request,
                new CancellationSignal(),
                mainExecutor,
                new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                    @Override
                    public void onResult(GetCredentialResponse result) {
                        googleSignInInProgress = false;
                        try {
                            Credential credential = result.getCredential();
                            if (!GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
                                    .equals(credential.getType())) {
                                sendBridgeError(replyProxy, "GOOGLE_CREDENTIAL_TYPE_UNSUPPORTED");
                                return;
                            }
                            GoogleIdTokenCredential googleCredential =
                                    GoogleIdTokenCredential.createFrom(credential.getData());
                            sendBridgeSuccess(replyProxy, googleCredential.getIdToken());
                        } catch (Exception error) {
                            sendBridgeError(replyProxy, "GOOGLE_CREDENTIAL_INVALID");
                        }
                    }

                    @Override
                    public void onError(GetCredentialException error) {
                        googleSignInInProgress = false;
                        sendBridgeError(replyProxy, "GOOGLE_SIGN_IN_CANCELLED_OR_FAILED");
                    }
                });
    }

    private void sendBridgeSuccess(JavaScriptReplyProxy replyProxy, String idToken) {
        try {
            JSONObject response = new JSONObject();
            response.put("type", "google_sign_in_success");
            response.put("idToken", idToken);
            replyProxy.postMessage(response.toString());
        } catch (Exception ignored) {
            // Never log or persist identity tokens.
        }
    }

    private void sendBridgeError(JavaScriptReplyProxy replyProxy, String code) {
        try {
            JSONObject response = new JSONObject();
            response.put("type", "google_sign_in_error");
            response.put("code", code);
            replyProxy.postMessage(response.toString());
        } catch (Exception ignored) {
            // Bridge may have been destroyed during navigation.
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != FILE_CHOOSER_REQUEST_CODE) {
            return;
        }

        ValueCallback<Uri[]> callback = filePathCallback;
        filePathCallback = null;
        if (callback == null) {
            return;
        }

        try {
            Uri[] results = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            callback.onReceiveValue(results);
        } catch (RuntimeException error) {
            callback.onReceiveValue(null);
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        googleSignInInProgress = false;
        if (filePathCallback != null) {
            filePathCallback.onReceiveValue(null);
            filePathCallback = null;
        }
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
