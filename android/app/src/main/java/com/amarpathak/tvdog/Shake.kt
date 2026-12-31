package com.amarpathak.tvdog

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.SystemClock
import kotlin.math.abs
import kotlin.math.sqrt

/** Notices when you shake the phone. It only listens while he is on your screen. */
class Shake(context: Context, private val shaken: () -> Unit) : SensorEventListener {
    private val sensors = context.getSystemService(SensorManager::class.java)
    private val sensor: Sensor? = sensors?.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
    private var on = false
    private val jolts = ArrayDeque<Long>()
    private var last = 0L

    fun listen(yes: Boolean) {
        if (yes == on || sensor == null) return
        on = yes
        jolts.clear()
        if (yes) sensors.registerListener(this, sensor, SensorManager.SENSOR_DELAY_UI)
        else sensors.unregisterListener(this)
    }

    override fun onSensorChanged(e: SensorEvent) {
        val (x, y, z) = e.values
        if (abs(sqrt(x * x + y * y + z * z) - SensorManager.GRAVITY_EARTH) < HARD) return
        val now = SystemClock.elapsedRealtime()
        if (jolts.isEmpty() || now - jolts.last() > 80) jolts.addLast(now)
        while (jolts.isNotEmpty() && now - jolts.first() > 1200) jolts.removeFirst()
        if (jolts.size >= 4 && now - last > 6000) {
            last = now
            jolts.clear()
            shaken()
        }
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit

    private companion object {
        const val HARD = 11f
    } // more than walking or picking the phone up
}
