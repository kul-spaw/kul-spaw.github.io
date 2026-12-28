# Wyniki testów

Testy z 5.12.2026. Cztery niezależne przeglądy (telefon, komputer z dostępnością i treścią, bezpieczeństwo,
warstwa animacji), potem poprawki i ponowne sprawdzenie w przeglądarce.

**Zmiany z 9.12.2026 (wersja zero).** Ze strony i z formularza rezerwacji zniknęły ceny, a wersja z animacjami
(w testach nazywana „wersją 2”) została jedyną wersją strony. Po zmianie sprawdzono ponownie: sześć kroków
formularza na komputerze i na ekranie telefonu, wygląd sekcji usług, konsolę przeglądarki (bez błędów)
oraz 23 testy zaplecza. Liczby w tabeli szybkości pochodzą z 5.12.2026; plik strony ma dziś 453 KB
(104 KB po kompresji) i zawsze ładuje biblioteki animacji.

## Podsumowanie

| Obszar | Znalezione | Poprawione | Zostało |
|---|---|---|---|
| Bezpieczeństwo | 12 | 11 | 1 (czcionki z własnego serwera, czeka na zgodę na pobranie plików) |
| Telefon (375 px) | 12 | 10 | 2 (długość strony, znacznik „otwarte teraz” w banerze) |
| Komputer, dostępność, treść | 15 | 14 | 1 (kolejność sekcji „Jak to działa”) |
| Zaplecze rezerwacji | 23 sprawdzenia automatyczne | wszystkie przechodzą | wdrożenie na prawdziwym koncie Google |

## Bezpieczeństwo

Znalezione i poprawione:

1. Brak limitów zgłoszeń: dodane limity na numer, na godzinę i na dobę oraz opcjonalna CAPTCHA.
2. Możliwość rozsyłania e-maili i SMS-ów na dowolne adresy: sufit dzienny e-maili, SMS do klienta domyślnie wyłączony, odrzucanie numerów o podwyższonej opłacie.
3. Wstrzykiwanie tekstu do powiadomień przez imię i cenę: ścisłe filtry.
4. Daty spoza kalendarza (np. 31 lutego) przechodziły walidację: poprawione.
5. Lista terminów bez pamięci podręcznej (ryzyko wyczerpania limitów Google): pamięć na 60 sekund, czyszczona po każdej rezerwacji.
6. Dane klienta wysyłane do CallMeBot: usunięte, zostaje termin i usługa.
7. Brak informacji RODO i terminu usuwania danych: klauzula przy formularzu, polityka prywatności, automat usuwający po 90 dniach.
8. Mapa Google ładowana bez pytania: teraz dopiero po kliknięciu.
9. Brak polityki CSP i ochrony przed ramkami: dodane.
10. Nieobsłużone wyjątki zaplecza: każdy błąd daje czytelną odpowiedź.
11. Zbyt luźne sprawdzanie linków do opinii: tylko domeny Google.
12. Serwer testowy z otwartym CORS: przepisany, strona i atrapa zaplecza działają pod jednym adresem.

Zostało: czcionki nadal pochodzą z Google Fonts. Jest to opisane w polityce prywatności.

## Telefon

Poprawione: przyciski kroku 4 zasłonięte dolnym paskiem (pasek chowa się, gdy widać baner albo kalkulator), zdjęcie
bramy wysokie na półtora ekranu, przyklejony nagłówek zasłaniający kartę po przejściu z odnośnika, cena widoczna
dopiero w kroku 4 (teraz „od 80 zł” od pierwszego kroku), komunikat o błędnym telefonie niegasnący po poprawce,
zawijający się przycisk wysyłki, zajęty termin wyglądający jak wolny po odmowie, opinie bez przesuwania palcem,
zbyt małe cele dotyku (teraz co najmniej 44 px), przycisk „Dalej” na całą szerokość.

Zostało: strona jest długa (świadoma decyzja, bo każda sekcja odpowiada na inne pytanie klienta) i nie ma
w banerze znacznika „otwarte teraz”.

## Komputer, dostępność, treść

