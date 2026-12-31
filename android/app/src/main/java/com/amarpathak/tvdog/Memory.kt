package com.amarpathak.tvdog

import android.content.Context
import org.json.JSONObject

/**
 * What this phone remembers: your dog, whether he is switched on, the door, which dogs met here and
 * when you last touched him. Stays on this phone.
 */
class Memory(context: Context) {
    private val store = context.getSharedPreferences("dog", Context.MODE_PRIVATE)
    var ready = store.getBoolean("ready", false)
        private set

    var hasDog = store.getBoolean("hasDog", true)
        private set

    var name = store.getString("name", "")!!
        private set

    var look = store.getString("look", START)!!.takeIf { LOOK.matches(it) } ?: START
        private set

    var on = store.getBoolean("on", true)
        private set

    var sound = store.getBoolean("sound", true)
        private set

    var open = store.getBoolean("open", true)
        private set

    var tell = store.getBoolean("tell", true)
        private set

    var askedNotify = store.getBoolean("askedNotify", false)
        private set

    var touched = store.getLong("touched", 0)
        private set

    fun change(news: JSONObject) {
        (news.opt("ready") as? Boolean)?.let { ready = it }
        (news.opt("hasDog") as? Boolean)?.let { hasDog = it }
        (news.opt("open") as? Boolean)?.let { open = it }
        (news.opt("on") as? Boolean)?.let { on = it }
        (news.opt("sound") as? Boolean)?.let { sound = it }
        (news.opt("tell") as? Boolean)?.let { tell = it }
        (news.opt("name") as? String)?.let { name = cleanName(it).orEmpty() }
        (news.opt("look") as? String)?.takeIf { LOOK.matches(it) }?.let { look = it }
        if (ready && touched == 0L) touched = System.currentTimeMillis()
        save()
    }

    fun notifyAsked() {
        askedNotify = true
        save()
    }

    /** Pairs of dogs who have met here. The newest are at the end. */
    val friends
        get() = store.getString("friends", "")!!.split('\n').filter { it.isNotEmpty() }

    fun met(who: String) {
        if (who.length > 100 || who.any { it.isISOControl() } || who in friends) return
        store.edit().putString("friends", (friends + who).takeLast(60).joinToString("\n")).apply()
    }

    fun touch() {
        val now = System.currentTimeMillis()
        val late = now - touched > 60_000
        touched = now
        if (late) save()
    }

    private fun save() =
        store
            .edit()
            .putBoolean("ready", ready)
            .putBoolean("hasDog", hasDog)
            .putBoolean("on", on)
            .putBoolean("sound", sound)
            .putBoolean("open", open)
            .putBoolean("tell", tell)
            .putBoolean("askedNotify", askedNotify)
            .putString("name", name)
            .putString("look", look)
            .putLong("touched", touched)
            .apply()

    private companion object {
        const val START = "D.0.0.0.0."
    }
}
