package com.amarpathak.tvdog

import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

const val MAX_BYTES = 1200
const val MAX_PEERS = 20
private val ID = Regex("[a-z0-9]{16}")
val LOOK = Regex("[DS]\\.[0-3]\\.[0-5]\\.[0-3]\\.[0-3]\\.[^\\p{C}\\p{Z}<>&]{0,2}")
private val TOYS = setOf("ball", "frisbee")
private val SIDES = setOf("left", "right")
private val KINDS = setOf("pc", "phone", "tv")
private val STAGES = setOf("out", "seek", "back")

data class DogAt(
    val at: String,
    val trip: Long,
    val leaving: Boolean,
    val look: String? = null,
    val toy: String? = null,
    val stage: String? = null,
    val side: String? = null,
    val name: String? = null,
)

data class Left(val home: String, val trip: Long, val side: String? = null)

data class Ask(val home: String, val trip: Long, val toy: String)

data class Keep(val home: String, val trip: Long, val touched: Boolean)

data class Call(val home: String, val here: Boolean)

data class Message(
    val id: String,
    val n: Long,
    val open: Boolean = false,
    val active: Boolean = false,
    val bye: Boolean = false,
    val hears: Set<String> = emptySet(),
    val dog: DogAt? = null,
    val left: Left? = null,
    val ask: Ask? = null,
    val keep: Keep? = null,
    val film: Boolean = false,
    val kind: String? = null,
    val call: Call? = null,
    val app: String? = null,
)

fun isToy(v: Any?) = v in TOYS

private val HIDDEN = Regex("[\\p{C}<>&]")
private val PILE = Regex("(\\p{M}{3})\\p{M}+")

private val VERSION = Regex("\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}")

fun isVersion(v: Any?) = v is String && VERSION.matches(v)

fun newer(a: String, b: String): Boolean {
    val (p, q) = listOf(a, b).map { v -> v.split('.').map { it.toIntOrNull() ?: 0 } }
    return p.zip(q).firstOrNull { it.first != it.second }?.let { it.first > it.second } == true
}

/** A name in at most 20 letters, on one line. */
fun cleanName(v: Any?) = cleanText(v, 20)

fun cleanText(v: Any?, most: Int): String? {
    val name = (v as? String)?.replace(HIDDEN, "")?.replace(PILE, "$1")?.trim() ?: return null
    return (if (name.codePointCount(0, name.length) > most)
            name.substring(0, name.offsetByCodePoints(0, most)).trim()
        else name)
        .ifEmpty { null }
}

fun side(v: Any?) = (v as? String)?.takeIf { it in SIDES }

/** Out on the right, in on the left. */
fun across(side: String?) =
    when (side) {
        "left" -> "right"
        "right" -> "left"
        else -> null
    }

/**
 * Checks a message from the network. Anything unexpected gives null. The same rules as parse in
 * roam.js.
 */
fun parse(text: String): Message? {
    val m =
        try {
            JSONObject(text)
        } catch (e: JSONException) {
            return null
        }
    fun JSONObject.id(key: String) = (opt(key) as? String)?.takeIf { ID.matches(it) }
    fun JSONObject.whole(key: String) =
        when (val v = opt(key)) {
            is Int -> v.toLong()
            is Long -> v
            else -> null
        }?.takeIf { it >= 0 }
    fun JSONObject.yes(key: String) = opt(key) == true
    if (m.whole("v") != 1L) return null
    val id = m.id("id") ?: return null
    val n = m.whole("n") ?: return null
    fun <T> part(key: String, make: (JSONObject, String, Long) -> T?): T? =
        m.optJSONObject(key)?.let { o ->
            val who = o.id(if (key == "dog") "at" else "home")
            val trip = o.whole("trip")
            if (who != null && trip != null) make(o, who, trip) else null
        }
    val hears = LinkedHashSet<String>()
    m.optJSONArray("hears")?.let { a ->
        for (i in 0 until a.length()) if (hears.size < MAX_PEERS)
            (a.opt(i) as? String)?.takeIf { ID.matches(it) }?.let(hears::add)
    }
    return Message(
        id,
        n,
        m.yes("open"),
        m.yes("active"),
        m.yes("bye"),
        hears,
        dog =
            part("dog") { o, at, trip ->
                val carries = o.opt("toy") in TOYS && o.opt("stage") in STAGES
                DogAt(
                    at,
                    trip,
                    o.yes("leaving"),
                    (o.opt("look") as? String)?.takeIf { LOOK.matches(it) },
                    if (carries) o.getString("toy") else null,
                    if (carries) o.getString("stage") else null,
                    side(o.opt("side")),
                    cleanName(o.opt("name")),
                )
            },
        left = part("left") { o, home, trip -> Left(home, trip, side(o.opt("side"))) },
        ask =
            part("ask") { o, home, trip ->
                if (o.opt("toy") in TOYS) Ask(home, trip, o.getString("toy")) else null
            },
        keep = part("keep") { o, home, trip -> Keep(home, trip, o.yes("touched")) },
        film = m.yes("film"),
        kind = (m.opt("kind") as? String)?.takeIf { it in KINDS },
        call = m.optJSONObject("call")?.let { o -> o.id("home")?.let { Call(it, o.yes("here")) } },
        app = (m.opt("app") as? String)?.takeIf(::isVersion),
    )
}

fun Message.write(): String {
    val m = JSONObject().put("v", 1).put("id", id).put("n", n)
    if (bye) return m.put("bye", true).toString()
    m.put("open", open)
        .put("active", active)
        .put("hears", JSONArray(hears.toList()))
        .putOpt("kind", kind)
    if (film) m.put("film", true)
    m.putOpt("app", app)
    call?.let { m.put("call", JSONObject().put("home", it.home).put("here", it.here)) }
    dog?.let {
        m.put(
            "dog",
            JSONObject()
                .put("at", it.at)
                .put("trip", it.trip)
                .put("leaving", it.leaving)
                .putOpt("look", it.look)
                .putOpt("toy", it.toy)
                .putOpt("stage", it.stage)
                .putOpt("side", it.side)
                .putOpt("name", it.name),
        )
    }
    left?.let {
        m.put(
            "left",
            JSONObject().put("home", it.home).put("trip", it.trip).putOpt("side", it.side),
        )
    }
    ask?.let {
        m.put("ask", JSONObject().put("home", it.home).put("trip", it.trip).put("toy", it.toy))
    }
    keep?.let { k ->
        m.put(
            "keep",
            JSONObject().put("home", k.home).put("trip", k.trip).apply {
                if (k.touched) put("touched", true)
            },
        )
    }
    return m.toString()
}
