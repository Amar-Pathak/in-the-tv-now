package com.amarpathak.tvdog

import android.content.Context
import android.content.res.Configuration
import android.media.AudioAttributes
import android.media.AudioManager
import android.os.Build

/**
 * Is a film on? It only asks Android whether media is playing, not what it is or which app plays
 * it.
 */
class Cinema(private val context: Context) {
    private val audio = context.getSystemService(AudioManager::class.java)
    private val tv = isTv(context)

    /** May he be heard now? Not over your music, not during a call, and not on a silent phone. */
    fun quiet() =
        !audio.isMusicActive &&
            audio.mode == AudioManager.MODE_NORMAL &&
            (tv || audio.ringerMode == AudioManager.RINGER_MODE_NORMAL)

    fun playing(): Boolean {
        if (
            !tv &&
                context.resources.configuration.orientation != Configuration.ORIENTATION_LANDSCAPE
        )
            return false // a phone lies on its side for a film
        if (Build.VERSION.SDK_INT < 26) return tv && audio.isMusicActive
        val on = audio.activePlaybackConfigurations.map { it.audioAttributes }
        return if (tv) audio.isMusicActive || on.any { it.usage == AudioAttributes.USAGE_MEDIA }
        else
            on.any {
                it.usage == AudioAttributes.USAGE_MEDIA &&
                    it.contentType == AudioAttributes.CONTENT_TYPE_MOVIE
            }
    }
}
