// Uebersetzt auf diesem Rechner. Laeuft als eigener Prozess: Stirbt er, merkt der Browser davon nichts.
// Rechenkern: Bergamot (WebAssembly), Modelle: Mozilla, dieselben wie in Firefox.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'); const O = path.join(path.dirname(require.resolve('@browsermt/bergamot-translator/package.json')), 'worker');
const M = globalThis.Module = {}, modelle = new Map(); let dienst;
const NAMEN = { int8_prepare_a: 'int8PrepareAFallback', int8_prepare_b: 'int8PrepareBFallback', int8_prepare_b_from_transposed: 'int8PrepareBFromTransposedFallback', int8_prepare_b_from_quantized_transposed: 'int8PrepareBFromQuantizedTransposedFallback', int8_prepare_bias: 'int8PrepareBiasFallback', int8_multiply_and_add_bias: 'int8MultiplyAndAddBiasFallback', int8_select_columns_of_b: 'int8SelectColumnsOfBFallback' };
const bereit = new Promise((ok, nein) => {
  Object.assign(M, { print() {}, printErr() {}, instantiateWasm: (info, fertig) => { WebAssembly.instantiate(fs.readFileSync(path.join(O, 'bergamot-translator-worker.wasm')), { ...info, wasm_gemm: Object.fromEntries(Object.entries(NAMEN).map(([k, n]) => [k, (...a) => M.asm[n](...a)])) }).then(r => fertig(r.instance), nein); return {}; }, onRuntimeInitialized: () => { dienst = new M.BlockingService({ cacheSize: 0 }); ok(); }, onAbort: nein });
  globalThis.self ??= globalThis; globalThis.importScripts = () => {}; globalThis.location ??= { href: 'file:///' }; const proc = globalThis.process; globalThis.process = undefined; try { vm.runInThisContext(fs.readFileSync(path.join(O, 'bergamot-translator-worker.js'), 'utf8')); } finally { globalThis.process = proc; }   // ohne "process" haelt sich der Kern fuer einen Web-Worker
});
const speicher = (b, n) => { const m = new M.AlignedMemory(b.byteLength, n); m.getByteArrayView().set(new Int8Array(b.buffer, b.byteOffset, b.byteLength)); return m; };
const EINSTELLUNG = `beam-size: 1\nnormalize: 1.0\nword-penalty: 0\ncpu-threads: 0\ngemm-precision: int8shiftAlphaAll\nskip-cost: true\nalignment: soft\nquiet: true\nquiet-translation: true\nmax-length-break: 128\nmini-batch-words: 1024\nworkspace: 128\nmax-length-factor: 2.0\n`;
const T = {
  lade({ paar, dateien }) { if (modelle.has(paar)) return true; const w = new M.AlignedMemoryList(); for (const v of dateien.vocab) w.push_back(speicher(fs.readFileSync(v), 64)); modelle.set(paar, new M.TranslationModel(EINSTELLUNG, speicher(fs.readFileSync(dateien.model), 256), speicher(fs.readFileSync(dateien.lex), 64), w, null)); return true; },
  uebersetze({ paare, texte }) { const ein = new M.VectorString(), o = new M.VectorResponseOptions(), m = paare.map(p => modelle.get(p)); for (const t of texte) { ein.push_back(t); o.push_back({ alignment: false, html: true, qualityScores: false }); } const r = m.length > 1 ? dienst.translateViaPivoting(...m, ein, o) : dienst.translate(m[0], ein, o), aus = texte.map((_, i) => r.get(i).getTranslatedText()); ein.delete(); o.delete(); r.delete(); return aus; },
};
process.parentPort?.on('message', async ({ data: { nr, was, a } }) => { try { await bereit; process.parentPort.postMessage({ nr, r: T[was](a) }); } catch (e) { process.parentPort.postMessage({ nr, fehler: String(e?.message ?? e) }); } });
module.exports = { T, bereit };
