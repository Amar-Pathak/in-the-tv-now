package com.amarpathak.tvdog

import android.Manifest
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.ActivityInfo
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.Gravity
import android.view.KeyEvent
import android.view.WindowInsets
import android.view.WindowManager
import android.view.inputmethod.InputMethodManager
import android.webkit.JavascriptInterface
import android.widget.FrameLayout
import android.widget.TextView
import android.window.OnBackInvokedDispatcher
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

/** The app's own screens: pick a dog, make him yours, home and settings. */
class MainActivity : Activity() {
    private lateinit var memory: Memory
    private lateinit var page: Page
    private val tv by lazy { isTv(this) }
    private val main = Handler(Looper.getMainLooper())
    private var told = ""
    private var pageReady = false
    private var go: String? = null
    private val updates by lazy { Updates.of(this) }

    private val tell =
        object : Runnable {
            override fun run() {
                val now = state()
                if (pageReady && now != told) {
                    told = now
                    page.run("phone.hear('state',$now)")
                }
                if (pageReady && go != null) {
                    go = null
                    page.run("phone.hear('go','update')")
                }
                main.postDelayed(this, 200)
            }
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        memory = Memory(this)
        go = intent.getStringExtra(GO)
        if (tv) window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_NOTHING)
        else requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
        page = Page(this, if (tv) "tv.html" else "setup.html", Bridge()) { recreate() }
        page.setBackgroundColor(Color.TRANSPARENT)
        val frame =
            FrameLayout(this).apply {
                setBackgroundColor(getColor(R.color.page))
                addView(page)
            }
        page.requestFocus()
        oldWebView(this)?.let { frame.addView(tooOld(it)) }
        if (Build.VERSION.SDK_INT >= 30)
            frame.setOnApplyWindowInsetsListener { v, insets ->
                val bars =
                    insets.getInsets(
                        WindowInsets.Type.systemBars() or
                            WindowInsets.Type.displayCutout() or
                            if (tv) 0 else WindowInsets.Type.ime()
                    )
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom)
                WindowInsets.CONSUMED
            }
        setContentView(frame)
        if (Build.VERSION.SDK_INT >= 33)
            onBackInvokedDispatcher.registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                ::back,
            )
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        intent.getStringExtra(GO)?.let { go = it }
    }

    private fun tooOld(version: String) =
        TextView(this).apply {
            text = getString(R.string.too_old, version)
            textSize = 22f
            gravity = Gravity.CENTER
            setPadding(80, 40, 80, 40)
            setTextColor(Color.BLACK)
            setBackgroundColor(getColor(R.color.page))
        }

    /** The remote. The page decides where each button goes. */
    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        val way = if (tv) REMOTE[event.keyCode] else null
        if (way == null) return super.dispatchKeyEvent(event)
        if (event.action == KeyEvent.ACTION_DOWN && (way != "ok" || event.repeatCount == 0))
            page.run("phone.remote('$way')")
        return true
    }

    @Deprecated("Used by Android before 13") override fun onBackPressed() = back()

    private fun back() =
        page.evaluateJavascript("globalThis.goBack?.()") { if (it != "true") moveTaskToBack(true) }

    override fun onResume() {
        super.onResume()
        memory = Memory(this)
        DogService.inApp(true)
        start()
        tell.run()
    }

    override fun onPause() {
        main.removeCallbacks(tell)
        DogService.inApp(false)
        super.onPause()
    }

    override fun onDestroy() {
        main.removeCallbacksAndMessages(null)
        page.destroy()
        super.onDestroy()
    }

    /** He walks as soon as he is set up and Android allows it. */
    private fun start() {
        if (
            memory.ready &&
                memory.on &&
                DogService.running == null &&
                Settings.canDrawOverlays(this)
        )
            Intent(this, DogService::class.java).let {
                if (Build.VERSION.SDK_INT >= 26) startForegroundService(it) else startService(it)
            }
    }

    private fun mayNotify() =
        Build.VERSION.SDK_INT < 33 ||
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) ==
                PackageManager.PERMISSION_GRANTED

    private fun state(): String {
        val can = Settings.canDrawOverlays(this)
        val needs = JSONArray()
        if (!can) needs.put("allow")
        if (!tv && !mayNotify() && !memory.askedNotify) needs.put("notify")
        val s =
            DogService.running?.state()
                ?: JSONObject()
                    .put("home", true)
                    .put("silent", true)
                    .put("others", 0)
                    .put("nearby", JSONArray())
        return s.put("ready", memory.ready)
            .put("hasDog", memory.hasDog)
            .put("name", memory.name)
            .put("look", memory.look)
            .put("on", memory.on)
            .put("sound", memory.sound)
            .put("open", memory.open)
            .put("warned", true)
            .put("problem", "")
            .put("tell", memory.tell)
            .put("version", updates.version)
            .put("update", updates.state())
            .put("canWalk", can)
            .put("needs", needs)
            .toString()
    }

    override fun onRequestPermissionsResult(
        code: Int,
        names: Array<out String>,
        results: IntArray,
    ) {
        super.onRequestPermissionsResult(code, names, results)
        memory.notifyAsked()
    }

    private inner class Bridge {
        private fun soon(f: () -> Unit) {
            main.post { if (!isDestroyed) f() }
        }

        @JavascriptInterface
        fun ready() = soon {
            pageReady = true
            told = ""
        }

        @JavascriptInterface
        fun change(news: String) = soon {
            try {
                memory.change(JSONObject(news))
            } catch (e: JSONException) {
                return@soon
            }
            DogService.running?.changed()
            start()
        }

        @JavascriptInterface fun callHome() = soon { DogService.running?.callHome() }

        @JavascriptInterface
        fun call(home: String, here: Boolean) = soon { DogService.running?.call(home, here) }

        @JavascriptInterface fun close() = soon { moveTaskToBack(true) }

        @JavascriptInterface
        fun skip(what: String) = soon { if (what == "notify") memory.notifyAsked() }

        @JavascriptInterface
        fun update(what: String) = soon {
            when (what) {
                "get" -> updates.get()
                "stop" -> updates.stop()
                "install" -> updates.install()
                "seen" -> updates.seen()
                "later" -> {
                    updates.later()
                    page.run("phone.hear('go','home')")
                }
                "page" ->
                    try {
                        updates.page?.let {
                            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(it)))
                        }
                    } catch (e: ActivityNotFoundException) {
                        return@soon
                    }
            }
        }

        @JavascriptInterface
        fun keyboard(yes: Boolean) = soon {
            val keys = getSystemService(InputMethodManager::class.java)
            if (yes) {
                page.requestFocus()
                keys.showSoftInput(page, 0)
            } else keys.hideSoftInputFromWindow(page.windowToken, 0)
        }

        @JavascriptInterface
        fun ask(what: String) = soon {
            if (what == "notify" && Build.VERSION.SDK_INT >= 33)
                requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
            if (what != "allow") return@soon
            for (intent in
                listOf(
                    Intent(
                        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        Uri.parse("package:$packageName"),
                    ),
                    Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION),
                )) {
                try {
                    startActivity(intent)
                    return@soon
                } catch (e: ActivityNotFoundException) {
                    continue
                } catch (e: SecurityException) {
                    continue
                }
            }
            if (tv) page.run("phone.noPage()")
        }
    }

    companion object {
        const val GO = "go"
        private val REMOTE =
            mapOf(
                KeyEvent.KEYCODE_DPAD_UP to "up",
                KeyEvent.KEYCODE_DPAD_DOWN to "down",
                KeyEvent.KEYCODE_DPAD_LEFT to "left",
                KeyEvent.KEYCODE_DPAD_RIGHT to "right",
                KeyEvent.KEYCODE_DPAD_CENTER to "ok",
                KeyEvent.KEYCODE_ENTER to "ok",
                KeyEvent.KEYCODE_NUMPAD_ENTER to "ok",
                KeyEvent.KEYCODE_BUTTON_A to "ok",
            )
    }
}
