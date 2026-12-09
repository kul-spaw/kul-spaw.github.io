/**
 * KUL-SPAW: zaplecze rezerwacji (Google Apps Script, wdrożone jako aplikacja internetowa).
 *
 * Co robi:
 *  - GET  ?action=slots&usluga=wymiana  -> wolne terminy na najbliższe dni (z Kalendarza Google serwisu)
 *  - POST (JSON jako text/plain)        -> zapisuje rezerwację w kalendarzu i powiadamia serwis:
 *                                           e-mail (zawsze), SMS przez SMSAPI (opcjonalnie), WhatsApp przez CallMeBot (opcjonalnie)
 *
 * Kalendarz Google jest jedynym źródłem prawdy: jeśli serwisant sam wpisze w nim wizytę albo urlop,
 * strona od razu przestaje pokazywać ten termin jako wolny.
 *
 * Ustawienia tajne (tokeny, numery) trzymamy w „Właściwościach skryptu”, nigdy w kodzie. Lista w docs/WDROZENIE.md.
 *
 * Ochrona przed nadużyciami: pułapka na boty, ścisła walidacja pól, limity zgłoszeń liczone pod blokadą,
 * dzienny sufit rezerwacji i opcjonalna CAPTCHA (Cloudflare Turnstile). Opis w docs/BEZPIECZENSTWO.md.
 */

const USTAWIENIA = {
  godziny: { 1: [9, 17], 2: [9, 17], 3: [9, 17], 4: [9, 17], 5: [9, 17], 6: [9, 15] }, // 0 = niedziela (zamknięte)
  okna: { wymiana: 90, przekladka: 45, naprawa: 45, felga: 60, nw: 90 },              // minuty rezerwowane w kalendarzu
  dniNaprzod: 10,              // ile dni roboczych pokazujemy
  najdalejDni: 21,             // rezerwację przyjmujemy najdalej tyle dni kalendarzowych naprzód
  wyprzedzenieMin: 120,        // najwcześniejszy termin: za 2 godziny
  nazwa: "KUL-SPAW Wymiana Opon",
  adres: "Czatkowy 37, 83-110 Tczew",
  telefon: "605 238 916",
};

/** Limity liczą tylko zgłoszenia przyjęte. Wartości z zapasem dla małego serwisu. */
const LIMITY = { numerNaGodzine: 3, wszystkieNaGodzine: 20, wszystkieNaDobe: 40, mailiDoKlientowNaDobe: 30 };
const RETENCJA_DNI = 90;                                  // po tylu dniach funkcja porzadki() usuwa dane klientów
const ZNACZNIK = "Rezerwacja ze strony internetowej.";    // po tym napisie poznajemy wydarzenia utworzone przez stronę

const SLOWNIK = {
  usluga: { wymiana: "Wymiana opon z wyważeniem", przekladka: "Przekładka kół", naprawa: "Naprawa opony", felga: "Spawanie lub naprawa felgi", nw: "Do ustalenia na miejscu" },
  auto: { osobowe: "osobowe", suv: "SUV / 4x4", dostawcze: "dostawcze do 3,5 t" },
  rozmiar: { s15: "13-15 cali", s17: "16-17 cali", s19: "18-19 cali", s20: "20 cali i więcej", nw: "rozmiar do sprawdzenia" },
  felgi: { stal: "stalowe", alu: "aluminiowe", nw: "rodzaj do sprawdzenia" },
};

/* ------------------------------------------------------------------ wejścia */

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    if (p.action !== "slots") return json_({ ok: true, usluga: "KUL-SPAW rezerwacje" });
    // Odpowiedź trzymamy 60 sekund w pamięci podręcznej: zalew zapytań nie wyczerpie limitów kalendarza.
    const usluga = wEnum_(p.usluga, USTAWIENIA.okna) || "wymiana";
    const pamiec = CacheService.getScriptCache();
    let tekst = pamiec.get("sloty:" + usluga);
    if (!tekst) { tekst = JSON.stringify(terminy_(usluga)); pamiec.put("sloty:" + usluga, tekst, 60); }
    return ContentService.createTextOutput(tekst).setMimeType(ContentService.MimeType.JSON);
  } catch (blad) { console.error("doGet", krotkoBlad_(blad)); return json_({ ok: false, blad: "blad_serwera" }); }
}

function doPost(e) {
  try { return json_(przyjmij_(e)); } catch (blad) { console.error("doPost", krotkoBlad_(blad)); return json_({ ok: false, blad: "blad_serwera" }); }
}

