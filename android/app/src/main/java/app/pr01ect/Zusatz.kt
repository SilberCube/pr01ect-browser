package app.pr01ect

import android.app.Dialog
import android.graphics.drawable.GradientDrawable
import android.view.Gravity
import android.view.ViewGroup
import android.widget.FrameLayout
import org.json.JSONObject
import org.mozilla.geckoview.*

/** Echte Firefox-Erweiterungen: einspielen, verwalten, Knopf und kleines Fenster. */
class Zusatz(val h: Haupt) {
    private val c get() = Gecko.rt.webExtensionController; private val alle = HashMap<String, WebExtension>(); private val knopf = HashMap<String, WebExtension.Action>(); private val fragen = HashMap<Int, (Boolean, Boolean) -> Unit>(); private var nr = 0
    init {
        c.promptDelegate = object : WebExtensionController.PromptDelegate {
            override fun onInstallPromptRequest(e: WebExtension, r: Array<String>, o: Array<String>, t: Array<String>): GeckoResult<WebExtension.PermissionPromptResponse> { val g = GeckoResult<WebExtension.PermissionPromptResponse>(); frage(e, r, o, true) { ja, privat -> g.complete(WebExtension.PermissionPromptResponse(ja, privat, false)) }; return g }
            override fun onUpdatePrompt(e: WebExtension, r: Array<String>, o: Array<String>, t: Array<String>): GeckoResult<AllowOrDeny> = fragt(e, r, o)
            override fun onOptionalPrompt(e: WebExtension, r: Array<String>, o: Array<String>, t: Array<String>): GeckoResult<AllowOrDeny> = fragt(e, r, o)
        }
        c.setAddonManagerDelegate(object : WebExtensionController.AddonManagerDelegate { override fun onReady(e: WebExtension) { nimm(e); h.sag("addon", JSONObject()) } })
    }
    private fun fragt(e: WebExtension, r: Array<String>, o: Array<String>): GeckoResult<AllowOrDeny> { val g = GeckoResult<AllowOrDeny>(); frage(e, r, o, false) { ja, _ -> g.complete(if (ja) AllowOrDeny.ALLOW else AllowOrDeny.DENY) }; return g }
    private fun frage(e: WebExtension, r: Array<String>, o: Array<String>, neu: Boolean, dann: (Boolean, Boolean) -> Unit) { val n = ++nr; fragen[n] = dann; h.sag("addon", obj("frage" to obj("nr" to n, "name" to (e.metaData.name ?: e.id), "rechte" to r.toList().json(), "orte" to o.toList().json(), "neu" to neu))) }
    private fun nimm(e: WebExtension) { if (e.isBuiltIn) return; alle[e.id] = e
        e.tabDelegate = object : WebExtension.TabDelegate { override fun onNewTab(x: WebExtension, d: WebExtension.CreateTabDetails): GeckoResult<GeckoSession>? { d.url?.let { h.sag("adresse", obj("url" to it)) }; return null }; override fun onOpenOptionsPage(x: WebExtension) { x.metaData.optionsPageUrl?.let { h.sag("adresse", obj("url" to it)) } } }
        e.setActionDelegate(tat); for (s in h.s.alle.values) s.s.webExtensionController.setActionDelegate(e, tat) }
    fun an(s: Sitzung) { for (e in alle.values) s.s.webExtensionController.setActionDelegate(e, tat) }
    private val tat = object : WebExtension.ActionDelegate {
        override fun onBrowserAction(e: WebExtension, s: GeckoSession?, a: WebExtension.Action) { knopf[e.id] = if (s == null) a else knopf[e.id]?.let { a.withDefault(it) } ?: a }
        override fun onTogglePopup(e: WebExtension, a: WebExtension.Action) = fenster(); override fun onOpenPopup(e: WebExtension, a: WebExtension.Action) = fenster()
    }
    /** Das kleine Fenster einer Erweiterung als Blatt von unten. */
    private fun fenster(): GeckoResult<GeckoSession> { val s = GeckoSession(); val d = Dialog(h, android.R.style.Theme_DeviceDefault_DayNight); val v = GeckoView(h).apply { setViewBackend(GeckoView.BACKEND_TEXTURE_VIEW) }; val f = h.dichte; val r = 24 * f
        val k = FrameLayout(h).apply { background = GradientDrawable().apply { cornerRadii = floatArrayOf(r, r, r, r, 0f, 0f, 0f, 0f); setColor(h.getColor(R.color.grund)) }; clipToOutline = true; setPadding(0, (14 * f).toInt(), 0, 0) }
        s.contentDelegate = object : GeckoSession.ContentDelegate { override fun onCloseRequest(x: GeckoSession) = d.dismiss() }; s.open(Gecko.rt); v.setSession(s); k.addView(v, FrameLayout.LayoutParams(-1, -1)); d.setContentView(k)
        d.window?.apply { setBackgroundDrawableResource(android.R.color.transparent); setGravity(Gravity.BOTTOM); setLayout(ViewGroup.LayoutParams.MATCH_PARENT, (h.buehne.height * .72f).toInt()); setWindowAnimations(android.R.style.Animation_InputMethod); addFlags(android.view.WindowManager.LayoutParams.FLAG_DIM_BEHIND); setDimAmount(.32f) }
        d.setOnDismissListener { v.releaseSession(); s.close() }; d.show(); return GeckoResult.fromValue(s) }

