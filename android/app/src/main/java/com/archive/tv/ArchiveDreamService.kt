package com.archive.tv

import android.service.dreams.DreamService
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager

/**
 * The screensaver that replaces Google TV's idle Ambient mode (once selected, see README-TV.md).
 * Interactive: remote presses do NOT end the dream. The page handles them (browse, read, play, change theme)
 * and only Back at the top level finishes it.
 */
class ArchiveDreamService : DreamService() {
    private var session: ArchiveSession? = null
    private var loaded = false

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        isInteractive = true
        isFullscreen = true

        val notice = ArchiveSession.outdatedWebViewNotice(this)
        if (notice != null) { setContentView(notice); return }

        window?.setFlags(WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED, WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED)
        val s = ArchiveSession(this).also { session = it }
        s.configure()
        s.webView.setLayerType(View.LAYER_TYPE_HARDWARE, null)
        val root = KeyInterceptLayout(this, onKey = { e ->
            if (e.keyCode == KeyEvent.KEYCODE_BACK) {
                // intercepted before any focused iframe sees it; consumed on both down and up
                if (e.action == KeyEvent.ACTION_DOWN && e.repeatCount == 0) s.handleBack { finish() }
                true
            } else false
        }, onFirstSize = { loadOnce() }) // a freshly attached window can still be 0 x 0, so wait for a real size
        root.addView(s.webView, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        setContentView(root)
    }

    override fun onDreamingStarted() {
        super.onDreamingStarted()
        // keep the WebView "visible": otherwise Android TV throttles requestAnimationFrame to nothing
        session?.resume()
        session?.webView?.requestFocus()
        loadOnce()
        session?.syncRemote()
    }

    override fun onDreamingStopped() {
        session?.pause()
        super.onDreamingStopped()
    }

    override fun onDetachedFromWindow() {
        session?.destroy()
        session = null
        super.onDetachedFromWindow()
    }

    private fun loadOnce() {
        val s = session ?: return
        if (loaded || s.webView.width == 0 || s.webView.height == 0) return
        loaded = true
        s.load("screensaver")
    }
}
