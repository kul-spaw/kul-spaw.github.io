# Licencje bibliotek zewnętrznych

Biblioteki JavaScript nie są pobierane z zewnętrznych serwerów (CDN): leżą w `site/vendor/` i ładuje je
strona (`site/index.html`) razem z własnymi efektami z `site/v2/`.
Wyjątek: czcionki Archivo i Manrope strona pobiera z Google Fonts (licencja SIL Open Font License 1.1).

Rysunek animowany powstaje przy pomocy biblioteki „anatomy kit” (`animacja/kit/`, licencja MIT, tekst w
`animacja/kit/LICENSE`). Na stronę trafia tylko wynik (kod SVG i krótki skrypt), sama biblioteka nie.

| Biblioteka | Wersja | Plik | Licencja | Źródło pliku |
|---|---|---|---|---|
| GSAP | 3.15.1 | `site/vendor/gsap.min.js` | GreenSock Standard „no charge” license | https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/gsap.min.js |
| GSAP ScrollTrigger | 3.15.1 | `site/vendor/ScrollTrigger.min.js` | GreenSock Standard „no charge” license | https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/ScrollTrigger.min.js |
| Lenis | 1.3.30 | `site/vendor/lenis.min.js` | MIT | https://cdn.jsdelivr.net/npm/lenis@1.3.30/dist/lenis.min.js |

## Uwagi

- **GSAP** (z wtyczką ScrollTrigger) jest bezpłatny, także w zastosowaniach komercyjnych, ale to nie jest licencja
  open source typu MIT. Obowiązuje tekst: https://gsap.com/standard-license. Przed dużą zmianą sposobu użycia
  (np. sprzedaż narzędzia konkurencyjnego wobec GSAP) trzeba go przeczytać ponownie.
- **Lenis** (darkroom.engineering): licencja MIT, wymaga zachowania noty o prawach autorskich. Zminifikowany plik
  `lenis.min.js` nie ma jej w nagłówku, dlatego pełny tekst licencji jest przepisany na końcu tego dokumentu
  (źródło: https://cdn.jsdelivr.net/npm/lenis@1.3.30/LICENSE).
- Nagłówek pliku `gsap.min.js` i `ScrollTrigger.min.js` zawiera notę GreenSock; nie wolno jej usuwać.
- Efekty w stylu React Bits (tekst odsłaniany literami, magnetyczny przycisk, reflektor na kartach, przechył 3D,
  taśma reagująca na przewijanie) są **napisane od zera** w `site/v2/efekty.js`. Kod React Bits nie został skopiowany.

## Aktualizacja biblioteki

1. Pobrać nową wersję z oficjalnego pakietu npm (adres jak w tabeli, ze zmienionym numerem wersji).
2. Podmienić plik w `site/vendor/` i poprawić numer wersji w tabeli powyżej.
3. Uruchomić `python -I -X utf8 tools/odswiez_skroty.py` i sprawdzić stronę w przeglądarce (konsola bez błędów).

## Tekst licencji Lenis (MIT)

```
The MIT License

Copyright (c) 2024 darkroom.engineering

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
documentation files (the "Software"), to deal in the Software without restriction, including without limitation
the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and
to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of
the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO
THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF
CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
DEALINGS IN THE SOFTWARE.
```