    fun ruf(n: String, d: JSONObject, gib: (Any?) -> Unit, nein: (Throwable) -> Unit) {
        val fehl = { e: Throwable? -> nein(if (e is WebExtension.InstallException) Fehl("ADDON", if (e.code == WebExtension.InstallException.ErrorCodes.ERROR_USER_CANCELED) "abgebrochen" else "Fehler ${e.code}") else e ?: Exception()) }; val e = d.text("id")?.let { alle[it] }
        when (n) {
            "liste" -> c.list().accept({ l -> alle.clear(); l?.forEach { nimm(it) }; gib(obj("l" to alle.values.sortedBy { it.metaData.name?.lowercase() }.map { x -> val m = x.metaData; obj("id" to x.id, "name" to (m.name ?: x.id), "version" to m.version, "text" to m.description, "an" to m.enabled, "optionen" to m.optionsPageUrl, "slug" to m.amoListingUrl?.trimEnd('/')?.substringAfterLast('/')) }.json())) }, fehl)
            "hole" -> c.install(d.getString("url"), WebExtensionController.INSTALLATION_METHOD_MANAGER).accept({ x -> if (x != null) nimm(x); gib(obj("name" to (x?.metaData?.name ?: ""))) }, fehl)
            "schalte" -> { if (e == null) return gib(null); (if (d.optBoolean("an")) c.enable(e, WebExtensionController.EnableSource.USER) else c.disable(e, WebExtensionController.EnableSource.USER)).accept({ x -> if (x != null) nimm(x); gib(null) }, fehl) }
            "weg" -> { if (e == null) return gib(null); c.uninstall(e).accept({ alle.remove(e.id); knopf.remove(e.id); gib(null) }, fehl) }
            "erneuern" -> { val l = alle.values.toList(); var offen = l.size; var neu = 0; if (l.isEmpty()) return gib(obj("n" to 0)); val eins = { if (--offen == 0) gib(obj("n" to neu)) }; for (x in l) c.update(x).accept({ y -> if (y != null && y.metaData.version != x.metaData.version) { neu++; nimm(y) }; eins() }, { eins() }) }
            "druecke" -> { val a = knopf[d.text("id") ?: ""]; if (a == null || a.enabled == false) gib(null) else { a.click(); gib(true) } }
            "antwort" -> fragen.remove(d.getInt("nr"))?.invoke(d.optBoolean("ja"), d.optBoolean("privat"))
            else -> gib(null)
        }
    }
}
