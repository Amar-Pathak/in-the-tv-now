package com.amarpathak.tvdog

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.content.res.Configuration
import android.graphics.drawable.Icon
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.provider.Settings
import android.util.Log
import android.view.WindowManager
import java.io.IOException
import java.util.Calendar
import kotlin.math.max
import org.json.JSONArray
import org.json.JSONObject

/** Keeps the dogs walking over other apps, and talks to the other screens on the WiFi. */
class DogService : Service(), DogWindow.Ear {
    private lateinit var memory: Memory
    private lateinit var roam: Roam
    private var link: Link? = null
    private val id =
        String(
            CharArray(16) { "abcdefghijklmnopqrstuvwxyz0123456789".random() }
        ) // new every time, says nothing about you
    private var window: DogWindow? = null
    private var dogs = emptyList<Shown>()
    private val main = Handler(Looper.getMainLooper())
    private var screenOn = true
    private var offAt = 0L
    private var darkAt = 0L
    private var doorUntil = 0L
    private var noiseUntil = 0L
    private var loud = false
    private var lit = 0
    private var nearAt = 0L
    private var pageReady = false
    private val now
        get() = SystemClock.elapsedRealtime()

    private val updates by lazy { Updates.of(this) }
    private var brought = false
    private var ticks = 0
    private var seen = 0
    private val shake by lazy { Shake(this) { window?.hear("feel", "'shake'") } }
    private val cinema by lazy { Cinema(this) }

    /**
     * Once a second. It takes three seconds of film to call the dogs, and five without one to let
     * them go, so a pause between two clips changes nothing.
     */
    private fun lookForFilm() {
        if (now < noiseUntil) return // that is him
        (memory.sound && cinema.quiet()).let {
            if (it != loud) {
                loud = it
                share()
            }
        }
        seen = if (roam.active && cinema.playing()) minOf(seen + 1, 5) else maxOf(seen - 1, 0)
        val film = if (roam.film) seen > 0 else seen >= 3
        if (film == roam.film) return
        Log.i(TAG, if (film) "a film is on" else "the film is over")
        if (film) seen = 5
        roam.film = film
        share()
    }

    /** Another screen turned on nearby, and he hears it. Not more than once in ten minutes. */
    private fun lookAround() {
        val n = roam.lit
        if (n > lit && now - nearAt > 10 * 60_000) {
            nearAt = now
            window?.hear("feel", "'near'")
        }
        lit = n
    }

    private fun lookForUpdate() {
        if (!memory.ready || !memory.on || !memory.tell) return
        roam.app = updates.newest
        updates.check(roam.newestApp)
    }

    /**
     * While you look at the app they are in there, so nobody is in two places. With the door closed
     * nobody walks over the TV.
     */
    private val covered
        get() = inApp || isTv && !roam.open

    private val isTv by lazy { isTv(this) }

    private val heartbeat =
        object : Runnable {
            override fun run() {
                if (ticks++ % 10 == 0) lookForFilm()
                if (ticks % 600 == 50) lookForUpdate()
                if (brought != updates.bring) {
                    brought = updates.bring
                    share()
                }
                roam.tick(now)
                connect()
                lookAround()
                if (!memory.on && roam.silent && now - offAt > 2500) {
                    stopSelf()
                    return
                }
                main.postDelayed(this, 100)
            }
        }

