package app.pr01ect

import android.annotation.SuppressLint
import android.app.Activity
import android.app.PendingIntent
import android.app.PictureInPictureParams
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ActivityInfo
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.MediaStore
import android.util.Log
import android.util.Rational
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.view.inputmethod.InputMethodManager
import android.webkit.*
import android.widget.FrameLayout
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import org.json.JSONObject
import org.mozilla.geckoview.GeckoResult
import java.io.File

const val ORT = "https://app.pr01ect.invalid"

class Haupt : Activity() {
    lateinit var web: WebView; lateinit var seiten: FrameLayout; lateinit var buehne: Buehne; lateinit var s: Seiten; lateinit var laden: Laden; lateinit var ki: Ki; lateinit var medien: Medien.Stand; lateinit var erweiterungen: Zusatz; lateinit var zieh: Zieh; private lateinit var bruecke: Bruecke
    val dichte get() = resources.displayMetrics.density
    var messung: Messung? = null
    /** Hoechste Bildrate, die der Schirm bei seiner jetzigen Aufloesung kann. */
    @Suppress("DEPRECATION") val schirm: android.view.Display get() = windowManager.defaultDisplay
    val hoechste: android.view.Display.Mode get() { val j = schirm.mode; return schirm.supportedModes.filter { it.physicalWidth == j.physicalWidth && it.physicalHeight == j.physicalHeight }.maxByOrNull { it.refreshRate } ?: j }
    /** Beim Rollen einer Webseite zeichnet die App selbst nichts, darum bliebe Android sonst gern bei 60 Hz. Der Energiesparmodus geht weiter vor. */
    private fun schnell() { val m = hoechste; if (window.attributes.preferredDisplayModeId != m.modeId) window.attributes = window.attributes.apply { preferredDisplayModeId = m.modeId }; if (Build.VERSION.SDK_INT >= 35) window.setFrameRatePowerSavingsBalanced(false) }
    @Volatile var masse = JSONObject(); @Volatile var test = false; private var bereit = false; private val wartet = ArrayList<JSONObject>(); private var vollbild = false; private var pip = false; private var laeuft = false

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(b: Bundle?) {
        super.onCreate(null); ich = this; marke("Fenster")
        WindowCompat.setDecorFitsSystemWindows(window, false); if (Build.VERSION.SDK_INT >= 29) { window.isNavigationBarContrastEnforced = false }
        test = BuildConfig.PROBE && intent.getBooleanExtra("probe", false); Gecko.starte(this); marke("Gecko angelegt"); medien = Medien.Stand(this); erweiterungen = Zusatz(this); laden = Laden(this); ki = Ki(this); s = Seiten(this); s.vorwaermen()
        seiten = FrameLayout(this); zieh = Zieh(this); marke("vor WebView"); web = WebView(this); marke("WebView da"); buehne = Buehne(this)
        buehne.addView(seiten, -1, -1); buehne.addView(web, -1, -1); buehne.addView(zieh, -1, -1); setContentView(buehne); if (BuildConfig.MESSEN) messung = Messung(this, buehne)
        if (BuildConfig.PROBE) WebView.setWebContentsDebuggingEnabled(true)
        bruecke = Bruecke(this); web.setBackgroundColor(Color.TRANSPARENT); web.isVerticalScrollBarEnabled = false; web.isHorizontalScrollBarEnabled = false; web.overScrollMode = View.OVER_SCROLL_NEVER; web.isHapticFeedbackEnabled = false; web.setOnLongClickListener { false }
        web.settings.apply { javaScriptEnabled = true; domStorageEnabled = true; allowFileAccess = false; allowContentAccess = false; mediaPlaybackRequiresUserGesture = false; textZoom = 100; setSupportZoom(false); setSupportMultipleWindows(false); setGeolocationEnabled(false); cacheMode = WebSettings.LOAD_NO_CACHE }
        web.addJavascriptInterface(bruecke, "pr01ectP"); web.webViewClient = bruecke.klient
        web.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(m: ConsoleMessage): Boolean { val t = "${m.message()} (${m.sourceId().substringAfterLast('/')}:${m.lineNumber()})"; if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) Log.e("pr01ect", t) else Log.i("pr01ect", t); return true }
            override fun onPermissionRequest(r: PermissionRequest) { if (!r.origin.toString().startsWith(ORT)) return r.deny(); erlaube(r.resources.mapNotNull { when (it) { PermissionRequest.RESOURCE_VIDEO_CAPTURE -> android.Manifest.permission.CAMERA; PermissionRequest.RESOURCE_AUDIO_CAPTURE -> android.Manifest.permission.RECORD_AUDIO; else -> null } }) { if (it) r.grant(r.resources) else r.deny() } }
            override fun onShowFileChooser(v: WebView, c: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean { waehle(p.acceptTypes.toList(), p.mode == FileChooserParams.MODE_OPEN_MULTIPLE, false, false) { c.onReceiveValue(it.toTypedArray()) }; return true }
        }
        ViewCompat.setOnApplyWindowInsetsListener(buehne) { _, i -> miss(i); WindowInsetsCompat.CONSUMED }
        buehne.addOnLayoutChangeListener { _, l, o, r, u, a, c, d, e -> if (r - l != d - a || u - o != e - c) ViewCompat.getRootWindowInsets(buehne)?.let { miss(it) } }
        if (Build.VERSION.SDK_INT >= 33) onBackInvokedDispatcher.registerOnBackInvokedCallback(0) { zurueck() }
        val f = IntentFilter().apply { addAction(Intent.ACTION_POWER_CONNECTED); addAction(Intent.ACTION_POWER_DISCONNECTED); addAction(Intent.ACTION_SCREEN_OFF) }; registerReceiver(hoerer, f)
        absichtLesen(intent)
    }
    private val hoerer = object : BroadcastReceiver() { override fun onReceive(c: Context, i: Intent) { when (i.action) { Intent.ACTION_SCREEN_OFF -> sag("gesperrt", JSONObject()); else -> sag("akku", obj("an" to (i.action == Intent.ACTION_POWER_DISCONNECTED))) } } }

    private var gestartet = false
    private fun miss(i: WindowInsetsCompat) {
        val f = dichte; val l = i.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()); val t = i.getInsets(WindowInsetsCompat.Type.ime()).bottom; val w = buehne.width; val h = buehne.height; if (w == 0 || h == 0 || pip) return
        val m = obj("w" to w / f, "h" to h / f, "oben" to l.top / f, "unten" to l.bottom / f, "links" to l.left / f, "rechts" to l.right / f, "tastatur" to t / f)
        if (m.toString() != masse.toString()) { masse = m; if (gestartet) sag("masse", m) }
        if (!gestartet) { gestartet = true; marke("Oberflaeche laedt"); web.loadUrl("$ORT/") }
    }
    // --- Weg zum Hauptteil
    fun sag(art: String, d: Any) = aufVorn { if (!isDestroyed) web.evaluateJavascript("window.pr01ectNativ&&pr01ectNativ(\"$art\",$d)", null) }
    /** Die Oberflaeche steht: Was von aussen kam, jetzt hineingeben. */
    fun da() { if (bereit) return; bereit = true; marke("Oberflaeche steht"); for (d in wartet) sag("adresse", d); wartet.clear(); reportFullyDrawn() }
    private fun vonAussen(d: JSONObject) { if (bereit) sag("adresse", d) else wartet += d }
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); setIntent(i); absichtLesen(i) }
    private fun absichtLesen(i: Intent) {
        i.getIntExtra("gemeldet", 0).takeIf { it != 0 }?.let { return if (bereit) sag("gemeldet", obj("nr" to it)) else Unit }; i.getIntExtra("sitzung", 0).takeIf { it != 0 }?.let { return sag("medientaste", obj("id" to it, "was" to "zeigen")) }
        i.getStringExtra("seite")?.let { Medien.seiteKlick(it) ; return }
        when (i.action) {
            Intent.ACTION_VIEW -> { val u = i.data ?: return; if (u.scheme == "content") werk.execute { try { val z = File(cacheDir, "auf").apply { mkdirs() }.resolve(namen(u) ?: "Dokument.pdf"); contentResolver.openInputStream(u)!!.use { e -> z.outputStream().use { e.copyTo(it) } }; aufVorn { vonAussen(obj("pfad" to z.path)) } } catch (e: Exception) { Log.e("pr01ect", "Datei", e) } } else vonAussen(obj("url" to u.toString(), "aussen" to true)) }
            Intent.ACTION_SEND -> i.getStringExtra(Intent.EXTRA_TEXT)?.let { vonAussen(obj("text" to it)) }; Intent.ACTION_WEB_SEARCH -> i.getStringExtra("query")?.let { vonAussen(obj("text" to it)) }
            "app.pr01ect.NEU" -> vonAussen(obj("was" to "neu")); "app.pr01ect.SUCHE" -> vonAussen(obj("was" to "suche")); "app.pr01ect.PRIVAT" -> vonAussen(obj("was" to "privat")); "app.pr01ect.FRAG" -> vonAussen(obj("was" to "frag")); "app.pr01ect.DOWNLOADS" -> vonAussen(obj("was" to "downloads"))
        }
    }
    fun namen(u: Uri): String? = try { contentResolver.query(u, arrayOf(android.provider.OpenableColumns.DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) it.getString(0)?.replace('/', '_') else null } } catch (e: Exception) { null }
    private fun zurueck() { if (bereit) sag("zurueck", JSONObject()) else moveTaskToBack(true) }
    @Deprecated("bis Android 12") override fun onBackPressed() = zurueck()
    override fun onStart() { super.onStart(); schnell(); if (!laeuft) { laeuft = true; s.sichtbar(true); sag("leben", obj("vorn" to true)) } }
    override fun onStop() { super.onStop(); laeuft = false; s.sichtbar(false); sag("leben", obj("vorn" to false)) }
    override fun onDestroy() { unregisterReceiver(hoerer); for (id in s.alle.keys.toList()) s.zu(id); web.destroy(); if (ich === this) ich = null; super.onDestroy() }
    override fun onTrimMemory(l: Int) { super.onTrimMemory(l); if (l == android.content.ComponentCallbacks2.TRIM_MEMORY_RUNNING_CRITICAL || l == android.content.ComponentCallbacks2.TRIM_MEMORY_RUNNING_LOW || l >= android.content.ComponentCallbacks2.TRIM_MEMORY_MODERATE) sag("knapp", JSONObject()) }
    private var dunkel = false
    override fun onConfigurationChanged(c: Configuration) { super.onConfigurationChanged(c); Gecko.rt.configurationChanged(c); val n = c.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES; if (n != dunkel) { dunkel = n; sag("dunkel", obj("an" to n)) } }

    // --- Rechte, Auswahl, andere Apps
    private val erg = HashMap<Int, (Int, Intent?) -> Unit>(); private val recht = HashMap<Int, (Boolean) -> Unit>(); private var code = 100
    fun starte(i: Intent, dann: (Int, Intent?) -> Unit) { val c = ++code; erg[c] = dann; try { startActivityForResult(i, c) } catch (e: Exception) { erg.remove(c); dann(-99, null) } }
    @Deprecated("reicht hier") override fun onActivityResult(c: Int, r: Int, d: Intent?) { super.onActivityResult(c, r, d); erg.remove(c)?.invoke(r, d) }
    fun absicht(p: PendingIntent): GeckoResult<Intent> { val r = GeckoResult<Intent>(); val c = ++code; erg[c] = { a, d -> if (a == RESULT_OK) r.complete(d) else r.completeExceptionally(RuntimeException("abgebrochen")) }; try { startIntentSenderForResult(p.intentSender, c, null, 0, 0, 0) } catch (e: Exception) { erg.remove(c); r.completeExceptionally(e) }; return r }
    fun erlaube(p: List<String>, dann: (Boolean) -> Unit) { val f = p.filter { checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED }; if (f.isEmpty()) return dann(true); val c = ++code; recht[c] = dann; requestPermissions(f.toTypedArray(), c) }
    override fun onRequestPermissionsResult(c: Int, p: Array<out String>, g: IntArray) { recht.remove(c)?.invoke(g.isNotEmpty() && if (p.any { it.contains("LOCATION") }) g.any { it == 0 } else g.all { it == 0 }) }
    fun waehle(typen: List<String>, mehrere: Boolean, ordner: Boolean, kamera: Boolean, dann: (List<Uri>) -> Unit) {
        val m = typen.flatMap { it.split(',') }.map { it.trim() }.filter { it.isNotEmpty() }.mapNotNull { if (it.contains('/')) it else MimeTypeMap.getSingleton().getMimeTypeFromExtension(it.trimStart('.')) }
        if (kamera) { val z = File(cacheDir, "auf").apply { mkdirs() }.resolve("Foto ${System.currentTimeMillis()}.jpg"); val u = datei(z); val video = m.any { it.startsWith("video") }; return erlaube(listOf(android.Manifest.permission.CAMERA)) { ja -> if (!ja) dann(emptyList()) else starte(Intent(if (video) MediaStore.ACTION_VIDEO_CAPTURE else MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, u).addFlags(3)) { r, _ -> dann(if (r == RESULT_OK) listOf(u) else emptyList()) } } }
        val i = if (ordner) Intent(Intent.ACTION_OPEN_DOCUMENT_TREE) else Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(if (m.size == 1) m[0] else "*/*").apply { if (m.size > 1) putExtra(Intent.EXTRA_MIME_TYPES, m.toTypedArray()); if (mehrere) putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true) }
        starte(i) { r, d -> dann(if (r != RESULT_OK || d == null) emptyList() else d.clipData?.let { c -> (0 until c.itemCount).map { c.getItemAt(it).uri } } ?: listOfNotNull(d.data)) }
    }
    fun datei(f: File): Uri = androidx.core.content.FileProvider.getUriForFile(this, "$packageName.dateien", f)
    fun teile(url: String?, text: String?) { val i = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, url ?: text ?: "").apply { if (url != null && !text.isNullOrBlank()) putExtra(Intent.EXTRA_SUBJECT, text) }; try { startActivity(Intent.createChooser(i, null)) } catch (e: Exception) { Log.e("pr01ect", "Teilen", e) } }

    // --- Fenster
    fun vollbild(an: Boolean) { vollbild = an; val c = WindowCompat.getInsetsController(window, buehne); c.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE; if (an) { c.hide(WindowInsetsCompat.Type.systemBars()); window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) } else { c.show(WindowInsetsCompat.Type.systemBars()); window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) } }
    fun drehe(quer: Boolean?) { requestedOrientation = when (quer) { null -> ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED; true -> ActivityInfo.SCREEN_ORIENTATION_USER_LANDSCAPE; false -> ActivityInfo.SCREEN_ORIENTATION_USER_PORTRAIT } }
    fun balken(hell: Boolean) { val c = WindowCompat.getInsetsController(window, buehne); c.isAppearanceLightStatusBars = hell; c.isAppearanceLightNavigationBars = hell; window.setBackgroundDrawable(android.graphics.drawable.ColorDrawable(if (hell) 0xFFF4EEFF.toInt() else 0xFF17131F.toInt())) }
    fun geheim(an: Boolean) { if (an) window.addFlags(WindowManager.LayoutParams.FLAG_SECURE) else window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE) }
    fun tastatur(an: Boolean) { val m = getSystemService(InputMethodManager::class.java); if (an) { web.requestFocus(); m.showSoftInput(web, 0) } else m.hideSoftInputFromWindow(buehne.windowToken, 0) }
    fun ruettel(art: String) { buehne.performHapticFeedback(when (art) { "lang" -> HapticFeedbackConstants.LONG_PRESS; "gut" -> if (Build.VERSION.SDK_INT >= 30) HapticFeedbackConstants.CONFIRM else HapticFeedbackConstants.VIRTUAL_KEY; "nein" -> if (Build.VERSION.SDK_INT >= 30) HapticFeedbackConstants.REJECT else HapticFeedbackConstants.LONG_PRESS; else -> HapticFeedbackConstants.CLOCK_TICK }) }
    fun pip(id: Int): Boolean { val x = s.alle[id] ?: return false; if (x.flaeche == null || !packageManager.hasSystemFeature(PackageManager.FEATURE_PICTURE_IN_PICTURE)) return false; val (b, h) = medien.format(x); return try { enterPictureInPictureMode(PictureInPictureParams.Builder().setAspectRatio(Rational(b, h)).build()) } catch (e: Exception) { false } }
    override fun onUserLeaveHint() { super.onUserLeaveHint(); val x = s.alle.values.firstOrNull { it.voll && it.flaeche != null && medien.laeuft(it) } ?: return; pip(x.id) }
    override fun onPictureInPictureModeChanged(an: Boolean, c: Configuration) { super.onPictureInPictureModeChanged(an, c); pip = an; web.visibility = if (an) View.INVISIBLE else View.VISIBLE; for (x in s.alle.values) x.flaeche?.let { v -> (v.layoutParams as FrameLayout.LayoutParams).also { if (an) { it.width = -1; it.height = -1; it.leftMargin = 0; it.topMargin = 0 } }; v.requestLayout() }; if (!an) { masse = JSONObject(); ViewCompat.requestApplyInsets(buehne); sag("pipAus", JSONObject()) } }
    companion object { var ich: Haupt? = null }
}

