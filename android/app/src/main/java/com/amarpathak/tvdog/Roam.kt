package com.amarpathak.tvdog

import kotlin.random.Random

/** A dog that belongs on this screen now. */
data class Shown(
    val home: String,
    val trip: Long,
    val leaving: Boolean,
    val look: String?,
    val toy: String?,
    val stage: String?,
    val side: String?,
    val name: String?,
    val kind: String?,
)

/** Somebody else's dog on the WiFi. on: the kind of screen he is on now, here: that is this one. */
data class Near(
    val home: String,
    val look: String?,
    val name: String?,
    val lives: String?,
    val on: String?,
    val here: Boolean,
)

/**
 * The travel rules, the same as roam.js on the PC. Each dog's home device alone decides where he
 * is, so he can never be in two places. Use from one thread only.
 */
class Roam(
    private val id: String,
    private val send: (Message) -> Unit,
    private val show: (List<Shown>) -> Unit,
    private val stay: () -> Long = { 8000L },
    private val touched: () -> Unit = {},
    private val random: Random = Random.Default,
    private val kind: String = "phone",
) {
    private class Peer(
        val from: String,
        var swapped: Long,
        val open: Boolean,
        val active: Boolean,
        val hears: Set<String>,
        val film: Boolean,
        val kind: String?,
        val app: String?,
        val dog: DogAt?,
        val dogSeen: Long,
        val seen: Long,
    )

    private class Guest(
        val trip: Long,
        var leaving: Boolean,
        var gone: Boolean,
        val look: String?,
        val toy: String?,
        val stage: String?,
        val side: String?,
        var out: String?,
        val name: String?,
        val kind: String?,
        var lostAt: Long? = null,
    )

    private class Heard(val n: Long, val from: String)

    enum class Phase {
        HERE,
        LEAVING,
        BETWEEN,
    }

    data class Fetch(val toy: String, val to: String, val back: String, val stage: String)

    data class Mine(
        val at: String,
        val to: String?,
        val phase: Phase,
        val trip: Long,
        val since: Long,
        val moveAt: Long,
        val fetch: Fetch?,
        val side: String?,
        val out: String? = null,
    )

    private class Until<T>(val what: T, val until: Long)

    var open = true

    /** The door is closed and everybody is home: nothing is sent or heard. */
    var silent = true
        private set

    private var shutAt: Long? = null
    private var homeUntil = Long.MIN_VALUE
    var active = true
    var hasDog = false
    var look: String? = null
    var name: String? = null
    var film = false // a film fills this screen
    var app: String? = null // the newest version of the app this device knows, told to the others
    private var called = false // you called him, so a film elsewhere has to wait
    private var playedAt = -PLAYED
    private var filmFrom: Long? = null
    private val places
        get() = if (film) maxOf(SEATS, room) else room // everybody fits in front of a film

    var room = 1
    var dog: Mine? = null
        private set

    val others
        get() = peers.size

    /** How many of the other screens are on. */
    val lit
        get() = peers.values.count { it.active }

    /** The kind of screen he is visiting. */
    val visiting
        get() = dog?.let { peers[it.at]?.kind }

    val isHome
        get() = dog.let { it == null || it.at == id && it.phase != Phase.BETWEEN }

    private val peers = LinkedHashMap<String, Peer>()
    private val guests = LinkedHashMap<String, Guest>()
    private var count = 0L // every message has a number, so late copies can be ignored
    private val newest = LinkedHashMap<String, Heard>()
    private var lastBeacon = -BEACON
    private var quickUntil = 0L
    private var shown = emptyList<Shown>()
    private var asking: Until<Ask>? = null
    private var keeping: Until<Keep>? = null
    private var calling: Until<Call>? = null

    private fun arrive(at: String, now: Long) {
        val old = dog
        val fetch =
            old?.fetch?.let {
                it.copy(stage = if (it.stage == "out" && at == it.to) "seek" else "back")
            }
        val wait = stay()
        dog =
            Mine(
                at,
                null,
                Phase.HERE,
                old?.let { it.trip + 1 } ?: (System.currentTimeMillis() / 1000),
                now,
                now + wait + (wait * random.nextDouble()).toLong(),
                fetch,
                across(old?.out),
            )
    }

    fun tick(now: Long) {
        peers.filterValues { now - it.seen > GONE }.keys.forEach(::forget)
        guests.entries.removeAll { (k, g) ->
            (g.lostAt != null || k !in peers) &&
                now - (g.lostAt ?: now.also { t -> g.lostAt = t }) > LEAVE
        }
        if (!hasDog) dog = null else if (dog == null) arrive(id, now)
        val before = dog
        dog?.let { moveMine(it, now) }
        if (open) {
            silent = false
            shutAt = null
        } else if (!silent) shut(now)
        // WiFi loses messages, so news is repeated quickly for a moment.
        val changed = dog != before
        if (changed) quickUntil = now + 1000
        if (!silent && (changed || now - lastBeacon >= (if (now < quickUntil) QUICK else BEACON)))
            beacon(now)
        refresh()
    }

    /** You closed the door. He comes home first, then this device says goodbye and goes quiet. */
    private fun shut(now: Long) {
        val d = dog
        val since = shutAt ?: now.also { shutAt = it }
        val isIn = d == null || d.at == id && d.phase == Phase.HERE
        if (!isIn && now - since < CLOSING) return
        bye()
        silent = true
        asking = null
        keeping = null
        calling = null
        peers.keys.toList().forEach(::forget)
        if (!isIn) dog = d?.copy(at = id, to = id, phase = Phase.BETWEEN, since = now)
    }

    private fun hearing(peer: String?) =
        peers[peer]?.takeIf {
            id in it.hears
        } // a screen that can't hear his home could not show him

    private fun moveMine(d: Mine, now: Long) {
        val atHome = d.at == id
        val peer = hearing(d.at)
        val present = atHome || peer != null
        val atActive = if (atHome) active else peer?.active == true
        fun depart(to: String) {
            dog =
                d.copy(
                    to = to,
                    phase = Phase.LEAVING,
                    since = now,
                    out = null,
                    fetch = d.fetch?.takeIf { it.stage != "back" },
                )
        }
        fun between(to: String?) {
            dog = d.copy(at = id, to = to, phase = Phase.BETWEEN, since = now)
        }
        /**
         * His screen is gone from the WiFi, or closed its door. He may still be running off it, so he
         * takes a little longer.
         */
        fun lost(to: String?) {
            dog = d.copy(at = id, to = to, phase = Phase.BETWEEN, since = now + LOST)
        }
        when (d.phase) {
            Phase.HERE ->
                when {
                    !present -> lost(id)
                    !atHome && !open -> depart(id)
                    !atHome &&
                        now - d.since > (if (peer?.film == true) LONGEST_FILM else LONGEST) ->
                        callHome(now)
                    d.fetch?.stage == "seek" ->
                        if (now - d.since > SEEK || !atActive) depart(d.fetch.back)
                    else -> {
                        val film = toFilm(d, now)
                        if (film != null) depart(film)
                        else if (
                            open &&
                                (now > d.moveAt &&
                                    !(if (atHome) this.film else peer?.film == true) || !atActive)
                        )
                            elsewhere(d.at).let { if (it.isNotEmpty()) depart(it.random(random)) }
                    }
                }
            Phase.LEAVING ->
                if (!present) lost(d.to)
                else if (
                    now - d.since >
                        (if (atActive) LEAVE else if (peer?.kind == "pc") OFF else 1500)
                )
                    between(d.to)
            Phase.BETWEEN ->
                if (now - d.since > GAP) {
                    val to = hearing(d.to)
                    arrive(if (to != null && to.open && to.active && open) d.to!! else id, now)
                }
        }
    }

    /**
     * A film is on somewhere: that is where he wants to be, unless you are playing with him or
     * called him away from it.
     */
    private fun toFilm(d: Mine, now: Long): String? {
        val list =
            peers
                .filter { (_, p) -> p.film && p.active && p.open && id in p.hears }
                .keys
                .toMutableList()
        if (film && active) list.add(id)
        if (list.isEmpty()) called = false
        if (
            list.isEmpty() ||
                !open ||
                called ||
                (if (d.at == id) film else peers[d.at]?.film == true)
        ) {
            filmFrom = null
            return null
        }
        if (d.fetch != null || now - playedAt < PLAYED) return null
        val from =
            filmFrom
                ?: (now + random.nextLong(2000)).also {
                    filmFrom = it
                } // not all in the same instant
        return if (now < from) null else list.random(random)
    }

    /** Screens he could run to from there. */
    private fun elsewhere(from: String): List<String> {
        val list =
            peers
                .filter { (k, p) -> k != from && p.open && p.active && id in p.hears }
                .keys
                .toMutableList()
        if (from != id && active) list.add(id)
        return list
    }

    /** Can a toy thrown here reach another screen? */
    fun canFetch(home: String): Boolean =
        when {
            !open -> false
            home == id -> elsewhere(id).isNotEmpty()
            else -> guests[home]?.look != null && peers[home]?.open == true
        }

    /** You threw a toy off this screen. His home picks where it lands. */
    fun thrown(home: String, trip: Long, toy: String, now: Long): Boolean {
        if (!isToy(toy) || !canFetch(home)) return false
        if (home == id) return fetch(id, trip, toy, now)
        asking = Until(Ask(home, trip, toy), now + 1500)
        quickUntil = now + 1500
        beacon(now)
        return true
    }

    private fun fetch(from: String, trip: Long, toy: String, now: Long): Boolean {
        val d = dog ?: return false
        if (!open || d.phase != Phase.HERE || d.at != from || d.trip != trip) return false
        val to =
            elsewhere(from)
                .ifEmpty {
                    return false
                }
                .random(random)
        dog =
            d.copy(
                to = to,
                phase = Phase.LEAVING,
                since = now,
                out = null,
                fetch = Fetch(toy, to, from, "out"),
            )
        quickUntil = now + 1000
        beacon(now)
        refresh()
        return true
    }

    /** You are playing with him, or he sleeps, so he doesn't wander off. you: it was you. */
    fun keep(home: String, trip: Long, now: Long, you: Boolean = false) {
        if (home != id) {
            if (guests[home]?.trip == trip) keeping = Until(Keep(home, trip, you), now + 2500)
            return
        }
        if (you) {
            touched()
            playedAt = now
        }
        dog?.let {
            if (it.phase == Phase.HERE && it.trip == trip)
                dog = it.copy(moveAt = maxOf(it.moveAt, now + 6000))
        }
    }

    fun callHome(now: Long) {
        homeUntil = now + STAYS_HOME
        goTo(id, now)
    }

    /** You called him, so he goes at once, whatever he is doing. */
    private fun goTo(to: String, now: Long) {
        val d = dog ?: return
        if (d.phase != Phase.HERE || d.at == to) return
        called = true
        dog = d.copy(to = to, phase = Phase.LEAVING, since = now, out = null, fetch = null)
        quickUntil = now + 1000
    }

    /** The newest version any other device has heard of. */
    val newestApp
        get() =
            peers.values.mapNotNull { it.app }.reduceOrNull { a, b -> if (newer(b, a)) b else a }

    /** The other dogs on the WiFi and where they are. */
    fun nearby(): List<Near> =
        peers.mapNotNull { (home, p) ->
            p.dog?.let {
                Near(
                    home,
                    it.look,
                    it.name,
                    p.kind,
                    if (it.at == home) p.kind else peers[it.at]?.kind,
                    it.at == id,
                )
            }
        }

    /** Bring somebody's dog to this screen, or send him home. His home decides, so it is asked. */
    fun call(home: String, here: Boolean, now: Long): Boolean {
        if (peers[home]?.dog == null || here && !open) return false
        calling =
            Until(
                Call(home, here),
                now + 8000,
            ) // he may be on his way somewhere, so it is said until he is there
        quickUntil = now + 1500
        beacon(now)
        return true
    }

    /** He ran off by himself, or because it was time. side: where he went out. */
    private fun offScreen(trip: Long, now: Long, side: String?) {
        val d = dog ?: return
        if (d.trip != trip) return
        if (d.phase == Phase.LEAVING) dog = d.copy(phase = Phase.BETWEEN, since = now, out = side)
        else if (d.phase == Phase.HERE && d.fetch?.stage == "seek")
            dog = d.copy(to = d.fetch.back, phase = Phase.BETWEEN, since = now, out = side)
    }

    private fun forget(peer: String) {
        peers.remove(peer)
        guests[peer]?.leaving = true // his home is gone, so he runs after it
    }

    /**
     * He is not here any more, says his home. If you can still see him he runs off first, he never
     * just vanishes.
     */
    private fun letGo(home: String, now: Long) {
        val guest = guests[home] ?: return
        if (guest.gone) guests.remove(home)
        else {
            guest.leaving = true
            guest.lostAt = guest.lostAt ?: now
        }
    }

    /**
     * from: the address it came from. A device keeps the one it was first heard on. Returns true if
     * the sender is worth writing to directly.
     */
    fun receive(m: Message, now: Long, from: String = m.id): Boolean {
        if (m.id == id || silent) return false
        val was = peers[m.id]
        if (was != null && was.from != from) return false
        newest[m.id]?.let { if (it.from == from && m.n <= it.n) return was != null }
        if (
            was == null &&
                !m.bye &&
                (peers.size >= MAX_PEERS || peers.values.count { it.from == from } >= PER_ADDRESS)
        )
            return false
        newest.remove(m.id)
        newest[m.id] = Heard(m.n, from)
        if (newest.size > 100) newest.keys.firstOrNull { it !in peers }?.let(newest::remove)
        if (m.bye) {
            forget(m.id)
            refresh()
            return false
        }
        val known =
            m.dog
                ?: was?.dog?.takeIf {
                    now - was.dogSeen < 5000
                } // between two screens he is nowhere for a moment
        calling?.what?.let {
            if (it.home == m.id && m.dog?.at == (if (it.here) id else m.id)) calling = null
        }
        val peer =
            Peer(
                from,
                was?.swapped ?: (now - SWAP),
                m.open,
                m.active,
                m.hears,
                m.film,
                m.kind,
                m.app,
                known,
                if (m.dog != null) now else was?.dogSeen ?: 0,
                now,
            )
        peers[m.id] = peer
        val at = dog?.at
        if (m.dog?.at == id) {
            val d = m.dog
            val old = guests[m.id]
            val gone = old != null && old.trip == d.trip && old.gone
            val swap = old == null || old.trip != d.trip || old.look != d.look || old.name != d.name
            if ((old != null || guests.size < places) && !(swap && now - peer.swapped < SWAP)) {
                if (swap) peer.swapped = now
                guests[m.id] =
                    Guest(
                        d.trip,
                        d.leaving,
                        gone,
                        d.look,
                        d.toy,
                        d.stage,
                        d.side,
                        old?.out,
                        d.name,
                        m.kind,
                    )
            }
            if (gone && (d.leaving || d.stage == "seek")) beacon(now, Left(m.id, d.trip, old?.out))
        } else {
            letGo(m.id, now)
        }
        if (at == m.id) {
            m.left?.let { if (it.home == id) offScreen(it.trip, now, it.side) }
            m.keep?.let { if (it.home == id) keep(id, it.trip, now, it.touched) }
        }
        if (m.call?.home == id && open) {
            if (!m.call.here) {
                if (dog?.at == m.id) goTo(id, now)
            } else if (now >= homeUntil) goTo(m.id, now)
        }
        m.ask?.let { if (it.home == id) fetch(m.id, it.trip, it.toy, now) }
        refresh()
        return true
    }

    /** The screen says: he has run off the edge, on this side. */
    fun ranOff(home: String, trip: Long, now: Long, side: String? = null) {
        if (home == id) return offScreen(trip, now, side)
        val guest = guests[home]?.takeIf { it.trip == trip } ?: return
        if (home !in peers) {
            guests.remove(home)
            refresh()
        } else {
            guest.gone = true
            guest.out = side
            beacon(now, Left(home, trip, side))
            refresh()
        }
    }

    private fun beacon(now: Long, left: Left? = null) {
        lastBeacon = now
        // While he is between screens he is nowhere, so no "at" is sent.
        val where =
            dog?.takeIf { it.phase != Phase.BETWEEN }
                ?.let {
                    DogAt(
                        it.at,
                        it.trip,
                        it.phase == Phase.LEAVING,
                        look,
                        it.fetch?.toy,
                        it.fetch?.stage,
                        it.side,
                        name,
                    )
                }
        val goodbye =
            guests.entries
                .lastOrNull { it.value.gone }
                ?.let { (home, g) ->
                    Left(home, g.trip, g.out)
                } // said again until his home has heard it
        send(
            Message(
                id,
                ++count,
                open && guests.size < places,
                active,
                false,
                peers.keys.toSet(),
                where,
                left ?: goodbye,
                asking?.takeIf { now < it.until }?.what,
                keeping?.takeIf { now < it.until }?.what,
                film,
                kind,
                calling?.takeIf { now < it.until }?.what,
                app,
            )
        )
    }

    fun bye() = send(Message(id, ++count, bye = true))

    fun refresh() {
        val list = ArrayList<Shown>()
        dog?.let {
            if (it.at == id && it.phase != Phase.BETWEEN)
                list.add(
                    Shown(
                        id,
                        it.trip,
                        it.phase == Phase.LEAVING,
                        look,
                        it.fetch?.toy,
                        it.fetch?.stage,
                        it.side,
                        name,
                        kind,
                    )
                )
        }
        guests.forEach { (home, g) ->
            if (!g.gone)
                list.add(
                    Shown(home, g.trip, g.leaving, g.look, g.toy, g.stage, g.side, g.name, g.kind)
                )
        }
        if (list != shown) {
            shown = list
            show(list)
        }
    }

    private companion object {
        const val GONE = 8000L
        const val PLAYED = 4000L
        const val PER_ADDRESS = 3 // devices on one address
        const val SWAP = 400L // a visitor changes at most this often
        const val CLOSING = 8000L // the door waits this long for him to come home
        const val LONGEST = 30 * 60_000L // on one screen
        const val LONGEST_FILM = 180 * 60_000L // in front of one film
        const val STAYS_HOME = 10 * 60_000L // after you called him home
        const val SEATS = 8 // how many dogs fit in front of a film
        const val LEAVE =
            20000L // the most a dog gets to run off a screen. He says so himself when he is out
        const val SEEK = 15000L
        const val GAP = 500L
        const val LOST = 4000L
        const val OFF = 5000L
        const val BEACON = 1000L
        const val QUICK = 200L
    }
}
