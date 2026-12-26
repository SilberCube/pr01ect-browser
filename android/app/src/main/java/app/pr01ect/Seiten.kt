package app.pr01ect

import android.animation.ValueAnimator
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.os.SystemClock
import android.graphics.Outline
import android.net.Uri
import android.view.ActionMode
import android.view.Menu
import android.view.MenuItem
import android.view.MotionEvent
import android.view.SurfaceHolder
import android.view.SurfaceView
import android.view.View
import android.view.ViewGroup
import android.view.ViewOutlineProvider
import org.json.JSONArray
import org.json.JSONObject
import org.mozilla.geckoview.*
import org.mozilla.geckoview.GeckoSession.PermissionDelegate.ContentPermission
import org.mozilla.geckoview.GeckoSession.PromptDelegate
import org.mozilla.geckoview.GeckoSession.PromptDelegate.*
import org.mozilla.geckoview.GeckoSession.SelectionActionDelegate.Selection
import java.security.MessageDigest
import kotlin.math.abs

/** Eine Webseite: Sitzung in Gecko, dazu die Flaeche, wenn sie gerade zu sehen ist. */
class Sitzung(val id: Int, val s: GeckoSession, val privat: Boolean, val kontext: String) {
    var flaeche: Flaeche? = null; var url = ""; var gestartet = false; var wartet = false; var gemalt = false; var stumm = false; var medien: MediaSession? = null; var auswahl: Selection? = null; var scrollY = 0; var scrollGenau = 0; var voll = false; var warteLage: (() -> Unit)? = null
}

/** GeckoView mit runden Ecken; Beruehrungen verteilt Buehne.
 *  Gecko zeichnet in eine eigene Ebene (SurfaceView), die Android ohne Umweg ueber den Hauptfaden der App anzeigt. Nur so bleibt schnelles Scrollen fluessig. */
class Flaeche(h: Haupt, oben: Boolean) : GeckoView(h) {
    var ecke = 0f; var hoch = 0; var bereit = false; var gemalt = false; private var dann = ArrayList<() -> Unit>()
    private fun ebene(v: ViewGroup): SurfaceView? { for (i in 0 until v.childCount) { val k = v.getChildAt(i); if (k is SurfaceView) return k; if (k is ViewGroup) ebene(k)?.let { return it } }; return null }
    fun wennBereit(f: () -> Unit) { if (bereit) f() else dann += f }
    private val punkte = IntArray(64)
    /** Sieht nach, ob schon etwas zu sehen ist. Gecko zeichnet in eine Unterebene, darum muss Gecko selbst antworten; schweigt es, gilt die Flaeche als leer. */
    private fun leer(f: (Boolean) -> Unit) { var da = false; fun gib(b: Bitmap?) { if (da) return; da = true; for (i in 0 until 64) punkte[i] = if (b == null) 0 else b.getPixel(i % 8 * (b.width - 1) / 7, i / 8 * (b.height - 1) / 7); f(punkte.all { it and 0xffffff == 0 }) }
        try { capturePixels().accept({ gib(it) }, { gib(null) }); postDelayed({ gib(null) }, 700) } catch (_: Exception) { gib(null) } }
    /** Eine frisch angehaengte Flaeche ist erst schwarz. Fast unsichtbar warten, bis Gecko etwas gezeichnet hat. */
    fun warte(allein: Boolean) { val w: View = ebene(this) ?: this; if (schalter and 2 == 0) w.alpha = .01f; var frei = false; val ab = SystemClock.uptimeMillis()
        fun papier() { frei = true; setBackgroundColor(if (Gecko.rt.settings.preferredColorScheme == 1) 0xff1b1720.toInt() else Color.WHITE) }; if (allein) papier(); fun los() { for (f in dann) f(); dann.clear() }
        fun schau() { if (bereit) return; leer { l -> if (bereit) return@leer; val t = SystemClock.uptimeMillis() - ab; if (!l || t > 9000) { bereit = true; w.animate().alpha(1f).setDuration(110).withEndAction { background = null; los() }.start() }
            else { if (t > 1200 && !frei) { papier(); los() }; postDelayed({ schau() }, if (t < 2000) 24 else 100) } } }; post { schau() }; wache() }
    /** Aendert sich die Groesse, waehrend Gecko zeichnet, ist manchmal das letzte Bild schwarz und ruhige Seiten holen es nicht nach.
     *  Darum nach jeder Aenderung nachsehen: Ist das Bild leer, gibt ein kleiner Stoss an der Groesse den Anlass fuer ein neues. */
    private var stoss = 0; private val pruefer = Runnable { leer { pruefe(it) } }
    fun wache() { if (stoss == 10) stoss = 0; spaeter(260) }
    private fun spaeter(ms: Long) { if (schalter and 32 != 0) return; removeCallbacks(pruefer); postDelayed(pruefer, ms) }
    /** Nach dem Drehen fehlt manchmal nur der neue Rand. */
    private fun rand() = (0 until 8).all { punkte[it * 8 + 7] and 0xffffff == 0 } || (56 until 64).all { punkte[it] and 0xffffff == 0 }
    private fun pruefe(leer: Boolean) { if (!isAttachedToWindow) return; if (!leer && (!rand() || stoss >= 3)) { if (stoss in 1..9) android.util.Log.w("pr01ect", "Flaeche hell nach $stoss Stoessen"); stoss = if (rand()) 10 else 0; return }
        if (!gemalt) return
        if (stoss >= 9) { if (stoss == 9) android.util.Log.w("pr01ect", "Flaeche bleibt schwarz"); stoss = 10; return }
        stoss++; if (stoss % 5 == 0) session?.let { x -> releaseSession(); setSession(x); val s = weit; val zu = weg != 0; weit = 0; leiste(s, zu) } else ebene(this)?.let { k -> val lp = k.layoutParams; val h = lp.height; lp.height = k.height - 1; k.layoutParams = lp; postDelayed({ lp.height = h; k.layoutParams = lp }, 50) }
        spaeter(260L + 60 * stoss) }
    /** Die Leiste schrumpft beim Scrollen. Die Flaeche behaelt dabei ihre Groesse, Gecko schiebt nur mit, was unten festklebt. Sonst muesste die Seite mitten im Scrollen neu umbrechen. */
    private var weg = 0; private var weit = 0; private var lauf: ValueAnimator? = null
    fun leiste(spiel: Int, zu: Boolean) { if (schalter and 4 != 0) return; if (spiel != weit) { weit = spiel; lauf?.cancel(); weg = 0; setDynamicToolbarMaxHeight(spiel); setVerticalClipping(0) }; val z = if (zu) -spiel else 0; if (z == weg) return; val von = weg; weg = z; lauf?.cancel()
        lauf = ValueAnimator.ofInt(von, z).apply { duration = 200; addUpdateListener { setVerticalClipping(it.animatedValue as Int) }; start() } }
    override fun onDetachedFromWindow() { lauf?.cancel(); super.onDetachedFromWindow() }
    init { if (schalter and 64 == 0) setViewBackend(if (schalter and 1 != 0) BACKEND_TEXTURE_VIEW else BACKEND_SURFACE_VIEW); coverUntilFirstPaint(Color.TRANSPARENT); setAutofillEnabled(false); if (android.os.Build.VERSION.SDK_INT >= 28) { outlineAmbientShadowColor = 0; outlineSpotShadowColor = 0 }; clipToOutline = schalter and 16 == 0; outlineProvider = object : ViewOutlineProvider() { override fun getOutline(v: View, o: Outline) { o.setRoundRect(0, 0, v.width, v.height, ecke) } }
        ebene(this)?.let { e -> if (oben) e.setZOrderMediaOverlay(true); e.holder.addCallback(object : SurfaceHolder.Callback { override fun surfaceCreated(x: SurfaceHolder) {}; override fun surfaceDestroyed(x: SurfaceHolder) {}; override fun surfaceChanged(x: SurfaceHolder, f: Int, w: Int, h: Int) { if (stoss == 0 || stoss == 10) wache() } }) } }
}

