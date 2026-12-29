package app.pr01ect

import android.app.ActivityManager
import android.app.DownloadManager
import android.app.role.RoleManager
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.content.pm.ShortcutInfo
import android.content.pm.ShortcutManager
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.drawable.Icon
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.print.PrintManager
import android.provider.Settings
import android.speech.RecognizerIntent
import android.util.Log
import android.webkit.JavascriptInterface
import android.webkit.MimeTypeMap
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import org.json.JSONObject
import org.mozilla.geckoview.*
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger

/** `pr01ectP` in der Oberflaeche: Jeder Ruf kommt hier an, auf dem Hintergrund-Faden der WebView. */
class Bruecke(val h: Haupt) {
    private val nr = AtomicInteger(); private val netz = ConcurrentHashMap<Int, JSONObject>(); private class Warte(val da: CountDownLatch = CountDownLatch(1)) { var b: String? = null; var art = "" }; private val dyn = ConcurrentHashMap<Int, Warte>(); @Volatile private var sprache = "de"
    private val ablage get() = h.getSystemService(ClipboardManager::class.java)
    private val downloads: File get() = if (Build.VERSION.SDK_INT >= 30) Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS) else h.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS)!!

    @JavascriptInterface fun ruf(name: String, json: String): String = try { when (val r = los(name, JSONObject(json))) { null, Unit -> "null"; is Roh -> r.t; else -> r.toString() } } catch (e: Fehl) { obj("fehler" to e.message, "code" to e.code).toString() } catch (e: Throwable) { Log.e("pr01ect", "ruf $name", e); obj("fehler" to (e.message ?: e.javaClass.simpleName), "code" to "FEHLER").toString() }

    /** Spaetere Antwort auf eine Frage mit Nummer. */
    private fun gib(d: JSONObject, w: Any?) { h.sag("antwort", obj("nr" to d.getInt("nr"), "wert" to w)) }
    private fun nein(d: JSONObject, e: Throwable) { Log.w("pr01ect", "frage", e); h.sag("antwort", obj("nr" to d.getInt("nr"), "fehler" to (e.message ?: "fehler"), "code" to ((e as? Fehl)?.code ?: "FEHLER"))) }
    private fun spaeter(d: JSONObject, f: () -> Any?): Any? { werk.execute { try { gib(d, f()) } catch (e: Throwable) { nein(d, e) } }; return null }
    private fun <T> warte(d: JSONObject, r: GeckoResult<T>, f: (T?) -> Any? = { null }) { r.accept({ w -> try { gib(d, f(w)) } catch (e: Throwable) { nein(d, e) } }, { e -> nein(d, e ?: Exception()) }) }
    private inline fun ui(crossinline f: () -> Unit): Any? { vorn.post { if (!h.isDestroyed) f() }; return null }

    private fun los(n: String, d: JSONObject): Any? = when {
        n.startsWith("fs.") -> Dateien.ruf(n.substring(3), d); n.startsWith("sql.") -> Sql.ruf(n.substring(4), d); n.startsWith("ki.") -> h.ki.ruf(n.substring(3), d, { gib(d, it) }, { nein(d, it) }); n.startsWith("addon.") -> ui { h.erweiterungen.ruf(n.substring(6), d, { gib(d, it) }, { nein(d, it) }) }
        else -> when (n) {
            "info" -> info()
            "sitzung.neu" -> { val id = nr.incrementAndGet(); ui { h.s.neu(id, d) }; obj("id" to id) }
            "sitzung.lade" -> ui { h.s.lade(d.getInt("id"), d.getString("url"), d.text("von")?.takeIf { it.isNotEmpty() }) }
            "sitzung.tu" -> ui { if (!d.isNull("id")) h.s.tu(d.getInt("id"), d) }; "sitzung.zu" -> ui { h.s.zu(d.getInt("id")) }; "sitzung.zustand" -> ui { h.s.zustand(d.getInt("id"), d.getJSONArray("eintraege"), d.getInt("i")) }
            "ladeAntwort", "neuAntwort", "rechtAntwort", "frageAntwort" -> ui { h.s.antwort(d) }
            "rahmen" -> ui { h.s.ports[d.getInt("fr")]?.second?.postMessage(obj("j" to d.getJSONObject("d").toString())) }; "erw" -> ui { h.s.anErw(d) }
            "probe" -> ui { if (BuildConfig.PROBE) h.s.probe(d) }
            "lage" -> ui { h.s.lage(d); if (d.optBoolean("da")) h.da() }; "gleite" -> ui { h.s.gleite(d) }
            "fokus" -> ui { val v = if (d.isNull("id")) null else h.s.alle[d.getInt("id")]?.flaeche; if (v != null) v.requestFocus() else if (d.isNull("id")) h.web.requestFocus() }
            "suche" -> ui { h.s.suche(d.getInt("id"), d) { gib(d, it) } }
            "foto" -> ui { foto(d) }
            "pdf" -> ui { val s = h.s.alle[d.getInt("id")] ?: return@ui nein(d, Fehl("ENOENT", "Sitzung")); val z = File(d.text("p") ?: File(h.cacheDir, "seite.pdf").path); s.s.saveAsPdf().accept({ e -> spaeter(d) { e!!.use { a -> z.outputStream().use { a.copyTo(it) } }; obj("p" to z.path) } }, { nein(d, it ?: Exception()) }) }
            "drucken" -> ui { val s = h.s.alle[d.getInt("id")] ?: return@ui nein(d, Fehl("ENOENT", "Sitzung")); s.s.saveAsPdf().accept({ e -> h.getSystemService(PrintManager::class.java).print(d.optString("name", "pr01ect").ifEmpty { "pr01ect" }, GeckoViewPrintDocumentAdapter(e!!, h), null); gib(d, null) }, { nein(d, it ?: Exception()) }) }
            "bild.wandle" -> wandle(d); "netz" -> { val i = nr.incrementAndGet(); netz[i] = d; obj("nr" to i) }; "dynAntwort" -> { dyn.remove(d.getInt("nr"))?.let { it.b = d.text("b"); it.art = d.optString("art"); it.da.countDown() }; null }
            "holen" -> ui { h.laden.hole(d) }; "ladung" -> h.laden.tu(d); "ladeUpdate" -> spaeter(d) { h.laden.update(d) }; "installiere" -> { h.laden.installiere(d); null }
            "ablage" -> { if (d.has("text")) { val c = if (d.isNull("html")) ClipData.newPlainText("pr01ect", d.optString("text")) else ClipData.newHtmlText("pr01ect", d.optString("text"), d.getString("html")); if (d.optString("text").isEmpty() && Build.VERSION.SDK_INT >= 28) ablage.clearPrimaryClip() else ablage.setPrimaryClip(c); null } else obj("text" to (try { ablage.primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(h)?.toString() } catch (e: SecurityException) { null } ?: "")) }
            "ablageBild" -> { bildAblage(un64(d.getString("b"))); null }
            "kopiereBild" -> spaeter(d) { bildAblage(wandlePng(h.laden.bytes(d.getString("url"), d.text("von")))); null }
            "bildSichern" -> { val z = File(downloads, d.getString("name")); z.writeBytes(un64(d.getString("b"))); h.laden.zeige(z); obj("p" to z.path) }; "gespeichert" -> { h.laden.zeige(File(d.getString("p"))); null }
            "schutz.zu" -> obj("b" to b64(Schutz.zu(un64(d.getString("b"))))); "schutz.auf" -> obj("b" to b64(Schutz.auf(un64(d.getString("b")))))
            "mensch.da" -> spaeter(d) { Mensch.da(h) }; "mensch.zu" -> spaeter(d) { b64(Mensch.zu(un64(d.getString("b")))) }; "mensch.auf" -> ui { Mensch.auf(h, un64(d.getString("b")), d.getString("text"), if (sprache == "en") "Cancel" else "Abbrechen", { gib(d, it?.let { x -> b64(x) }) }, { nein(d, it) }) }
            "melde" -> { Medien.melde(d); null }; "extern" -> ui { extern(d) }; "teilen" -> ui { h.teile(d.text("url"), d.text("text")) }
            "oeffneDatei" -> ui { val f = File(d.getString("p")); try { h.startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(h.datei(f), typ(f.name)).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)) } catch (e: Exception) { try { h.startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType(typ(f.name)).putExtra(Intent.EXTRA_STREAM, h.datei(f)).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), null)) } catch (e: Exception) { Log.w("pr01ect", "oeffnen", e) } } }
            "zeigeDownloads" -> ui { try { h.startActivity(Intent(DownloadManager.ACTION_VIEW_DOWNLOADS)) } catch (e: Exception) { Log.w("pr01ect", "Downloads", e) } }
            "thema" -> ui { Gecko.rt.settings.preferredColorScheme = when (d.optString("art")) { "dark" -> 1; "light" -> 0; else -> -1 } }; "balken" -> ui { h.balken(d.optBoolean("hell")) }
            "dns" -> ui { Gecko.rt.settings.apply { setTrustedRecursiveResolverUri(d.optString("url")); setTrustedRecursiveResolverMode(when (d.optString("art")) { "off" -> 5; "secure" -> 3; else -> if (d.optString("url").isEmpty()) 5 else 2 }) } }; "proxy" -> ui { proxy(d.optString("regel")) }
            "einstellungen" -> ui { einstellungen(d) }; "leeren" -> ui { leeren(d) }
            "standard" -> obj("ja" to (if (Build.VERSION.SDK_INT >= 29) h.getSystemService(RoleManager::class.java).isRoleHeld(RoleManager.ROLE_BROWSER) else h.packageManager.resolveActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://example.org")), 0x10000)?.activityInfo?.packageName == h.packageName))
            "standardWerden" -> ui { if (Build.VERSION.SDK_INT >= 29) h.starte(h.getSystemService(RoleManager::class.java).createRequestRoleIntent(RoleManager.ROLE_BROWSER)) { r, _ -> h.sag("standard", obj("ja" to (r == -1))) } else try { h.startActivity(Intent(Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS)) } catch (e: Exception) { Log.w("pr01ect", "Standard", e) } }
            "speicher" -> { val a = h.getSystemService(ActivityManager::class.java); val p = a.runningAppProcesses ?: emptyList(); obj("l" to p.zip(a.getProcessMemoryInfo(p.map { it.pid }.toIntArray()).toList()).map { (q, m) -> obj("pid" to q.pid, "art" to q.processName.substringAfter(':', "pr01ect"), "kb" to m.totalPss) }.json()) }
            "vollbild" -> ui { h.vollbild(d.optBoolean("an")) }; "hinten" -> ui { h.moveTaskToBack(true) }; "ende" -> ui { h.finishAndRemoveTask() }
            "tastaturAuf" -> ui { h.tastatur(true) }; "tastaturWeg" -> ui { h.tastatur(false) }; "ruettel" -> ui { h.ruettel(d.optString("art")) }; "geheim" -> ui { h.geheim(d.optBoolean("an")) }
            "pip" -> ui { if (!d.isNull("id") && h.pip(d.getInt("id"))) gib(d, true) else gib(d, null) }
            "sprache" -> { sprache = if (d.optString("x") == "en") "en" else "de"; null }
            "verknuepfung" -> ui { val m = h.getSystemService(ShortcutManager::class.java); val b = d.text("b")?.let { un64(it) }?.let { BitmapFactory.decodeByteArray(it, 0, it.size) }; if (m.isRequestPinShortcutSupported) m.requestPinShortcut(ShortcutInfo.Builder(h, d.getString("url")).setShortLabel(d.getString("name")).setIcon(if (b != null) Icon.createWithAdaptiveBitmap(kachel(b)) else Icon.createWithResource(h, R.mipmap.symbol)).setIntent(Intent(Intent.ACTION_VIEW, Uri.parse(d.getString("url")), h, Haupt::class.java)).build(), null) }
            "dateiWahl" -> ui { val e = d.getJSONArray("endungen").worte(); h.waehle(e.map { ".$it" }, false, d.optBoolean("ordner"), false) { l -> val u = l.firstOrNull(); if (u == null) gib(d, null) else spaeter(d) { if (d.optBoolean("ordner")) obj("l" to listOf(Saf.neu(u)).json()) else { val z = File(h.cacheDir, "wahl").apply { mkdirs() }.resolve(h.namen(u) ?: "Datei"); h.contentResolver.openInputStream(u)!!.use { a -> z.outputStream().use { a.copyTo(it) } }; obj("l" to listOf(z.path).json()) } } } }
            "diktat" -> ui { h.starte(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_WEB_SEARCH).putExtra(RecognizerIntent.EXTRA_LANGUAGE, d.optString("sprache"))) { r, i -> if (r == -99) nein(d, Fehl("ENOENT", "keine Spracherkennung")) else gib(d, obj("text" to i?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull())) } }
            else -> { Log.w("pr01ect", "unbekannter Ruf $n"); null }
        }
    }

    private fun info() = obj("version" to BuildConfig.VERSION_NAME, "gecko" to BuildConfig.GECKO, "android" to Build.VERSION.RELEASE, "geraet" to (Settings.Global.getString(h.contentResolver, "device_name") ?: Build.MODEL), "sprache" to h.resources.configuration.locales[0].toLanguageTag(), "daten" to h.filesDir.path, "downloads" to downloads.path, "cache" to h.cacheDir.path,
        "ram" to ActivityManager.MemoryInfo().also { h.getSystemService(ActivityManager::class.java).getMemoryInfo(it) }.totalMem, "dunkel" to (h.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES), "akku" to !(h.getSystemService(android.os.BatteryManager::class.java).isCharging), "test" to h.test, "debug" to BuildConfig.PROBE, "abi" to Build.SUPPORTED_ABIS[0], "ki" to Ki.da, "masse" to h.masse)

    private fun foto(d: JSONObject) {
        val fertig: (Bitmap?) -> Unit = { b -> if (b == null) gib(d, obj("b" to "")) else spaeter(d) { obj("b" to png(b)) } }
        val v = if (d.isNull("id") || !d.has("id")) null else h.s.alle[d.getInt("id")]?.flaeche
        if (d.has("id")) { if (v == null || v.width == 0) return fertig(null); (if (d.optBoolean("ganz")) v.captureFullPage() else v.capturePixels()).accept({ fertig(it) }, { fertig(null) }); return }
        val b = Bitmap.createBitmap(h.web.width, h.web.height, Bitmap.Config.ARGB_8888); h.web.draw(android.graphics.Canvas(b)); fertig(b)
    }
    private fun png(b: Bitmap) = ByteArrayOutputStream().let { b.compress(Bitmap.CompressFormat.PNG, 100, it); b64(it.toByteArray()) }
    private fun wandlePng(b: ByteArray) = ByteArrayOutputStream().also { (BitmapFactory.decodeByteArray(b, 0, b.size) ?: throw Fehl("BILD", "kein Bild")).compress(Bitmap.CompressFormat.PNG, 100, it) }.toByteArray()
    private fun bildAblage(b: ByteArray) { val z = File(h.cacheDir, "auf").apply { mkdirs() }.resolve("Bild ${System.currentTimeMillis()}.png"); z.writeBytes(b); ablage.setPrimaryClip(ClipData.newUri(h.contentResolver, "Bild", h.datei(z))) }
    private fun wandle(d: JSONObject): Any {
        val b = un64(d.getString("b")); if (d.optBoolean("mass")) { val o = BitmapFactory.Options().apply { inJustDecodeBounds = true }; BitmapFactory.decodeByteArray(b, 0, b.size, o); return obj("w" to maxOf(0, o.outWidth), "h" to maxOf(0, o.outHeight)) }
        var x = BitmapFactory.decodeByteArray(b, 0, b.size) ?: throw Fehl("BILD", "kein Bild")
        d.optJSONObject("r")?.let { r -> val l = r.optInt("x").coerceIn(0, x.width - 1); val o = r.optInt("y").coerceIn(0, x.height - 1); x = Bitmap.createBitmap(x, l, o, r.optInt("width").coerceIn(1, x.width - l), r.optInt("height").coerceIn(1, x.height - o)) }
        val w = d.optInt("w"); if (w in 1 until x.width) x = Bitmap.createScaledBitmap(x, w, maxOf(1, x.height * w / x.width), true)
        return Roh("{\"b\":\"${ByteArrayOutputStream().let { x.compress(if (d.optString("art") == "jpg") Bitmap.CompressFormat.JPEG else Bitmap.CompressFormat.PNG, d.optInt("q", 85), it); b64(it.toByteArray()) }}\"}")
    }
    private fun kachel(b: Bitmap): Bitmap { val g = 432; val z = Bitmap.createBitmap(g, g, Bitmap.Config.ARGB_8888); val c = android.graphics.Canvas(z); c.drawColor(0xFFFFFFFF.toInt()); val k = 176; c.drawBitmap(b, null, android.graphics.Rect((g - k) / 2, (g - k) / 2, (g + k) / 2, (g + k) / 2), android.graphics.Paint(android.graphics.Paint.FILTER_BITMAP_FLAG)); return z }
    private fun typ(n: String) = MimeTypeMap.getSingleton().getMimeTypeFromExtension(n.substringAfterLast('.').lowercase()) ?: "application/octet-stream"
    private fun extern(d: JSONObject) {
        val u = d.getString("url"); val i = try { if (u.startsWith("intent:", true)) Intent.parseUri(u, Intent.URI_INTENT_SCHEME) else Intent(Intent.ACTION_VIEW, Uri.parse(u)) } catch (e: Exception) { return }
        i.component = null; i.selector = null; i.addCategory(Intent.CATEGORY_BROWSABLE); i.flags = Intent.FLAG_ACTIVITY_NEW_TASK
        try { h.startActivity(i) } catch (e: Exception) { val z = d.text("ersatz"); if (z != null && z.startsWith("http")) h.sag("adresse", obj("url" to z)) else i.`package`?.let { try { h.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=$it"))) } catch (e: Exception) { h.sag("ohneApp", JSONObject()) } } ?: h.sag("ohneApp", JSONObject()) }
    }
    private fun pref(n: String, w: Any) { when (w) { is Int -> GeckoPreferenceController.setGeckoPref(n, w, 0); is Boolean -> GeckoPreferenceController.setGeckoPref(n, w, 0); else -> GeckoPreferenceController.setGeckoPref(n, w.toString(), 0) } }
    private fun proxy(r: String) { if (r == "system" || r == "direkt" || r.isEmpty()) return pref("network.proxy.type", if (r == "direkt") 0 else 5); val m = Regex("^(?:(https?|socks[45]?)://)?\\[?([^\\]/]+?)\\]?:(\\d+)$").find(r.trim()) ?: return; val (art, wo, tor) = m.destructured; val p = tor.toInt(); if (art.startsWith("socks")) { pref("network.proxy.http", ""); pref("network.proxy.ssl", ""); pref("network.proxy.socks", wo); pref("network.proxy.socks_port", p); pref("network.proxy.socks_version", if (art == "socks4") 4 else 5); pref("network.proxy.socks_remote_dns", true) } else { pref("network.proxy.socks", ""); for (k in listOf("http", "ssl")) { pref("network.proxy.$k", wo); pref("network.proxy.${k}_port", p) } }; pref("network.proxy.type", 1) }
    private fun einstellungen(d: JSONObject) { val s = Gecko.rt.settings; s.setFingerprintingProtection(d.optBoolean("finger")); s.setGlobalPrivacyControl(d.optBoolean("gpc")); s.contentBlocking.setCookieBehavior(if (d.optBoolean("dritt", true)) 5 else 0); s.contentBlocking.setQueryParameterStrippingEnabled(d.optBoolean("spuren")); d.optJSONArray("sprachen")?.worte()?.filter { it.isNotEmpty() }?.takeIf { it.isNotEmpty() }?.let { s.setLocales(it.toTypedArray()) }; val g = d.optDouble("schrift", 100.0); s.setFontSizeFactor(((if (g < 10) g * 100 else g) / 100).toFloat().coerceIn(.5f, 3f)); d.optInt("schriftMin").let { pref("font.minimum-size.x-western", it) }; proxy(d.optString("proxy", "system")) }
    private fun leeren(d: JSONObject) {
        val c = Gecko.rt.storageController; val daten = StorageController.ClearFlags.SITE_DATA or StorageController.ClearFlags.AUTH_SESSIONS
        when { d.has("domain") -> warte(d, c.clearDataFromBaseDomain(d.getString("domain"), daten)); d.has("host") -> warte(d, c.clearDataFromHost(d.getString("host"), daten)); d.optBoolean("cache") -> warte(d, c.clearData(StorageController.ClearFlags.ALL_CACHES))
            d.optString("kontext", "standard") != "standard" -> { c.clearDataForSessionContext(d.getString("kontext")); gib(d, null) }; else -> warte(d, c.clearData(daten)) }
    }

    // --- Dateien der Oberflaeche und Netz
    private val TYP = mapOf("html" to "text/html", "js" to "text/javascript", "css" to "text/css", "svg" to "image/svg+xml", "woff2" to "font/woff2", "wasm" to "application/wasm", "json" to "application/json", "png" to "image/png")
    private val CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; worker-src 'self' blob:; frame-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'"
    private fun gibt(typ: String, code: Int, b: java.io.InputStream, kopf: Map<String, String> = emptyMap()) = WebResourceResponse(typ, if (typ.startsWith("text/") || typ.contains("json")) "utf-8" else null, code, if (code == 200) "OK" else "Antwort", kopf + ("cache-control" to "no-store"), b)
    private val leer get() = ByteArrayInputStream(ByteArray(0))
    val klient = object : WebViewClient() {
        override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest) = !r.url.toString().startsWith("$ORT/")
        override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean { Log.e("pr01ect", "Oberflaeche beendet, starte neu"); h.recreate(); return true }
        override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse? { val u = r.url; if (u.scheme == "data" || u.scheme == "blob") return null; if (!u.toString().startsWith("$ORT/")) return gibt("text/plain", 403, leer); return try { antwort(u) } catch (e: java.io.FileNotFoundException) { gibt("text/plain", 404, leer) } catch (e: Exception) { Log.e("pr01ect", u.toString(), e); gibt("text/plain", 599, leer, mapOf("x-fehler" to "fehler")) } }
    }
    private fun antwort(u: Uri): WebResourceResponse {
        var p = u.path ?: "/"
        if (p.startsWith("/netz/")) return h.laden.netz(netz.remove(p.substring(6).toInt()) ?: return gibt("text/plain", 404, leer)) { t, c, b, k -> gibt(t, c, b, k) }
        if (p.startsWith("/lokal/")) { val f = File(p.substring(6)).canonicalFile; if (!f.path.startsWith(h.filesDir.canonicalPath + "/") || !f.isFile) return gibt("text/plain", 404, leer); return gibt("application/octet-stream", 200, f.inputStream()) }
        if (p == "/icon/" || p == "/easelbild/" || p == "/notizbild/") { val n = nr.incrementAndGet(); val w = Warte(); dyn[n] = w; h.sag("dyn", obj("nr" to n, "url" to "pr01ect:/$p?${u.encodedQuery ?: ""}")); w.da.await(8, TimeUnit.SECONDS); dyn.remove(n); val b = w.b ?: return gibt("text/plain", 404, leer); return gibt(w.art.substringBefore(';').ifEmpty { "image/png" }, 200, ByteArrayInputStream(un64(b))) }
        if (p == "/") p = "/index.html"; Regex("^/s/([a-z]+)/(.*)$").find(p)?.let { p = "/s/" + it.groupValues[2].ifEmpty { it.groupValues[1] + ".html" } }; if (p.endsWith("/sprache.js")) p = "/s/sprache-$sprache.js"; if (p.contains("..")) throw java.io.FileNotFoundException(p); if (BuildConfig.PROBE && Regex("^/(index.html|haupt.js|s/(leiste|ueber).html|s/handy.js)$").matches(p)) marke(p)
        return gibt(TYP[p.substringAfterLast('.')] ?: "application/octet-stream", 200, h.assets.open(p.substring(1)), mapOf("content-security-policy" to CSP, "x-content-type-options" to "nosniff"))
    }
}