    private val screenEvents =
        object : BroadcastReceiver() {
            override fun onReceive(context: Context, intent: Intent) {
                screenOn = intent.action == Intent.ACTION_SCREEN_ON
                active()
                if (!screenOn) darkAt = now
                else if (darkAt > 0 && now - darkAt > 2 * 3600_000L) window?.hear("feel", "'greet'")
            }
        }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            Memory(this).change(JSONObject().put("on", false))
            if (running == null) stopSelf() else changed()
            return START_NOT_STICKY
        }
        showNotification()
        if (!Settings.canDrawOverlays(this)) stopSelf() else if (running == null) begin()
        return START_NOT_STICKY
    }

    private fun showNotification() {
        if (Build.VERSION.SDK_INT >= 26)
            getSystemService(NotificationManager::class.java)
                .createNotificationChannel(
                    NotificationChannel(
                        CHANNEL,
                        getString(R.string.channel),
                        NotificationManager.IMPORTANCE_LOW,
                    )
                )
        val stop =
            PendingIntent.getService(
                this,
                0,
                Intent(this, DogService::class.java).setAction(ACTION_STOP),
                PendingIntent.FLAG_IMMUTABLE,
            )
        val open =
            PendingIntent.getActivity(
                this,
                1,
                Intent(this, MainActivity::class.java),
                PendingIntent.FLAG_IMMUTABLE,
            )
        val notification =
            (if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, CHANNEL)
                else @Suppress("DEPRECATION") Notification.Builder(this))
                .setSmallIcon(R.drawable.paw)
                .setContentTitle(getString(R.string.notification))
                .setContentIntent(open)
                .setOngoing(true)
                .addAction(
                    Notification.Action.Builder(
                            Icon.createWithResource(this, R.drawable.paw),
                            getString(R.string.stop),
                            stop,
                        )
                        .build()
                )
                .build()
        if (Build.VERSION.SDK_INT >= 34)
            startForeground(1, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        else startForeground(1, notification)
    }

    private fun begin() {
        running = this
        memory = Memory(this)
        screenOn = getSystemService(PowerManager::class.java).isInteractive
        roam =
            Roam(
                id,
                send = { link?.send(it) },
                show = {
                    dogs = it
                    share()
                },
                stay = { stayFor(hour()) },
                touched = { memory.touch() },
                kind = if (isTv(this)) "tv" else "phone",
            )
        registerReceiver(
            screenEvents,
            IntentFilter(Intent.ACTION_SCREEN_OFF).apply { addAction(Intent.ACTION_SCREEN_ON) },
        )
        nearAt = now - 9 * 60_000
        changed()
        heartbeat.run()
    }

    /** With the door closed nothing listens. */
    private fun connect() {
        if (roam.silent) {
            link?.close()
            link = null
            return
        }
        if (link != null) return
        link =
            try {
                Link(this) { m, from ->
                    val before = roam.others
                    roam.receive(m, now, from).also {
                        if (roam.others != before) Log.i(TAG, "screens on the WiFi: ${roam.others}")
                    }
                }
            } catch (e: IOException) {
                Log.w(TAG, "no WiFi link yet: ${e.message}")
                null
            }
    }

    /** You changed something in the app. */
    fun changed() {
        memory = Memory(this)
        val wasOpen = roam.open
        if (!memory.on) {
            if (offAt == 0L) offAt = now
            updates.stop()
        } else offAt = 0L
        if (!memory.tell) {
            updates.forget()
            roam.app = null
        }
        roam.look = memory.look
        roam.name = cleanName(memory.name)
        roam.hasDog = memory.ready && memory.hasDog
        roam.open = memory.ready && memory.on && memory.open
        roam.room = room()
        roam.refresh()
        share()
        if (wasOpen != roam.open && !isTv && memory.on) {
            doorUntil = now + 2000
            active()
            main.postDelayed({ active() }, 2100)
        }
        if (wasOpen != roam.open && !isTv && memory.on)
            window?.hear(
                "door",
                JSONObject()
                    .put("open", roam.open)
                    .put("left", true)
                    .put("right", true)
                    .put("kind", if (memory.hasDog) memory.look.take(1) else "D")
                    .toString(),
            )
    }

    /** About one dog for every 1.2 dog lengths, and always at least one visitor. */
    private fun room(): Int {
        val m = resources.displayMetrics
        val tall = minOf(m.heightPixels * .252f, m.widthPixels * .31f)
        return max(1, minOf(8, (m.widthPixels / (tall * 1.7f)).toInt()))
    }

    private fun active() {
        val out = screenOn && dogs.isNotEmpty() && !covered
        roam.active = screenOn && memory.on
        window?.show(out || screenOn && now < doorUntil)
        shake.listen(out && !isTv)
    }

    /** Tells the window which dogs are here. */
    private fun share() {
        Log.i(
            TAG,
            "here now: " +
                dogs
                    .joinToString {
                        (if (it.home == id) "my dog" else "a visitor") +
                            (if (it.leaving) " leaving" else "") +
                            (it.stage?.let { s -> " $s" } ?: "") +
                            (it.side?.let { s -> ", came in on the $s" } ?: "")
                    }
                    .ifEmpty { "nobody" },
        )
        if (covered)
            dogs
                .filter { it.leaving }
                .forEach {
                    main.post { roam.ranOff(it.home, it.trip, now, "left") }
                } // he runs out of the app's own room
        if (dogs.isNotEmpty() && window == null && !covered) {
            pageReady = false
            window = DogWindow(this, getSystemService(WindowManager::class.java), this)
        }
        if (pageReady) window?.hear("dogs", news())
        active()
    }

    private fun news(): String {
        val list = JSONArray()
        for (d in dogs) list.put(
            JSONObject()
                .put("home", d.home)
                .put("trip", d.trip)
                .put("leaving", d.leaving)
                .putOpt("look", d.look)
                .putOpt("toy", d.toy)
                .putOpt("stage", d.stage)
                .putOpt("side", d.side)
                .putOpt("name", d.name)
                .putOpt("kind", d.kind)
                .put("mine", d.home == id)
                .put(
                    "lonely",
                    d.home == id && System.currentTimeMillis() - memory.touched > 24 * 3600_000L,
                )
        )
        val dark =
            isTv(this) ||
                resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK ==
                    Configuration.UI_MODE_NIGHT_YES
        return JSONObject()
            .put("dogs", list)
            .put("next", JSONObject().put("left", false).put("right", false))
            .put("dark", dark)
            .put("away", covered || !memory.on)
            .put("inside", covered)
            .put("open", memory.open)
            .put("loud", loud && !roam.film)
            .put("friends", JSONArray(memory.friends))
            .put("film", roam.film)
            .put("filmSide", JSONObject.NULL)
            .put("quiet", false)
            .put("hints", 63)
            .putOpt(
                "update",
                if (updates.bring && !isTv) updates.newest.removeSuffix(".0") else null,
            )
            .put("hour", JSONObject.NULL)
            .toString()
    }

    override fun ready() {
        pageReady = true
        share()
    }

    override fun ranOff(home: String, trip: Long, side: String?) {
        Log.i(TAG, "he went out on the ${side ?: "?"}")
        roam.ranOff(home, trip, now, side)
    }

    override fun thrown(home: String, trip: Long, toy: String) {
        roam.thrown(home, trip, toy, now)
    }

    override fun playing(home: String, trip: Long, you: Boolean) = roam.keep(home, trip, now, you)

    override fun canFetch(home: String) = roam.canFetch(home)

    override fun broken() {
        main.post {
            window?.remove()
            window = null
            share()
        }
    } // Android took the page away to save memory

    override fun seeUpdate() =
        startActivity(
            Intent(this, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                .putExtra(MainActivity.GO, "update")
        )

    fun callHome() = roam.callHome(now)

    fun call(home: String, here: Boolean) = roam.call(home, here, now)

    override fun met(who: String) = memory.met(who)

    override fun noise(secs: Double) {
        noiseUntil = now + (secs.coerceIn(0.0, 10.0) * 1000).toLong() + 500
    }

    fun state(): JSONObject =
        JSONObject()
            .put("home", !memory.hasDog || roam.isHome)
            .put("silent", roam.silent)
            .put("others", roam.others)
            .putOpt("on", roam.visiting)
            .put(
                "nearby",
                JSONArray(
                    roam
                        .nearby()
                        .sortedBy { it.home }
                        .map {
                            JSONObject()
                                .put("home", it.home)
                                .putOpt("look", it.look)
                                .putOpt("name", it.name)
                                .putOpt("on", it.on)
                                .put("here", it.here)
                        }
                ),
            )

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        if (running == null) return
        roam.room = room()
        window?.screenTurned()
        share()
    }

    override fun onDestroy() {
        if (running != null) {
            running = null
            main.removeCallbacksAndMessages(null)
            unregisterReceiver(screenEvents)
            shake.listen(false)
            roam.bye()
            link?.close()
            window?.remove()
        }
        super.onDestroy()
    }

    companion object {
        const val ACTION_STOP = "stop"
        private const val CHANNEL = "dog"
        private const val TAG = "InTheTV"
        var running: DogService? = null
            private set

        private var inApp = false

        /** You opened or left the app. */
        fun inApp(yes: Boolean) {
            inApp = yes
            running?.share()
        }

        private fun hour() =
            Calendar.getInstance().let {
                it.get(Calendar.HOUR_OF_DAY) + it.get(Calendar.MINUTE) / 60.0
            }

        private val PLAY =
            listOf(
                0.0 to 0.0,
                6.0 to .2,
                8.0 to .8,
                10.0 to .45,
                11.0 to .3,
                16.0 to .3,
                17.5 to 1.0,
                20.0 to 1.0,
                22.0 to .25,
                24.0 to 0.0,
            )

        /**
         * How long he stays on one screen at least, the same as in day.js: about a minute in the
         * evening, several minutes by day.
         */
        fun stayFor(hour: Double): Long {
            val i = (0..PLAY.size - 2).first { hour <= PLAY[it + 1].first }
            val (a, b) = PLAY[i] to PLAY[i + 1]
            val play = a.second + (b.second - a.second) * (hour - a.first) / (b.first - a.first)
            return (1000 * (45 + 240 * (1 - play))).toLong()
        }
    }
}