class Seiten(val h: Haupt) {
    val alle = HashMap<Int, Sitzung>(); private val nachS = java.util.IdentityHashMap<GeckoSession, Sitzung>()
    private val offen = HashMap<Int, (JSONObject) -> Unit>(); private var nr = 1000
    val ports = HashMap<Int, Pair<Int, WebExtension.Port>>(); private var portNr = 0
    var erw: WebExtension? = null; private var hinten: WebExtension.Port? = null; private val wenn = ArrayList<() -> Unit>(); var erwDa = false
    val rt: GeckoRuntime get() = Gecko.rt
    private fun sag(s: Sitzung, art: String, vararg p: Pair<String, Any?>) = h.sag("s", obj("id" to s.id, "art" to art, *p))
    /** Frage an den Hauptteil; die Antwort kommt mit derselben Nummer zurueck. */
    fun frage(s: Sitzung, art: String, vararg p: Pair<String, Any?>, dann: (JSONObject) -> Unit) { val n = ++nr; offen[n] = dann; sag(s, art, "nr" to n, *p) }
    fun antwort(d: JSONObject) { offen.remove(d.getInt("nr"))?.invoke(d) }
    fun merkeAntwort(f: (JSONObject) -> Unit): Int { offen[++nr] = f; return nr }

    // --- Eingebaute Erweiterung
    init {
        rt.webExtensionController.ensureBuiltIn("resource://android/assets/erw/", "kern@pr01ect.app").accept({ e -> erw = e
            e?.setMessageDelegate(object : WebExtension.MessageDelegate { override fun onConnect(p: WebExtension.Port) { hinten = p; p.setDelegate(object : WebExtension.PortDelegate { override fun onPortMessage(m: Any, p: WebExtension.Port) { (m as? JSONObject)?.let { h.sag("erw", JSONObject(it.getString("j"))) } }; override fun onDisconnect(p: WebExtension.Port) { if (hinten === p) hinten = null } }) } }, "pr01ect")
            for (s in alle.values) verbinde(s); erwFertig() }, { x -> android.util.Log.e("pr01ect", "Erweiterung", x); erwFertig() }); vorn.postDelayed({ erwFertig() }, 6000)
    }
    private fun erwFertig() { if (erwDa) return; erwDa = true; marke("Erweiterung da"); for (f in wenn) f(); wenn.clear() }
    private fun wennErw(f: () -> Unit) { if (erwDa) f() else wenn += f }
    fun anErw(d: JSONObject) { hinten?.postMessage(obj("j" to d.toString())) }
    private fun verbinde(s: Sitzung) { val e = erw ?: return; s.s.webExtensionController.setMessageDelegate(e, object : WebExtension.MessageDelegate { override fun onConnect(p: WebExtension.Port) {
        val n = ++portNr; ports[n] = s.id to p; p.setDelegate(object : WebExtension.PortDelegate { override fun onPortMessage(m: Any, p: WebExtension.Port) { h.sag("r", obj("id" to s.id, "fr" to n, "d" to JSONObject((m as JSONObject).getString("j")))) }; override fun onDisconnect(p: WebExtension.Port) { ports.remove(n); h.sag("r", obj("id" to s.id, "fr" to n, "weg" to true)) } })
    } }, "pr01ect") }

