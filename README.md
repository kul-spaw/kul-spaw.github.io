# KUL-SPAW: strona serwisu opon z rezerwacją terminu

Strona internetowa serwisu opon KUL-SPAW Krzysztof Kulpa (Czatkowy 37, 83-110 Tczew) z formularzem
rezerwacji terminu, który kończy się wpisem w kalendarzu serwisu. Projekt jest samodzielny: zwykłe pliki
HTML, bez frameworków i bez etapu kompilacji strony.

Stan na 9.12.2026: **wersja zero, do pokazania właścicielowi**. Na stronie nie ma cen: serwis podaje je
telefonicznie. Zakres usług jest do potwierdzenia, a formularz działa w trybie pokazowym (nic nie wysyła),
dopóki nie zostanie podłączone zaplecze rezerwacji. Do dnia startu strona ma znacznik `noindex`, więc
wyszukiwarki jej nie pokazują.

## Co jest w repozytorium

| Folder | Co zawiera |
|---|---|
| `site/` | Gotowa strona. Tylko ten folder trafia do internetu. `index.html` to strona, `polityka-prywatnosci.html` to informacja RODO, a `v2/` i `vendor/` to warstwa animacji (efekty i biblioteki). |
| `backend/` | Zaplecze rezerwacji: skrypt Google Apps Script (`Code.gs`) i jego manifest. Wkleja się go na koncie Google serwisu. |
| `animacja/` | Źródła animowanego rysunku „wymiana koła” (sekcja „Robimy też to, czego nie widać”). |
| `tools/` | Skrypty pomocnicze: serwer testowy, odświeżanie skrótów plików, kopia strony w jednym pliku. |
| `tests/` | Testy automatyczne zaplecza rezerwacji. |
| `docs/` | Dokumentacja: plan publikacji, wdrożenie krok po kroku, bezpieczeństwo i RODO, wyniki testów, utrzymanie. |

## Jak zobaczyć stronę u siebie

Potrzebny jest Python 3 (bez dodatkowych pakietów):

```
python -X utf8 tools/mock_api.py 8795
```

Potem otwórz http://localhost:8795/. Serwer podaje stronę i udaje zaplecze rezerwacji, więc można przejść
całą ścieżkę bez wysyłania czegokolwiek. Tryb „na żywo” włącza się w konsoli przeglądarki: `CFG.api = "/api"`.

## Najczęstsze zmiany

Godziny otwarcia, czasy usług, numer telefonu i adres zaplecza są w jednym miejscu: obiekt `CFG` na początku
skryptu w `site/index.html` (szukaj napisu `KONFIGURACJA`). Opis krok po kroku: [docs/UTRZYMANIE.md](docs/UTRZYMANIE.md).

Po zmianie plików w `site/v2` albo `site/vendor` trzeba odświeżyć skróty w ich adresach (dzięki nim
przeglądarki gości pobierają nową wersję):

```
python -X utf8 tools/odswiez_skroty.py
```

## Testy

```
node tests/test_zaplecza.mjs
```

23 sprawdzenia logiki rezerwacji (podwójna rezerwacja, limity, walidacja, treść powiadomień). Testy działają na
atrapach usług Google, więc nie potrzebują konta ani internetu.

## Dokumentacja

1. [Plan publikacji](docs/PLAN-PUBLIKACJI.md): co jest zrobione, co zostało i kto to robi.
2. [Wdrożenie krok po kroku](docs/WDROZENIE.md): GitHub Pages, domena, zaplecze rezerwacji, SMS, WhatsApp, opinie z Google.
3. [Bezpieczeństwo i RODO](docs/BEZPIECZENSTWO.md).
4. [Wyniki testów](docs/WYNIKI-TESTOW.md): użyteczność, dostępność, bezpieczeństwo, szybkość.
5. [Utrzymanie](docs/UTRZYMANIE.md): jak zmieniać treści, godziny, zdjęcia i animację.
6. [Licencje bibliotek](docs/LICENCJE.md).

## Zasady, których strona się trzyma

- Klient zawsze dochodzi do końca formularza: wszędzie jest opcja „Nie wiem”, a jedyne pole obowiązkowe to telefon.
- Opinie są prawdziwe: albo pobierane na żywo z Google, albo karty z imieniem, oceną i linkiem do oryginału.
  Niczego nie dopisujemy i nie kopiujemy cudzych tekstów.
- Na stronie nie ma cen. Serwis podaje je telefonicznie.
- Żadnych haseł ani kluczy w kodzie. Tajne ustawienia zaplecza są we „Właściwościach skryptu” na koncie Google.
