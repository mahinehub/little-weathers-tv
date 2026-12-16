package com.archive.tv

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.webkit.WebResourceResponse
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URI
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Optional over-the-air content, done natively so the original 4K files live in filesDir (not in WebView storage).
 *
 * Active only when `tv.remoteContentUrl` in the bundled content.js is a https URL. Otherwise nothing here touches the network
 * and the page uses the bundled site.
 *
 *   filesDir/remote/content.json   last good manifest, image urls rewritten to https://appassets.androidplatform.net/remote/<file>
 *   filesDir/remote/img/<file>     downloaded originals (written as <file>.tmp, then renamed)
 *
 * The page asks for the remote manifest as usual; [interceptManifest] answers that request from the local copy, so offline
 * (or on a never-online TV, where there is no copy) the existing JS fallbacks apply: its own cache, then the bundled content.
 */
class RemoteSync(private val context: Context) {
    val remoteUrl: String = readRemoteUrl()
    val enabled: Boolean get() = remoteUrl.isNotEmpty()

    private val rootDir = File(context.filesDir, "remote")
    private val imgDir = File(rootDir, "img")
    private val manifestFile = File(rootDir, "content.json")
    private val running = AtomicBoolean(false)
    private val main = Handler(Looper.getMainLooper())
    @Volatile private var lastRunAt = 0L

    /** Serves downloaded images at https://appassets.androidplatform.net/remote/... (null when sync is off). */
    fun imageHandler(): WebViewAssetLoader.PathHandler? {
        if (!enabled) return null
        imgDir.mkdirs()
        return WebViewAssetLoader.InternalStoragePathHandler(context, imgDir)
    }

    /** Local copy of the manifest for the page's own fetch of remoteContentUrl, or null to let the request through. */
    fun interceptManifest(method: String, url: Uri): WebResourceResponse? {
        if (!enabled || method != "GET" || !sameResource(url.toString(), remoteUrl) || !manifestFile.isFile) return null
        return try {
            WebResourceResponse(
                "application/json", "utf-8", 200, "OK",
                mapOf("Access-Control-Allow-Origin" to "*", "Cache-Control" to "no-store"),
                manifestFile.inputStream(),
            )
        } catch (_: Exception) { null }
    }

    /** Fetch + download on a background thread. Safe to call often: one run at a time, at most one per [minGapMs]. */
    fun syncAsync(minGapMs: Long = 5 * 60_000L, onDone: (changed: Boolean) -> Unit) {
        if (!enabled) return
        val now = System.currentTimeMillis()
        if (now - lastRunAt < minGapMs || !running.compareAndSet(false, true)) return
        lastRunAt = now
        Thread {
            var changed = false
            try { if (onUnmeteredNetwork()) changed = syncNow() } catch (_: Exception) { /* keep what we have */ }
            finally { running.set(false) }
            if (changed) main.post { onDone(true) }
        }.apply { name = "archive-sync"; isDaemon = true; start() }
    }

    // ------------------------------------------------------------------------------------------------------------------

    private fun syncNow(): Boolean {
        val text = httpText(remoteUrl) ?: return false
        val root = try { JSONObject(text) } catch (_: Exception) { return false }
        val photos = root.optJSONArray("photos") ?: return false

        imgDir.mkdirs()
        val wanted = HashSet<String>()
        var downloaded = false
        val out = JSONArray()
        val seen = HashSet<String>()

        for (i in 0 until minOf(photos.length(), MAX_PHOTOS)) {
            val p = photos.optJSONObject(i) ?: continue
            val id = p.optString("id")
            if (!ID_RE.matches(id) || !seen.add(id) || p.optString("title").isEmpty()) continue // same checks as app.js cleanRemote
            val image = p.optString("image")
            if (image.startsWith("https://")) {
                val name = fileNameFor(image)
                wanted.add(name)
                val dest = File(imgDir, name)
                if (dest.isFile && dest.length() > 0) {
                    p.put("image", "$ORIGIN/remote/$name")
                } else if (download(image, dest)) {
                    downloaded = true
                    p.put("image", "$ORIGIN/remote/$name")
                } // else: keep the https url, the page can still load it online; the next sync retries
            }
            out.put(p)
        }
        root.put("photos", out)

        // purge: everything in img/ that the manifest no longer lists (deleted stories, old .tmp leftovers)
        var purged = false
        imgDir.listFiles()?.forEach { f -> if (f.name !in wanted) { f.delete(); purged = true } }

        val json = root.toString()
        val old = if (manifestFile.isFile) manifestFile.readText() else ""
        if (json != old) writeAtomic(manifestFile, json.toByteArray(Charsets.UTF_8))
        return downloaded || purged || json != old
    }

