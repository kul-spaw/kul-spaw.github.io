"""Wstawia zbudowaną animację (figura.html, figura.js, iso.css) do ../site/index.html między znaczniki.
Uruchomienie po każdym `node build.mjs`:  python -I -X utf8 wstaw.py
"""
import os, re
TU = os.path.dirname(os.path.abspath(__file__))
czytaj = lambda n: open(os.path.join(TU, n), encoding="utf-8", newline="").read()
P = os.path.join(TU, "..", "site", "index.html")
s = open(P, encoding="utf-8", newline="").read()


def miedzy(tekst, start, koniec, nowe):
    a = tekst.index(start) + len(start)
    b = tekst.index(koniec, a)
    return tekst[:a] + nowe + tekst[b:]


s = miedzy(s, "/* ISO:START */", "/* ISO:END */", czytaj("iso.css"))
s = miedzy(s, "<!-- ANIMACJA:START -->", "<!-- ANIMACJA:END -->", czytaj("figura.html"))
s = miedzy(s, "/* FIGURA:START */", "/* FIGURA:END */", czytaj("figura.js").replace("</script", "<\\/script"))
open(P, "w", encoding="utf-8", newline="").write(s)
print("wstawiono animację do site/index.html,", len(s) // 1024, "KB")
