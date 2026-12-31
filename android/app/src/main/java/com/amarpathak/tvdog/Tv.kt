package com.amarpathak.tvdog

import android.app.UiModeManager
import android.content.Context
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.os.Build
import android.webkit.WebSettings
import android.webkit.WebView

/** The same app runs on phones and on TVs. */
fun isTv(context: Context) =
    context.getSystemService(UiModeManager::class.java).currentModeType ==
        Configuration.UI_MODE_TYPE_TELEVISION ||
        context.packageManager.hasSystemFeature(PackageManager.FEATURE_LEANBACK)

/** He is drawn by Android System WebView. An old TV can have one from before what he needs. */
fun oldWebView(context: Context): String? {
    val version =
        (if (Build.VERSION.SDK_INT >= 26) WebView.getCurrentWebViewPackage()?.versionName
        else
            Regex("Chrome/([0-9.]+)")
                .find(WebSettings.getDefaultUserAgent(context))
                ?.groupValues
                ?.get(1)) ?: return "none"
    return version.takeIf { (it.substringBefore('.').toIntOrNull() ?: return null) < 92 }
}