    // --- Leben einer Sitzung
    private fun bau(privat: Boolean, kontext: String, gross: Boolean) = GeckoSession(GeckoSessionSettings.Builder().usePrivateMode(privat).apply { if (kontext != "standard") contextId(kontext) }.useTrackingProtection(true).suspendMediaWhenInactive(false).userAgentMode(if (gross) 1 else 0).viewportMode(if (gross) 1 else 0).build())
    /** Beim Start schon eine leere Sitzung oeffnen: Ihr Prozess faehrt hoch, waehrend die Oberflaeche noch laedt. Geladen wird erst, wenn der Hauptteil es verlangt, also mit allem Schutz. */
    private val zuletzt = h.getSharedPreferences("start", 0); private var vorrat: Triple<String, Boolean, GeckoSession>? = null
    fun vorwaermen() { if (schalter and 8 != 0) return; val k = zuletzt.getString("kontext", "standard")!!; val gross = zuletzt.getBoolean("gross", false); vorrat = Triple(k, gross, bau(false, k, gross).also { it.open(rt) }); marke("Vorrat offen"); vorn.postDelayed({ vorrat?.third?.close(); vorrat = null }, 20000) }
    fun neu(id: Int, d: JSONObject) {
        val privat = d.optBoolean("privat"); val kontext = d.optString("kontext", "standard"); val gross = d.optBoolean("desktop"); val wartet = d.optBoolean("wartet")
        val v = vorrat; val passt = v != null && !privat && !wartet && v.first == kontext && v.second == gross
        if (!privat && (zuletzt.getString("kontext", "standard") != kontext || zuletzt.getBoolean("gross", false) != gross)) zuletzt.edit().putString("kontext", kontext).putBoolean("gross", gross).apply()
        val g = if (passt) { vorrat = null; marke("Vorrat genommen"); v!!.third } else bau(privat, kontext, gross)
        val s = Sitzung(id, g, privat, kontext); alle[id] = s; nachS[g] = s; haenge(s); verbinde(s); h.erweiterungen.an(s); marke("Sitzung angelegt"); if (wartet) s.wartet = true else if (passt) rt.webExtensionController.setTabActive(g, s.flaeche != null) else auf(s); marke("Sitzung offen")
    }
    private fun auf(s: Sitzung) { if (!s.s.isOpen && !s.wartet) { s.s.open(rt); rt.webExtensionController.setTabActive(s.s, s.flaeche != null) } }
    fun lade(id: Int, url: String, von: String?) { marke("Seite verlangt"); wennErw { marke("Seite laedt"); alle[id]?.let { s -> auf(s); s.url = url; s.s.load(GeckoSession.Loader().uri(url).apply { if (von != null) referrer(von) }.flags(if (url.startsWith("data:")) GeckoSession.LOAD_FLAGS_FORCE_ALLOW_DATA_URI else GeckoSession.LOAD_FLAGS_NONE)) } } }
    fun zustand(id: Int, l: JSONArray, i: Int) = wennErw { alle[id]?.let { s -> auf(s)
        val e = (0 until l.length()).map { l.getJSONObject(it) }.map { obj("url" to it.getString("url"), "title" to it.optString("title"), "triggeringPrincipal_base64" to "eyIzIjp7fX0=", "hasUserInteraction" to true, "persist" to true, "ID" to ++nr, "docshellUUID" to "{${java.util.UUID.randomUUID()}}") }
        val z = GeckoSession.SessionState.fromString(obj("history" to obj("entries" to e.json(), "index" to i + 1, "requestedIndex" to 0, "fromIdx" to -1)).toString()); s.url = e[i].getString("url"); if (z != null) s.s.restoreState(z) else s.s.loadUri(s.url) } }
    fun zu(id: Int) { val s = alle.remove(id) ?: return; nachS.remove(s.s); s.flaeche?.let { weg(s) }; h.medien.weg(s); s.s.close() }
    fun tu(id: Int, d: JSONObject) { val s = alle[id] ?: return; when (d.getString("was")) {
        "zurueck" -> s.s.goBack(); "vor" -> s.s.goForward(); "neu" -> { auf(s); s.s.reload() }; "hart" -> { auf(s); s.s.reload(GeckoSession.LOAD_FLAGS_BYPASS_CACHE) }; "halt" -> s.s.stop(); "index" -> s.s.gotoHistoryIndex(d.getInt("i")); "vergiss" -> s.s.purgeHistory()
        "stumm" -> { s.stumm = d.optBoolean("an"); s.medien?.muteAudio(s.stumm) }
        "desktop" -> { val n = if (d.optBoolean("an")) 1 else 0; s.s.settings.userAgentMode = n; s.s.settings.viewportMode = n }
        "cut" -> s.auswahl?.execute(GeckoSession.SelectionActionDelegate.ACTION_CUT); "copy" -> s.auswahl?.execute(GeckoSession.SelectionActionDelegate.ACTION_COPY); "paste" -> s.auswahl?.execute(GeckoSession.SelectionActionDelegate.ACTION_PASTE)
        "sucheAus" -> s.s.finder.clear(); "vollAus" -> s.s.exitFullScreen()
    } }
    fun suche(id: Int, d: JSONObject, gib: (Any?) -> Unit) { val s = alle[id] ?: return gib(null); s.s.finder.displayFlags = GeckoSession.FINDER_DISPLAY_HIGHLIGHT_ALL or GeckoSession.FINDER_DISPLAY_DRAW_LINK_OUTLINE; s.s.finder.find(d.text("text"), (if (d.optBoolean("rueck")) GeckoSession.FINDER_FIND_BACKWARDS else 0) or (if (d.optBoolean("gross")) GeckoSession.FINDER_FIND_MATCH_CASE else 0)).accept({ r -> gib(obj("nr" to (r?.current ?: 0), "von" to (r?.total ?: 0))) }, { gib(obj("nr" to 0, "von" to 0)) }) }

