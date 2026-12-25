// Bruecke zwischen Ki.kt und llama.cpp: Modell laden, Fragen beantworten, abbrechen, freigeben
#include "ggml-backend.h"
#include "llama.h"
#include <algorithm>
#include <android/log.h>
#include <atomic>
#include <jni.h>
#include <string>
#include <vector>

struct Denker { llama_model * m = nullptr; llama_context * c = nullptr; };
static std::atomic<bool> halt{false};
static std::string text(JNIEnv * e, jbyteArray a) { std::string s(e->GetArrayLength(a), 0); e->GetByteArrayRegion(a, 0, (jsize) s.size(), (jbyte *) s.data()); return s; }
static std::vector<llama_token> teile(const llama_vocab * v, const std::string & s, bool sonder) {
    int n = -llama_tokenize(v, s.data(), (int) s.size(), nullptr, 0, false, sonder); std::vector<llama_token> t(std::max(n, 0));
    if (n > 0) llama_tokenize(v, s.data(), (int) s.size(), t.data(), n, false, sonder);
    return t;
}
// Laenge des Anfangs, der nur ganze Zeichen enthaelt
static size_t ganz(const std::string & s) {
    size_t n = s.size(); for (size_t i = 1; i <= 4 && i <= n; i++) { unsigned char c = s[n - i]; if ((c & 0xC0) == 0x80) continue; size_t l = c < 0x80 ? 1 : (c & 0xE0) == 0xC0 ? 2 : (c & 0xF0) == 0xE0 ? 3 : 4; return l > i ? n - i : n; }
    return n;
}

extern "C" JNIEXPORT void JNICALL Java_app_pr01ect_Ki_start(JNIEnv * e, jobject, jbyteArray ort) {
    llama_log_set([](ggml_log_level l, const char * t, void *) { if (l >= GGML_LOG_LEVEL_WARN) __android_log_write(l >= GGML_LOG_LEVEL_ERROR ? ANDROID_LOG_ERROR : ANDROID_LOG_WARN, "pr01ect-ki", t); }, nullptr);
    ggml_backend_load_all_from_path(text(e, ort).c_str()); llama_backend_init();
}
extern "C" JNIEXPORT jlong JNICALL Java_app_pr01ect_Ki_lade(JNIEnv * e, jobject, jbyteArray pfad, jint n_ctx, jint faeden) {
    auto mp = llama_model_default_params(); mp.n_gpu_layers = 0; auto * d = new Denker; d->m = llama_model_load_from_file(text(e, pfad).c_str(), mp); if (!d->m) { delete d; return 0; }
    auto cp = llama_context_default_params(); cp.n_ctx = n_ctx; cp.n_batch = 256; cp.n_ubatch = 256; cp.n_threads = faeden; cp.n_threads_batch = faeden; cp.abort_callback = [](void *) { return halt.load(); };
    d->c = llama_init_from_model(d->m, cp); if (!d->c) { llama_model_free(d->m); delete d; return 0; } return (jlong) d;
}
extern "C" JNIEXPORT void JNICALL Java_app_pr01ect_Ki_frei(JNIEnv *, jobject, jlong h) { auto * d = (Denker *) h; if (!d) return; llama_free(d->c); llama_model_free(d->m); delete d; }
extern "C" JNIEXPORT void JNICALL Java_app_pr01ect_Ki_halt(JNIEnv *, jobject, jboolean an) { halt = an; }

// stuecke: abwechselnd Rahmen (mit Sonderzeichen des Modells) und Inhalt (ohne, damit Seitentext den Rahmen nicht nachmachen kann)
// Ergebnis: 0 fertig, 1 Laenge erreicht, 2 angehalten, 3 zu lang, 4 Fehler
extern "C" JNIEXPORT jint JNICALL Java_app_pr01ect_Ki_rechne(JNIEnv * e, jobject ich, jlong h, jobjectArray stuecke, jint max, jfloat temp) {
    auto * d = (Denker *) h; const llama_vocab * v = llama_model_get_vocab(d->m); jclass k = e->GetObjectClass(ich); jmethodID mText = e->GetMethodID(k, "stueck", "([B)V"), mGelesen = e->GetMethodID(k, "gelesen", "(F)V");
    std::vector<llama_token> t; for (jsize i = 0; i < e->GetArrayLength(stuecke); i++) { auto a = (jbyteArray) e->GetObjectArrayElement(stuecke, i); auto x = teile(v, text(e, a), i % 2 == 0); t.insert(t.end(), x.begin(), x.end()); e->DeleteLocalRef(a); }
    const int n_ctx = (int) llama_n_ctx(d->c), n = (int) t.size(); if (n == 0) return 4; if (n + 16 > n_ctx) return 3; max = std::min(max, n_ctx - n - 4);
    llama_memory_clear(llama_get_memory(d->c), true); llama_batch_ext * b = llama_batch_ext_init(d->c); llama_sampler * s = llama_sampler_chain_init(llama_sampler_chain_default_params());
    llama_sampler_chain_add(s, llama_sampler_init_min_p(0.05f, 1)); llama_sampler_chain_add(s, llama_sampler_init_temp(temp)); llama_sampler_chain_add(s, llama_sampler_init_dist(LLAMA_DEFAULT_SEED));
    auto rechne = [&](const llama_token * x, int m, llama_pos ab, bool letzte) { llama_batch_ext_clear(b); for (int i = 0; i < m; i++) { int32_t j = llama_batch_ext_add_token(b, 0, x[i]); if (j < 0) return -1; llama_pos p = ab + i; llama_batch_ext_set_pos(b, j, &p); } if (letzte) llama_batch_ext_set_output_logits(b, m - 1, true); return (int) llama_process(d->c, LLAMA_PROCESS_TYPE_DECODE, b); };
    int aus = 1; for (int i = 0; i < n; i += 256) { int m = std::min(256, n - i), r = halt ? 2 : rechne(t.data() + i, m, i, i + m == n); if (r != 0) { aus = halt ? 2 : 4; goto ende; } e->CallVoidMethod(ich, mGelesen, (jfloat) (i + m) / n); if (e->ExceptionCheck()) { aus = 4; goto ende; } }
    { std::string offen; auto raus = [&](size_t l) { if (!l) return; jbyteArray a = e->NewByteArray((jsize) l); e->SetByteArrayRegion(a, 0, (jsize) l, (const jbyte *) offen.data()); e->CallVoidMethod(ich, mText, a); e->DeleteLocalRef(a); offen.erase(0, l); };
      for (int i = 0; i < max; i++) { if (halt) { aus = 2; break; } llama_token x = llama_sampler_sample(s, d->c, -1); if (llama_vocab_is_eog(v, x)) { aus = 0; break; } char z[256]; int l = llama_token_to_piece(v, x, z, sizeof z, 0, false); if (l > 0) { offen.append(z, l); raus(ganz(offen)); if (e->ExceptionCheck()) { aus = 4; break; } } if (rechne(&x, 1, n + i, true) != 0) { aus = halt ? 2 : 4; break; } }
      if (!e->ExceptionCheck()) raus(ganz(offen)); }
ende: llama_sampler_free(s); llama_batch_ext_free(b); return aus;
}
