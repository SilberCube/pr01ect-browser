package app.pr01ect

import android.net.Uri
import android.provider.DocumentsContract
import android.provider.DocumentsContract.Document
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import androidx.sqlite.SQLiteConnection
import androidx.sqlite.SQLiteStatement
import androidx.sqlite.driver.bundled.BundledSQLiteDriver
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.io.RandomAccessFile
import java.nio.file.Files
import java.nio.file.StandardCopyOption
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

fun b64(b: ByteArray, von: Int = 0, n: Int = b.size): String = Base64.encodeToString(b, von, n, Base64.NO_WRAP)
fun un64(t: String): ByteArray = Base64.decode(t, Base64.NO_WRAP)
/** Fertiger JSON-Text: spart bei grossen Dateien das Umkopieren. */
class Roh(val t: String)

/** Dateien. /saf/<nr>/... steht fuer einen Ordner, der mit der Android-Auswahl freigegeben wurde. */
object Dateien {
    fun ruf(n: String, d: JSONObject): Any? {
        val p = d.optString("p", d.optString("a"))
        if (p.startsWith("/saf/")) return Saf.ruf(n, d)
        val f = File(p)
        return when (n) {
            "lies" -> { if (!f.isFile) throw Fehl(if (f.isDirectory) "EISDIR" else "ENOENT", p)
                if (d.has("ab")) RandomAccessFile(f, "r").use { r -> val b = ByteArray(minOf(d.getLong("n"), maxOf(0, r.length() - d.getLong("ab"))).toInt()); r.seek(d.getLong("ab")); r.readFully(b); Roh("{\"b\":\"${b64(b)}\"}") }
                else Roh("{\"b\":\"${b64(f.readBytes())}\"}") }
            "schreib" -> { if (f.parentFile?.isDirectory != true) throw Fehl("ENOENT", p); try { FileOutputStream(f, d.optBoolean("an")).use { it.write(un64(d.getString("b"))) } } catch (e: java.io.IOException) { throw Fehl(if (File(p).parentFile!!.usableSpace < 1e6) "ENOSPC" else "EACCES", p) }; null }
            "stand" -> if (f.exists()) obj("da" to true, "g" to f.length(), "z" to f.lastModified(), "o" to f.isDirectory) else obj("da" to false)
            "liste" -> obj("l" to (f.listFiles() ?: throw Fehl("ENOENT", p)).map { obj("n" to it.name, "g" to it.length(), "z" to it.lastModified(), "o" to it.isDirectory) }.json())
            "ordner" -> { if (d.optBoolean("alle")) f.mkdirs() else if (f.exists()) throw Fehl("EEXIST", p) else if (!f.mkdir()) throw Fehl("ENOENT", p); null }
            "weg" -> { if (!f.exists() && !d.optBoolean("egal")) throw Fehl("ENOENT", p); if (d.optBoolean("alle")) f.deleteRecursively() else if (f.exists() && !f.delete()) throw Fehl("EACCES", p); null }
            "nenne" -> { val z = File(d.getString("b")); if (!f.exists()) throw Fehl("ENOENT", p); try { Files.move(f.toPath(), z.toPath(), StandardCopyOption.REPLACE_EXISTING) } catch (e: java.io.IOException) { throw Fehl("EACCES", z.path) }; null }
            "kopie" -> { if (!f.isFile) throw Fehl("ENOENT", p); f.copyTo(File(d.getString("b")), true); null }
            else -> throw Fehl("ENOSYS", n)
        }
    }
}

