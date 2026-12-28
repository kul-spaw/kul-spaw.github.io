// Test wiadomości, którą układa formularz (site/index.html): wszystkie kombinacje odpowiedzi, linki WhatsApp i SMS.
// Niczego nie wysyła. Uruchomienie:  node tests/test_formularza.mjs
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../site/index.html", import.meta.url), "utf8");
const kod = html.slice(html.indexOf("const CFG = {"), html.indexOf("let ostatniKrok = -1;"));
const ctx = { window: { matchMedia: () => ({ matches: false }) }, document: { getElementById: () => null } };
vm.createContext(ctx);
vm.runInContext(kod + "\nObject.assign(globalThis, { CFG, S, ETY, wiadomosc, linkWa, linkSms, dniLista, godzinyDnia, dzienKlucz, swieto });", ctx);

let bledy = 0;
const sprawdz = (nazwa, warunek, szczegoly = "") => { if (!warunek) bledy++; console.log((warunek ? "OK   " : "BŁĄD ") + nazwa + (warunek ? "" : "  -> " + szczegoly)); };
const { S } = ctx;
Object.assign(S, { dzien: "2027-01-05", tel: "600 100 200" });

let ile = 0, zla = "", najdluzszySms = 0;
for (const auto of Object.keys(ctx.ETY.auto)) for (const rozm of [...Object.keys(ctx.ETY.rozm), "nw"]) for (const felgi of [...Object.keys(ctx.ETY.felgi), "nw"])
  for (const usl of Object.keys(ctx.ETY.usl)) for (const nisk of [false, true]) for (const przech of [false, true]) for (const godz of ["10:30", "tel"]) {
    Object.assign(S, { auto, rozm, felgi, usl, nisk, przech, godz }); ile++;
    const w = ctx.wiadomosc(), wa = new URL(ctx.linkWa()), sms = decodeURIComponent(ctx.linkSms().split("body=")[1]);
    najdluzszySms = Math.max(najdluzszySms, sms.length);
    const dobrze = !/undefined|null|NaN|Invalid/.test(w) && w.includes("Mój telefon: 600 100 200") && wa.searchParams.get("text") === w
      && (godz === "tel" ? /Proszę o telefon/.test(w) : /Dogodny termin: wtorek, 5 stycznia, godz\. 10:30/.test(w)) && /^[\x0a\x20-\x7e]+$/.test(sms);
    if (!dobrze && !zla) zla = w + " | " + sms;
  }
sprawdz(`wiadomość kompletna w każdej z ${ile} kombinacji odpowiedzi`, !zla, zla);
sprawdz("SMS bez polskich znaków, najwyżej 306 znaków (2 części)", najdluzszySms <= 306, String(najdluzszySms));
sprawdz("adresatem jest numer serwisu", ctx.linkWa().startsWith("https://wa.me/48605238916?text=") && ctx.linkSms().startsWith("sms:+48605238916?"));
sprawdz("znak & i cudzysłów w wiadomości nie psują linku", (() => { S.tel = '1&text=x"'; const ok = new URL(ctx.linkWa()).searchParams.get("text").endsWith('1&text=x"'); S.tel = "600 100 200"; return ok; })());
const dni = ctx.dniLista();
sprawdz("10 dni do wyboru, bez niedziel i bez dnia dzisiejszego", dni.length === 10 && dni.every((d) => d.getDay() !== 0) && ctx.dzienKlucz(dni[0]) > ctx.dzienKlucz(new Date()));
const wolne = []; for (const d = new Date(2027, 0, 1); d.getFullYear() === 2027; d.setDate(d.getDate() + 1)) if (ctx.swieto(d)) wolne.push(ctx.dzienKlucz(d).slice(5));
sprawdz("święta 2027 (z Poniedziałkiem Wielkanocnym 29.03 i Bożym Ciałem 27.05) nie są proponowane",
  wolne.join() === "01-01,01-06,03-29,05-01,05-03,05-27,08-15,11-01,11-11,12-24,12-25,12-26" && !dni.some((d) => ctx.swieto(d)), wolne.join());
S.usl = "wymiana";
sprawdz("godziny mieszczą się w godzinach otwarcia", dni.every((d) => { const g = ctx.godzinyDnia(d); return g[0] === "09:00" && g.at(-1) <= (d.getDay() === 6 ? "13:30" : "15:30"); }));
const filmy = [...html.matchAll(/<source src="(media\/[^"]+\.mp4)"/g)].map((m) => m[1]);
sprawdz("film na stronie jest w H.264 z dźwiękiem AAC i nagłówkiem na początku (gra też na iPhonie)", filmy.length > 0 && filmy.every((f) => {
  const d = readFileSync(new URL("../site/" + f, import.meta.url));
  return d.includes("avcC") && d.includes("mp4a") && !d.includes("vpcC") && d.indexOf("moov") < d.indexOf("mdat");
}), filmy.join());
const obrazy = [...html.matchAll(/(?:data-)?src="(img\/[^"]+)"/g)].map((m) => m[1]), braki = obrazy.filter((f) => { try { return !readFileSync(new URL("../site/" + f, import.meta.url)).length; } catch { return true; } });
sprawdz(`wszystkie ${obrazy.length} zdjęć ze strony istnieje`, obrazy.length > 10 && !braki.length, braki.join());
const widoczne = html.replace(/<(script|style)[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, " ").replace(/<[^>]+>/g, " ");
sprawdz("na stronie nie ma słowa „rezerwacja”: klient tylko wskazuje dogodny termin", !/rezerw/i.test(widoczne), (widoczne.match(/.{30}rezerw.{30}/i) || [""])[0]);
console.log(bledy ? `\nBłędy: ${bledy}` : "\nWszystkie testy przeszły.");
process.exit(bledy ? 1 : 0);
