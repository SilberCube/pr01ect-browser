package app.pr01ect

import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaMetadata
import android.media.session.MediaSession as Sys
import android.media.session.PlaybackState
import android.os.Build
import android.os.IBinder
import android.util.Log
import org.json.JSONObject
import org.mozilla.geckoview.GeckoSession
import org.mozilla.geckoview.MediaSession
import org.mozilla.geckoview.WebNotification

/** Ton und Video: Steuerung in der Statusleiste, am Kopfhoerer und auf dem Sperrbildschirm. */
class Medien : Service() {
    override fun onBind(i: Intent?): IBinder? = null
    override fun onStartCommand(i: Intent?, f: Int, id: Int): Int { val s = stand; val n = s?.meldung() ?: Notification.Builder(this, "medien").setSmallIcon(R.drawable.melder).build(); if (Build.VERSION.SDK_INT >= 29) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK) else startForeground(1, n); if (s?.sitz == null) { stopForeground(STOP_FOREGROUND_REMOVE); stopSelf() }; return START_NOT_STICKY }

    class Stand(val h: Haupt) {
        var sitz: Sitzung? = null; private var an = false; private var titel = ""; private var wer = ""; private var bild: Bitmap? = null; private var dauer = 0.0; private var ort = 0.0; private var tempo = 1.0; private var laeuftDienst = false; private val formate = HashMap<Int, Pair<Int, Int>>(); private val spielt = HashSet<Int>()
        private val sys = Sys(h, "pr01ect").apply { setCallback(object : Sys.Callback() { override fun onPlay() { sitz?.medien?.play() }; override fun onPause() { sitz?.medien?.pause() }; override fun onStop() { sitz?.medien?.stop() }; override fun onSkipToNext() { sitz?.medien?.nextTrack() }; override fun onSkipToPrevious() { sitz?.medien?.previousTrack() }; override fun onSeekTo(p: Long) { sitz?.medien?.seekTo(p / 1000.0, false) } }) }
        private val ton = h.getSystemService(AudioManager::class.java); private val wunsch = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN).setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).build()).setOnAudioFocusChangeListener { f -> if (f == AudioManager.AUDIOFOCUS_LOSS || f == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) sitz?.medien?.pause() }.build()
        init { stand = this }
        fun laeuft(s: Sitzung) = s.id in spielt
        fun format(s: Sitzung): Pair<Int, Int> { val (b, h) = formate[s.id] ?: (16 to 9); val v = b.toFloat() / h; return if (v > 2.35f) 235 to 100 else if (v < .43f) 43 to 100 else b to h }
        private fun sag(s: Sitzung, was: String?) = h.sag("s", obj("id" to s.id, "art" to "medien", "stand" to was).also { if (was == null) { it.remove("stand"); it.put("titel", titel); it.put("wer", wer) } })
        fun fuer(s: Sitzung) = object : MediaSession.Delegate {
            override fun onActivated(x: GeckoSession, m: MediaSession) { s.medien = m; if (s.stumm) m.muteAudio(true) }
            override fun onDeactivated(x: GeckoSession, m: MediaSession) { s.medien = null; spielt -= s.id; sag(s, "aus"); weg(s) }
            override fun onMetadata(x: GeckoSession, m: MediaSession, d: MediaSession.Metadata) { if (sitz == null || sitz === s) { titel = d.title ?: ""; wer = d.artist ?: ""; bild = null; d.artwork?.getBitmap(512)?.accept({ bild = it; zeige() }, {}); sag(s, null); zeige() } }
            override fun onPlay(x: GeckoSession, m: MediaSession) { s.medien = m; sitz = s; an = true; spielt += s.id; ton.requestAudioFocus(wunsch); sag(s, "laeuft"); zeige() }
            override fun onPause(x: GeckoSession, m: MediaSession) { spielt -= s.id; sag(s, "pause"); if (sitz === s) { an = false; zeige() } }
            override fun onStop(x: GeckoSession, m: MediaSession) { spielt -= s.id; sag(s, "aus"); weg(s) }
            override fun onPositionState(x: GeckoSession, m: MediaSession, p: MediaSession.PositionState) { if (sitz === s) { dauer = p.duration; ort = p.position; tempo = p.playbackRate; zeige() } }
            override fun onFullscreen(x: GeckoSession, m: MediaSession, voll: Boolean, e: MediaSession.ElementMetadata?) { if (e != null && e.width > 0 && e.height > 0) formate[s.id] = e.width.toInt() to e.height.toInt(); if (voll && e != null) h.drehe(e.width > e.height) else h.drehe(null) }
        }
        fun weg(s: Sitzung) { formate -= s.id; if (sitz !== s) return; sitz = null; an = false; titel = ""; wer = ""; bild = null; ton.abandonAudioFocusRequest(wunsch); sys.isActive = false; if (laeuftDienst) { laeuftDienst = false; h.stopService(Intent(h, Medien::class.java)) } }
        private fun zeige() { val s = sitz ?: return; if (s.privat) { titel = "pr01ect"; wer = ""; bild = null }
            sys.setMetadata(MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, titel.ifEmpty { android.net.Uri.parse(s.url).host ?: "pr01ect" }).putString(MediaMetadata.METADATA_KEY_ARTIST, wer).putLong(MediaMetadata.METADATA_KEY_DURATION, if (dauer.isFinite() && dauer > 0) (dauer * 1000).toLong() else -1).apply { bild?.let { putBitmap(MediaMetadata.METADATA_KEY_ART, it) } }.build())
            sys.setPlaybackState(PlaybackState.Builder().setActions(PlaybackState.ACTION_PLAY_PAUSE or PlaybackState.ACTION_PLAY or PlaybackState.ACTION_PAUSE or PlaybackState.ACTION_SKIP_TO_NEXT or PlaybackState.ACTION_SKIP_TO_PREVIOUS or PlaybackState.ACTION_SEEK_TO).setState(if (an) PlaybackState.STATE_PLAYING else PlaybackState.STATE_PAUSED, (ort * 1000).toLong(), tempo.toFloat()).build()); sys.isActive = true
            if (!laeuftDienst) { if (!an) return; try { h.startForegroundService(Intent(h, Medien::class.java)); laeuftDienst = true } catch (e: Exception) { Log.w("pr01ect", "Mediendienst", e) } } else h.getSystemService(NotificationManager::class.java).notify(1, meldung()) }
        fun meldung(): Notification { val s = sitz; val k = { was: String, bild: Int, text: String -> Notification.Action.Builder(android.graphics.drawable.Icon.createWithResource(h, bild), text, PendingIntent.getBroadcast(h, was.hashCode(), Intent(h, Knopf::class.java).setAction(was), PendingIntent.FLAG_IMMUTABLE)).build() }
            return Notification.Builder(h, "medien").setSmallIcon(R.drawable.melder).setColor(0xFF7B00FF.toInt()).setContentTitle(titel.ifEmpty { "pr01ect" }).setContentText(wer).setLargeIcon(bild).setOngoing(an).setVisibility(Notification.VISIBILITY_PUBLIC).setContentIntent(PendingIntent.getActivity(h, 11, Intent(h, Haupt::class.java).putExtra("sitzung", s?.id ?: 0), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
                .addAction(k("vor", android.R.drawable.ic_media_previous, h.getString(R.string.m_vor))).addAction(if (an) k("halt", android.R.drawable.ic_media_pause, h.getString(R.string.m_halt)) else k("los", android.R.drawable.ic_media_play, h.getString(R.string.m_los))).addAction(k("naechst", android.R.drawable.ic_media_next, h.getString(R.string.m_naechst))).setStyle(Notification.MediaStyle().setMediaSession(sys.sessionToken).setShowActionsInCompactView(1)).build() }
    }

    companion object {
        var stand: Stand? = null; private val offen = HashMap<String, WebNotification>(); private val n get() = App.ich.getSystemService(NotificationManager::class.java)
        /** Meldung einer Website. */
        fun seite(w: WebNotification) { val k = w.tag; offen[k] = w; w.show(); n.notify(k, 3, Notification.Builder(App.ich, "seiten").setSmallIcon(R.drawable.melder).setColor(0xFF7B00FF.toInt()).setContentTitle(w.title ?: "").setContentText(w.text ?: "").setStyle(Notification.BigTextStyle().bigText(w.text ?: "")).setSubText(android.net.Uri.parse(w.source ?: w.origin ?: "").host).setAutoCancel(true).setContentIntent(PendingIntent.getActivity(App.ich, k.hashCode(), Intent(App.ich, Haupt::class.java).putExtra("seite", k), PendingIntent.FLAG_IMMUTABLE)).build()) }
        fun seiteWeg(w: WebNotification) { offen.remove(w.tag); n.cancel(w.tag, 3) }
        fun seiteKlick(k: String) { offen.remove(k)?.click() }
        /** Hinweis des Browsers selbst (Beobachter, Erinnerungen, Updates). */
        fun melde(d: JSONObject) { val i = d.getInt("nr"); n.notify("app", i, Notification.Builder(App.ich, "app").setSmallIcon(R.drawable.melder).setColor(0xFF7B00FF.toInt()).setContentTitle(d.optString("titel")).setContentText(d.optString("text")).setStyle(Notification.BigTextStyle().bigText(d.optString("text"))).setAutoCancel(true).setContentIntent(PendingIntent.getActivity(App.ich, 5000 + i, Intent(App.ich, Haupt::class.java).putExtra("gemeldet", i), PendingIntent.FLAG_IMMUTABLE)).build()) }
    }
}
class Knopf : BroadcastReceiver() { override fun onReceive(c: Context, i: Intent) { val m = Medien.stand?.sitz?.medien ?: return; when (i.action) { "los" -> m.play(); "halt" -> m.pause(); "vor" -> m.previousTrack(); "naechst" -> m.nextTrack() } } }

