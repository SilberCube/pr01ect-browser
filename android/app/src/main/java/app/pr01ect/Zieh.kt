package app.pr01ect

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.animation.PathInterpolator
import kotlin.math.abs
import kotlin.math.min

/** Am Seitenanfang nach unten ziehen laedt neu. Der Kreis folgt dem Finger und dreht sich, bis die Seite da ist. */
class Zieh(val h: Haupt) : View(h) {
    private val f = resources.displayMetrics.density; private val schwelle = 84 * f; private val los = ViewConfiguration.get(h).scaledTouchSlop
    private var x0 = 0f; private var y0 = 0f; private var darf = false; private var zieht = false; private var weit = 0f; private var dreht = false; private var mitte = 0f; private var oben = 0f; private var seit = 0L; private var sitz: Sitzung? = null; private var gebrummt = false
    private val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 3.2f * f; strokeCap = Paint.Cap.ROUND }; private val g = Paint(Paint.ANTI_ALIAS_FLAG); private val r = RectF(); private val weich = PathInterpolator(.2f, .8f, .2f, 1f)
    init { isClickable = false; importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO }
    fun nimm(e: MotionEvent, v: Flaeche): Boolean { when (e.actionMasked) {
        MotionEvent.ACTION_DOWN -> { x0 = e.x; y0 = e.y; darf = false; zieht = false; gebrummt = false; sitz = h.s.trifft(e.x, e.y); if (dreht) return false
            val m = e.fuer(v); v.onTouchEventForDetailResult(m).accept({ d -> darf = d != null && d.handledResult() != 2 && d.scrollableDirections() and 1 == 0 && (d.overscrollDirections() and 2 != 0 || d.handledResult() == 0) && sitz?.voll == false && (sitz?.scrollGenau ?: 0) <= 0 }, {}); m.recycle(); return true }
        MotionEvent.ACTION_POINTER_DOWN -> { if (!zieht) darf = false }
        MotionEvent.ACTION_MOVE -> { val d = e.y - y0; if (zieht) { setze((d - los) * .5f); return true }; if (abs(e.x - x0) > los || d < -los) darf = false
            if (darf && d > los) { zieht = true; mitte = v.left + v.width / 2f; oben = v.top.toFloat(); val c = e.fuer(v).also { it.action = MotionEvent.ACTION_CANCEL }; v.dispatchTouchEvent(c); c.recycle(); animate().cancel(); return true } }
        MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> if (zieht) { zieht = false; if (weit >= schwelle && e.actionMasked == MotionEvent.ACTION_UP) { dreht = true; seit = System.currentTimeMillis(); sitz?.let { h.sag("s", obj("id" to it.id, "art" to "wischAb")) }; gleite(schwelle); postDelayed({ fertig(true) }, 9000) } else gleite(0f); return true }
    }; return false }
    fun loslassen() { darf = false }
    private fun setze(w: Float) { weit = min(w.coerceAtLeast(0f), schwelle * 1.5f); if (weit >= schwelle && !gebrummt) { gebrummt = true; h.ruettel("leicht") }; if (weit < schwelle * .9f) gebrummt = false; invalidate() }
    private fun gleite(z: Float) { val von = weit; android.animation.ValueAnimator.ofFloat(0f, 1f).apply { duration = 260; interpolator = weich; addUpdateListener { weit = von + (z - von) * it.animatedFraction; invalidate() }; start() } }
    fun fertig(zwang: Boolean = false) { if (dreht && (zwang || System.currentTimeMillis() - seit > 500)) { dreht = false; gleite(0f) } }
    override fun onDraw(c: Canvas) {
        if (weit < 1) return; val a = min(1f, weit / schwelle); val dunkel = resources.configuration.uiMode and 48 == 32; val R = 20 * f; val y = oben + weit - R; g.color = if (dunkel) 0xFF2A2436.toInt() else 0xFFFFFFFF.toInt(); g.alpha = (255 * a).toInt(); g.setShadowLayer(8 * f, 0f, 2 * f, 0x33000000)
        c.save(); c.clipRect(0f, oben, width.toFloat(), height.toFloat()); c.drawCircle(mitte, y, R * (.7f + .3f * a), g); p.color = if (dunkel) 0xFFB26BFF.toInt() else 0xFF7B00FF.toInt(); p.alpha = (255 * a).toInt(); val q = 9.5f * f; r.set(mitte - q, y - q, mitte + q, y + q)
        if (dreht) { val t = (System.currentTimeMillis() - seit) / 1000f; c.drawArc(r, t * 300 % 360, 80 + 60 * kotlin.math.sin(t * 5), false, p); postInvalidateOnAnimation() } else c.drawArc(r, -90f + a * 40, 300 * a, false, p); c.restore()
    }
}
