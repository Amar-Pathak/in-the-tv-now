package com.amarpathak.tvdog

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Point
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowInsets
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.widget.FrameLayout
import kotlin.math.roundToInt

/**
 * The see-through window the dogs live in. The page is always as big as the screen, and the window
 * is an opening on it that is only as big as they need, so the rest of the screen works as normal.
 */
@SuppressLint("ViewConstructor", "ClickableViewAccessibility")
class DogWindow(
    private val context: Context,
    private val windows: WindowManager,
    private val ear: Ear,
) {
    interface Ear {
        fun ready()

        fun ranOff(home: String, trip: Long, side: String?)

        fun thrown(home: String, trip: Long, toy: String)

        fun playing(home: String, trip: Long, you: Boolean)

        fun canFetch(home: String): Boolean

        fun broken()

        fun seeUpdate()

        fun met(who: String)

        fun noise(secs: Double)
    }

    private val main = Handler(Looper.getMainLooper())
    private val density = context.resources.displayMetrics.density
    private val place = WindowManager.LayoutParams()
    private val screen = Point()
    private val jumps = jumpNotSlide()
    private var alive = true
    private var shown = true
    private val page = Page(context, "dogs.html", Bridge()) { ear.broken() }
    private val frame =
        object : FrameLayout(context) {
            override fun onInterceptTouchEvent(e: MotionEvent) = true

            override fun onTouchEvent(e: MotionEvent): Boolean {
                val type =
                    when (e.actionMasked) {
                        MotionEvent.ACTION_DOWN -> "pointerdown"
                        MotionEvent.ACTION_MOVE -> "pointermove"
                        MotionEvent.ACTION_UP -> "pointerup"
                        MotionEvent.ACTION_CANCEL -> "pointercancel"
                        else -> return true
                    }
                page.run("phone.touch('$type',${e.rawX / density},${e.rawY / density})")
                return true
            }
        }

    init {
        page.setBackgroundColor(Color.TRANSPARENT)
        frame.addView(page)
        frame.alpha = HIDDEN
        place.type =
            if (Build.VERSION.SDK_INT >= 26) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE
        place.flags = FLAGS
        place.format = PixelFormat.TRANSLUCENT
        place.gravity = Gravity.TOP or Gravity.LEFT
        if (Build.VERSION.SDK_INT >= 28)
            place.layoutInDisplayCutoutMode =
                if (Build.VERSION.SDK_INT >= 30)
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                else WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        if (Build.VERSION.SDK_INT >= 30) place.fitInsetsTypes = 0
        place.width = 8
        place.height = 8
        measure()
        windows.addView(frame, place)
    }

    /**
     * Android slides a window to its new place, and he would slide along. Since Android 14 there is
     * a setting for that, before it the same switch only has no public name. False when a phone
     * does not have it: then his window has to stay where it is.
     */
    @SuppressLint("DiscouragedPrivateApi", "SoonBlockedPrivateApi")
    private fun jumpNotSlide(): Boolean {
        if (Build.VERSION.SDK_INT >= 34) {
            place.setCanPlayMoveAnimation(false)
            return true
        }
        return try {
            val flags = WindowManager.LayoutParams::class.java.getField("privateFlags")
            flags.setInt(place, flags.getInt(place) or NO_SLIDE)
            true
        } catch (e: ReflectiveOperationException) {
            Log.w("InTheTV", "his window has to stay still on this phone")
            false
        }
    }

    /**
     * The screen without the navigation bar: that is his floor. The bar counts even while it is
     * hidden, on the lock screen for example, or he would stand below it later.
     */
    private fun measure() {
        if (Build.VERSION.SDK_INT >= 30) {
            val all = windows.maximumWindowMetrics
            val bar =
                all.windowInsets.getInsetsIgnoringVisibility(WindowInsets.Type.navigationBars())
            screen.set(all.bounds.width() - bar.right, all.bounds.height() - bar.bottom)
        } else {
            @Suppress("DEPRECATION") windows.defaultDisplay.getSize(screen)
        }
    }

    /** Hidden until the page has drawn itself at the size of this screen. */
    private fun tellRoom() {
        frame.alpha = HIDDEN
        page.layoutParams = FrameLayout.LayoutParams(screen.x, screen.y)
        page.run("phone.room(${screen.x / density},${screen.y / density},${isTv(context)},$jumps)")
    }

    fun hear(name: String, news: String) {
        if (alive) page.run("phone.hear('$name',$news)")
    }

    fun screenTurned() {
        measure()
        tellRoom()
    }

    /** With nobody here, or the screen off, it does nothing at all. */
    fun show(yes: Boolean) {
        if (yes == shown || !alive) return
        shown = yes
        frame.visibility = if (yes) View.VISIBLE else View.GONE
        if (!yes) return page.onPause()
        page.onResume()
        val before = Point(screen)
        measure()
        if (screen != before) tellRoom()
        letThrough(false)
        hear("awake", "null")
    }

    private val catchAgain = Runnable { letThrough(false) }

    /**
     * You touched beside him, so for a moment touches go to the app underneath. Android only allows
     * that when he is a little see-through.
     */
    private fun letThrough(yes: Boolean) {
        main.removeCallbacks(catchAgain)
        val flags = if (yes) FLAGS or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE else FLAGS
        if (flags == place.flags) return
        place.flags = flags
        place.alpha = if (yes) .8f else 1f
        update()
        if (yes) main.postDelayed(catchAgain, 3000)
    }

    private fun update() {
        if (alive) windows.updateViewLayout(frame, place)
    }

    fun remove() {
        if (!alive) return
        alive = false
        main.removeCallbacksAndMessages(null)
        windows.removeView(frame)
        page.destroy()
    }

    private inner class Bridge {
        private fun soon(f: () -> Unit) {
            main.post { if (alive) f() }
        }

        private fun px(v: Double) = (v * density).roundToInt()

        @JavascriptInterface
        fun ready() = soon {
            tellRoom()
            ear.ready()
        }

        @JavascriptInterface
        fun ranOff(home: String, trip: Double, side: String?) = soon {
            ear.ranOff(home, trip.toLong(), side(side))
        }

        @JavascriptInterface
        fun thrown(home: String, trip: Double, toy: String) = soon {
            ear.thrown(home, trip.toLong(), toy)
        }

        @JavascriptInterface
        fun playing(home: String, trip: Double, you: Boolean) = soon {
            ear.playing(home, trip.toLong(), you)
        }

        @JavascriptInterface
        fun canFetch(home: String, question: Int) = soon {
            page.run("phone.answer($question,${ear.canFetch(home)})")
        }

        @JavascriptInterface fun seeUpdate() = soon { ear.seeUpdate() }

        @JavascriptInterface fun met(who: String) = soon { ear.met(who) }

        @JavascriptInterface fun noise(secs: Double) = soon { ear.noise(secs) }

        @JavascriptInterface fun missed() = soon { letThrough(true) }

        /**
         * Shows this part of the page. Only the opening changes and never the page behind it, so he
         * stays where he is. Android waits for the new picture when the size is new as well, so a
         * window that only moves gets one pixel more or less.
         */
        @JavascriptInterface
        fun open(x: Double, y: Double, w: Double, h: Double) = soon {
            val wide = px(w)
            place.x = px(x)
            place.y = px(y)
            place.width = if (wide == place.width) wide + 1 else wide
            place.height = px(h)
            page.translationX = -place.x.toFloat()
            page.translationY = -place.y.toFloat()
            update()
        }

        @JavascriptInterface
        fun show() = soon {
            page.postVisualStateCallback(
                0,
                object : WebView.VisualStateCallback() {
                    override fun onComplete(id: Long) {
                        frame.alpha = 1f
                    }
                },
            )
        }
    }

    private companion object {
        const val HIDDEN = .004f // not quite nothing, because the page stops drawing at 0
        const val NO_SLIDE = 0x40
        const val FLAGS =
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED
    }
}