    // --- Flaechen: Der Hauptteil sagt, welche Seiten wo liegen
    class Platz(val x: Float, val y: Float, val w: Float, val h: Float, val z: Int, val s: Sitzung?) { fun hat(a: Float, b: Float) = a >= x && a < x + w && b >= y && b < y + h }
    private var gebraucht = setOf<Int>(); private var plaetze = listOf<Platz>(); private var alles = true
    fun trifft(x: Float, y: Float): Sitzung? = if (alles) null else plaetze.filter { it.hat(x, y) }.maxByOrNull { it.z }?.s
    private var letzte: JSONObject? = null
    /** Neue Fenster einer Seite oeffnet Gecko selbst. Wer ihm zuvorkommt, bringt die App zum Absturz; also erst danach anhaengen. */
    private fun bisOffen(s: Sitzung, n: Int) { if (alle[s.id] !== s) return; if (s.s.isOpen || n > 400) { s.wartet = false; letzte?.let { lage(it) } } else vorn.postDelayed({ bisOffen(s, n + 1) }, 16) }
    private var leisteKlein = false; private var leisteFrei = false; private var leisteZeit = 0L
    fun lage(d: JSONObject) {
        letzte = d; var offen = false; leisteKlein = d.optBoolean("klein"); leisteFrei = d.optBoolean("schrumpft")
        val f = h.dichte; alles = d.optBoolean("alles"); val l = d.getJSONArray("l"); val neu = ArrayList<Platz>(); val da = HashSet<Int>(); val frisch = ArrayList<Flaeche>()
        for (i in 0 until l.length()) { val e = l.getJSONObject(i); val s = alle[e.getInt("id")] ?: continue; if (s.wartet) { if (!s.s.isOpen) { offen = true; continue }; s.wartet = false }; if (s.s.isOpen || erwDa) auf(s); da += s.id
            val x = (e.getDouble("x") * f).toFloat(); val y = (e.getDouble("y") * f).toFloat(); val w = Math.round(e.getDouble("w") * f).toInt(); val hh = Math.round(e.getDouble("h") * f).toInt()
            val v = s.flaeche ?: Flaeche(h, neu.any { it.s != null && it.x < x + w && x < it.x + it.w && it.y < y + hh && y < it.y + it.h }).also { v -> s.flaeche = v; v.gemalt = s.gemalt; h.seiten.addView(v, android.widget.FrameLayout.LayoutParams(w, hh).apply { leftMargin = x.toInt(); topMargin = y.toInt() }); v.setSession(s.s); frisch += v; s.s.setActive(true); s.s.setPriorityHint(1); rt.webExtensionController.setTabActive(s.s, true); s.s.selectionActionDelegate = Auswahl(s) }; val lp = v.layoutParams as ViewGroup.MarginLayoutParams
            if (lp.width != w || lp.height != hh || lp.leftMargin != x.toInt() || lp.topMargin != y.toInt()) { lp.width = w; lp.height = hh; lp.leftMargin = x.toInt(); lp.topMargin = y.toInt(); v.layoutParams = lp }
            val r = (e.optDouble("r", 0.0) * f).toFloat(); if (v.ecke != r) { v.ecke = r; v.clipToOutline = r > 0 && schalter and 16 == 0; v.invalidateOutline() }; if (v.hoch != e.getInt("z")) { v.hoch = e.getInt("z"); v.z = v.hoch.toFloat() }
            v.leiste(Math.round(e.optDouble("spiel", 0.0) * f).toInt(), leisteKlein)
            neu += Platz(x, y, w.toFloat(), hh.toFloat(), e.getInt("z"), s) }
        val k = d.getJSONArray("d"); for (i in 0 until k.length()) { val e = k.getJSONObject(i); neu += Platz((e.getDouble("x") * f).toFloat(), (e.getDouble("y") * f).toFloat(), (e.getDouble("w") * f).toFloat(), (e.getDouble("h") * f).toFloat(), e.optInt("z", 999), null) }
        plaetze = neu; gebraucht = da; val alt = alle.values.filter { it.flaeche != null && it.id !in da }; val n = frisch.lastOrNull(); for (v in frisch) v.warte(alt.isEmpty())   // die alte Seite bleibt stehen, bis die neue gezeichnet ist
        if (offen) return; if (n == null) for (s in alt) weg(s) else { for (s in alt) s.flaeche?.let { it.hoch = 0; it.z = 0f }; n.wennBereit { for (s in alt) if (s.id !in gebraucht) weg(s) } }
    }
    private fun weg(s: Sitzung) { val v = s.flaeche ?: return; s.flaeche = null; v.releaseSession(); h.seiten.removeView(v); s.s.setActive(false); s.s.setPriorityHint(0); if (s.s.isOpen) rt.webExtensionController.setTabActive(s.s, false) }
    fun probe(d: JSONObject) { val s = alle[d.getInt("id")] ?: return; val v = s.flaeche ?: return; when (d.getString("was")) {
        "aktiv" -> { s.s.setActive(false); s.s.setActive(true) }; "groesse" -> { v.layoutParams = v.layoutParams.apply { height -= 1 } }; "neu" -> { v.releaseSession(); v.setSession(s.s) } } }
    fun sichtbar(an: Boolean) { for (s in alle.values) if (s.flaeche != null) s.s.setActive(an || s.medien?.isActive == true) }
    fun gleite(d: JSONObject) { val v = alle[d.getInt("id")]?.flaeche ?: return; val f = h.dichte; val dx = (d.optDouble("dx", 0.0) * f).toFloat(); val dy = (d.optDouble("dy", 0.0) * f).toFloat(); val rein = d.optString("art") == "rein"; v.animate().cancel(); if (rein) { v.translationX = dx; v.translationY = dy }; v.animate().translationX(if (rein) 0f else dx).translationY(if (rein) 0f else dy).setStartDelay(d.optLong("warte")).setDuration(d.optLong("ms", 200)).setInterpolator(if (rein) android.view.animation.PathInterpolator(.2f, .8f, .2f, 1f) else android.view.animation.PathInterpolator(.4f, 0f, 1f, 1f)).start() }

