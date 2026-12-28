"""Składa stronę w jeden plik HTML (zdjęcia, film, style i skrypty w środku), do pokazania na telefonie bez serwera.

Uruchomienie:  python -X utf8 tools/zbuduj_jeden_plik.py [plik_wynikowy.html]
Domyślnie zapisuje dist/kul-spaw-jeden-plik.html (folder dist nie trafia do repozytorium).
Film bierze w lżejszej wersji (media/rolka-sd.mp4). Odnośnik do polityki prywatności w takiej kopii nie działa.
"""
import base64
import os
import re
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(REPO, "site")
ZRODLO = sys.argv[2] if len(sys.argv) > 2 else "index.html"
TYPY = {".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".mp4": "video/mp4"}

s = open(os.path.join(SITE, ZRODLO), encoding="utf-8", newline="").read()
pamiec = {}


def tekst(sciezka):
    return open(os.path.join(SITE, sciezka), encoding="utf-8").read()


def dane(sciezka):
    plik = os.path.join(SITE, sciezka.replace("media/rolka-h264.mp4", "media/rolka-sd.mp4"))
    return "data:" + TYPY[os.path.splitext(plik)[1]] + ";base64," + base64.b64encode(open(plik, "rb").read()).decode()


def podmien(m):
    sciezka = m.group(2)
    if sciezka not in pamiec:
        pamiec[sciezka] = dane(sciezka)
    return m.group(1) + '="' + pamiec[sciezka] + '"'


# zdjęcie banera wczytywane z wyprzedzeniem byłoby w pliku dwa razy, więc ten wiersz pomijamy
s = re.sub(r'<link rel="preload" as="image"[^>]*>\r?\n?', "", s)
# warstwa efektów: własne arkusze stylów i skrypty (v2/, vendor/) wklejamy do środka
s, style = re.subn(r'<link rel="stylesheet" href="((?:v2|vendor)/[^"?]+)(?:\?[^"]*)?">',
                   lambda m: "<style>" + tekst(m.group(1)) + "</style>", s)
s, skrypty = re.subn(r'<script src="((?:v2|vendor)/[^"?]+)(?:\?[^"]*)?"></script>',
                     lambda m: "<script>" + tekst(m.group(1)).replace("</script", r"<\/script") + "</script>", s)
# zdjęcia i film (także odroczone data-src) zamieniamy na dane wpisane w plik
s, ile = re.subn(r'(src|poster|href)="((?:img|media)/[^"?]+)"', podmien, s)
if not ile:
    sys.exit("BŁĄD: nie znaleziono żadnego odwołania do img/ ani media/. Plik wynikowy nie powstał.")

wynik = sys.argv[1] if len(sys.argv) > 1 else os.path.join(REPO, "dist", "kul-spaw-jeden-plik.html")
os.makedirs(os.path.dirname(os.path.abspath(wynik)), exist_ok=True)
open(wynik, "w", encoding="utf-8", newline="").write(s)
print("wklejono:", ile, "odwołań do", len(pamiec), "plików,", style, "arkuszy stylów,", skrypty, "skryptów; rozmiar",
      round(len(s) / 1048576, 1), "MB ->", wynik)
