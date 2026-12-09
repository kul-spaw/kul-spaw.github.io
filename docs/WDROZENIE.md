# Wdrożenie krok po kroku

Instrukcja dla osoby, która publikuje stronę. Kolejność ma znaczenie: najpierw strona, potem zaplecze rezerwacji,
na końcu dodatki. Każdy krok można sprawdzić od razu.

## 1. Repozytorium i GitHub Pages

Strona ma własne, osobne konto GitHub (nie prywatne konto wykonawcy ani opiekuna). Dzięki temu przekazanie
strony to przekazanie jednego konta (punkt 9).

1. Załóż konto na github.com i utwórz puste repozytorium publiczne. Jeśli nazwiesz je `NAZWA-KONTA.github.io`,
   adres testowy będzie krótki: `https://NAZWA-KONTA.github.io/`. Przy innej nazwie adres ma dopisek:
   `https://NAZWA-KONTA.github.io/NAZWA-REPOZYTORIUM/`.
2. Wgraj zawartość tego folderu na gałąź `main`.
3. W repozytorium wejdź w Settings, potem Pages, i w polu Source wybierz **GitHub Actions**.
4. Zakładka Actions pokaże przebieg „Publikacja strony”. Po zielonym znaczku strona jest pod adresem z kroku 1.

To jest **adres testowy**: strona ma znacznik `noindex`, więc wyszukiwarki jej nie pokazują, ale otworzy ją
każdy, kto dostanie link.

Publikowany jest tylko folder `site/`. Przed publikacją automat uruchamia testy zaplecza; gdy nie przejdą,
strona się nie zaktualizuje.

## 2. Domena

1. Kup domenę u dowolnego rejestratora (dostępność nazwy trzeba sprawdzić u niego).
2. W Settings, Pages wpisz ją w polu Custom domain. GitHub pokaże, jakie rekordy DNS ustawić
   (rekord CNAME dla `www` oraz rekordy A dla domeny głównej).
3. Po kilkunastu minutach zaznacz Enforce HTTPS.
4. W nagłówku `site/index.html` dopisz trzy wiersze z pełnym adresem domeny (dziś ich nie ma, bo adres nie był znany):
   `<link rel="canonical" href="https://twojadomena.pl/">`, `<meta property="og:url" content="https://twojadomena.pl/">`
   oraz `<meta property="og:image" content="https://twojadomena.pl/img/slajd1.jpg">`. W danych strukturalnych (wiersz
   `application/ld+json`) dopisz pole `"url"`. Dzięki temu link wklejony na Facebooku pokaże zdjęcie i opis.

## 3. Zaplecze rezerwacji (Google Apps Script)

Robi się to **na koncie Google serwisu**, bo skrypt pisze do jego kalendarza i wysyła pocztę w jego imieniu.

1. Wejdź na script.google.com, kliknij Nowy projekt i nazwij go „KUL-SPAW rezerwacje”.
2. Usuń przykładowy kod i wklej całą zawartość `backend/Code.gs`.
3. W Ustawieniach projektu zaznacz „Pokaż plik manifestu appsscript.json w edytorze”, otwórz ten plik
   i zastąp jego treść zawartością `backend/appsscript.json`.
4. W Ustawieniach projektu, w części „Właściwości skryptu”, dodaj ustawienia z tabeli poniżej.
5. W edytorze wybierz funkcję `testKonfiguracji` i kliknij Uruchom. Google poprosi o zgodę na dostęp do kalendarza
   i wysyłanie poczty. W dzienniku pojawi się nazwa kalendarza, wolne terminy i wynik próbnych powiadomień.
6. Uruchom raz funkcję `wlaczPorzadki`. Zakłada codzienne usuwanie danych starszych niż 90 dni.
7. Kliknij Wdróż, Nowe wdrożenie, typ „Aplikacja internetowa”. Ustaw: wykonuj jako **Ja**, dostęp **Każdy**.
8. Skopiuj adres kończący się na `/exec`.
9. W `site/index.html` wpisz go w `CFG.api` i zapisz.

Po każdej zmianie kodu skryptu: Wdróż, Zarządzaj wdrożeniami, ikona ołówka, Wersja: Nowa. Adres się nie zmienia.

### Właściwości skryptu

| Nazwa | Czy wymagana | Co wpisać |
|---|---|---|
| `KALENDARZ_ID` | nie | Identyfikator kalendarza na rezerwacje. Puste = główny kalendarz konta. Zalecany osobny kalendarz „Rezerwacje”. |
| `EMAIL_SERWISU` | nie | Adres, na który przychodzą powiadomienia. Puste = adres konta, na którym działa skrypt. |
| `EMAIL_DO_KLIENTA` | nie | `nie` wyłącza e-mail z potwierdzeniem dla klienta. Domyślnie włączony, gdy klient poda adres. |
| `SMSAPI_TOKEN` | nie | Token z panelu SMSAPI.pl. Bez niego SMS-y są wyłączone. |
| `SMS_NUMER` | razem z tokenem | Numer serwisanta w formacie `48605238916`. |
| `SMS_NADAWCA` | nie | Nazwa nadawcy zatwierdzona w panelu SMSAPI. |
| `SMS_DO_KLIENTA` | nie | `tak` włącza SMS z potwierdzeniem do klienta (każdy SMS kosztuje). |
| `WHATSAPP_NUMER` | nie | Numer serwisanta dla CallMeBot, w formacie `48605238916`. |
| `WHATSAPP_KLUCZ` | razem z numerem | Klucz otrzymany od CallMeBot. |
| `ARKUSZ_ID` | nie | Identyfikator arkusza Google na rejestr zgłoszeń. Puste = bez rejestru. |
| `TURNSTILE_SEKRET` | nie | Tajny klucz Cloudflare Turnstile. Ustawiony = zaplecze wymaga CAPTCHA. |

