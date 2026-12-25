"""Trennt die Unterschrift einer App von ihrem Inhalt (nimm) und setzt sie an anderer Stelle wieder an (setze).
nimm <wegwerf-signiert.apk> <richtig-signiert.apk> <aus.json>    setze <wegwerf-signiert.apk> <ein.json> <aus.apk>"""
import base64, hashlib, json, sys

art, a, b, c = sys.argv[1:]
lies = lambda p: open(p, "rb").read()
if art == "nimm":
    x, y = lies(a), lies(b)
    lo, hi = 0, min(len(x), len(y))
    while lo < hi:
        m = (lo + hi + 1) // 2
        lo, hi = (m, hi) if x[:m] == y[:m] else (lo, m - 1)
    assert len(y) - lo < 3e5, "Der Inhalt unterscheidet sich"
    json.dump({"bis": lo, "sha256": hashlib.sha256(y).hexdigest(), "rest": base64.b64encode(y[lo:]).decode()}, open(c, "w"))
else:
    d = json.load(open(b))
    y = lies(a)[: d["bis"]] + base64.b64decode(d["rest"])
    assert hashlib.sha256(y).hexdigest() == d["sha256"], "Die Unterschrift gehoert zu einem anderen Bau"
    open(c, "wb").write(y)