/** Oben liegt durchsichtig die Oberflaeche, darunter die Webseiten. Ein Finger gehoert dem, was der Hauptteil an dieser Stelle zeigt. */
class Buehne(val h: Haupt) : FrameLayout(h) {
    private var ziel: Sitzung? = null; val liegt get() = ziel != null   // ein Finger liegt auf einer Webseite
    override fun dispatchTouchEvent(e: MotionEvent): Boolean {
        if (e.actionMasked == MotionEvent.ACTION_DOWN) { ziel = h.s.trifft(e.x, e.y); ziel?.let { h.sag("s", obj("id" to it.id, "art" to "finger", "x" to e.x / h.dichte, "y" to e.y / h.dichte)) } }
        val s = ziel ?: return super.dispatchTouchEvent(e); val v = s.flaeche ?: return true
        if (!h.zieh.nimm(e, v)) { val m = e.fuer(v); v.dispatchTouchEvent(m); m.recycle() }
        if (e.actionMasked == MotionEvent.ACTION_UP || e.actionMasked == MotionEvent.ACTION_CANCEL) ziel = null; return true
    }
    override fun dispatchGenericMotionEvent(e: MotionEvent): Boolean { val v = h.s.trifft(e.x, e.y)?.flaeche ?: return super.dispatchGenericMotionEvent(e); val m = e.fuer(v); val r = v.dispatchGenericMotionEvent(m); m.recycle(); return r }
}
