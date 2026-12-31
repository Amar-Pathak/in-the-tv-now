package com.amarpathak.tvdog

import android.content.Context
import android.net.wifi.WifiManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import java.io.IOException
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.Inet4Address
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.NetworkInterface
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import kotlin.concurrent.thread

/** Direct messages between devices on the same WiFi. No server and no internet. */
class Link(context: Context, private val onMessage: (Message, String) -> Boolean) {
    private var closed = false
    private val main = Handler(Looper.getMainLooper())
    private val sender = Executors.newSingleThreadScheduledExecutor()
    private val known =
        ConcurrentHashMap<
            InetAddress,
            Long,
        >() // heard lately, so we can also write to them directly
    private val socket =
        DatagramSocket(null).apply {
            reuseAddress = true
            broadcast = true
            bind(InetSocketAddress(PORT))
        }
    private val lock =
        context.applicationContext
            .getSystemService(WifiManager::class.java)
            .createMulticastLock("dog")
            .apply {
                setReferenceCounted(false)
                acquire()
            }

    // Without this the phone naps between messages and loses some. It only works while the screen
    // is on.
    private val awake =
        context.applicationContext
            .getSystemService(WifiManager::class.java)
            .createWifiLock(
                if (Build.VERSION.SDK_INT >= 29) WifiManager.WIFI_MODE_FULL_LOW_LATENCY
                else @Suppress("DEPRECATION") WifiManager.WIFI_MODE_FULL_HIGH_PERF,
                "dog",
            )
            .apply {
                setReferenceCounted(false)
                acquire()
            }

    init {
        thread(name = "dog-link") { listen() }
    }

    private fun listen() {
        val packet = DatagramPacket(ByteArray(MAX_BYTES + 1), MAX_BYTES + 1)
        val gate = Gate(::networks)
        while (!socket.isClosed) {
            try {
                packet.length = MAX_BYTES + 1
                socket.receive(packet)
            } catch (e: IOException) {
                if (!socket.isClosed) SystemClock.sleep(500)
                continue
            }
            val from = packet.address as? Inet4Address ?: continue
            if (
                !gate.lets(
                    Network.number(from.address),
                    known.containsKey(from),
                    SystemClock.elapsedRealtime(),
                ) || packet.length > MAX_BYTES
            )
                continue
            val message = parse(String(packet.data, 0, packet.length, Charsets.UTF_8)) ?: continue
            main.post {
                if (!closed && onMessage(message, from.hostAddress.orEmpty()))
                    known[from] = SystemClock.elapsedRealtime()
            }
        }
    }

    fun send(message: Message) {
        val bytes = message.write().toByteArray()
        sender.execute {
            val now = SystemClock.elapsedRealtime()
            for ((address, at) in known) if (now - at > 10_000) known.remove(address)
            val all = broadcastAddresses()
            post(bytes, all)
            // WiFi loses messages in bursts, so the copy straight to each device goes a moment
            // later.
            val direct = known.keys - all
            if (direct.isNotEmpty() && !sender.isShutdown)
                sender.schedule({ post(bytes, direct) }, APART, TimeUnit.MILLISECONDS)
        }
    }

    /** A lost message is fine, the next one repeats it. */
    private fun post(bytes: ByteArray, to: Set<InetAddress>) {
        if (socket.isClosed) return
        for (address in to) {
            try {
                socket.send(DatagramPacket(bytes, bytes.size, address, PORT))
            } catch (e: IOException) {
                continue
            }
        }
    }

    private fun networks(): List<Network> =
        try {
            NetworkInterface.getNetworkInterfaces()
                .asSequence()
                .filter { it.isUp && !it.isLoopback }
                .flatMap { it.interfaceAddresses }
                .filter { it.address is Inet4Address }
                .map { Network(Network.number(it.address.address), it.networkPrefixLength.toInt()) }
                .filter { Network.isHome(it.ip) }
                .toList()
        } catch (e: IOException) {
            emptyList()
        }

    private fun broadcastAddresses(): Set<InetAddress> =
        networks()
            .map { n ->
                InetAddress.getByAddress(ByteArray(4) { (n.broadcast ushr (24 - 8 * it)).toByte() })
            }
            .toSet()

    /** The goodbye goes out first, then it stops listening. */
    fun close() {
        closed = true
        sender.schedule({ socket.close() }, 2 * APART, TimeUnit.MILLISECONDS)
        sender.shutdown()
        lock.release()
        awake.release()
    }

    private companion object {
        const val PORT = 41834
        const val APART = 60L
    }
}
