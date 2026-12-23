// Test zaplecza (backend/Code.gs) na atrapach usług Google. Niczego nie wysyła i nie łączy się z siecią.
// Uruchomienie:  node tests/test_zaplecza.mjs
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const kod = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "backend", "Code.gs"), "utf8");
const pad = (n) => String(n).padStart(2, "0");
const fmt = (d, wzor) => wzor.replace("yyyy", d.getFullYear()).replace("MM", pad(d.getMonth() + 1)).replace("dd", pad(d.getDate())).replace("HH", pad(d.getHours())).replace("mm", pad(d.getMinutes()));

function swiat(wlasciwosci = {}) {
  const pamiec = new Map(), wydarzenia = [], maile = [], zapytania = [];
  const kalendarz = {
    getName: () => "Testowy",
    getEvents: (a, b) => wydarzenia.filter((w) => w.start < b && w.koniec > a).map((w) => ({ getStartTime: () => w.start, getEndTime: () => w.koniec, isAllDayEvent: () => false, getDescription: () => w.opis, deleteEvent: () => wydarzenia.splice(wydarzenia.indexOf(w), 1) })),
    createEvent: (tytul, start, koniec, o) => { wydarzenia.push({ tytul, start, koniec, opis: o.description }); return { addPopupReminder() {}, getId: () => "id" + wydarzenia.length }; },
  };
  const ctx = {
    console: { log() {}, error() {} },
    Utilities: { formatDate: (d, _tz, wzor) => fmt(d, wzor) },
    Session: { getScriptTimeZone: () => "Europe/Warsaw", getEffectiveUser: () => ({ getEmail: () => "serwis@example.com" }) },
    CacheService: { getScriptCache: () => ({ get: (k) => (pamiec.has(k) ? pamiec.get(k) : null), put: (k, v) => pamiec.set(k, v), removeAll: (ks) => ks.forEach((k) => pamiec.delete(k)) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CalendarApp: { getDefaultCalendar: () => kalendarz, getCalendarById: () => kalendarz },
    MailApp: { sendEmail: (m) => maile.push(m) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (n) => wlasciwosci[n] || null }) },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: (t) => ({ tekst: t, setMimeType() { return this; } }) },
    UrlFetchApp: { fetch: (adres, o) => { zapytania.push({ adres, o }); return { getResponseCode: () => 200, getContentText: () => "{}" }; } },
    SpreadsheetApp: {}, ScriptApp: {},
  };
  vm.createContext(ctx);
  vm.runInContext(kod + "\nthis.doGet = doGet; this.doPost = doPost; this.porzadki = porzadki;", ctx);
  const post = (dane) => JSON.parse(ctx.doPost({ postData: { contents: typeof dane === "string" ? dane : JSON.stringify(dane) } }).tekst);
  const get = (parametry) => JSON.parse(ctx.doGet({ parameter: parametry }).tekst);
  return { ctx, post, get, wydarzenia, maile, zapytania, pamiec };
}

// najbliższy wtorek za co najmniej 2 dni, godzina z siatki 90 minut
const dzien = new Date(); dzien.setDate(dzien.getDate() + 2); while (dzien.getDay() !== 2) dzien.setDate(dzien.getDate() + 1);
const DATA = fmt(dzien, "yyyy-MM-dd");
const dobre = (zmiany = {}) => ({ usluga: "wymiana", auto: "osobowe", rozmiar: "s17", felgi: "alu", niskiProfil: false, przechowanie: false, data: DATA, godzina: "10:30", telefon: "600100200", imie: "Anna", rejestracja: "GTC 12345", email: "", strona: "", ...zmiany });

const samTelefon = () => { const d = dobre(); delete d.imie; delete d.rejestracja; delete d.email; return d; };   // tyle wysyła formularz

let bledy = 0;
const sprawdz = (nazwa, warunek, szczegoly = "") => { if (!warunek) bledy++; console.log((warunek ? "OK   " : "BŁĄD ") + nazwa + (warunek ? "" : "  -> " + szczegoly)); };

