package app.pr01ect

import android.app.Activity
import android.hardware.biometrics.BiometricManager
import android.hardware.biometrics.BiometricPrompt
import android.os.Build
import android.os.CancellationSignal
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import java.security.KeyFactory
import java.security.KeyPairGenerator
import java.security.KeyStore
import java.security.PrivateKey
import java.security.spec.MGF1ParameterSpec
import java.security.spec.X509EncodedKeySpec
import javax.crypto.Cipher
import javax.crypto.spec.OAEPParameterSpec
import javax.crypto.spec.PSource

/** Zweiter Weg in den Passwortspeicher: Der private Schluessel liegt im Sicherheitschip und arbeitet nur direkt nach Finger, Gesicht oder Displaysperre. Verpacken geht ohne Nachfrage, auspacken nicht. */
object Mensch {
    private const val NAME = "pr01ectMensch"; private const val ART = "RSA/ECB/OAEPWithSHA-256AndMGF1Padding"
    private val form get() = OAEPParameterSpec("SHA-256", "MGF1", MGF1ParameterSpec.SHA1, PSource.PSpecified.DEFAULT)
    private val beide get() = BiometricManager.Authenticators.BIOMETRIC_STRONG or BiometricManager.Authenticators.DEVICE_CREDENTIAL

    @Suppress("DEPRECATION") fun da(a: Activity): Boolean = when {
        Build.VERSION.SDK_INT >= 30 -> a.getSystemService(BiometricManager::class.java).canAuthenticate(beide) == BiometricManager.BIOMETRIC_SUCCESS
        Build.VERSION.SDK_INT >= 29 -> a.getSystemService(BiometricManager::class.java).canAuthenticate() == BiometricManager.BIOMETRIC_SUCCESS
        else -> false
    }

    /** Jedes Mal ein neues Paar: Ein altes kann ungueltig sein, wenn seitdem ein Finger dazukam. */
    fun zu(k: ByteArray): ByteArray {
        val s = KeyGenParameterSpec.Builder(NAME, KeyProperties.PURPOSE_DECRYPT or KeyProperties.PURPOSE_ENCRYPT).setKeySize(2048).setDigests(KeyProperties.DIGEST_SHA256, KeyProperties.DIGEST_SHA1).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_RSA_OAEP).setUserAuthenticationRequired(true)
        if (Build.VERSION.SDK_INT >= 30) s.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG or KeyProperties.AUTH_DEVICE_CREDENTIAL)
        val p = KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_RSA, "AndroidKeyStore").apply { initialize(s.build()) }.generateKeyPair().public
        val frei = KeyFactory.getInstance("RSA").generatePublic(X509EncodedKeySpec(p.encoded))   // losgeloest vom Schluesselspeicher, sonst verlangt schon das Verpacken eine Bestaetigung
        return Cipher.getInstance(ART).run { init(Cipher.ENCRYPT_MODE, frei, form); doFinal(k) }
    }

    /** Auf dem Oberflaechen-Faden rufen. fertig(null): abgebrochen. */
    fun auf(a: Activity, b: ByteArray, titel: String, abbrechen: String, fertig: (ByteArray?) -> Unit, nein: (Throwable) -> Unit) {
        if (Build.VERSION.SDK_INT < 29) return fertig(null)
        try {
            val k = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }.getKey(NAME, null) as? PrivateKey ?: return fertig(null)
            val c = Cipher.getInstance(ART).apply { init(Cipher.DECRYPT_MODE, k, form) }
            val p = BiometricPrompt.Builder(a).setTitle(titel); if (Build.VERSION.SDK_INT >= 30) p.setAllowedAuthenticators(beide) else p.setNegativeButton(abbrechen, a.mainExecutor) { _, _ -> fertig(null) }
            p.build().authenticate(BiometricPrompt.CryptoObject(c), CancellationSignal(), a.mainExecutor, object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(r: BiometricPrompt.AuthenticationResult) { try { fertig(r.cryptoObject.cipher!!.doFinal(b)) } catch (e: Throwable) { nein(e) } }
                override fun onAuthenticationError(code: Int, text: CharSequence) { fertig(null) }
            })
        } catch (e: Throwable) { nein(e) }
    }
}
