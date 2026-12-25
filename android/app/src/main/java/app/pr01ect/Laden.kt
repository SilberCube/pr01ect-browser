package app.pr01ect

import android.content.Intent
import android.media.MediaScannerConnection
import android.net.Uri
import android.util.Log
import android.webkit.MimeTypeMap
import android.webkit.WebResourceResponse
import org.json.JSONObject
import org.mozilla.geckoview.GeckoWebExecutor
import org.mozilla.geckoview.WebRequest
import org.mozilla.geckoview.WebResponse
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream
import java.net.URLDecoder
import java.nio.ByteBuffer
import java.security.MessageDigest
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicInteger

/** Netzanfragen des Hauptteils und alle Downloads. Beides laeuft ueber Gecko, also mit denselben Regeln wie die Seiten. */
class Laden(val h: Haupt) {
    private val ex by lazy { GeckoWebExecutor(Gecko.rt) }; private val nr = AtomicInteger()
    private class Lauf(val nr: Int, val quelle: (Long) -> WebResponse?, var name: String, var groesse: Long) { @Volatile var halt = false; @Volatile var ab = false; val schloss = Object(); var da = 0L }
    private val laeufe = ConcurrentHashMap<Int, Lauf>()
    private fun hol(url: String, kopf: Map<String, String> = emptyMap(), von: String? = null, methode: String = "GET", rumpf: ByteArray? = null, flags: Int = 0): WebResponse = ex.fetch(WebRequest.Builder(url).method(methode).apply { for ((k, v) in kopf) header(k, v); if (von != null) referrer(von); if (rumpf != null) body(ByteBuffer.allocateDirect(rumpf.size).put(rumpf).also { it.flip() }) }.build(), flags).poll(45_000) ?: throw Fehl("NETZ", "keine Antwort")
    fun bytes(url: String, von: String?): ByteArray = if (url.startsWith("data:")) un64(url.substringAfter(',')) else hol(url, von = von).let { if (it.statusCode !in 200..299) throw Fehl("NETZ", "Status ${it.statusCode}"); it.body!!.use { b -> b.readBytes() } }

    fun netz(d: JSONObject, gibt: (String, Int, InputStream, Map<String, String>) -> WebResourceResponse): WebResourceResponse {
        val r = try { val k = d.optJSONObject("kopf"); hol(d.getString("url"), k?.keys()?.asSequence()?.associateWith { k.getString(it) } ?: emptyMap(), null, d.optString("methode", "GET"), d.text("rumpf")?.let { un64(it) }, if (d.optBoolean("ohne")) GeckoWebExecutor.FETCH_FLAGS_ANONYMOUS else 0) } catch (e: Throwable) { return gibt("text/plain", 599, ByteArray(0).inputStream(), mapOf("x-fehler" to (e.message ?: e.javaClass.simpleName).replace(Regex("[^ -~]"), " ").take(120))) }
        val k = r.headers.filterKeys { it.lowercase() !in setOf("content-encoding", "content-length", "transfer-encoding", "content-security-policy", "set-cookie") }.toMutableMap(); k["x-ziel"] = r.uri; val c = r.statusCode.let { if (it in 100..299 || it in 400..599) it else 502 }
        return gibt(r.headers.entries.firstOrNull { it.key.equals("content-type", true) }?.value?.substringBefore(';')?.trim()?.ifEmpty { null } ?: "application/octet-stream", c, r.body ?: ByteArray(0).inputStream(), k)
    }

