package com.amarpathak.tvdog

import android.annotation.SuppressLint
import android.content.Context
import android.util.Log
import android.webkit.ConsoleMessage
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import java.io.IOException

/**
 * Shows one of the app's own pages. They come from inside the app, and nothing else can be loaded.
 */
@SuppressLint("SetJavaScriptEnabled", "JavascriptInterface")
class Page(context: Context, name: String, bridge: Any, private val broken: () -> Unit = {}) :
    WebView(context) {
    init {
        settings.javaScriptEnabled = true
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        settings.mediaPlaybackRequiresUserGesture = false
        settings.textZoom = 100
        isVerticalScrollBarEnabled = false
        isHorizontalScrollBarEnabled = false
        overScrollMode = OVER_SCROLL_NEVER
        webViewClient =
            object : WebViewClient() {
                override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest) =
                    serve(request)

                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) =
                    true

                override fun onRenderProcessGone(
                    view: WebView,
                    detail: android.webkit.RenderProcessGoneDetail,
                ): Boolean {
                    broken()
                    return true
                }
            }
        webChromeClient =
            object : WebChromeClient() {
                override fun onConsoleMessage(m: ConsoleMessage): Boolean {
                    Log.w("InTheTV", "${m.message()} (${m.sourceId()}:${m.lineNumber()})")
                    return true
                }
            }
        addJavascriptInterface(bridge, "app")
        loadUrl("https://$HOST/phone/$name")
    }

    private fun serve(request: WebResourceRequest): WebResourceResponse {
        val path = request.url.path.orEmpty().trimStart('/')
        val type =
            when (path.substringAfterLast('.')) {
                "html" -> "text/html"
                "js" -> "text/javascript"
                "css" -> "text/css"
                "woff2" -> "font/woff2"
                "wav" -> "audio/wav"
                else -> null
            }
        try {
            if (request.url.host == HOST && type != null && ".." !in path)
                return WebResourceResponse(type, "utf-8", context.assets.open(path))
        } catch (e: IOException) {
            Log.w("InTheTV", "no page $path")
        }
        return WebResourceResponse(
            "text/plain",
            "utf-8",
            404,
            "Not found",
            emptyMap(),
            "".byteInputStream(),
        )
    }

    fun run(script: String) = evaluateJavascript(script, null)

    private companion object {
        const val HOST = "dog.local"
    }
}
