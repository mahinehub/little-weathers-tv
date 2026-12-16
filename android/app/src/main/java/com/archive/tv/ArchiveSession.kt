package com.archive.tv

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.view.KeyEvent
import android.view.View
import android.webkit.CookieManager
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.TextView
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import java.io.ByteArrayInputStream

/** Full-screen container that sees every key before the WebView (or an iframe inside it) does. */
class KeyInterceptLayout(
    context: Context,
    private val onKey: (KeyEvent) -> Boolean,
    private val onFirstSize: () -> Unit,
) : FrameLayout(context) {
    private var sized = false
    override fun dispatchKeyEvent(event: KeyEvent): Boolean = onKey(event) || super.dispatchKeyEvent(event)
    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        super.onSizeChanged(w, h, oldw, oldh)
        if (!sized && w > 0 && h > 0) { sized = true; onFirstSize() }
    }
}

/**
 * One WebView showing the bundled site from https://appassets.androidplatform.net/assets/site/
 * (not file://, so localStorage, YouTube embeds and view transitions get a real https origin).
 * Shared by MainActivity and ArchiveDreamService. Nothing client specific lives here.
 */
class ArchiveSession(private val context: Context) {
    val webView = WebView(context)
    private val remote = RemoteSync(context) // inert unless tv.remoteContentUrl is set in content.js

    @Volatile private var jsCanGoBack = false
    private var bridgeInstalled = false

    @SuppressLint("SetJavaScriptEnabled")
    fun configure() {
        val loader = WebViewAssetLoader.Builder()
            .setDomain(DOMAIN)
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(context))
            .apply { remote.imageHandler()?.let { addPathHandler("/remote/", it) } } // downloaded 4K originals from filesDir
            .build()

        webView.apply {
            setBackgroundColor(0xFF000000.toInt())
            setLayerType(View.LAYER_TYPE_HARDWARE, null) // weak TV GPUs: always composite the page on the GPU
            overScrollMode = View.OVER_SCROLL_NEVER
            isHorizontalScrollBarEnabled = false
            isVerticalScrollBarEnabled = false
            isFocusable = true
            isFocusableInTouchMode = true
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true                 // localStorage: saved theme, cached remote content
                mediaPlaybackRequiresUserGesture = false // inline YouTube soundtracks start without a touch
                allowFileAccess = false
                allowContentAccess = false
                mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
                // YouTube / Spotify treat a "; wv)" WebView as restricted: present as plain Chrome
                userAgentString = userAgentString.replace("; wv)", ")")
                setSupportZoom(false)
                builtInZoomControls = false
            }
            // YouTube / Spotify embeds keep cookies of their own origin: third-party cookies must be on
            CookieManager.getInstance().apply {
                setAcceptCookie(true)
                setAcceptThirdPartyCookies(this@ArchiveSession.webView, true)
            }
            webChromeClient = object : WebChromeClient() {
                // Spotify Widevine DRM audio asks for protected-media access: grant it straight away
                override fun onPermissionRequest(request: PermissionRequest) {
                    request.grant(request.resources)
                }
            }
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                    loader.shouldInterceptRequest(request.url)?.let { return it }
                    // the page's fetch of remoteContentUrl is answered from the last good local copy (none yet: goes to the network)
                    remote.interceptManifest(request.method, request.url)?.let { return it }
                    // offline: do not let the render-blocking font request stall the first paint
                    val host = request.url.host.orEmpty()
                    if (!isOnline() && (host == "fonts.googleapis.com" || host == "fonts.gstatic.com")) {
                        return WebResourceResponse("text/plain", "utf-8", 404, "Offline", emptyMap(), ByteArrayInputStream(ByteArray(0)))
                    }
                    return null
                }

                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    if (!request.isForMainFrame) return false          // iframes (inline YouTube) load normally
                    val host = request.url.host.orEmpty()
                    if (host == DOMAIN) return false
                    if (isYouTubeHost(host) || isSpotifyHost(host)) return true // never hand YouTube / Spotify to their apps: swallow it
                    openExternal(request.url)                          // other links (e.g. Spotify) go to their app or a browser
                    return true
                }
            }
        }

        // JS -> native: the page tells us whether it can still handle Back (menu or story open).
        // Restricted to our own origin, so an embedded YouTube iframe can never reach it.
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(webView, "ArchiveBridge", setOf(ORIGIN)) { _, message: WebMessageCompat, _, isMainFrame, _ ->
                if (isMainFrame) jsCanGoBack = message.data == "back:1"
            }
            bridgeInstalled = true
        }
    }

    fun load(mode: String) = webView.loadUrl("$ORIGIN/assets/site/index.html?tv=1&mode=$mode")

    /** Back key: the page closes its menu / story first; otherwise [exit] finishes the activity or the dream. */
    fun handleBack(exit: () -> Unit) {
        if (bridgeInstalled) {
            if (jsCanGoBack) webView.evaluateJavascript("window.handleTvBack && window.handleTvBack()", null) else exit()
        } else {
            webView.evaluateJavascript("window.handleTvBack ? window.handleTvBack() : false") { if (it != "true") exit() }
        }
    }

    /** Looks for new remote content (only on Wi-Fi / Ethernet) and tells the page when something changed. */
    fun syncRemote() = remote.syncAsync { webView.evaluateJavascript("window.dispatchEvent(new Event('archive-sync'))", null) }

    fun resume() { webView.onResume(); webView.resumeTimers() }
    fun pause() { webView.onPause() }
    fun destroy() { (webView.parent as? FrameLayout)?.removeView(webView); webView.destroy() }

    private fun isOnline(): Boolean {
        val cm = context.getSystemService(ConnectivityManager::class.java) ?: return true
        val caps = cm.getNetworkCapabilities(cm.activeNetwork) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    private fun isYouTubeHost(host: String): Boolean = YOUTUBE_HOSTS.any { host == it || host.endsWith(".$it") }

    private fun isSpotifyHost(host: String): Boolean = SPOTIFY_HOSTS.any { host == it || host.endsWith(".$it") }

    private fun openExternal(uri: Uri) {
        if (uri.scheme != "https" && uri.scheme != "http") return
        if (isYouTubeHost(uri.host.orEmpty()) || isSpotifyHost(uri.host.orEmpty())) return // never fire ACTION_VIEW at YouTube / Spotify
        try {
            context.startActivity(Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (_: ActivityNotFoundException) { /* no app on this TV can open it */ }
    }

    companion object {
        const val DOMAIN = "appassets.androidplatform.net"
        const val ORIGIN = "https://$DOMAIN"
        private val YOUTUBE_HOSTS = listOf("youtube.com", "youtu.be", "youtube-nocookie.com", "googlevideo.com")
        private val SPOTIFY_HOSTS = listOf("spotify.com", "spotify.link", "scdn.co")
        private const val MIN_WEBVIEW_MAJOR = 105 // the site uses individual transform properties (Chromium 104+)

        /** A plain message view when the TV's Android System WebView is too old, instead of a broken page. */
        fun outdatedWebViewNotice(context: Context): View? {
            val major = WebViewCompat.getCurrentWebViewPackage(context)?.versionName?.substringBefore('.')?.toIntOrNull()
            if (major == null || major >= MIN_WEBVIEW_MAJOR) return null
            return TextView(context).apply {
                text = "Please update “Android System WebView” in the Play Store, then reopen this app."
                textSize = 28f
                setTextColor(0xFFFFFFFF.toInt())
                gravity = android.view.Gravity.CENTER
                setPadding(120, 120, 120, 120)
            }
        }
    }
}