/** Freigegebene Ordner (auch von Cloud-Apps) ueber das Storage Access Framework. */
object Saf {
    private val r get() = App.ich.contentResolver
    private val merk get() = App.ich.getSharedPreferences("saf", 0)
    fun neu(baum: Uri): String { r.takePersistableUriPermission(baum, 3); val da = merk.all.entries.firstOrNull { it.value == baum.toString() }?.key ?: (System.currentTimeMillis().toString(36)).also { merk.edit().putString(it, baum.toString()).apply() }; return "/saf/$da" }
    private data class Eintrag(val id: String, val name: String, val g: Long, val z: Long, val ordner: Boolean)
    private fun kinder(baum: Uri, id: String): List<Eintrag> = r.query(DocumentsContract.buildChildDocumentsUriUsingTree(baum, id), arrayOf(Document.COLUMN_DOCUMENT_ID, Document.COLUMN_DISPLAY_NAME, Document.COLUMN_SIZE, Document.COLUMN_LAST_MODIFIED, Document.COLUMN_MIME_TYPE), null, null, null)?.use { c -> buildList { while (c.moveToNext()) add(Eintrag(c.getString(0), c.getString(1) ?: "", c.getLong(2), c.getLong(3), c.getString(4) == Document.MIME_TYPE_DIR)) } } ?: emptyList()
    private fun teile(p: String): Pair<Uri, List<String>> { val t = p.removePrefix("/saf/").split('/').filter { it.isNotEmpty() }; return Uri.parse(merk.getString(t[0], null) ?: throw Fehl("ENOENT", p)) to t.drop(1) }
    private fun finde(baum: Uri, weg: List<String>): Eintrag? { var e = Eintrag(DocumentsContract.getTreeDocumentId(baum), "", 0, 0, true); for (n in weg) e = kinder(baum, e.id).firstOrNull { it.name == n } ?: return null; return e }
    fun ruf(n: String, d: JSONObject): Any? = try { los(n, d) } catch (e: Fehl) { throw e } catch (e: Exception) { throw Fehl("EACCES", e.message ?: n) }
    private fun los(n: String, d: JSONObject): Any? {
        val p = d.optString("p", d.optString("a")); val (baum, weg) = teile(p); val u = { id: String -> DocumentsContract.buildDocumentUriUsingTree(baum, id) }; val e = finde(baum, weg)
        fun schreib(b: ByteArray, z: Uri, name: String, da: Eintrag?, an: Boolean) { val ziel = da?.let { u(it.id) } ?: DocumentsContract.createDocument(r, z, "application/octet-stream", name) ?: throw Fehl("EACCES", p); (r.openOutputStream(ziel, if (an) "wa" else "wt") ?: throw Fehl("EACCES", p)).use { it.write(b) } }
        val eltern = { finde(baum, weg.dropLast(1)) ?: throw Fehl("ENOENT", p) }
        return when (n) {
            "stand" -> if (e == null) obj("da" to false) else obj("da" to true, "g" to e.g, "z" to e.z, "o" to e.ordner)
            "liste" -> obj("l" to kinder(baum, (e ?: throw Fehl("ENOENT", p)).id).map { obj("n" to it.name, "g" to it.g, "z" to it.z, "o" to it.ordner) }.json())
            "lies" -> { val b = (r.openInputStream(u((e ?: throw Fehl("ENOENT", p)).id)) ?: throw Fehl("EACCES", p)).use { it.readBytes() }; val ab = d.optInt("ab"); Roh("{\"b\":\"${b64(b, minOf(ab, b.size), minOf(d.optInt("n", b.size), maxOf(0, b.size - ab)))}\"}") }
            "schreib" -> { schreib(un64(d.getString("b")), u(eltern().id), weg.last(), e, d.optBoolean("an")); null }
            "ordner" -> { if (e == null) DocumentsContract.createDocument(r, u(eltern().id), Document.MIME_TYPE_DIR, weg.last()); null }
            "weg" -> { if (e == null) { if (!d.optBoolean("egal")) throw Fehl("ENOENT", p) } else DocumentsContract.deleteDocument(r, u(e.id)); null }
            // Umbenennen auf einen vorhandenen Namen koennen viele Anbieter nicht: Inhalt uebertragen, Zwischendatei loeschen
            "nenne" -> { val z = teile(d.getString("b")).second; val b = (r.openInputStream(u((e ?: throw Fehl("ENOENT", p)).id)) ?: throw Fehl("EACCES", p)).use { it.readBytes() }; schreib(b, u((finde(baum, z.dropLast(1)) ?: throw Fehl("ENOENT", p)).id), z.last(), finde(baum, z), false); DocumentsContract.deleteDocument(r, u(e.id)); null }
            else -> throw Fehl("ENOSYS", n)
        }
    }
}

