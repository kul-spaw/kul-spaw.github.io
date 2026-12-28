# Plan publikacji

Stan na 28.12.2026: **wersja zero** działa pod adresem testowym https://kul-spaw.github.io/ i jest gotowa do pokazania
właścicielowi serwisu.
Pod docelowy adres trafi po jego uwagach i po wykonaniu kroków z tej listy.

## Założenia

- Strona ma własne, osobne konto GitHub i własne repozytorium. Konto zakłada wykonawca, a po starcie przekazuje je
  właścicielowi serwisu albo osobie, którą właściciel wskaże. Konto nie jest powiązane z żadną inną firmą.
- Na stronie nie ma cen: serwis podaje je telefonicznie (decyzja z 9.12.2026). Ceny można dopisać później.
- Jest jedna wersja wyglądu: z płynnym przewijaniem i animacjami. Gdy animacje nie mogą ruszyć (stary telefon,
  systemowe „ogranicz ruch”), strona działa dalej, tylko spokojniej.
- Zaplecze rezerwacji działa na koncie Google serwisu. Kalendarz Google serwisu jest jedynym źródłem prawdy.
- Żadnych opłat stałych poza domeną. SMS-y są opcjonalne i płatne za sztukę.

## Kroki

| Nr | Krok | Kto | Stan |
|---|---|---|---|
| 1 | Strona, formularz rezerwacji, animacja | wykonawca | zrobione |
| 2 | Zaplecze rezerwacji (kalendarz, e-mail, SMS, WhatsApp) | wykonawca | kod gotowy i przetestowany na atrapach; czeka na wdrożenie na koncie Google serwisu |
| 3 | Testy: użyteczność, dostępność, bezpieczeństwo, szybkość | wykonawca | zrobione, wyniki w `WYNIKI-TESTOW.md` |
| 4 | Osobne konto GitHub, repozytorium i adres testowy (GitHub Pages, ukryty przed wyszukiwarkami): https://kul-spaw.github.io/ | wykonawca | zrobione 28.12.2026 |
| 5 | Pokazanie strony właścicielowi pod adresem testowym i zebranie uwag | wykonawca | do zrobienia |
| 6 | Potwierdzenie treści: lista usług, przechowalnia opon, hasło „bez kolejki”, godziny | właściciel | potwierdzone 28.12.2026 |
| 7 | Zgoda na zdjęcia, film i logo (pochodzą z wizytówki Google i Facebooka serwisu) | właściciel | potwierdzone 28.12.2026 |
| 8 | Domena i podpięcie jej do GitHub Pages | właściciel lub opiekun strony | do zrobienia |
| 9 | Wdrożenie zaplecza na koncie Google serwisu, próbne powiadomienia | właściciel z pomocą opiekuna strony | do zrobienia |
| 10 | Wpisanie adresu zaplecza do strony (`CFG.api`); napisy „wersja robocza” znikają wtedy same | opiekun strony | do zrobienia |
| 11 | Decyzje opcjonalne: SMS (SMSAPI), WhatsApp (CallMeBot), CAPTCHA | właściciel | do decyzji |
| 11a | Pełne treści opinii na żywo (opcjonalnie): kod gotowy, potrzebny klucz Google założony na firmę serwisu (`WDROZENIE.md`, punkt 6). Ocena i liczba opinii są na żywo bez klucza | właściciel z pomocą opiekuna strony | do zrobienia |
| 12 | Przegląd polityki prywatności (tekst jest projektem) | właściciel, najlepiej z prawnikiem lub księgową | do zrobienia |
| 13 | Próba generalna: rezerwacja z telefonu, sprawdzenie kalendarza i powiadomień | opiekun strony i właściciel | do zrobienia |
| 14 | Start: usunięcie znacznika `noindex`, link do strony w wizytówce Google i na Facebooku serwisu | opiekun strony i właściciel | po próbie generalnej |
| 15 | Przekazanie konta GitHub (`WDROZENIE.md`, punkt 9) | wykonawca i właściciel | po starcie |

## Czego wykonawca nie mógł zrobić sam

- Założyć cudzego konta Google, SMSAPI ani CallMeBot i wpisywać w nie haseł czy kluczy.
- Kupić domeny.
- Potwierdzić listy usług i praw do zdjęć.
- Sprawdzić powiadomień na prawdziwym telefonie serwisanta (wymaga wdrożonego zaplecza).

## Wybór hostingu

Zalecany: **GitHub Pages** z repozytorium publicznego. Jest bezpłatny, a publikacja dzieje się sama po każdej
zmianie na gałęzi `main` (plik `.github/workflows/pages.yml`). Do internetu trafia tylko folder `site/`.

Uwaga: na bezpłatnym koncie GitHub Pages wymaga repozytorium publicznego, czyli kod będzie widoczny dla każdego.
W kodzie nie ma żadnych haseł ani kluczy, więc to bezpieczne. Jeśli repozytorium ma być prywatne, są dwie drogi:
płatne konto GitHub Pro albo bezpłatny hosting Cloudflare Pages lub Netlify podpięty do prywatnego repozytorium
(folder publikacji: `site`, bez polecenia budowania).

## Adres testowy a start

Do dnia startu strona działa pod adresem testowym GitHub Pages i jest oznaczona na trzy sposoby:

- pasek „Wersja robocza do pokazania” i dopisek w stopce (znikają same po podłączeniu zaplecza w `CFG.api`),
- formularz w trybie pokazowym: terminy są udawane i nic nie jest wysyłane,
- znacznik `noindex` w nagłówku `site/index.html`: wyszukiwarki nie pokazują strony. Usuwa się go w dniu startu.