function przyjmij_(e) {
  let dane;
  try { dane = JSON.parse(e.postData.contents); } catch (blad) { return { ok: false, blad: "zly_format" }; }
  if (!dane || typeof dane !== "object" || Array.isArray(dane)) return { ok: false, blad: "zly_format" };
  if (dane.strona) return { ok: true };                           // pułapka na boty: pole niewidoczne dla ludzi
  const r = waliduj_(dane);
  if (r.blad) return { ok: false, blad: r.blad };
  if (!czlowiek_(dane.token)) return { ok: false, blad: "bot" };

  const blokada = LockService.getScriptLock();
  try { blokada.waitLock(15000); } catch (blad) { return { ok: false, blad: "zajete_sprobuj_ponownie" }; }
  let wydarzenieId = "";
  try {
    if (!wLimicie_(r.telefon)) return { ok: false, blad: "za_duzo_prob" };
    if (r.godzina !== "tel") {
      if (!terminWolny_(r.start, r.koniec)) { odswiezTerminy_(); return { ok: false, blad: "termin_zajety" }; }   // odmowa nie zużywa limitu
      const wydarzenie = kalendarz_().createEvent(tytul_(r), r.start, r.koniec, { description: opis_(r), location: USTAWIENIA.adres });
      wydarzenie.addPopupReminder(30);
      wydarzenieId = wydarzenie.getId();
    }
    zalicz_(r.telefon);
  } finally { blokada.releaseLock(); }

  odswiezTerminy_();                                              // strona od razu widzi zajęty termin
  const kanaly = powiadom_(r);                                    // błąd jednego kanału nie cofa rezerwacji
  zapiszWArkuszu_(r, kanaly, wydarzenieId);
  return { ok: true, termin: r.godzina === "tel" ? null : { data: r.data, godzina: r.godzina, okno: r.okno } };
}

/** Czyści zapamiętaną na 60 sekund listę terminów. */
function odswiezTerminy_() { CacheService.getScriptCache().removeAll(Object.keys(USTAWIENIA.okna).map((u) => "sloty:" + u)); }

/** Opcjonalna CAPTCHA (Cloudflare Turnstile). Działa tylko, gdy we właściwościach skryptu jest TURNSTILE_SEKRET. */
function czlowiek_(token) {
  const sekret = wlasciwosc_("TURNSTILE_SEKRET");
  if (!sekret) return true;
  if (typeof token !== "string" || !token || token.length > 2100) return false;
  try {
    const odp = UrlFetchApp.fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "post", muteHttpExceptions: true, payload: { secret: sekret, response: token } });
    return JSON.parse(odp.getContentText()).success === true;
  } catch (blad) { console.error("turnstile: brak odpowiedzi"); return false; }
}

/* ------------------------------------------------------------------ terminy */

function terminy_(usluga) {
  const okno = USTAWIENIA.okna[usluga] || 90;
  const teraz = new Date();
  const najwczesniej = new Date(teraz.getTime() + USTAWIENIA.wyprzedzenieMin * 60000);
  const dni = [];
  const dzien = new Date(teraz.getFullYear(), teraz.getMonth(), teraz.getDate());
  for (let proba = 0; proba < 40 && dni.length < USTAWIENIA.dniNaprzod; proba++, dzien.setDate(dzien.getDate() + 1)) {
    const g = USTAWIENIA.godziny[dzien.getDay()];
    if (!g) continue;
    const od = new Date(dzien.getFullYear(), dzien.getMonth(), dzien.getDate(), g[0], 0);
    const doo = new Date(dzien.getFullYear(), dzien.getMonth(), dzien.getDate(), g[1], 0);
    if (doo <= najwczesniej) continue;
    const zajete = kalendarz_().getEvents(od, doo).filter((w) => !w.isAllDayEvent() || true).map((w) => [w.getStartTime().getTime(), w.getEndTime().getTime()]);
    const lista = [];
    for (let start = od.getTime(); start + okno * 60000 <= doo.getTime(); start += okno * 60000) {
      const koniec = start + okno * 60000;
      const koliduje = zajete.some(([a, b]) => a < koniec && b > start);
      lista.push({ t: Utilities.formatDate(new Date(start), Session.getScriptTimeZone(), "HH:mm"), wolny: !koliduje && start >= najwczesniej.getTime() });
    }
    dni.push({ data: Utilities.formatDate(dzien, Session.getScriptTimeZone(), "yyyy-MM-dd"), terminy: lista });
  }
  return { ok: true, okno: okno, dni: dni };
}