    // --- Was Gecko meldet
    private fun haenge(s: Sitzung) {
        val g = s.s
        g.navigationDelegate = object : GeckoSession.NavigationDelegate {
            override fun onLocationChange(x: GeckoSession, url: String?, p: List<ContentPermission>, geste: Boolean) { val u = url ?: return; if (!s.gestartet && u == "about:blank") return; s.url = u; sag(s, "ort", "url" to u) }
            override fun onCanGoBack(x: GeckoSession, j: Boolean) = sag(s, "kann", "zurueck" to j)
            override fun onCanGoForward(x: GeckoSession, j: Boolean) = sag(s, "kann", "vor" to j)
            override fun onLoadRequest(x: GeckoSession, r: GeckoSession.NavigationDelegate.LoadRequest): GeckoResult<AllowOrDeny>? {
                if (r.uri == "about:blank" || r.target == GeckoSession.NavigationDelegate.TARGET_WINDOW_NEW && r.uri.startsWith("http")) return GeckoResult.allow()
                val g2 = GeckoResult<AllowOrDeny>(); frage(s, "laden", "url" to r.uri, "von" to r.triggerUri, "direkt" to r.isDirectNavigation, "um" to r.isRedirect) { g2.complete(if (it.optBoolean("ja")) AllowOrDeny.ALLOW else AllowOrDeny.DENY) }; return g2 }
            override fun onSubframeLoadRequest(x: GeckoSession, r: GeckoSession.NavigationDelegate.LoadRequest): GeckoResult<AllowOrDeny>? { if (Regex("^(https?|about|data|blob|javascript|moz-extension|resource):", RegexOption.IGNORE_CASE).containsMatchIn(r.uri)) return GeckoResult.allow(); if (r.hasUserGesture) sag(s, "laden", "nr" to merkeAntwort {}, "url" to r.uri, "von" to r.triggerUri, "direkt" to false); return GeckoResult.deny() }
            override fun onNewSession(x: GeckoSession, uri: String): GeckoResult<GeckoSession>? { val g2 = GeckoResult<GeckoSession>(); frage(s, "neu", "url" to uri) { a -> val n = if (a.isNull("id")) null else alle[a.getInt("id")]; n?.gestartet = true; g2.complete(n?.s); if (n != null) bisOffen(n, 0) }; return g2 }
            override fun onLoadError(x: GeckoSession, uri: String?, e: WebRequestError): GeckoResult<String>? { sag(s, "fehler", "url" to (uri ?: s.url), "code" to fehlName(e), "text" to ""); return GeckoResult.fromValue("data:text/html,%3Ctitle%3E%3C/title%3E") }
        }
        g.progressDelegate = object : GeckoSession.ProgressDelegate {
            override fun onPageStart(x: GeckoSession, url: String) { if (url == "about:blank" && !s.gestartet) return; s.gestartet = true; s.url = url; s.scrollY = 0; s.scrollGenau = 0; sag(s, "start", "url" to url) }
            override fun onPageStop(x: GeckoSession, gut: Boolean) { if (s.gestartet) { sag(s, "stop", "ok" to gut); h.zieh.fertig() } }
            override fun onProgressChange(x: GeckoSession, p: Int) { if (s.gestartet) sag(s, "fortschritt", "p" to p) }
            override fun onSecurityChange(x: GeckoSession, i: GeckoSession.ProgressDelegate.SecurityInformation) { val c = i.certificate; sag(s, "sicher", "ok" to i.isSecure, "z" to if (c == null) null else obj("host" to i.host, "von" to name(c.issuerX500Principal.name), "fuer" to name(c.subjectX500Principal.name), "bis" to c.notAfter.time, "abdruck" to "sha256/" + b64(MessageDigest.getInstance("SHA-256").digest(c.encoded)))) }
        }
        g.historyDelegate = object : GeckoSession.HistoryDelegate { override fun onHistoryStateChange(x: GeckoSession, l: GeckoSession.HistoryDelegate.HistoryList) = sag(s, "verlauf", "l" to l.map { obj("url" to it.uri, "title" to it.title) }.json(), "i" to l.currentIndex) }
        g.contentDelegate = object : GeckoSession.ContentDelegate {
            override fun onTitleChange(x: GeckoSession, t: String?) = sag(s, "titel", "titel" to t)
            override fun onFullScreen(x: GeckoSession, an: Boolean) { s.voll = an; if (!an) h.drehe(null); sag(s, "vollbild", "an" to an) }
            override fun onContextMenu(x: GeckoSession, sx: Int, sy: Int, e: GeckoSession.ContentDelegate.ContextElement) { if (e.linkUri == null && e.srcUri == null) return; h.zieh.loslassen(); h.ruettel("lang"); sag(s, "menue", "x" to sx / h.dichte, "y" to sy / h.dichte, "link" to e.linkUri, "text" to (e.linkText ?: e.title), "bild" to e.srcUri, "typ" to when (e.type) { 1 -> "image"; 2 -> "video"; 3 -> "audio"; else -> "none" }) }
            override fun onExternalResponse(x: GeckoSession, r: WebResponse) = h.laden.vonSeite(s, r)
            override fun onCrash(x: GeckoSession) = sag(s, "absturz", "grund" to "crashed")
            override fun onKill(x: GeckoSession) = sag(s, "absturz", "grund" to "killed")
            override fun onCloseRequest(x: GeckoSession) = sag(s, "schliessen")
            override fun onFirstContentfulPaint(x: GeckoSession) { s.gemalt = true; sag(s, "bild"); s.flaeche?.let { it.gemalt = true; it.wache() } }
            override fun onSlowScript(x: GeckoSession, d: String): GeckoResult<SlowScriptResponse>? { sag(s, "haengt", "an" to true); return GeckoResult.fromValue(SlowScriptResponse.CONTINUE) }
        }
        g.scrollDelegate = object : GeckoSession.ScrollDelegate { override fun onScrollChanged(x: GeckoSession, a: Int, y: Int) { s.scrollGenau = y; if (abs(y - s.scrollY) > 30 * h.dichte) { val runter = y > s.scrollY && y > 60 * h.dichte; s.scrollY = y; val t = SystemClock.uptimeMillis()
            if (runter != leisteKlein && (leisteFrei || !runter) && t - leisteZeit > 300) { leisteZeit = t; h.sag("leiste", obj("id" to s.id, "runter" to runter)) } } } }
        g.permissionDelegate = Rechte(s); g.promptDelegate = Fragen(s); g.setMediaSessionDelegate(h.medien.fuer(s))
    }
    private fun name(x: String) = Regex("(?:^|,)(?:CN|O)=(\"[^\"]+\"|[^,]+)").find(x)?.groupValues?.get(1)?.trim('"') ?: x
    private fun fehlName(e: WebRequestError) = when (e.code) {
        WebRequestError.ERROR_UNKNOWN_HOST -> "NAME"; WebRequestError.ERROR_OFFLINE -> "OFFLINE"; WebRequestError.ERROR_NET_RESET, WebRequestError.ERROR_NET_INTERRUPT -> "RESET"; WebRequestError.ERROR_CONNECTION_REFUSED -> "ABGELEHNT"; WebRequestError.ERROR_NET_TIMEOUT -> "ZEIT"; WebRequestError.ERROR_SECURITY_BAD_CERT, WebRequestError.ERROR_BAD_HSTS_CERT -> "ZERT"; WebRequestError.ERROR_SECURITY_SSL -> "SSL"; WebRequestError.ERROR_REDIRECT_LOOP -> "UMLEITUNG"
        WebRequestError.ERROR_FILE_NOT_FOUND, WebRequestError.ERROR_FILE_ACCESS_DENIED -> "DATEI"; WebRequestError.ERROR_PROXY_CONNECTION_REFUSED, WebRequestError.ERROR_UNKNOWN_PROXY_HOST -> "PROXY"; WebRequestError.ERROR_INVALID_CONTENT_ENCODING, WebRequestError.ERROR_CORRUPTED_CONTENT -> "INHALT"; else -> "SONST" }

