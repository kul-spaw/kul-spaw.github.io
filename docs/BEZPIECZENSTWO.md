# Bezpieczeństwo i RODO

## Jak to jest zbudowane

Strona to statyczne pliki. Nie ma bazy danych, panelu logowania ani haseł, więc nie ma czego „włamać”.
Od 28.12.2026 strona nie przyjmuje ani nie wysyła żadnych danych: układa wiadomość, którą klient sam wysyła przez
WhatsApp albo SMS-em. Zaplecze rezerwacji (Google Apps Script) jest nieużywane i niewdrożone.

Dane klienta trafiają w trzy miejsca na koncie Google serwisu: wydarzenie w kalendarzu, e-mail z powiadomieniem
i (opcjonalnie) wiersz w arkuszu. Po 90 dniach wydarzenia i wiersze usuwa automat.

Formularz pyta tylko o numer telefonu. Numer nadal jest daną osobową i RODO go obejmuje (żaden napis na stronie tego nie
zmieni), ale obowiązki są dzięki temu najmniejsze: bez zgód i okienek do zaznaczania, wystarcza jedno zdanie z nazwą firmy
i celem oraz link do polityki prywatności. Podstawa: art. 6 ust. 1 lit. b RODO (umówienie wizyty na prośbę klienta).

## Zabezpieczenia zaplecza

Dotyczy nieużywanego kodu w `backend/`, na wypadek gdyby kiedyś został wdrożony.

| Zagrożenie | Co robi kod |
|---|---|
| Zalew fałszywych rezerwacji | Limity liczone pod blokadą: 3 zgłoszenia na numer na godzinę, 20 wszystkich na godzinę, 40 na dobę. Rezerwacja najdalej 21 dni naprzód. Opcjonalna CAPTCHA (Turnstile). |
| Boty wypełniające formularz | Niewidoczne pole-pułapka: zgłoszenie z wypełnioną pułapką jest po cichu odrzucane. |
| Podwójna rezerwacja terminu | Sprawdzenie i zapis odbywają się pod blokadą (LockService), a wolne terminy liczone są z kalendarza. |
| Wysyłka poczty i SMS-ów na cudzy koszt | E-mail do klienta ma dzienny sufit (30). SMS do klienta jest domyślnie wyłączony. Numery o podwyższonej opłacie (70x, 80x) są odrzucane. |
| Wstrzyknięcie treści do powiadomień | Imię: tylko litery, spacja, apostrof i łącznik, do 30 znaków. Pozostałe pola: wartości z zamkniętej listy. Pól spoza formularza zaplecze nie czyta. |
| Błędne daty i godziny | Termin musi leżeć na siatce godzin otwarcia; daty typu 31 lutego są odrzucane. |
| Wyciek danych przez listę terminów | Lista zwraca tylko „wolny” albo „zajęty”, bez żadnych danych o wizytach. |
| Wyciek danych do bramek zewnętrznych | WhatsApp (CallMeBot) dostaje tylko termin i usługę. Tytuł wydarzenia w kalendarzu nie zawiera telefonu. |
| Wyciek kluczy w dziennikach | Komunikaty błędów są skracane i pozbawiane adresów (adres CallMeBot zawiera klucz). |
| Awaria skryptu | Każdy błąd kończy się czytelną odpowiedzią dla strony, a klient widzi numer telefonu do serwisu. |

Klucze i tokeny są wyłącznie we „Właściwościach skryptu”. W repozytorium nie ma żadnego sekretu.

## Zabezpieczenia strony

- **Content-Security-Policy** w nagłówku: skrypty, ramki i połączenia tylko z własnego adresu i z wymienionych usług
  Google oraz Cloudflare. Po dodaniu nowej usługi zewnętrznej trzeba ją dopisać do tej listy, inaczej przeglądarka ją zablokuje.
- Strona nie pozwala osadzić się w cudzej ramce (ochrona przed podszywaniem).
- Mapa Google ładuje się dopiero po kliknięciu. Film jest plikiem lokalnym, nie odtwarzaczem Facebooka.
- Linki do opinii są sprawdzane: strona otworzy tylko adresy z domeny google.com lub google.pl.
- Treści wpisane przez klienta są zawsze wstawiane jako tekst, nigdy jako kod.

Ograniczenie: GitHub Pages nie pozwala ustawiać nagłówków serwera, dlatego polityka CSP jest w znaczniku `meta`.
To wystarcza, ale ochrona przed ramkami opiera się wtedy na skrypcie, nie na nagłówku. Na hostingu z własnymi
nagłówkami (Cloudflare Pages, Netlify) warto dodać `Content-Security-Policy: frame-ancestors 'none'`.

## Co zostało do decyzji albo do zrobienia

| Sprawa | Stan |
|---|---|
| Czcionki pobierane z Google Fonts (Google poznaje adres IP gościa) | Opisane w polityce prywatności. Lepsze rozwiązanie: pliki czcionek we własnym folderze. Wymaga pobrania plików, czeka na zgodę. |
| Polityka prywatności | Jest projekt (`site/polityka-prywatnosci.html`). Właściciel powinien go przeczytać i potwierdzić, najlepiej z prawnikiem. |
| Umowa powierzenia z Google | Dla kont Google Workspace zawiera się ją w panelu administratora. Przy zwykłym koncie Gmail obowiązują ogólne warunki Google; warto rozważyć konto Workspace dla serwisu. |
| Umowa powierzenia z SMSAPI | Zawierana w panelu SMSAPI przy zakładaniu konta. Potrzebna tylko przy włączonych SMS-ach. |
| CAPTCHA | Wyłączona. Włączyć dopiero, gdy pojawi się spam (instrukcja w `WDROZENIE.md`, punkt 7). |

## Lista kontrolna RODO przed publikacją

- [ ] Właściciel przeczytał i zatwierdził politykę prywatności.
- [ ] W polityce są prawdziwe dane administratora i sposób kontaktu.
- [ ] Włączone usługi zgadzają się z listą odbiorców w polityce (SMS, CAPTCHA, opinie na żywo).
- [ ] Funkcja `wlaczPorzadki` została uruchomiona (automatyczne usuwanie po 90 dniach).
- [ ] Ustalone, kto kasuje e-maile z powiadomieniami (zawierają numer telefonu, automat ich nie usuwa).
- [ ] Kalendarz z rezerwacjami nie jest udostępniony publicznie.
- [ ] Do konta Google serwisu włączona jest weryfikacja dwuetapowa.
- [ ] Wiadomo, kto odpowiada klientowi, który poprosi o usunięcie danych (wystarczy usunąć wydarzenie i wiersz arkusza).

## Gdy coś pójdzie nie tak

- **Spam rezerwacji**: wyłącz wdrożenie w Apps Script (Zarządzaj wdrożeniami, Archiwizuj). Strona pokaże wtedy
  klientom prośbę o telefon. Potem włącz CAPTCHA i wdróż ponownie.
- **Wyciek tokenu SMS albo klucza WhatsApp**: unieważnij go w panelu dostawcy, wpisz nowy we Właściwościach skryptu.
- **Wyciek klucza Google (opinie)**: usuń klucz w konsoli Google Cloud i utwórz nowy z tymi samymi ograniczeniami.