/** Datenbank: gleiche SQLite-Fassung auf jedem Handy, mit Volltextsuche. */
object Sql {
    private class Db(val c: SQLiteConnection) { val fertig = object : LinkedHashMap<String, SQLiteStatement>(32, .75f, true) { override fun removeEldestEntry(e: MutableMap.MutableEntry<String, SQLiteStatement>): Boolean { if (size > 80) { e.value.close(); return true }; return false } } }
    private val offen = HashMap<Int, Db>(); private var nr = 0
    private val trigger = Regex("^\\s*create\\s+(?:temp\\s+|temporary\\s+)?trigger\\b", RegexOption.IGNORE_CASE); private val ende = Regex("\\bend\\s*;$", RegexOption.IGNORE_CASE)
    /** Trennt an Semikolons, aber nicht in Texten und nicht im Rumpf eines Triggers (der endet mit „end;“). */
    private fun teile(sql: String): List<String> { val aus = ArrayList<String>(); val b = StringBuilder(); var i = 0; var z: Char? = null; while (i < sql.length) { val c = sql[i++]; b.append(c); if (z != null) { if (c == z) z = null } else if (c == '\'' || c == '"') z = c else if (c == ';' && (!trigger.containsMatchIn(b) || ende.containsMatchIn(b))) { aus += b.toString(); b.clear() } }; aus += b.toString(); return aus.filter { it.trim(' ', '\n', '\r', '\t', ';').isNotEmpty() } }
    fun ruf(n: String, d: JSONObject): Any? = synchronized(this) { try { when (n) {
        "auf" -> { offen[++nr] = Db(BundledSQLiteDriver().open(d.getString("p"))); obj("nr" to nr) }
        "zu" -> { offen.remove(d.getInt("nr"))?.let { for (s in it.fertig.values) s.close(); it.c.close() }; null }
        else -> los(offen[d.getInt("nr")] ?: throw Fehl("ERR_SQLITE", "zu"), d)
    } } catch (e: Fehl) { throw e } catch (e: Exception) { throw Fehl("ERR_SQLITE_ERROR", e.message ?: "SQL") } }
    private fun los(db: Db, d: JSONObject): Any? {
        val sql = d.getString("sql"); val art = d.getString("art")
        if (art == "exec") { for (s in teile(sql)) db.c.prepare(s).use { while (it.step()) Unit }; return obj("s" to JSONArray(), "z" to JSONArray()) }
        if (d.has("b")) throw Fehl("ERR_SQLITE", "benannte Werte")
        val st = db.fertig.getOrPut(sql) { db.c.prepare(sql) }; val a = d.getJSONArray("a")
        try {
            for (i in 0 until a.length()) when (val v = a.get(i)) { JSONObject.NULL -> st.bindNull(i + 1); is JSONObject -> if (v.has("i")) st.bindLong(i + 1, v.getString("i").toLong()) else st.bindBlob(i + 1, un64(v.getString("b"))); is Number -> st.bindDouble(i + 1, v.toDouble()); else -> st.bindText(i + 1, v.toString()) }
            val z = JSONArray(); val n = st.getColumnCount(); val s = (0 until n).map { st.getColumnName(it) }.json()
            while (st.step()) { val r = JSONArray(); for (i in 0 until n) r.put(when (st.getColumnType(i)) { 1 -> st.getLong(i); 2 -> st.getDouble(i); 3 -> st.getText(i); 4 -> obj("b" to b64(st.getBlob(i))); else -> JSONObject.NULL }); z.put(r); if (art == "get") break }
            if (art == "run") db.fertig.getOrPut("select changes(), last_insert_rowid()") { db.c.prepare("select changes(), last_insert_rowid()") }.let { x -> x.reset(); x.step(); val r = obj("n" to x.getLong(0), "id" to x.getLong(1), "s" to s, "z" to z); x.reset(); return r }
            return obj("s" to s, "z" to z)
        } finally { st.reset(); st.clearBindings() }
    }
}

/** Verschluesseln mit einem Schluessel, der den Sicherheitschip nie verlaesst. */
object Schutz {
    private fun k(): SecretKey { val s = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }; (s.getKey("pr01ect", null) as? SecretKey)?.let { return it }; return KeyGenerator.getInstance("AES", "AndroidKeyStore").apply { init(KeyGenParameterSpec.Builder("pr01ect", KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT).setBlockModes("GCM").setEncryptionPaddings("NoPadding").setKeySize(256).build()) }.generateKey() }
    fun zu(b: ByteArray): ByteArray = Cipher.getInstance("AES/GCM/NoPadding").run { init(Cipher.ENCRYPT_MODE, k()); iv + doFinal(b) }
    fun auf(b: ByteArray): ByteArray = Cipher.getInstance("AES/GCM/NoPadding").run { init(Cipher.DECRYPT_MODE, k(), GCMParameterSpec(128, b, 0, 12)); doFinal(b, 12, b.size - 12) }
}