    private fun download(url: String, dest: File): Boolean {
        val tmp = File(dest.parentFile, dest.name + ".tmp")
        var conn: HttpURLConnection? = null
        try {
            conn = open(url, 60_000)
            if (conn.responseCode != 200) return false
            val type = conn.contentType.orEmpty()
            if (!type.startsWith("image/")) return false
            val length = conn.contentLengthLong
            if (length > 0 && imgDir.usableSpace < length + MIN_FREE_BYTES) return false // never fill the TV's flash
            var copied = 0L
            conn.inputStream.use { input -> tmp.outputStream().use { o -> copied = input.copyTo(o) } }
            if (copied == 0L || (length > 0 && copied != length)) { tmp.delete(); return false }
            if (dest.exists()) dest.delete()
            if (!tmp.renameTo(dest)) { tmp.delete(); return false }
            return true
        } catch (_: Exception) {
            tmp.delete(); return false
        } finally { conn?.disconnect() }
    }

    private fun httpText(url: String): String? {
        var conn: HttpURLConnection? = null
        return try {
            conn = open(url, 15_000)
            if (conn.responseCode != 200) return null
            val bytes = conn.inputStream.use { it.readBytes() }
            if (bytes.size > 2_000_000) null else String(bytes, Charsets.UTF_8)
        } catch (_: Exception) { null } finally { conn?.disconnect() }
    }

    private fun open(url: String, readTimeoutMs: Int): HttpURLConnection {
        require(url.startsWith("https://")) { "https only" }
        return (URL(url).openConnection() as HttpURLConnection).apply {
            connectTimeout = 15_000
            readTimeout = readTimeoutMs
            useCaches = false
            instanceFollowRedirects = true
            setRequestProperty("Cache-Control", "no-cache")
        }
    }

    private fun writeAtomic(dest: File, bytes: ByteArray) {
        dest.parentFile?.mkdirs()
        val tmp = File(dest.parentFile, dest.name + ".tmp")
        tmp.writeBytes(bytes)
        if (dest.exists()) dest.delete()
        if (!tmp.renameTo(dest)) tmp.delete()
    }

    /** Stable per image url: new upload = new url = new file; unchanged url = already on disk, nothing downloaded. */
    private fun fileNameFor(url: String): String {
        val sha = MessageDigest.getInstance("SHA-1").digest(url.toByteArray()).joinToString("") { "%02x".format(it) }.take(20)
        val ext = (URI(url).path ?: "").substringAfterLast('.', "").lowercase().takeIf { it in IMAGE_EXT } ?: "jpg"
        return "$sha.$ext"
    }

    private fun onUnmeteredNetwork(): Boolean {
        val cm = context.getSystemService(ConnectivityManager::class.java) ?: return false
        val caps = cm.getNetworkCapabilities(cm.activeNetwork) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) &&
            (caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) || caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET))
    }

    private fun readRemoteUrl(): String = try {
        val js = context.assets.open("site/content.js").bufferedReader().use { it.readText() }
        val url = URL_RE.find(js)?.groupValues?.get(1)?.trim().orEmpty()
        if (url.startsWith("https://")) url else ""
    } catch (_: Exception) { "" }

    private fun sameResource(a: String, b: String): Boolean = try {
        val x = URI(a); val y = URI(b)
        x.host.equals(y.host, true) && x.port == y.port && x.rawQuery == y.rawQuery &&
            (x.rawPath.orEmpty().ifEmpty { "/" }) == (y.rawPath.orEmpty().ifEmpty { "/" })
    } catch (_: Exception) { false }

    companion object {
        private const val ORIGIN = ArchiveSession.ORIGIN
        private const val MAX_PHOTOS = 200
        private const val MIN_FREE_BYTES = 200L * 1024 * 1024
        private val IMAGE_EXT = setOf("jpg", "jpeg", "png", "webp", "avif", "gif")
        private val ID_RE = Regex("^[\\w-]{1,60}$")
        // the real setting line only: a comment line starts with // so it never matches
        private val URL_RE = Regex("(?m)^\\s*remoteContentUrl\\s*:\\s*\"([^\"]*)\"")
    }
}