    private inner class Rechte(val s: Sitzung) : GeckoSession.PermissionDelegate {
        override fun onAndroidPermissionsRequest(x: GeckoSession, p: Array<out String>?, c: GeckoSession.PermissionDelegate.Callback) = h.erlaube(p?.toList() ?: emptyList()) { if (it) c.grant() else c.reject() }
        override fun onContentPermissionRequest(x: GeckoSession, p: ContentPermission): GeckoResult<Int>? {
            val was = when (p.permission) { GeckoSession.PermissionDelegate.PERMISSION_GEOLOCATION -> "ort"; GeckoSession.PermissionDelegate.PERMISSION_DESKTOP_NOTIFICATION -> "melden"; GeckoSession.PermissionDelegate.PERMISSION_STORAGE_ACCESS -> "speicher"
                GeckoSession.PermissionDelegate.PERMISSION_AUTOPLAY_INAUDIBLE, GeckoSession.PermissionDelegate.PERMISSION_MEDIA_KEY_SYSTEM_ACCESS, GeckoSession.PermissionDelegate.PERMISSION_PERSISTENT_STORAGE -> return GeckoResult.fromValue(ContentPermission.VALUE_ALLOW); else -> return GeckoResult.fromValue(ContentPermission.VALUE_DENY) }
            val r = GeckoResult<Int>(); val gib = { ja: Boolean -> r.complete(if (ja) ContentPermission.VALUE_ALLOW else ContentPermission.VALUE_DENY); Unit }
            frage(s, "recht", "recht" to was, "url" to p.uri) { a -> if (!a.optBoolean("ja")) gib(false) else if (was == "melden" && android.os.Build.VERSION.SDK_INT >= 33) h.erlaube(listOf(android.Manifest.permission.POST_NOTIFICATIONS), gib) else gib(true) }; return r }
        override fun onMediaPermissionRequest(x: GeckoSession, uri: String, v: Array<out GeckoSession.PermissionDelegate.MediaSource>?, a: Array<out GeckoSession.PermissionDelegate.MediaSource>?, c: GeckoSession.PermissionDelegate.MediaCallback) {
            val kam = v?.filter { it.source == 0 } ?: emptyList(); val mik = a?.filter { it.source == 2 } ?: emptyList(); if (kam.isEmpty() && mik.isEmpty()) return c.reject()
            frage(s, "recht", "recht" to if (kam.isEmpty()) "mikro" else if (mik.isEmpty()) "kamera" else "beides", "url" to uri) { r -> if (!r.optBoolean("ja")) c.reject() else h.erlaube(listOfNotNull(if (kam.isEmpty()) null else android.Manifest.permission.CAMERA, if (mik.isEmpty()) null else android.Manifest.permission.RECORD_AUDIO)) { ja -> if (ja) c.grant(kam.firstOrNull { it.name?.contains("front", true) == true } ?: kam.firstOrNull(), mik.firstOrNull()) else c.reject() } } }
    }

