package com.amarpathak.tvdog

/**
 * One of the networks this device is on: its own address there, and how many bits the network
 * shares.
 */
data class Network(val ip: Int, val bits: Int) {
    private val mask
        get() = if (bits == 0) 0 else -1 shl (32 - bits)

    val broadcast
        get() = ip or mask.inv()

    fun holds(address: Int) = (address xor ip) and mask == 0

    companion object {
        /** The addresses routers give out at home. */
        fun isHome(ip: Int) =
            ip ushr 24 == 10 || ip ushr 20 == 0xAC1 || ip ushr 16 == 0xC0A8 || ip ushr 16 == 0xA9FE

        fun number(bytes: ByteArray) = bytes.fold(0) { n, b -> n shl 8 or (b.toInt() and 255) }
    }
}

/**
 * Which messages are read at all: only from the home network, and only so many a second. The same
 * as gate.js on the PC. Use from one thread only.
 */
class Gate(private val networks: () -> List<Network>) {
    private var list = emptyList<Network>()
    private var readAt: Long? = null
    private var second = -1L
    private val counts = HashMap<Int, Int>()
    private var newcomers = 0

    /** known: we already talk to this device, so newcomers can't push it out. */
    fun lets(address: Int, known: Boolean, now: Long): Boolean {
        if (now / 1000 != second) {
            second = now / 1000
            counts.clear()
            newcomers = 0
        }
        val count = counts[address] ?: 0
        if (count >= EACH) return false
        if (count == 0) {
            if (readAt.let { it == null || now - it > FRESH }) {
                list = networks()
                readAt = now
            }
            if (list.none { it.holds(address) } || !known && ++newcomers > NEW) return false
        }
        counts[address] = count + 1
        return true
    }

    private companion object {
        const val EACH = 60 // messages from one device in a second
        const val NEW = 40 // new devices in a second
        const val FRESH = 5000L
    }
}
