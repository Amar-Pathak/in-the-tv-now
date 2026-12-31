package com.amarpathak.tvdog

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageInstaller
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.util.Base64
import android.util.Log
import java.io.File
import java.io.IOException
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.Executors
import org.json.JSONArray
import org.json.JSONObject

/**
 * New versions: looks on my GitHub page for one, fetches it when you say so, and hands it to
 * Android, which asks you. Use from the main thread.
 */
class Updates private constructor(private val context: Context) {
    enum class At {
        NONE,
        NEWS,
        LOADING,
        READY,
        DONE,
        STOPPED,
    }

    val version: String =
        context.packageManager.getPackageInfo(context.packageName, 0).versionName.orEmpty()
    var at = At.NONE
        private set

    private var found: Release? = null
    @Volatile private var got = 0L
    @Volatile private var stopped = false
    private var busy = false
    private var triedAt = 0L
    private val main = Handler(Looper.getMainLooper())
    private val worker = Executors.newSingleThreadExecutor()
    private val store = context.getSharedPreferences("update", Context.MODE_PRIVATE)
    private val file = File(context.cacheDir, "update.apk")
    private val about =
        JSONObject(context.assets.open("release.json").use { it.reader().readText() })
    private val key = Base64.decode(about.getString("key"), Base64.DEFAULT)
    val page =
        testPage()
            ?: about
                .getString("repo")
                .takeIf { it.isNotEmpty() }
                ?.let {
                    "https://github.com/$it/releases"
                } // without a page he never looks for updates

    val newest
        get() = found?.version ?: version

    /** He only brings the news until you say it can wait. */
    val bring
        get() =
            at in listOf(At.NEWS, At.READY) &&
                !(store.getString("skip", "") == newest &&
                    System.currentTimeMillis() < store.getLong("skipUntil", 0))

    init {
        file.delete()
        val before = store.getString("version", version)
        if (before != version) at = At.DONE else take(store.getString("note", "").orEmpty())
        store.edit().putString("version", version).apply()
    }

    fun state(): JSONObject {
        val s =
            JSONObject()
                .put("at", at.name.lowercase())
                .put("bring", bring)
                .put("version", if (at == At.DONE) version else newest)
        found?.let { s.put("notes", JSONArray(it.notes)).put("size", it.size).put("got", got) }
        return s
    }

    private fun take(text: String) {
        val r = Release.read(text, key) { Base64.decode(it, Base64.DEFAULT) } ?: return
        if (newer(r.version, newest)) {
            found = r
            at = At.NEWS
            Log.i(TAG, "version ${r.version} is out")
        }
    }

    /** Once a day. told: another device knows a version we don't, so it is worth a look now. */
    fun check(told: String?) {
        val now = System.currentTimeMillis()
        if (
            page == null ||
                busy ||
                at == At.LOADING ||
                at == At.READY ||
                now - triedAt in 0 until HOUR
        )
            return
        if (
            now - store.getLong("checkedAt", 0) in 0 until DAY &&
                !(told != null && newer(told, newest))
        )
            return
        triedAt = now
        busy = true
        worker.execute {
            val text =
                try {
                    open("$page/latest/download/update.json") {
                        it.readNBytesUpTo(10_000).decodeToString()
                    }
                } catch (e: NoFile) {
                    ""
                } catch (e: IOException) {
                    null
                }
            main.post {
                busy = false
                if (text == null) return@post // no internet, so he looks again in an hour
                store.edit().putLong("checkedAt", now).putString("note", text).apply()
                take(text)
            }
        }
    }

    fun get() {
        val r = found ?: return
        if (busy || at == At.LOADING || at == At.READY) return
        at = At.LOADING
        got = 0
        stopped = false
        busy = true
        worker.execute {
            val good =
                try {
                    fetch(r)
                    true
                } catch (e: IOException) {
                    Log.w(TAG, "the download stopped: ${e.message}")
                    file.delete()
                    false
                }
            main.post {
                busy = false
                if (at == At.LOADING)
                    at = if (good) At.READY else if (stopped) At.NEWS else At.STOPPED
            }
        }
    }