    private inner class Fragen(val s: Sitzung) : PromptDelegate {
        private fun los(p: BasePrompt, art: String, vararg d: Pair<String, Any?>, dann: (JSONObject) -> PromptResponse): GeckoResult<PromptResponse> { val r = GeckoResult<PromptResponse>(); frage(s, "frage", "form" to art, "titel" to p.title, "url" to s.url, *d) { r.complete(if (p.isComplete) null else dann(it)) }; return r }
        override fun onAlertPrompt(x: GeckoSession, p: AlertPrompt) = los(p, "alert", "text" to p.message) { p.dismiss() }
        override fun onButtonPrompt(x: GeckoSession, p: ButtonPrompt) = los(p, "confirm", "text" to p.message) { p.confirm(if (it.optBoolean("ja")) ButtonPrompt.Type.POSITIVE else ButtonPrompt.Type.NEGATIVE) }
        override fun onTextPrompt(x: GeckoSession, p: TextPrompt) = los(p, "text", "text" to p.message, "wert" to p.defaultValue) { if (it.optBoolean("ja")) p.confirm(it.optString("wert")) else p.dismiss() }
        override fun onBeforeUnloadPrompt(x: GeckoSession, p: BeforeUnloadPrompt) = los(p, "verlassen") { p.confirm(if (it.optBoolean("ja")) AllowOrDeny.ALLOW else AllowOrDeny.DENY) }
        override fun onRepostConfirmPrompt(x: GeckoSession, p: RepostConfirmPrompt) = los(p, "nochmal") { p.confirm(if (it.optBoolean("ja")) AllowOrDeny.ALLOW else AllowOrDeny.DENY) }
        override fun onColorPrompt(x: GeckoSession, p: ColorPrompt) = los(p, "farbe", "wert" to p.defaultValue) { if (it.optBoolean("ja")) p.confirm(it.optString("wert")) else p.dismiss() }
        override fun onDateTimePrompt(x: GeckoSession, p: DateTimePrompt) = los(p, "zeit", "wert" to p.defaultValue, "typ" to listOf("date", "month", "week", "time", "datetime-local").getOrElse(p.type - 1) { "date" }) { if (it.optBoolean("ja")) p.confirm(it.optString("wert")) else p.dismiss() }
        override fun onAuthPrompt(x: GeckoSession, p: AuthPrompt): GeckoResult<PromptResponse> { val o = p.authOptions; return los(p, "anmelden", "host" to (Uri.parse(o.uri ?: s.url).host ?: ""), "proxy" to (o.flags and 2 != 0), "text" to p.message) { if (!it.optBoolean("ja")) p.dismiss() else if (o.flags and 8 != 0) p.confirm(it.optString("passwort")) else p.confirm(it.optString("name"), it.optString("passwort")) } }
        override fun onChoicePrompt(x: GeckoSession, p: ChoicePrompt): GeckoResult<PromptResponse> {
            val l = JSONArray(); fun geh(c: Array<ChoicePrompt.Choice>) { for (e in c) { if (e.separator) continue; val k = e.items; if (k != null) { l.put(obj("id" to e.id, "name" to e.label, "gruppe" to true)); geh(k) } else l.put(obj("id" to e.id, "name" to e.label, "an" to e.selected, "aus" to e.disabled)) } }; geh(p.choices)
            return los(p, "wahl", "text" to p.message, "liste" to l, "mehrere" to (p.type == ChoicePrompt.Type.MULTIPLE)) { if (it.optBoolean("ja")) p.confirm(it.getJSONArray("wahl").worte().toTypedArray()) else p.dismiss() } }
        override fun onFilePrompt(x: GeckoSession, p: FilePrompt): GeckoResult<PromptResponse> { val r = GeckoResult<PromptResponse>(); h.waehle(p.mimeTypes?.toList() ?: emptyList(), p.type == FilePrompt.Type.MULTIPLE, p.type == FilePrompt.Type.FOLDER, p.capture != 0) { l -> r.complete(if (l.isEmpty()) p.dismiss() else if (p.type == FilePrompt.Type.MULTIPLE) p.confirm(h, l.toTypedArray()) else p.confirm(h, l[0])) }; return r }
        override fun onSharePrompt(x: GeckoSession, p: SharePrompt): GeckoResult<PromptResponse>? { h.teile(p.uri, p.text ?: p.title); return GeckoResult.fromValue(p.confirm(SharePrompt.Result.SUCCESS)) }
        override fun onPopupPrompt(x: GeckoSession, p: PopupPrompt) = GeckoResult.fromValue(p.confirm(AllowOrDeny.DENY))
        override fun onLoginSave(x: GeckoSession, p: AutocompleteRequest<Autocomplete.LoginSaveOption>) = GeckoResult.fromValue(p.dismiss())
        override fun onAddressSave(x: GeckoSession, p: AutocompleteRequest<Autocomplete.AddressSaveOption>) = GeckoResult.fromValue(p.dismiss())
        override fun onCreditCardSave(x: GeckoSession, p: AutocompleteRequest<Autocomplete.CreditCardSaveOption>) = GeckoResult.fromValue(p.dismiss())
    }

