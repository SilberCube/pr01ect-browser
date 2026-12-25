package app.pr01ect

import android.util.Log
import org.json.JSONObject
import java.io.File
import java.util.concurrent.Executors

/** Lokale KI mit llama.cpp. Alles laeuft nacheinander auf einem eigenen Faden; nur `halt` kommt von aussen. */
class Ki(val h: Haupt) {
    companion object { val da: Boolean by lazy { try { System.loadLibrary("pr01ectki"); true } catch (e: Throwable) { Log.w("pr01ect", "ohne lokale KI: ${e.message}"); false } } }
    private val faden = Executors.newSingleThreadExecutor { Thread(it, "ki") }; private var griff = 0L; private var pfad = ""; private var an = false; @Volatile private var auftrag = 0; private var text = StringBuilder(); private var zahl = 0; @Volatile private var ladenHalt = false
    private external fun start(ort: ByteArray); private external fun lade(pfad: ByteArray, nCtx: Int, faeden: Int): Long; private external fun frei(g: Long); private external fun halt(an: Boolean); private external fun rechne(g: Long, stuecke: Array<ByteArray>, max: Int, temp: Float): Int
    @Suppress("unused") private fun stueck(b: ByteArray) { val t = String(b, Charsets.UTF_8); text.append(t); zahl++; h.sag("ki", obj("auftrag" to auftrag, "stueck" to t)) }
    @Suppress("unused") private fun gelesen(a: Float) { h.sag("ki", obj("auftrag" to auftrag, "gelesen" to a.toDouble())) }

    fun ruf(n: String, d: JSONObject, gib: (Any?) -> Unit, nein: (Throwable) -> Unit): Any? { when (n) {
        "stopp" -> if (da) halt(true); "zu" -> if (da) faden.execute { zu() }; "ladenStopp" -> ladenHalt = true
        "hole" -> werk.execute { try { hole(d); gib(true) } catch (e: Throwable) { nein(e) } }
        "frage" -> faden.execute { try { gib(frage(d)) } catch (e: Throwable) { nein(e) } } }; return null }
    private fun zu() { if (griff != 0L) { frei(griff); griff = 0; pfad = "" } }
    // Nur die schnellen Kerne rechnen lassen, sonst warten alle auf den langsamsten
    private fun kerne(): Int { val l = (0 until Runtime.getRuntime().availableProcessors()).map { try { File("/sys/devices/system/cpu/cpu$it/cpufreq/cpuinfo_max_freq").readText().trim().toLong() } catch (e: Exception) { 0L } }; val m = l.max(); return (if (m == 0L) l.size / 2 else l.count { it >= m * .7 }).coerceIn(2, 6) }
    private fun frage(d: JSONObject): JSONObject {
        if (!da) throw Fehl("KI", "keine lokale KI"); if (!an) { start(h.applicationInfo.nativeLibraryDir.toByteArray()); an = true }
        val p = d.getString("p"); if (p != pfad) { zu(); griff = lade(p.toByteArray(), 8192, kerne()); if (griff == 0L) throw Fehl("KI", "Modell laedt nicht"); pfad = p }
        // ChatML; das leere Denkfeld laesst das Modell gleich antworten
        val l = d.getJSONArray("nachrichten"); val s = ArrayList<ByteArray>(); var rahmen = ""; for (i in 0 until l.length()) { val m = l.getJSONObject(i); s += "$rahmen<|im_start|>${m.getString("role")}\n".toByteArray(); s += m.getString("content").toByteArray(); rahmen = "<|im_end|>\n" }; s += "$rahmen<|im_start|>assistant\n<think>\n\n</think>\n\n".toByteArray()
        auftrag = d.getInt("auftrag"); text = StringBuilder(); zahl = 0; halt(false); val t = System.nanoTime(); val r = rechne(griff, s.toTypedArray(), d.optInt("max", 400), d.optDouble("temperatur", .3).toFloat()); if (r == 4) throw Fehl("KI", "Rechnen fehlgeschlagen"); if (r == 3) throw Fehl("KI", "zu lang")
        return obj("text" to text.toString(), "warum" to arrayOf("stop", "length", "abort")[r], "ms" to (System.nanoTime() - t) / 1_000_000, "stuecke" to zahl)
    }
    private fun hole(d: JSONObject) { val z = File(d.getString("p")); val t = File(z.path + ".teil"); z.parentFile!!.mkdirs(); ladenHalt = false; val lnr = -7; val lname = App.ich.getString(R.string.modell); Lader.an(lnr, lname); try { h.laden.grosses(d.getString("url"), t, d.getLong("bytes"), { ladenHalt }) { Lader.stand(lnr, lname, (it * 1000).toLong(), 1000); h.sag("kiLaden", obj("anteil" to it)) }
        if (h.laden.summe(t) != d.getString("soll")) { t.delete(); throw Fehl("KI", "Pruefsumme") }; if (!t.renameTo(z)) throw Fehl("KI", "umbenennen") } finally { Lader.aus(lnr) } }
}
