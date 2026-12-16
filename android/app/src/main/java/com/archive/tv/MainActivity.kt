package com.archive.tv

import android.app.Activity
import android.os.Bundle
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager

/** Launcher entry (LEANBACK_LAUNCHER): the full experience, ?tv=1&mode=app. */
class MainActivity : Activity() {
    private var session: ArchiveSession? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val notice = ArchiveSession.outdatedWebViewNotice(this)
        if (notice != null) { setContentView(notice); return }

        window.setFlags(WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED, WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED)
        val s = ArchiveSession(this).also { session = it }
        s.configure()
        s.webView.setLayerType(View.LAYER_TYPE_HARDWARE, null)
        val root = KeyInterceptLayout(this, onKey = { e ->
            if (e.keyCode == KeyEvent.KEYCODE_BACK) {
                if (e.action == KeyEvent.ACTION_DOWN && e.repeatCount == 0) s.handleBack { finish() }
                true
            } else false
        }, onFirstSize = {})
        root.addView(s.webView, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        setContentView(root)
        s.webView.requestFocus()
        s.load("app")
        s.syncRemote()
        UpdateChecker.checkOnLaunch(this)
    }

    override fun onResume() { super.onResume(); session?.resume(); session?.syncRemote() }
    override fun onPause() { session?.pause(); super.onPause() }
    override fun onDestroy() { session?.destroy(); super.onDestroy() }
}
