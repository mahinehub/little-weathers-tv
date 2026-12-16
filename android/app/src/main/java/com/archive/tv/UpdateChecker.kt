package com.archive.tv

import android.app.Activity
import android.app.AlertDialog
import android.app.DownloadManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.Uri
import android.os.Environment
import android.provider.Settings
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/**
 * Optional over-the-air APK update. Does nothing unless CLIENT_UPDATE_JSON_URL is set in gradle.properties.
 * The update must be signed with the same key as the installed app, or Android refuses to install it.
 * Only used from MainActivity, never inside the screensaver.
 */
object UpdateChecker {
    private class Update(val code: Int, val name: String, val apkUrl: String, val sha256: String, val notes: String)

    fun checkOnLaunch(activity: Activity) {
        val url = BuildConfig.UPDATE_JSON_URL
        if (url.isEmpty() || !url.startsWith("https://")) return
        Thread {
            val update = try { fetch(url) } catch (_: Exception) { null } // offline or bad JSON: stay silent
            if (update != null && update.code > BuildConfig.CLIENT_VERSION_CODE && !activity.isFinishing) {
                activity.runOnUiThread { if (!activity.isFinishing) prompt(activity, update) }
            }
        }.start()
    }

    private fun fetch(url: String): Update? {
        val conn = URL(url).openConnection() as HttpURLConnection
        conn.connectTimeout = 10_000
        conn.readTimeout = 10_000
        conn.instanceFollowRedirects = true
        try {
            if (conn.responseCode != 200) return null
            val text = conn.inputStream.use { it.readBytes().take(64 * 1024).toByteArray().toString(Charsets.UTF_8) }
            val j = JSONObject(text)
            val apk = j.optString("apkUrl")
            if (!apk.startsWith("https://")) return null
            return Update(j.optInt("versionCode", 0), j.optString("versionName"), apk, j.optString("sha256").lowercase(), j.optString("notes"))
        } finally { conn.disconnect() }
    }

    private fun prompt(activity: Activity, u: Update) {
        val message = buildString {
            append("Version ").append(u.name.ifEmpty { u.code.toString() }).append(" is available.")
            if (u.notes.isNotBlank()) append("\n\n").append(u.notes.take(400))
        }
        AlertDialog.Builder(activity)
            .setTitle("Update available")
            .setMessage(message)
            .setPositiveButton("Update") { _, _ -> download(activity, u) }
            .setNegativeButton("Later", null)
            .show()
    }

    private fun download(activity: Activity, u: Update) {
        if (!activity.packageManager.canRequestPackageInstalls()) {
            // one-time: the user allows this app to install updates, then picks "Update" again next launch
            activity.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${activity.packageName}")))
            return
        }
        val dir = activity.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS) ?: return
        val target = File(dir, "update.apk").also { it.delete() }
        val dm = activity.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
        val id = dm.enqueue(
            DownloadManager.Request(Uri.parse(u.apkUrl))
                .setTitle("Updating")
                .setDestinationUri(Uri.fromFile(target))
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE),
        )
        val receiver = object : BroadcastReceiver() {
            override fun onReceive(context: Context, intent: Intent) {
                if (intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1) != id) return
                activity.unregisterReceiver(this)
                if (u.sha256.isNotEmpty() && sha256(target) != u.sha256) { target.delete(); return } // corrupt or tampered
                val uri = FileProvider.getUriForFile(activity, "${activity.packageName}.updates", target)
                activity.startActivity(
                    Intent(Intent.ACTION_VIEW)
                        .setDataAndType(uri, "application/vnd.android.package-archive")
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK),
                )
            }
        }
        ContextCompat.registerReceiver(activity, receiver, IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE), ContextCompat.RECEIVER_EXPORTED)
    }

    private fun sha256(f: File): String {
        val md = MessageDigest.getInstance("SHA-256")
        f.inputStream().use { s -> val buf = ByteArray(64 * 1024); while (true) { val n = s.read(buf); if (n < 0) break; md.update(buf, 0, n) } }
        return md.digest().joinToString("") { "%02x".format(it) }
    }
}