    // --- Downloads
    private fun WebResponse.kopf(n: String) = headers.entries.firstOrNull { it.key.equals(n, true) }?.value
    private fun name(url: String, cd: String?, typ: String?): String {
        val roh = cd?.let { c -> Regex("filename\\*\\s*=\\s*(?:UTF-8|utf-8)''([^;]+)").find(c)?.groupValues?.get(1)?.let { try { URLDecoder.decode(it.replace("+", "%2B"), "UTF-8") } catch (e: Exception) { null } } ?: Regex("filename\\s*=\\s*\"?([^\";]+)\"?").find(c)?.groupValues?.get(1)?.let { try { String(it.toByteArray(Charsets.ISO_8859_1), Charsets.UTF_8).takeIf { x -> '\uFFFD' !in x } ?: it } catch (e: Exception) { it } } } ?: if (url.startsWith("http")) Uri.parse(url).lastPathSegment else null
        val n = (roh ?: "Datei").replace(Regex("[\\\\/:*?\"<>|\\p{Cntrl}]"), "_").trim('.', ' ').ifEmpty { "Datei" }.takeLast(150); val m = typ?.substringBefore(';')?.trim(); return if ('.' in n.dropLast(1)) n else MimeTypeMap.getSingleton().getExtensionFromMimeType(m)?.let { "$n.$it" } ?: n
    }
    private fun melde(r: WebResponse, d: JSONObject, wieder: (Long) -> WebResponse?) { val typ = r.kopf("content-type"); val g = r.kopf("content-length")?.toLongOrNull() ?: -1L; val n = nr.incrementAndGet(); val ab = d.optLong("ab"); var erste: WebResponse? = r
        val l = Lauf(n, { an -> if (an == ab && erste != null) erste.also { erste = null } else wieder(an) }, name(r.uri, r.kopf("content-disposition"), typ), if (g < 0) -1 else g + ab); laeufe[n] = l
        h.sag("dl", obj("neu" to true, "nr" to n, "url" to r.uri, "name" to l.name, "typ" to (typ?.substringBefore(';') ?: ""), "groesse" to l.groesse, "etag" to (r.kopf("etag") ?: ""), "geaendert" to (r.kopf("last-modified") ?: ""), "id" to d.opt("id"), "kontext" to d.text("kontext"), "privat" to d.optBoolean("privat"), "ab" to ab, "pfad" to d.text("pfad"))) }
    fun vonSeite(s: Sitzung, r: WebResponse) { r.setReadTimeoutMillis(60_000); melde(r, obj("id" to s.id, "kontext" to s.kontext, "privat" to s.privat)) { ab -> hol(r.uri, bereich(ab, r.kopf("etag")), s.url.takeIf { it.startsWith("http") }, flags = if (s.privat) GeckoWebExecutor.FETCH_FLAGS_PRIVATE else 0) } }
    private fun bereich(ab: Long, etag: String?) = if (ab > 0) mapOf("Range" to "bytes=$ab-") + (if (etag != null && !etag.startsWith("W/")) mapOf("If-Range" to etag) else emptyMap()) else emptyMap()
    fun hole(d: JSONObject) { werk.execute { val url = d.getString("url"); val f = if (d.optBoolean("privat")) GeckoWebExecutor.FETCH_FLAGS_PRIVATE else 0; val ab = d.optLong("ab"); try { if (url.startsWith("data:") || url.startsWith("blob:")) throw Fehl("NETZ", "nur aus der Seite"); val r = hol(url, bereich(ab, d.text("etag")), d.text("von")?.takeIf { it.startsWith("http") }, flags = f); if (ab > 0 && r.statusCode != 206) d.put("ab", 0); melde(r, d) { a -> hol(url, bereich(a, d.text("etag")), d.text("von"), flags = f) } } catch (e: Throwable) { Log.w("pr01ect", "Download", e); h.sag("dlFehler", obj("url" to url)) } } }
    /** Sehr grosse Datei holen, setzt nach einem Abbruch dort fort. */
    fun grosses(url: String, t: File, bytes: Long, halt: () -> Boolean, bei: (Double) -> Unit) {
        var n = t.length(); if (n > bytes) { t.delete(); n = 0 }; if (t.parentFile!!.usableSpace < bytes - n + 500_000_000L) throw Fehl("ENOSPC", "zu wenig Speicherplatz"); var pech = 0; var letzte = 0L
        while (n < bytes) { if (halt()) throw Fehl("KI", "halt"); try { val r = hol(url, bereich(n, null)); r.setReadTimeoutMillis(30_000); if (r.statusCode !in 200..299) throw Fehl("NETZ", "Status ${r.statusCode}"); if (r.statusCode != 206) n = 0; val b = ByteArray(1 shl 17)
            FileOutputStream(t, n > 0).use { a -> r.body!!.use { e -> while (true) { if (halt()) throw Fehl("KI", "halt"); val m = e.read(b); if (m < 0) break; a.write(b, 0, m); n += m; pech = 0; val z = System.currentTimeMillis(); if (z - letzte > 700) { letzte = z; bei(n.toDouble() / bytes) } } } } } catch (e: Fehl) { throw e } catch (e: Exception) { if (++pech > 5) throw e; Thread.sleep(2000L * pech); n = t.length() } }
    }
    fun tu(d: JSONObject): Any? { val l = laeufe[d.getInt("nr")] ?: return null; when (d.getString("was")) { "los" -> werk.execute { laufe(l, File(d.getString("p")), d.optLong("ab")) }; "pause" -> l.halt = true; "weiter" -> synchronized(l.schloss) { l.halt = false; l.schloss.notifyAll() }; "abbruch" -> { l.ab = true; synchronized(l.schloss) { l.schloss.notifyAll() } } }; return null }
    private fun laufe(l: Lauf, z: File, ab: Long) {
        Lader.an(l.nr, z.name); l.da = ab; var versuche = 0; var stand = "interrupted"
        try { while (true) { try {
            val r = l.quelle(l.da) ?: throw Fehl("NETZ", "keine Quelle"); if (r.statusCode !in 200..299 && r.uri.startsWith("http") && r.statusCode != 0) throw Fehl("NETZ", "Status ${r.statusCode}"); if (l.da > 0 && r.statusCode == 200) l.da = 0
            (r.body ?: throw Fehl("NETZ", "leer")).use { e -> FileOutputStream(z, l.da > 0).use { a -> val b = ByteArray(1 shl 17); var letzt = 0L
                while (true) { if (l.ab) break; if (l.halt) { a.flush(); break }; val n = e.read(b); if (n < 0) break; a.write(b, 0, n); l.da += n; val t = System.currentTimeMillis(); if (t - letzt > 250) { letzt = t; h.sag("dl", obj("nr" to l.nr, "da" to l.da, "groesse" to l.groesse)); Lader.stand(l.nr, z.name, l.da, l.groesse) } } } }
            if (l.ab) { stand = "cancelled"; break }; if (l.halt) { synchronized(l.schloss) { while (l.halt && !l.ab) l.schloss.wait() }; continue }
            if (l.groesse > 0 && l.da < l.groesse) throw Fehl("NETZ", "zu kurz"); stand = "completed"; break
        } catch (e: Exception) { if (l.ab) { stand = "cancelled"; break }; Log.w("pr01ect", "Download ${l.nr}", e); if (++versuche > 3 || e is java.io.FileNotFoundException) break; Thread.sleep(1500L * versuche) } } } catch (e: Throwable) { Log.e("pr01ect", "Download", e) }
        laeufe.remove(l.nr); Lader.aus(l.nr); if (stand == "completed") zeige(z); h.sag("dl", obj("nr" to l.nr, "da" to l.da, "groesse" to l.groesse, "stand" to stand))
    }
    fun zeige(f: File) { if (f.path.startsWith("/storage") || f.path.startsWith("/sdcard")) MediaScannerConnection.scanFile(App.ich, arrayOf(f.path), null, null) }

