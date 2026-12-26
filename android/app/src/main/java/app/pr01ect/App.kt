package app.pr01ect

import android.app.Activity
import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.widget.RemoteViews
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.Executors

/** Fehler mit dem Kuerzel, das Node in `code` erwartet (ENOENT und Freunde). */
class Fehl(val code: String, text: String) : Exception(text)

val vorn = Handler(Looper.getMainLooper())
var schalter = 0   // nur im Pruefbau: schaltet Teile der Seitenflaeche ab, um Fehler einzugrenzen
/** Alles, was dauern darf: Dateien, Bilder, Netz. */
val werk = Executors.newCachedThreadPool { r -> Thread(r, "werk").apply { priority = Thread.NORM_PRIORITY - 1 } }
/** Zeitmarken vom Start der App an, nur in der Prueffassung. Jede Marke zaehlt einmal. */
private val marken = java.util.Collections.synchronizedSet(HashSet<String>())
fun marke(n: String) { if (BuildConfig.PROBE && Build.VERSION.SDK_INT >= 24 && marken.add(n)) android.util.Log.i("pr01ect", "ZEIT ${android.os.SystemClock.uptimeMillis() - android.os.Process.getStartUptimeMillis()} $n") }
fun aufVorn(f: () -> Unit) { if (Looper.myLooper() == Looper.getMainLooper()) f() else vorn.post(f) }
fun obj(vararg p: Pair<String, Any?>) = JSONObject().apply { for ((k, v) in p) put(k, v ?: JSONObject.NULL) }
fun <T> Iterable<T>.json() = JSONArray().also { a -> for (x in this) a.put(x) }
fun JSONObject.text(k: String): String? = if (isNull(k)) null else optString(k)
fun JSONArray.worte() = (0 until length()).map { optString(it) }

class App : Application() {
    override fun onCreate() {
        super.onCreate()
        if (Build.VERSION.SDK_INT >= 28 && getProcessName() != packageName) return      // Gecko startet eigene Prozesse mit derselben Klasse
        ich = this
        val n = getSystemService(NotificationManager::class.java)
        for ((id, name, wichtig) in listOf(
            Triple("medien", R.string.k_medien, NotificationManager.IMPORTANCE_LOW), Triple("laden", R.string.k_laden, NotificationManager.IMPORTANCE_LOW),
            Triple("seiten", R.string.k_seiten, NotificationManager.IMPORTANCE_DEFAULT), Triple("app", R.string.k_app, NotificationManager.IMPORTANCE_DEFAULT)))
            n.createNotificationChannel(NotificationChannel(id, getString(name), wichtig))
    }
    companion object { lateinit var ich: App }
}

/** Markierter Text in anderen Apps: „Mit pr01ect suchen“. */
class Text : Activity() {
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        intent.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT)?.let { startActivity(Intent(this, Haupt::class.java).setAction(Intent.ACTION_WEB_SEARCH).putExtra("query", it.toString()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
        finish()
    }
}

/** Suchfeld auf dem Startbildschirm. */
class Widget : AppWidgetProvider() {
    override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) {
        val los = android.app.PendingIntent.getActivity(c, 7, Intent(c, Haupt::class.java).setAction("app.pr01ect.SUCHE"), android.app.PendingIntent.FLAG_IMMUTABLE or android.app.PendingIntent.FLAG_UPDATE_CURRENT)
        for (id in ids) m.updateAppWidget(id, RemoteViews(c.packageName, R.layout.widget).apply { setOnClickPendingIntent(R.id.feld, los) })
    }
}
