// Was Node von Haus aus mitbringt und der Browser nicht
import { Buffer } from 'buffer'; import { INFO } from './nativ.js';
if (!Buffer.prototype.b64u) { // "base64url" kennt das Paket nicht
  Buffer.prototype.b64u = true; const von = Buffer.from, zu = Buffer.prototype.toString;
  Buffer.from = (x, k, n) => k === 'base64url' ? von(String(x).replace(/-/g, '+').replace(/_/g, '/'), 'base64') : von(x, k, n);
  Buffer.prototype.toString = function (k, a, b) { return k === 'base64url' ? zu.call(this, 'base64', a, b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : zu.call(this, k, a, b); };
}
const immer = f => { const c = new MessageChannel(), w = []; c.port1.onmessage = () => { const x = w.shift(); if (x && !x.aus) f(x); }; return x => { w.push(x); c.port2.postMessage(0); return x; }; }, dran = immer(x => x.f(...x.a));
globalThis.setImmediate = (f, ...a) => dran({ f, a }); globalThis.clearImmediate = x => { if (x) x.aus = true; };
const lauscher = {}; globalThis.process = { platform: 'android', env: INFO.test ? { PR01ECT_TEST: '1' } : {}, argv: ['pr01ect'], pid: 1, versions: { chrome: INFO.gecko, electron: INFO.android, node: '24' }, execPath: '/app', resourcesPath: '/app', cwd: () => '/app', on: (n, f) => { (lauscher[n] ??= []).push(f); }, once() {}, kill() {}, exit() {}, nextTick: (f, ...a) => queueMicrotask(() => f(...a)), hrtime: Object.assign(() => [0, 0], { bigint: () => BigInt(Math.round(performance.now() * 1e6)) }), memoryUsage: () => ({ rss: 0 }), stdout: { write() {} }, stderr: { write() {} } };
addEventListener('error', e => { if (e.error) for (const f of lauscher.uncaughtException ?? []) f(e.error); }); addEventListener('unhandledrejection', e => { for (const f of lauscher.unhandledRejection ?? []) f(e.reason); });
globalThis.Buffer = Buffer; export { Buffer }; export const process = globalThis.process, setImmediate = globalThis.setImmediate, clearImmediate = globalThis.clearImmediate;
