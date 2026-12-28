# KUL-SPAW: strona serwisu opon

Strona internetowa serwisu opon KUL-SPAW Krzysztof Kulpa (Czatkowy 37, 83-110 Tczew) z formularzem,
w którym klient wskazuje dogodny termin i wysyła do serwisu gotową wiadomość przez WhatsApp albo SMS-em. Projekt jest samodzielny: zwykłe pliki
HTML, bez frameworków i bez etapu kompilacji strony.

Stan na 28.12.2026: **wersja próbna pod adresem https://kul-spaw.github.io/**. Na stronie nie ma cen: serwis podaje je
telefonicznie. Strona nie zbiera danych i nie potrzebuje serwera: termin potwierdza serwis przez telefon. Do dnia startu strona ma znacznik `noindex`, więc
wyszukiwarki jej nie pokazują.

## Co jest w repozytorium

| Folder | Co zawiera |
|---|---|
| `site/` | Gotowa strona. Tylko ten folder trafia do internetu. `index.html` to strona, `polityka-prywatnosci.html` to informacja RODO, a `v2/` i `vendor/` to warstwa animacji (efekty i biblioteki). |
| `backend/` | Nieużywane od 28.12.2026: skrypt Google Apps Script do rezerwacji w kalendarzu, możliwość na przyszłość. |
| `animacja/` | Źródła animowanego rysunku „wymiana koła” (sekcja „Robimy też to, czego nie widać”). |
| `tools/` | Skrypty pomocnicze: serwer testowy, odświeżanie skrótów plików, kopia strony w jednym pliku. |
| `tests/` | Testy automatyczne wiadomości z formularza i nieużywanego zaplecza. |
| `docs/` | Dokumentacja: plan publikacji, wdrożenie krok po kroku, bezpieczeństwo i RODO, wyniki testów, utrzymanie. |

## Jak zobaczyć stronę u siebie

Potrzebny jest Python 3 (bez dodatkowych pakietów):

```
python -X utf8 tools/mock_api.py 8795
```

Potem otwórz http://localhost:8795/. Strona sama nic nie wysyła: ostatni przycisk tylko otwiera
WhatsApp albo SMS z gotową wiadomością.

## Najczęstsze zmiany

Godziny otwarcia, czasy usług, numer telefonu i numer do wiadomości są w jednym miejscu: obiekt `CFG` na początku
skryptu w `site/index.html` (szukaj napisu `KONFIGURACJA`). Opis krok po kroku: [docs/UTRZYMANIE.md](docs/UTRZYMANIE.md).

Po zmianie plików w `site/v2` albo `site/vendor` trzeba odświeżyć skróty w ich adresach (dzięki nim
przeglądarki gości pobierają nową wersję):

```
python -X utf8 tools/odswiez_skroty.py
```

## Testy

```
node tests/test_formularza.mjs
node tests/test_zaplecza.mjs
```

Pierwszy sprawdza treść wiadomości we wszystkich kombinacjach odpowiedzi oraz linki WhatsApp i SMS. Drugi dotyczy
nieużywanego zaplecza. Nie potrzebują konta ani internetu.

## Dokumentacja

1. [Plan publikacji](docs/PLAN-PUBLIKACJI.md): co jest zrobione, co zostało i kto to robi.
2. [Wdrożenie krok po kroku](docs/WDROZENIE.md): GitHub Pages, domena, opinie z Google.
3. [Bezpieczeństwo i RODO](docs/BEZPIECZENSTWO.md).
4. [Wyniki testów](docs/WYNIKI-TESTOW.md): użyteczność, dostępność, bezpieczeństwo, szybkość.
5. [Utrzymanie](docs/UTRZYMANIE.md): jak zmieniać treści, godziny, zdjęcia i animację.
6. [Licencje bibliotek](docs/LICENCJE.md).

## Zasady, których strona się trzyma

- Klient zawsze dochodzi do końca formularza: wszędzie jest opcja „Nie wiem”, a jedyne pole obowiązkowe to telefon.
- Opinie są prawdziwe: albo pobierane na żywo z Google, albo karty z imieniem, oceną i linkiem do oryginału.
  Niczego nie dopisujemy i nie kopiujemy cudzych tekstów.
- Na stronie nie ma cen. Serwis podaje je telefonicznie.
- Żadnych haseł ani kluczy w kodzie.
- Klient niczego nie rezerwuje: wskazuje dogodny termin, a serwis go potwierdza albo ustala inny.