/** Haelt grosse Downloads am Leben, wenn die App im Hintergrund ist. */
class Lader : Service() {
    override fun onBind(i: Intent?): IBinder? = null
    override fun onStartCommand(i: Intent?, f: Int, id: Int): Int { if (Build.VERSION.SDK_INT >= 29) startForeground(2, bau(), ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC) else startForeground(2, bau()); if (laufend.isEmpty()) { stopForeground(STOP_FOREGROUND_REMOVE); stopSelf() }; return START_NOT_STICKY }
    override fun onTimeout(id: Int, typ: Int) { stopSelf() }
    companion object {
        private val laufend = java.util.concurrent.ConcurrentHashMap<Int, Triple<String, Long, Long>>(); private var zuletzt = 0L
        private fun bau(): Notification { val l = laufend.values.toList(); val g = l.sumOf { maxOf(0L, it.third) }; val d = l.sumOf { it.second }; return Notification.Builder(App.ich, "laden").setSmallIcon(android.R.drawable.stat_sys_download).setColor(0xFF7B00FF.toInt()).setContentTitle(if (l.size == 1) l[0].first else "${App.ich.getString(R.string.laedt)} (${l.size})").setOngoing(true).setOnlyAlertOnce(true).setProgress(1000, if (g > 0) (d * 1000 / g).toInt().coerceIn(0, 1000) else 0, g <= 0 || l.any { it.third <= 0 }).setContentIntent(PendingIntent.getActivity(App.ich, 12, Intent(App.ich, Haupt::class.java).setAction("app.pr01ect.DOWNLOADS"), PendingIntent.FLAG_IMMUTABLE)).build() }
        fun an(nr: Int, name: String) { laufend[nr] = Triple(name, 0, 0); try { App.ich.startForegroundService(Intent(App.ich, Lader::class.java)) } catch (e: Exception) { Log.w("pr01ect", "Lader", e) } }
        fun stand(nr: Int, name: String, da: Long, g: Long) { laufend[nr] = Triple(name, da, g); val t = System.currentTimeMillis(); if (t - zuletzt > 900) { zuletzt = t; App.ich.getSystemService(NotificationManager::class.java).notify(2, bau()) } }
        fun aus(nr: Int) { laufend.remove(nr); if (laufend.isEmpty()) vorn.postDelayed({ if (laufend.isEmpty()) App.ich.stopService(Intent(App.ich, Lader::class.java)) }, 400) }
    }
}