function terminWolny_(start, koniec) {
  return kalendarz_().getEvents(start, koniec).length === 0;
}

function kalendarz_() {
  const id = wlasciwosc_("KALENDARZ_ID");
  const kalendarz = id ? CalendarApp.getCalendarById(id) : CalendarApp.getDefaultCalendar();
  if (!kalendarz) throw new Error("Nie znaleziono kalendarza. Sprawdź KALENDARZ_ID we właściwościach skryptu.");
  return kalendarz;
}

/* ------------------------------------------------------------------ walidacja */

function waliduj_(d) {
  const cyfry = String(d.telefon || "").replace(/\D/g, "").replace(/^48(?=\d{9}$)/, "");
  if (!/^(?!70|80)[4-8]\d{8}$/.test(cyfry)) return { blad: "zly_telefon" };          // bez numerów 70x i 80x (premium, infolinie)
  const r = {
    telefon: cyfry,
    usluga: wEnum_(d.usluga, SLOWNIK.usluga), auto: wEnum_(d.auto, SLOWNIK.auto),
    rozmiar: wEnum_(d.rozmiar, SLOWNIK.rozmiar), felgi: wEnum_(d.felgi, SLOWNIK.felgi),
    niskiProfil: d.niskiProfil === true, przechowanie: d.przechowanie === true,
    imie: czysc_(d.imie, 40).replace(/[^\p{L} '-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 30), rejestracja: czysc_(d.rejestracja, 12).toUpperCase().replace(/[^A-Z0-9 ]/g, ""),
    email: /^[^\s@<>"']{1,60}@[^\s@<>"']{1,60}\.[a-z]{2,10}$/i.test(String(d.email || "")) ? String(d.email) : "",
    godzina: "tel", data: "",
  };
  if (!r.usluga || !r.auto || !r.rozmiar || !r.felgi) return { blad: "brak_danych" };
  r.okno = USTAWIENIA.okna[r.usluga] || 90;
  if (d.godzina !== "tel") {
    if (typeof d.data !== "string" || typeof d.godzina !== "string") return { blad: "zly_termin" };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.data) || !/^\d{2}:\d{2}$/.test(d.godzina)) return { blad: "zly_termin" };
    const [rok, mies, dz] = d.data.split("-").map(Number), [h, m] = d.godzina.split(":").map(Number);
    const start = new Date(rok, mies - 1, dz, h, m);
    const g = USTAWIENIA.godziny[start.getDay()];
    if (!g || isNaN(start.getTime())) return { blad: "zly_termin" };
    // 32 grudnia albo godzina 09:90 "przelałyby się" na inny dzień lub godzinę: odrzucamy
    if (Utilities.formatDate(start, Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm") !== d.data + " " + d.godzina) return { blad: "zly_termin" };
    const minuty = h * 60 + m;
    const wSiatce = minuty >= g[0] * 60 && minuty + r.okno <= g[1] * 60 && (minuty - g[0] * 60) % r.okno === 0;
    const wPrzyszlosci = start.getTime() >= Date.now() + (USTAWIENIA.wyprzedzenieMin - 5) * 60000;
    const niezaDaleko = start.getTime() <= Date.now() + USTAWIENIA.najdalejDni * 86400000;
    if (!wSiatce || !wPrzyszlosci || !niezaDaleko) return { blad: "zly_termin" };
    r.data = d.data; r.godzina = d.godzina; r.start = start; r.koniec = new Date(start.getTime() + r.okno * 60000);
  }
  return r;
}

const wEnum_ = (wartosc, slownik) => (Object.prototype.hasOwnProperty.call(slownik, String(wartosc)) ? String(wartosc) : "");
const czysc_ = (tekst, max) => String(tekst == null ? "" : tekst).replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

/** Czy wolno przyjąć kolejne zgłoszenie (wartości w LIMITY). Wywoływane pod blokadą, żeby dwa zgłoszenia naraz nie ominęły licznika. */
function wLimicie_(telefon) {
  const pamiec = CacheService.getScriptCache();
  const n = (klucz) => Number(pamiec.get(klucz) || 0);
  return n("tel:" + telefon) < LIMITY.numerNaGodzine && n("godzina") < LIMITY.wszystkieNaGodzine && n(kluczDnia_("doba")) < LIMITY.wszystkieNaDobe;
}

/** Zalicza przyjęte zgłoszenie do liczników. */
function zalicz_(telefon) {
  const pamiec = CacheService.getScriptCache();
  const dodaj = (klucz, sekundy) => pamiec.put(klucz, String(Number(pamiec.get(klucz) || 0) + 1), sekundy);
  dodaj("tel:" + telefon, 3600); dodaj("godzina", 3600); dodaj(kluczDnia_("doba"), 21600);
}

const kluczDnia_ = (nazwa) => nazwa + ":" + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
const krotkoBlad_ = (blad) => String((blad && blad.message) || blad).replace(/https?:\/\/\S+/g, "[adres]").slice(0, 160);   // bez adresów: mogą zawierać klucze

/* ------------------------------------------------------------------ treści */

const telefonLadnie_ = (t) => t.replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3");
const kiedy_ = (r) => (r.godzina === "tel" ? "termin do ustalenia (oddzwonić)" : Utilities.formatDate(r.start, Session.getScriptTimeZone(), "dd.MM.yyyy") + ", godz. " + r.godzina);

function tytul_(r) {
  return SLOWNIK.usluga[r.usluga] + ": " + (r.imie || "klient ze strony");   // telefon jest w opisie, nie w tytule (mniej danych na ekranie blokady)
}

function opis_(r) {
  const dodatki = [r.niskiProfil ? "niski profil / run-flat" : "", r.przechowanie ? "przechowanie opon" : ""].filter(String).join(", ");
  return [
    "Usługa: " + SLOWNIK.usluga[r.usluga],
    "Auto: " + SLOWNIK.auto[r.auto] + ", felgi " + SLOWNIK.felgi[r.felgi] + ", " + SLOWNIK.rozmiar[r.rozmiar],
    dodatki ? "Dodatkowo: " + dodatki : "",
    "Klient: " + (r.imie || "(bez imienia)") + ", tel. " + telefonLadnie_(r.telefon) + (r.rejestracja ? ", rej. " + r.rejestracja : ""),
    r.email ? "E-mail klienta: " + r.email : "",
    ZNACZNIK,
  ].filter(String).join("\n");
}

/** SMS bez polskich znaków mieści 160 znaków zamiast 70. */
const bezOgonkow_ = (t) => t.replace(/[ąćęłńóśźż]/gi, (z) => ({ ą: "a", ć: "c", ę: "e", ł: "l", ń: "n", ó: "o", ś: "s", ź: "z", ż: "z", Ą: "A", Ć: "C", Ę: "E", Ł: "L", Ń: "N", Ó: "O", Ś: "S", Ź: "Z", Ż: "Z" }[z] || z));

/* ------------------------------------------------------------------ powiadomienia */

function powiadom_(r) {
  const wynik = {};
  const krotko = (r.godzina === "tel" ? "ODDZWON: " : "Rezerwacja " + r.data.slice(8) + "." + r.data.slice(5, 7) + " " + r.godzina + ": ")
    + (r.imie || "klient") + " " + telefonLadnie_(r.telefon) + ", " + SLOWNIK.usluga[r.usluga].toLowerCase() + ", " + SLOWNIK.auto[r.auto] + " " + SLOWNIK.rozmiar[r.rozmiar];

  // 1. e-mail do serwisu: zawsze
  proba_(wynik, "email", () => {
    const do_ = wlasciwosc_("EMAIL_SERWISU") || Session.getEffectiveUser().getEmail();
    MailApp.sendEmail({ to: do_, subject: (r.godzina === "tel" ? "Prośba o telefon: " : "Nowa rezerwacja: ") + kiedy_(r), body: kiedy_(r) + "\n\n" + opis_(r), name: USTAWIENIA.nazwa });
  });

  // 2. e-mail z potwierdzeniem do klienta: gdy podał adres, z dziennym sufitem (ktoś obcy nie zrobi ze skryptu rozsyłacza poczty).
  //    Wyłączenie: EMAIL_DO_KLIENTA = nie.
  const pamiec = CacheService.getScriptCache(), licznikMaili = kluczDnia_("maile");
  if (r.email && wlasciwosc_("EMAIL_DO_KLIENTA") !== "nie" && Number(pamiec.get(licznikMaili) || 0) < LIMITY.mailiDoKlientowNaDobe) proba_(wynik, "emailKlient", () => {
    pamiec.put(licznikMaili, String(Number(pamiec.get(licznikMaili) || 0) + 1), 21600);
    const tresc = (r.godzina === "tel"
      ? "Dziękujemy za zgłoszenie. Oddzwonimy pod numer " + telefonLadnie_(r.telefon) + " i ustalimy termin."
      : "Potwierdzamy rezerwację: " + kiedy_(r) + ".\nUsługa: " + SLOWNIK.usluga[r.usluga] + ". Rezerwujemy dla Ciebie " + r.okno + " minut.")
      + "\n\n" + USTAWIENIA.nazwa + "\n" + USTAWIENIA.adres + "\ntel. " + USTAWIENIA.telefon
      + "\n\nJeśli termin przestał Ci pasować, zadzwoń. Zwolnimy go dla kogoś innego.";
    MailApp.sendEmail({ to: r.email, subject: "KUL-SPAW: " + (r.godzina === "tel" ? "przyjęliśmy Twoje zgłoszenie" : "potwierdzenie rezerwacji " + kiedy_(r)), body: tresc, name: USTAWIENIA.nazwa });
  });

  // 3. SMS do serwisanta (SMSAPI.pl): gdy ustawiono SMSAPI_TOKEN i SMS_NUMER
  const token = wlasciwosc_("SMSAPI_TOKEN"), numer = wlasciwosc_("SMS_NUMER");
  if (token && numer) proba_(wynik, "sms", () => sms_(token, numer, krotko));
  // 3b. SMS z potwierdzeniem do klienta: gdy dodatkowo SMS_DO_KLIENTA = tak
  if (token && wlasciwosc_("SMS_DO_KLIENTA") === "tak") proba_(wynik, "smsKlient", () => sms_(token, "48" + r.telefon,
    r.godzina === "tel" ? "KUL-SPAW: dziekujemy za zgloszenie, oddzwonimy i ustalimy termin. Tel. 605238916"
      : "KUL-SPAW: potwierdzamy rezerwacje " + r.data.slice(8) + "." + r.data.slice(5, 7) + " godz. " + r.godzina + ", Czatkowy 37. Zmiana terminu: 605238916"));

  // 4. WhatsApp do serwisanta (CallMeBot): gdy ustawiono WHATSAPP_NUMER i WHATSAPP_KLUCZ
  const wa = wlasciwosc_("WHATSAPP_NUMER"), klucz = wlasciwosc_("WHATSAPP_KLUCZ");
  //    Do zewnętrznej bramki nie wysyłamy danych klienta: tylko termin i usługę. Szczegóły są w e-mailu i w kalendarzu.
  if (wa && klucz) proba_(wynik, "whatsapp", () => {
    const tresc = (r.godzina === "tel" ? "Prosba o telefon ze strony" : "Nowa rezerwacja " + r.data.slice(8) + "." + r.data.slice(5, 7) + " godz. " + r.godzina)
      + ": " + bezOgonkow_(SLOWNIK.usluga[r.usluga]).toLowerCase() + ". Szczegoly w e-mailu i w kalendarzu.";
    const adres = "https://api.callmebot.com/whatsapp.php?phone=" + encodeURIComponent(wa) + "&text=" + encodeURIComponent(tresc) + "&apikey=" + encodeURIComponent(klucz);
    let kod = 0;
    try { kod = UrlFetchApp.fetch(adres, { muteHttpExceptions: true }).getResponseCode(); } catch (blad) { throw new Error("CallMeBot: brak połączenia"); }   // bez adresu w komunikacie (zawiera klucz)
    if (kod >= 300) throw new Error("CallMeBot " + kod);
  });
  return wynik;
}

function sms_(token, numer, tresc) {
  const odp = UrlFetchApp.fetch("https://api.smsapi.pl/sms.do", {
    method: "post", muteHttpExceptions: true,
    headers: { Authorization: "Bearer " + token },
    payload: Object.assign({ to: numer, message: bezOgonkow_(tresc).replace(/[^\x20-\x7E]/g, "").slice(0, 160), format: "json" }, wlasciwosc_("SMS_NADAWCA") ? { from: wlasciwosc_("SMS_NADAWCA") } : {}),
  });
  if (odp.getResponseCode() >= 300 || /"error"/.test(odp.getContentText())) throw new Error("SMSAPI " + odp.getResponseCode() + " " + odp.getContentText().slice(0, 120));
}

function proba_(wynik, kanal, akcja) {
  try { akcja(); wynik[kanal] = "ok"; } catch (blad) { wynik[kanal] = "BŁĄD: " + krotkoBlad_(blad); console.error(kanal, krotkoBlad_(blad)); }
}

/* ------------------------------------------------------------------ rejestr w arkuszu (opcjonalnie) */

function zapiszWArkuszu_(r, kanaly, wydarzenieId) {
  const id = wlasciwosc_("ARKUSZ_ID");
  if (!id) return;
  try {
    const bezpiecznie = (w) => (/^[=+\-@]/.test(String(w)) ? "'" + w : w);   // żadna wartość nie stanie się formułą
    SpreadsheetApp.openById(id).getSheets()[0].appendRow([
      new Date(), r.godzina === "tel" ? "telefon" : "rezerwacja", r.data, r.godzina, SLOWNIK.usluga[r.usluga], SLOWNIK.auto[r.auto], SLOWNIK.rozmiar[r.rozmiar], SLOWNIK.felgi[r.felgi],
      r.niskiProfil ? "tak" : "", r.przechowanie ? "tak" : "", r.imie, r.telefon, r.rejestracja, r.email, JSON.stringify(kanaly), wydarzenieId,
    ].map(bezpiecznie));
  } catch (blad) { console.error("arkusz", blad); }
}

/* ------------------------------------------------------------------ porządki (retencja danych) */

/**
 * Usuwa dane klientów starsze niż RETENCJA_DNI: wydarzenia utworzone przez stronę (poznajemy je po napisie ZNACZNIK
 * w opisie; wpisów dodanych ręcznie nie dotyka) i wiersze rejestru w arkuszu. Uruchamia ją raz na dobę wyzwalacz,
 * który zakłada jednorazowo funkcja wlaczPorzadki().
 */
function porzadki() {
  const granica = new Date(Date.now() - RETENCJA_DNI * 86400000);
  const stare = kalendarz_().getEvents(new Date(granica.getTime() - 400 * 86400000), granica, { search: "Rezerwacja ze strony" });
  let usuniete = 0;
  stare.forEach((w) => { if (String(w.getDescription()).indexOf(ZNACZNIK) >= 0) { w.deleteEvent(); usuniete++; } });
  const id = wlasciwosc_("ARKUSZ_ID");
  let wiersze = 0;
  if (id) {
    const arkusz = SpreadsheetApp.openById(id).getSheets()[0], dane = arkusz.getDataRange().getValues();
    for (let i = dane.length - 1; i >= 0; i--) if (dane[i][0] instanceof Date && dane[i][0] < granica) { arkusz.deleteRow(i + 1); wiersze++; }
  }
  console.log("Porządki: usunięto wydarzeń " + usuniete + ", wierszy arkusza " + wiersze + ".");
}

/** Uruchom raz z edytora: zakłada codzienny wyzwalacz funkcji porzadki() (około 3 w nocy). */
function wlaczPorzadki() {
  ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === "porzadki").forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("porzadki").timeBased().everyDays(1).atHour(3).create();
}

/* ------------------------------------------------------------------ pomocnicze */

const wlasciwosc_ = (nazwa) => (PropertiesService.getScriptProperties().getProperty(nazwa) || "").trim();
const json_ = (obiekt) => ContentService.createTextOutput(JSON.stringify(obiekt)).setMimeType(ContentService.MimeType.JSON);

/**
 * Uruchom ręcznie z edytora po wdrożeniu: sprawdza kalendarz i wysyła próbne powiadomienia wszystkimi
 * skonfigurowanymi kanałami. Niczego nie rezerwuje.
 */
function testKonfiguracji() {
  const jutro = new Date(Date.now() + 86400000);
  const r = { telefon: "600100200", usluga: "wymiana", auto: "osobowe", rozmiar: "s17", felgi: "alu", niskiProfil: false, przechowanie: false,
    imie: "TEST", rejestracja: "", email: "", okno: 90, godzina: "10:30",
    data: Utilities.formatDate(jutro, Session.getScriptTimeZone(), "yyyy-MM-dd"), start: jutro, koniec: new Date(jutro.getTime() + 5400000) };
  console.log("Kalendarz: " + kalendarz_().getName());
  console.log("Wolne terminy (pierwszy dzień): " + JSON.stringify(terminy_("wymiana").dni[0]));
  console.log("Powiadomienia: " + JSON.stringify(powiadom_(r)));
}
