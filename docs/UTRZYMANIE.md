# Utrzymanie strony

Dla osoby, która opiekuje się stroną po publikacji. Do większości zmian wystarczy edytor tekstu.

## Zmiana godzin, czasów usług i telefonu

Wszystko jest w obiekcie `CFG` na początku skryptu w `site/index.html` (szukaj: `KONFIGURACJA`).

| Co | Gdzie |
|---|---|
| Numer telefonu | `CFG.telefon` oraz odnośniki `tel:` w treści strony (szukaj: `605`) |
| Czas wizyty (minuty), od niego zależą godziny do wyboru | `CFG.okno` |
| Numer, na który idą wiadomości z formularza | `CFG.whatsapp` (format `48605238916`) |
| Treść wiadomości do serwisu | funkcja `wiadomosc()` |
| Godziny otwarcia | `CFG.godziny` (1 = poniedziałek, 6 = sobota) |

**Uwaga:** godziny i czasy usług są zapisane w dwóch miejscach: w `CFG` na stronie i w `USTAWIENIA`
w `backend/Code.gs`. Muszą być takie same. Po zmianie w `Code.gs` trzeba wdrożyć nową wersję skryptu
(`WDROZENIE.md`, punkt 3). Godziny pokazane w sekcji „Dojazd i godziny” to zwykły tekst w HTML; też wymagają poprawki.

Po zmianie w `backend/Code.gs` uruchom testy:

```
node tests/test_formularza.mjs
node tests/test_zaplecza.mjs
```

## Ceny

Na stronie nie ma cen: serwis podaje je telefonicznie (decyzja z 9.12.2026). Mówią o tym dwa miejsca
w `site/index.html`: wstęp sekcji „Usługi serwisu” i dolny pasek formularza (szukaj: `O cenę zapytaj`).
Gdyby ceny miały wrócić, najprościej dopisać je w kartach usług (elementy `article class="usluga"`).

## Dzień wolny, urlop, wizyta umówiona telefonicznie

Nie trzeba dotykać strony. Wystarczy wpisać wydarzenie w kalendarzu Google serwisu. Strona przestanie pokazywać
ten czas jako wolny (najpóźniej po minucie).

## Zdjęcia

Pliki są w `site/img/`. Podmiana: nowy plik o tej samej nazwie i podobnych proporcjach. Zdjęcia banera to
`slajd1.jpg`, `slajd2.jpg`, `pickup.jpg` (szerokość 1600 px wystarcza). Punkt ostrości każdego slajdu ustawia
`--poz` przy znaczniku `img` (np. `62% 22%`: od lewej, od góry).

Galeria „Tak wygląda nasza praca”: nowe zdjęcia bierzemy z profilu serwisu w Google i tylko te, które wstawił serwis.
Zdjęć klientów nie używamy bez ich zgody. Tablice rejestracyjne muszą być zasłonięte.

Film: `site/media/rolka-h264.mp4`. Musi być w formacie H.264 z dźwiękiem AAC, bo wiele telefonów (zwłaszcza iPhone) nie
odtwarza VP9; pilnuje tego test. `rolka.mp4` to oryginał w VP9, strona go nie używa. Lżejsza kopia `rolka-sd.mp4` służy
tylko do wersji w jednym pliku.

## Opinie

Z kluczem Google (`WDROZENIE.md`, punkt 6) ocena, liczba opinii i opinie pobierają się same przy każdym wejściu.
Bez klucza ocenę i liczbę opinii pokazuje wizytówka osadzona prosto z Google, więc też są zawsze aktualne. Obok są karty
z tablicy `OPINIE` w `site/index.html`: streszczenia prawdziwych opinii z imieniem autora. Liczby opinii nigdzie nie wpisujemy
ręcznie. Jedyna ręczna wartość to „5,0” na górze strony (szukaj `data-g="ocena"`): popraw ją, gdy zmieni się ocena w Google.

## Animacja „wymiana koła”

Źródła: `animacja/build.mjs` (widok stanowiska) i `animacja/zblizenie.mjs` (zbliżenie na piastę).
Biblioteka rysunku leży w `animacja/kit/` (licencja MIT), więc potrzebny jest tylko Node.js 20 lub nowszy.

```
cd animacja
node build.mjs
python -X utf8 wstaw.py
```

`wstaw.py` wkleja wynik do `site/index.html` między znaczniki `ANIMACJA:START` i `ANIMACJA:END`
(oraz style i skrypt między `ISO:` i `FIGURA:`). Tych znaczników nie wolno usuwać.
Podgląd jednej klatki: `animacja/podglad.html?klatka=7.9` (liczba to sekunda filmu, cały trwa 35 s).

## Animacje strony (płynne przewijanie, efekty)

Efekty są w `site/v2/efekty.js` i `site/v2/efekty.css`, a biblioteki (GSAP, ScrollTrigger, Lenis) w `site/vendor/`.
Strona włącza je klasą `v2` przy znaczniku `<html>` w pierwszych wierszach `site/index.html`.

Po zmianie któregoś z tych plików uruchom:

```
python -X utf8 tools/odswiez_skroty.py
```

Skrypt odświeża skróty `?v=...` w adresach plików, żeby przeglądarki gości pobrały nową wersję.

Gdy biblioteki się nie załadują, wystąpi błąd albo gość ma w systemie włączone „ogranicz ruch”, strona działa
dalej, tylko bez tych efektów. Żeby wyłączyć je na stałe, wystarczy usunąć `class="v2"` ze znacznika `<html>`.

## Kopia w jednym pliku (do pokazania bez internetu)

```
python -X utf8 tools/zbuduj_jeden_plik.py
```

Wynik: `dist/kul-spaw-jeden-plik.html`. Plik zawiera zdjęcia i film, można go wysłać i otworzyć na telefonie.
Folder `dist/` nie trafia do repozytorium.

## Gdy coś nie działa

| Objaw | Co sprawdzić |
|---|---|
| Klient mówi, że wysłał wiadomość, a jej nie ma | Strona tylko otwiera WhatsApp albo SMS. Klient musi tam nacisnąć Wyślij. Sprawdź też folder „Prośby o wiadomość” i spam w telefonie. |
| Nowa usługa zewnętrzna (np. inny odtwarzacz) nie ładuje się | Dopisz jej adres do polityki CSP w nagłówku `site/index.html`. |
| Po zmianie nic się nie zmieniło na stronie | GitHub Pages trzyma kopię przez około 10 minut. Sprawdź też zakładkę Actions: czy publikacja się udała. |
