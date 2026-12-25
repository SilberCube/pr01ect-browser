// Unsichtbare Seite, in der das Sprachmodell rechnet (llama.cpp als WebAssembly, mit WebGPU, wenn die Grafikkarte es kann). Kein Netzzugriff.
import { Wllama, LoggerWithoutDebug } from './wllama.js';
const { sag, auf } = window.denker; let w = null, stopp = null;
const sicher = async (nr, f) => { try { sag({ nr, fertig: true, r: await f() }); } catch (e) { sag({ nr, fertig: true, fehler: String(e?.message ?? e).slice(0, 300) }); } };
auf(d => {
  if (d.was === 'lade') sicher(d.nr, async () => {
    const datei = document.getElementById('m').files[0]; let grafik = d.grafik && !!navigator.gpu && !!await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null);
    const versuch = async n_gpu_layers => { w = new Wllama({ default: new URL('wllama.wasm', location.href).href }, { logger: { ...LoggerWithoutDebug, log() {}, warn() {}, error() {} }, suppressNativeLog: true, allowOffline: true }); await w.loadModel([datei], { n_ctx: d.ctx, n_threads: d.faeden, ...(n_gpu_layers === 0 && { n_gpu_layers: 0 }) }); };
    if (grafik) try { await versuch(); } catch { grafik = false; await w.exit().catch(() => {}); } if (!grafik) await versuch(0); return { grafik, faeden: w.getNumThreads(), mehrere: w.isMultithread() };
  });
  if (d.was === 'frage') sicher(d.nr, async () => {
    stopp = new AbortController(); const t = performance.now(); let text = '', erst = 0, n = 0, warum = '', vor = null;
    const s = await w.createChatCompletion({ messages: d.nachrichten, max_tokens: d.max, temperature: d.temperatur, top_p: .9, top_k: 30, stream: true, return_progress: true, abortSignal: stopp.signal, chat_template_kwargs: { enable_thinking: false } });
    try { for await (const c of s) { if (c.prompt_progress) { vor = c.prompt_progress; sag({ nr: d.nr, gelesen: vor.total ? vor.processed / vor.total : 0 }); } const x = c.choices?.[0]; if (x?.delta?.content) { erst ||= performance.now() - t; n++; text += x.delta.content; sag({ nr: d.nr, text }); } warum = x?.finish_reason ?? warum; } } catch (e) { if (!stopp.signal.aborted) throw e; }
    return { text, warum, erst: Math.round(erst), ms: Math.round(performance.now() - t), stuecke: n, gelesen: vor?.total };
  });
  if (d.was === 'stopp') stopp?.abort();
});
sag({ bereit: true });