Poprawione: fokus klawiatury ginący po każdym kroku kalkulatora, ruch bez możliwości zatrzymania (przyciski pauzy
banera i animacji), animacje w pseudoelementach mimo ustawienia „ogranicz ruch”, kontrast pomarańczowych napisów
na jasnym tle, galeria niedostępna z klawiatury (teraz Enter i Spacja otwierają zdjęcie, fokus zostaje w oknie
i wraca po zamknięciu), dopłaty pokazywane przy usługach, których nie dotyczą, obietnice bez pokrycia
(„w 30 sekund” zmienione na „w minutę”, usunięta obietnica SMS-a dla klienta), zbyt mocne zdanie o konkurencji,
nieścisły opis sekcji opinii, podstawy SEO (opis, dane strukturalne, Open Graph, ikona), przycisk „Zadzwoń”
wchodzący pod kartę kalkulatora przy szerokości około 1024 px.

Zostało: sekcja „Jak to działa” mogłaby stać wyżej. Hasło „bez kolejki” wymaga potwierdzenia przez właściciela.

## Ponowne sprawdzenie po poprawkach

Sprawdzone w przeglądarce 5.12.2026:

- Formularz w trybie pokazowym: sześć kroków od auta do potwierdzenia (ceny, które wtedy pokazywał, usunięto 9.12.2026).
- Formularz w trybie „na żywo” na serwerze testowym: pobranie terminów, odmowa „termin zajęty” (termin zostaje
  oznaczony jako zajęty, dane klienta nie giną), udana rezerwacja, treść zgłoszenia po stronie serwera.
- Klawiatura: fokus po każdym kroku zostaje w formularzu; galeria otwiera się i zamyka z klawiatury.
- Pauza animacji: zatrzymuje, wznawia, animacja stoi poza ekranem i po powrocie rusza tylko wtedy, gdy nie jest zatrzymana.
- Mapa: ramka Google powstaje dopiero po kliknięciu. Zero naruszeń polityki CSP, konsola bez błędów.
- Szerokości 375, 1024 i 1280 px: brak poziomego przewijania.

## Szybkość

Pomiar w Chrome bez okna, lokalnie (bez opóźnień sieci, więc czasy są orientacyjne; liczą się wagi i kolejność).

| Co | Przed | Po |
|---|---|---|
| `index.html` | 447 KB | 447 KB (103 KB po kompresji gzip, którą GitHub Pages włącza sam) |
| Logo w nagłówku | 91 KB | 19 KB |
| Zdjęcie bramy | 404 KB | 253 KB |
| Zdjęcia banera przy starcie | 3 zdjęcia, 945 KB | 1 zdjęcie, 276 KB (dwa kolejne dociągane po załadowaniu strony) |
| Dane potrzebne do pierwszego ekranu | około 1,3 MB | około 0,6 MB plus czcionki |
| Przesunięcia układu (CLS) | | 0,017 z animacjami (0,001 bez nich); próg „dobrze” to 0,1 |

Największy element pierwszego ekranu (LCP) to zdjęcie banera; ma teraz najwyższy priorytet pobierania.
Film (3,2 MB) pobiera się dopiero, gdy klient do niego dojdzie. Biblioteki animacji to dodatkowe 156 KB (około 58 KB po kompresji).

Co jeszcze można zyskać (nieobowiązkowe):

- Zdjęcia w formacie WebP: prawie 40% mniej (łącznie około 0,6 MB na całej stronie).
- Animacja to 324 KB kodu SVG w pliku strony. Można ją doładowywać osobno, gdy klient przewinie w jej okolice;
  pierwszy ekran pojawi się wtedy szybciej na słabszych telefonach.
- Czcionki z własnego serwera: dwa połączenia mniej.

## Czego nie dało się sprawdzić bez publikacji

- PageSpeed Insights i Lighthouse na prawdziwym adresie (warto zrobić zaraz po publikacji).
- Prawdziwe telefony, zwłaszcza iPhone z Safari, i czytniki ekranu (VoiceOver, TalkBack, NVDA).
- Zaplecze na prawdziwym koncie Google: testy przeszły na atrapach usług, ale e-mail, SMS i WhatsApp nie zostały
  jeszcze wysłane ani razu naprawdę. Służy do tego funkcja `testKonfiguracji`.
- Animacje: płynność na prawdziwym telefonie i zachowanie przy systemowym ustawieniu „ogranicz ruch”.