    private fun fetch(r: Release) =
        open("$page/download/v${r.version}/In-the-TV-now.apk") { from ->
            val hash = MessageDigest.getInstance("SHA-256")
            val bytes = ByteArray(64 * 1024)
            file.outputStream().use { to ->
                while (true) {
                    val n = from.read(bytes)
                    if (n < 0) break
                    got += n
                    if (stopped || got > r.size)
                        throw IOException(if (stopped) "you stopped it" else "too big")
                    hash.update(bytes, 0, n)
                    to.write(bytes, 0, n)
                }
            }
            if (got != r.size || hash.digest().joinToString("") { "%02x".format(it) } != r.sha256)
                throw IOException("not the file I made")
        }

    private class NoFile : IOException()

    private fun <T> open(url: String, use: (InputStream) -> T): T {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 20_000
        c.readTimeout = 30_000
        c.setRequestProperty(
            "User-Agent",
            "In the TV now",
        ) // Android would send the model of the phone
        try {
            if (c.responseCode == 404) throw NoFile()
            if (c.responseCode != 200) throw IOException("answer ${c.responseCode}")
            return c.inputStream.use(use)
        } finally {
            c.disconnect()
        }
    }

    private fun InputStream.readNBytesUpTo(most: Int): ByteArray {
        val all = ByteArray(most)
        var n = 0
        while (n < most) {
            val k = read(all, n, most - n)
            if (k < 0) break
            n += k
        }
        return all.copyOf(n)
    }

    fun stop() {
        stopped = true
    }

    fun later() {
        store
            .edit()
            .putString("skip", newest)
            .putLong("skipUntil", System.currentTimeMillis() + if (at == At.READY) DAY else 7 * DAY)
            .apply()
        if (at == At.STOPPED) at = At.NEWS
    }

    fun seen() {
        at = At.NONE
        take(store.getString("note", "").orEmpty())
    }

    fun forget() {
        stop()
        found = null
        at = At.NONE
    }

    /**
     * Android shows its own question and does the rest. It only takes an app with the same
     * signature.
     */
    fun install() {
        if (at != At.READY || busy) return
        busy = true
        worker.execute {
            val asked =
                try {
                    val installer = context.packageManager.packageInstaller
                    for (old in installer.mySessions) installer.abandonSession(old.sessionId)
                    val id =
                        installer.createSession(
                            PackageInstaller.SessionParams(
                                    PackageInstaller.SessionParams.MODE_FULL_INSTALL
                                )
                                .apply {
                                    setAppPackageName(context.packageName)
                                    setSize(file.length())
                                }
                        )
                    installer.openSession(id).use { s ->
                        s.openWrite("app", 0, file.length()).use { to ->
                            file.inputStream().use { it.copyTo(to) }
                            s.fsync(to)
                        }
                        val flags =
                            PendingIntent.FLAG_UPDATE_CURRENT or
                                if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0
                        s.commit(
                            PendingIntent.getBroadcast(
                                    context,
                                    id,
                                    Intent(context, Updated::class.java).setAction(Updated.ANSWER),
                                    flags,
                                )
                                .intentSender
                        )
                    }
                    true
                } catch (e: IOException) {
                    Log.w(TAG, "could not install: ${e.message}")
                    false
                } catch (e: SecurityException) {
                    Log.w(TAG, "could not install: ${e.message}")
                    false
                }
            main.post {
                busy = false
                if (!asked) at = At.STOPPED
            }
        }
    }

    /** You said no, or it went wrong. */
    fun answered(cancelled: Boolean) {
        if (!cancelled) at = At.STOPPED
    }

    /** A page on my own PC, to try an update before it is out. Only in test builds. */
    private fun testPage() =
        if (context.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE == 0) null
        else File(context.filesDir, "update-from").takeIf { it.exists() }?.readText()?.trim()

    companion object {
        private const val TAG = "InTheTV"
        private const val HOUR = 3600_000L
        private const val DAY = 24 * HOUR
        private var one: Updates? = null

        fun of(context: Context) = one ?: Updates(context.applicationContext).also { one = it }
    }
}