    /** Schwebende Textleiste: Kopieren und Freunde von Gecko, dazu Markieren, Uebersetzen, Suchen, Mehr. */
    private inner class Auswahl(val s: Sitzung) : BasicSelectionActionDelegate(h) {
        private val mein = linkedMapOf("suchen" to R.string.suchen, "markieren" to R.string.markieren, "uebersetzen" to R.string.uebersetzen, "mehr" to R.string.mehr)
        override fun getAllActions(): Array<String> = super.getAllActions().toList().let { a -> (a.take(4) + mein.keys + a.drop(4)).toTypedArray() }
        override fun isActionAvailable(id: String): Boolean = if (id in mein) selection?.let { it.text.isNotBlank() && it.flags and GeckoSession.SelectionActionDelegate.FLAG_IS_EDITABLE == 0 } == true else super.isActionAvailable(id)
        override fun prepareAction(id: String, i: MenuItem) { mein[id]?.let { i.setTitle(it) } ?: super.prepareAction(id, i) }
        override fun performAction(id: String, i: MenuItem): Boolean { if (id !in mein) return super.performAction(id, i); val t = selection?.text ?: ""; h.sag("auswahl", obj("id" to s.id, "was" to id, "text" to t)); if (id != "markieren") vorn.postDelayed({ clearSelection() }, 150) else vorn.postDelayed({ clearSelection() }, 700); return true }
        override fun onShowActionRequest(x: GeckoSession, a: Selection) { s.auswahl = a; super.onShowActionRequest(x, a) }
        override fun onHideAction(x: GeckoSession, grund: Int) { super.onHideAction(x, grund) }
        override fun onCreateActionMode(m: ActionMode, menu: Menu): Boolean = super.onCreateActionMode(m, menu)
    }
}

/** Bild eines Ereignisses, wie es die Flaeche braucht (eigener Nullpunkt). */
fun MotionEvent.fuer(v: View): MotionEvent = MotionEvent.obtain(this).also { it.offsetLocation(-(v.left + v.translationX), -(v.top + v.translationY)) }

/** Gecko laeuft einmal je Prozess. */
object Gecko {
    private var da: GeckoRuntime? = null
    val rt: GeckoRuntime get() = da!!
    fun starte(h: Haupt): GeckoRuntime = da ?: GeckoRuntime.create(App.ich, GeckoRuntimeSettings.Builder().contentBlocking(ContentBlocking.Settings.Builder().antiTracking(ContentBlocking.AntiTracking.DEFAULT or ContentBlocking.AntiTracking.STP or ContentBlocking.AntiTracking.CRYPTOMINING or ContentBlocking.AntiTracking.FINGERPRINTING).safeBrowsing(ContentBlocking.SafeBrowsing.NONE).cookieBehavior(ContentBlocking.CookieBehavior.ACCEPT_FIRST_PARTY_AND_ISOLATE_OTHERS).cookiePurging(true).queryParameterStrippingEnabled(true).queryParameterStrippingPrivateBrowsingEnabled(true).build())
        .aboutConfigEnabled(false).consoleOutput(BuildConfig.PROBE).remoteDebuggingEnabled(BuildConfig.PROBE).automaticFontSizeAdjustment(false).loginAutofillEnabled(false).extensionsProcessEnabled(true).extensionsWebAPIEnabled(true).webManifest(true).translationsOfferPopup(false).preferredColorScheme(GeckoRuntimeSettings.COLOR_SCHEME_SYSTEM).fissionEnabled(true).build()).also { r -> da = r
        r.setActivityDelegate { p -> h.absicht(p) }
        r.webNotificationDelegate = object : WebNotificationDelegate { override fun onShowNotification(n: WebNotification) = Medien.seite(n); override fun onCloseNotification(n: WebNotification) = Medien.seiteWeg(n) }
        r.serviceWorkerDelegate = GeckoRuntime.ServiceWorkerDelegate { u -> h.sag("adresse", obj("url" to u)); GeckoResult.fromValue(null) }
        for ((n, w) in listOf("media.autoplay.default" to 1, "media.autoplay.blocking_policy" to 0)) GeckoPreferenceController.setGeckoPref(n, w as Int, 0)
        for ((n, w) in listOf("browser.tabs.remote.autostart" to true, "ui.new-webcompat-reporter.enabled" to false, "dom.push.enabled" to false, "layout.css.zoom.enabled" to true)) GeckoPreferenceController.setGeckoPref(n, w, 0)
    }
}
