# -*- coding: utf-8 -*-
"""Odświeża skróty (?v=...) przy adresach plików efektów w site/index.html.

Strona ładuje własne pliki z site/v2 (efekty) i site/vendor (biblioteki GSAP, ScrollTrigger, Lenis).
Do każdego adresu dopisany jest skrót zawartości pliku, żeby przeglądarka gościa nie trzymała
starej wersji po aktualizacji. Uruchamiać po każdej zmianie plików w site/v2 albo site/vendor:

    python -I -X utf8 tools/odswiez_skroty.py

Skrypt zmienia w index.html wyłącznie te skróty. Można go uruchamiać dowolną liczbę razy.
"""
import hashlib
import pathlib
import re
import sys

KATALOG = pathlib.Path(__file__).resolve().parent.parent / "site"
STRONA = KATALOG / "index.html"
WZORZEC = re.compile(r'(href|src)="((?:v2|vendor)/[^"?]+)(?:[?]v=[0-9a-f]+)?"')


def main():
    with open(STRONA, encoding="utf-8", newline="") as f:      # newline="": końce linii zostają takie jak w pliku
        html = f.read()
    znalezione = []

    def podmien(m):
        plik = KATALOG / m.group(2)
        if not plik.is_file():
            sys.exit(f"BŁĄD: index.html odwołuje się do site/{m.group(2)}, a takiego pliku nie ma.")
        skrot = hashlib.sha256(plik.read_bytes()).hexdigest()[:8]
        znalezione.append(f"{m.group(2)}?v={skrot}")
        return f'{m.group(1)}="{m.group(2)}?v={skrot}"'

    nowy = WZORZEC.sub(podmien, html)
    if len(znalezione) != 5:
        sys.exit(f"BŁĄD: oczekiwałem 5 odwołań do plików z v2/ i vendor/, jest {len(znalezione)}. Sprawdź index.html.")
    if nowy != html:
        with open(STRONA, "w", encoding="utf-8", newline="") as f:
            f.write(nowy)
    print(("Zaktualizowano" if nowy != html else "Bez zmian") + ": " + ", ".join(znalezione))


if __name__ == "__main__":
    main()
