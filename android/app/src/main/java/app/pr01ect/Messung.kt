package app.pr01ect

import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Handler
import android.util.Log
import android.view.FrameMetrics
import android.view.Gravity
import android.view.View
import android.widget.FrameLayout
import android.widget.TextView

/** Nur in der Test-App und im Pruefbau: zaehlt Bilder beim Rollen und zeigt das Ergebnis oben an.
 *  "Seite" zaehlt, wie oft Gecko beim Rollen eine neue Stellung zeichnet, "Browser" die gezeichneten Bilder der eigenen Oberflaeche. */
class Messung(val h: Haupt, val buehne: FrameLayout) {
    private inner class Reihe(val name: String) {
        private var letzte = 0L; private val l = ArrayList<Float>(); private val ende = Runnable { fertig() }
        fun bild(ns: Long) { val d = (ns - letzte) / 1e6f; if (letzte != 0L && d < 250f) { if (d > 1f) l += d else return } else if (letzte != 0L) fertig(); letzte = ns; vorn.removeCallbacks(ende); vorn.postDelayed(ende, 400) }
        private fun fertig() { vorn.removeCallbacks(ende); letzte = 0L; val n = l.size; if (n >= (if (BuildConfig.PROBE) 4 else 15)) {   // der Emulator schafft nur wenige Bilder
            val anfang = Math.round(l.take(12).max()); val s = l.sorted(); zeige(this, "$name: ${Math.round(1000 * n / l.sum())} Bilder/s, Mitte ${"%.1f".format(s[n / 2])} ms, schlimmstes ${Math.round(s.last())} ms (am Anfang $anfang), unter 60 Hz: ${l.count { it > 25f }}, unter 120 Hz: ${l.count { it > 12.5f }} von $n; Schirm ${Math.round(h.schirm.refreshRate)} Hz, kann ${Math.round(h.hoechste.refreshRate)}") }; l.clear() }
    }
    private val seite = Reihe("Seite"); private val eigen = Reihe("Browser"); private val stand = LinkedHashMap<Reihe, String>(); private var stumm = 0L
    private val tafel = TextView(h).apply { setTextColor(Color.WHITE); textSize = 12f; val p = (8 * h.dichte).toInt(); setPadding(p, p, p, p); background = GradientDrawable().apply { setColor(0xdd1b1720.toInt()); cornerRadius = 10 * h.dichte }; visibility = View.GONE; isClickable = false }
    init {
        if (!BuildConfig.PROBE) buehne.addView(tafel, FrameLayout.LayoutParams(-2, -2, Gravity.TOP or Gravity.CENTER_HORIZONTAL).apply { topMargin = (44 * h.dichte).toInt() })
        h.window.addOnFrameMetricsAvailableListener({ _, m, _ -> val t = m.getMetric(FrameMetrics.INTENDED_VSYNC_TIMESTAMP); if (t > stumm) eigen.bild(t) }, Handler(h.mainLooper))
    }
    fun gerollt() = seite.bild(System.nanoTime())
    private fun zeige(r: Reihe, t: String) { Log.i("pr01ect", "MESSUNG $t"); if (BuildConfig.PROBE) return; stand[r] = t; stumm = System.nanoTime() + 100_000_000; tafel.text = stand.values.joinToString("\n"); tafel.visibility = View.VISIBLE }
}