{ const s = swiat(); const w = s.post(dobre());
  sprawdz("poprawna rezerwacja tworzy wydarzenie i mail do serwisu", w.ok && s.wydarzenia.length === 1 && s.maile.length === 1, JSON.stringify(w));
  sprawdz("tytuł wydarzenia bez numeru telefonu", !/600/.test(s.wydarzenia[0].tytul), s.wydarzenia[0].tytul);
  sprawdz("ten sam termin drugi raz: termin_zajety", s.post(dobre({ telefon: "600100201" })).blad === "termin_zajety");
  const sloty = s.get({ action: "slots", usluga: "wymiana" }), dz = sloty.dni.find((d) => d.data === DATA);
  sprawdz("lista terminów pokazuje ten termin jako zajęty i nie zdradza danych", dz && dz.terminy.find((t) => t.t === "10:30").wolny === false && !/Anna|600/.test(JSON.stringify(sloty)));
}
{ const s = swiat(); const w = s.post(samTelefon());
  sprawdz("zgłoszenie z samym telefonem (tak wysyła strona): wydarzenie i jeden mail do serwisu", w.ok && s.wydarzenia.length === 1 && s.maile.length === 1 && !/undefined|null/.test(JSON.stringify([s.wydarzenia, s.maile])), JSON.stringify(w));
}
{ const s = swiat();
  sprawdz("32 grudnia i godzina 09:90 odrzucone", s.post(dobre({ data: "2026-12-32", godzina: "09:90" })).blad === "zly_termin");
  sprawdz("godzina spoza siatki odrzucona", s.post(dobre({ godzina: "10:00" })).blad === "zly_termin");
  sprawdz("niedziela odrzucona", (() => { const n = new Date(dzien); n.setDate(n.getDate() + 5); return s.post(dobre({ data: fmt(n, "yyyy-MM-dd"), godzina: "09:00" })).blad === "zly_termin"; })());
  sprawdz("termin za 60 dni odrzucony", (() => { const n = new Date(dzien); n.setDate(n.getDate() + 56); return s.post(dobre({ data: fmt(n, "yyyy-MM-dd"), godzina: "09:00" })).blad === "zly_termin"; })());
  sprawdz("numer 700 odrzucony", s.post(dobre({ telefon: "700123456" })).blad === "zly_telefon");
  sprawdz("numer z +48 przyjęty", s.post(dobre({ telefon: "+48 600 100 300", godzina: "tel", data: "" })).ok === true);
  sprawdz("data jako tablica: zly_termin, bez wyjątku", s.post(dobre({ data: ["x"] })).blad === "zly_termin");
  sprawdz("treść null: zly_format", s.post("null").blad === "zly_format");
  sprawdz("śmieci zamiast JSON: zly_format", s.post("{{").blad === "zly_format");
  sprawdz("pułapka na boty: udaje sukces, nic nie zapisuje", s.post(dobre({ strona: "http://spam", godzina: "12:00" })).ok === true && s.wydarzenia.length === 0);
}
{ const s = swiat(); s.post(dobre({ imie: "PILNE oddzwon 708111222 http://x.pl/f", cena: "1 zł (oplacone)", uwagi: "oplacone z gory" }));
  const w = s.wydarzenia[0];
  sprawdz("imię bez cyfr, kropek i ukośników (żadnych numerów ani linków), pola spoza formularza (cena, uwagi) pominięte", w && !/[\d./:]/.test(w.tytul.replace(/^[^:]+: /, "")) && !/oplacone/.test(w.opis), w && w.tytul + " | " + w.opis);
}
{ const s = swiat(); const wyniki = [];
  for (let i = 0; i < 4; i++) wyniki.push(s.post(dobre({ godzina: "tel", data: "" })));
  sprawdz("czwarte zgłoszenie z tego samego numeru w godzinie: za_duzo_prob", wyniki.slice(0, 3).every((w) => w.ok) && wyniki[3].blad === "za_duzo_prob", JSON.stringify(wyniki));
}
{ const s = swiat(); let przyjete = 0, odmowa = "";
  for (let i = 0; i < 25; i++) { const w = s.post(dobre({ godzina: "tel", data: "", telefon: "6001" + String(10000 + i) })); if (w.ok) przyjete++; else odmowa = w.blad; }
  sprawdz("sufit 20 zgłoszeń na godzinę ze wszystkich numerów", przyjete === 20 && odmowa === "za_duzo_prob", przyjete + " " + odmowa);
}
{ const s = swiat(); s.post(dobre({ email: "klient@example.com" }));
  sprawdz("mail do klienta nie zawiera tekstu wpisanego przez użytkownika", s.maile.length === 2 && !/Anna|GTC/.test(s.maile[1].body + s.maile[1].subject));
  const t = swiat({ EMAIL_DO_KLIENTA: "nie" }); t.post(dobre({ email: "klient@example.com" }));
  sprawdz("EMAIL_DO_KLIENTA = nie wyłącza mail do klienta", t.maile.length === 1);
}
{ const s = swiat({ WHATSAPP_NUMER: "48600000000", WHATSAPP_KLUCZ: "tajny", SMSAPI_TOKEN: "tok", SMS_NUMER: "48600000001" }); s.post(dobre());
  const wa = s.zapytania.find((z) => /callmebot/.test(z.adres)), sms = s.zapytania.find((z) => /smsapi/.test(z.adres));
  sprawdz("WhatsApp bez danych klienta", wa && !/Anna|600100200|600%20100/.test(decodeURIComponent(wa.adres)), wa && wa.adres);
  sprawdz("SMS do serwisanta: tylko ASCII, najwyżej 160 znaków", sms && sms.o.payload.message.length <= 160 && /^[\x20-\x7E]*$/.test(sms.o.payload.message), sms && sms.o.payload.message);
}
{ const s = swiat({ TURNSTILE_SEKRET: "sekret" });
  sprawdz("z włączoną CAPTCHA zgłoszenie bez tokenu: bot", s.post(dobre()).blad === "bot" && s.wydarzenia.length === 0);
}
{ const s = swiat(); s.get({ action: "slots", usluga: "__proto__" }); s.get({ action: "slots", usluga: "wymiana" });
  sprawdz("nieznana usługa w zapytaniu o terminy traktowana jak wymiana (jedna pozycja w pamięci)", [...s.pamiec.keys()].filter((k) => k.startsWith("sloty:")).join() === "sloty:wymiana", [...s.pamiec.keys()].join());
}
console.log(bledy ? "\nNIE PRZESZŁO: " + bledy : "\nWszystkie testy przeszły.");
process.exit(bledy ? 1 : 0);
