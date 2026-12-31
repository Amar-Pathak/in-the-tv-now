package com.amarpathak.tvdog

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.os.Build
import android.provider.Settings

/**
 * Hears what Android says about an update: it has a question for you, it failed, or this is the new
 * version.
 */
class Updated : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_MY_PACKAGE_REPLACED) { // he is back on his own
            if (Memory(context).let { it.ready && it.on } && Settings.canDrawOverlays(context))
                Intent(context, DogService::class.java).let {
                    if (Build.VERSION.SDK_INT >= 26) context.startForegroundService(it)
                    else context.startService(it)
                }
            return
        }
        if (intent.action != ANSWER) return
        when (
            val status =
                intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)
        ) {
            PackageInstaller.STATUS_PENDING_USER_ACTION ->
                question(intent)?.let {
                    context.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                }
            PackageInstaller.STATUS_SUCCESS -> return
            else -> Updates.of(context).answered(status == PackageInstaller.STATUS_FAILURE_ABORTED)
        }
    }

    private fun question(intent: Intent): Intent? =
        if (Build.VERSION.SDK_INT >= 33)
            intent.getParcelableExtra(Intent.EXTRA_INTENT, Intent::class.java)
        else @Suppress("DEPRECATION") intent.getParcelableExtra(Intent.EXTRA_INTENT)

    companion object {
        const val ANSWER = "com.amarpathak.tvdog.ANSWER"
    }
}