Tych wartości nie wpisuje się nigdzie indziej: ani w kodzie, ani w repozytorium.

### Limity bezpłatnego konta Google

Bezpłatne konto Google pozwala skryptowi wysłać około 100 e-maili na dobę. Dla serwisu to wystarcza z dużym
zapasem (kod sam ogranicza przyjmowanie zgłoszeń do 40 na dobę). Aktualne wartości: strona „Quotas for Google Services”.

## 4. SMS dla serwisanta (opcjonalnie, płatne)

1. Załóż konto na smsapi.pl i doładuj je (usługa przedpłacona, cennik w panelu).
2. W panelu wygeneruj token API (OAuth) z uprawnieniem do wysyłania SMS.
3. Wpisz `SMSAPI_TOKEN` i `SMS_NUMER` we Właściwościach skryptu, uruchom `testKonfiguracji`.

SMS do serwisanta nie zawiera polskich znaków i mieści się w 160 znakach, więc liczy się jako jedna wiadomość.

## 5. WhatsApp dla serwisanta (opcjonalnie, bezpłatne)

CallMeBot to darmowa usługa osoby trzeciej, bez gwarancji działania. Dlatego wiadomość WhatsApp zawiera tylko
termin i rodzaj usługi, bez danych klienta. Szczegóły zawsze są w e-mailu i w kalendarzu.

1. Na stronie callmebot.com znajdź instrukcję „WhatsApp API” (aktualny numer bota bywa zmieniany).
2. Z telefonu serwisanta wyślij do bota wiadomość aktywacyjną podaną w instrukcji. Bot odeśle klucz.
3. Wpisz `WHATSAPP_NUMER` i `WHATSAPP_KLUCZ`, uruchom `testKonfiguracji`.

## 6. Opinie na żywo z Google (opcjonalnie)

Bez klucza strona pokazuje karty zapisane w pliku (imię, ocena, link do oryginału). Z kluczem przeglądarka gościa
sama pobiera aktualną ocenę i do pięciu opinii z Google. Nie zużywa to żadnych limitów sztucznej inteligencji.

1. W console.cloud.google.com utwórz projekt, podepnij konto rozliczeniowe i włącz dwie usługi:
   „Maps JavaScript API” oraz „Places API (New)”.
2. Utwórz klucz API. Ogranicz go: aplikacje, tylko adres strony (np. `https://twojadomena.pl/*`);
   interfejsy, tylko dwie usługi z punktu 1.
3. Ustaw dzienny limit zapytań (Quotas), np. 200 dziennie, żeby rachunek nie mógł urosnąć.
4. Wpisz klucz w `CFG.google.klucz` w `site/index.html`.

Klucz jest widoczny w kodzie strony. To normalne dla tej usługi, dlatego ograniczenie do adresu strony z punktu 2
jest obowiązkowe. Koszt zależy od aktualnego cennika Google Maps Platform; strona zapamiętuje wynik na czas wizyty,
więc jedno wejście to najwyżej jedno zapytanie.

## 7. Ochrona przed botami (opcjonalnie)

Formularz ma już pułapkę na boty i limity po stronie zaplecza. Gdyby mimo to pojawił się spam:

1. W panelu Cloudflare (bezpłatne konto) dodaj witrynę w usłudze Turnstile.
2. Klucz witryny wpisz w `CFG.turnstile` w `site/index.html`.
3. Klucz tajny wpisz jako `TURNSTILE_SEKRET` we Właściwościach skryptu i wdróż nową wersję.

## 8. Przełączenie z wersji pokazowej na prawdziwą

1. `CFG.api` zawiera adres zaplecza (krok 3).
2. Lista usług i godziny otwarcia są potwierdzone przez właściciela.
3. Pasek „Wersja robocza do pokazania” i dopisek w stopce znikają same, gdy `CFG.api` jest ustawione.
   Sprawdź to po publikacji; jeśli zostały, usuń elementy `wersjaDemo` i `stopkaDemo` z `site/index.html`.
4. Zrób próbną rezerwację z telefonu. Sprawdź: wydarzenie w kalendarzu, e-mail, SMS lub WhatsApp, a potem to,
   że zajęty termin zniknął ze strony (do minuty).
5. Usuń próbne wydarzenie z kalendarza.
6. Usuń z nagłówka `site/index.html` wiersz `<meta name="robots" content="noindex">` razem z komentarzem nad nim.
   Od tej chwili wyszukiwarki mogą pokazywać stronę.

## 9. Przekazanie konta GitHub

Konto, na którym leży strona, jest osobne i służy tylko jej. Przekazanie właścicielowi (albo osobie, którą wskaże):

1. Nowa osoba podaje swój adres e-mail. W ustawieniach konta (Settings, Emails) dodaj go, potwierdź z jej skrzynki,
   ustaw jako główny i usuń stary adres.
2. Nowa osoba ustawia własne hasło (Settings, Password and authentication) i włącza logowanie dwuetapowe.
   Kody zapasowe zapisuje u siebie.
3. W Settings, Sessions oraz Applications usuń stare sesje i dostępy, których nowa osoba nie rozpoznaje.

Inna droga: nowa osoba zakłada własne konto, a repozytorium przenosi się do niej (Settings repozytorium, Danger Zone,
Transfer ownership). Po przeniesieniu trzeba ponownie włączyć GitHub Pages (punkt 1) i sprawdzić domenę (punkt 2).