    // --- Neue Fassung der App
    fun summe(f: File) = MessageDigest.getInstance("SHA-256").let { m -> f.inputStream().use { e -> val b = ByteArray(1 shl 16); while (true) { val n = e.read(b); if (n < 0) break; m.update(b, 0, n) } }; m.digest().joinToString("") { "%02x".format(it) } }
    fun update(d: JSONObject): Any { val o = File(h.cacheDir, "auf").apply { mkdirs() }; val z = File(o, d.getString("name").replace('/', '_')); if (!z.exists() || summe(z) != d.getString("soll")) { o.listFiles()?.filter { it.name.endsWith(".apk") }?.forEach { it.delete() }; val r = hol(d.getString("url")); if (r.statusCode != 200) throw Fehl("NETZ", "Status ${r.statusCode}"); r.setReadTimeoutMillis(60_000); r.body!!.use { e -> z.outputStream().use { e.copyTo(it, 1 shl 17) } } }; if (summe(z) != d.getString("soll")) { z.delete(); throw Fehl("SUMME", "Pruefsumme passt nicht") }; return obj("p" to z.path) }
    fun installiere(d: JSONObject) { val z = File(d.getString("p")); if (!z.exists() || summe(z) != d.getString("soll")) return; aufVorn { h.startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(h.datei(z), "application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)) } }
}
