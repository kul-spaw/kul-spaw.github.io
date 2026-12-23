// Wstawia klucz Google do opinii w site/index.html w chwili publikacji.
// Klucz jest w sekrecie repozytorium GOOGLE_KLUCZ_OPINII, nie w kodzie. Bez sekretu strona działa dalej i pokazuje karty zapasowe.
// Uruchamia to .github/workflows/pages.yml. Drugi argument (inny plik) służy tylko do testów.
import { readFileSync, writeFileSync } from "node:fs";

const plik = process.argv[2] || new URL("../site/index.html", import.meta.url);
const klucz = (process.env.GOOGLE_KLUCZ_OPINII || "").trim();
const MIEJSCE = 'google: { klucz: ""';
const stop = (powod) => { console.error("BŁĄD: " + powod); process.exit(1); };

if (!klucz) {
  console.log("Brak sekretu GOOGLE_KLUCZ_OPINII: strona pokaże karty zapasowe zamiast opinii na żywo.");
} else {
  if (!/^[\w.-]{20,120}$/.test(klucz)) stop("sekret GOOGLE_KLUCZ_OPINII nie wygląda na klucz API (sprawdź, czy wkleił się cały i bez spacji).");
  const html = readFileSync(plik, "utf8");
  if (html.split(MIEJSCE).length !== 2) stop("nie znalazłem w pliku jednego pustego miejsca na klucz: " + MIEJSCE);
  writeFileSync(plik, html.replace(MIEJSCE, () => `google: { klucz: "${klucz}"`));
  console.log("Klucz wstawiony: opinie będą pobierane na żywo z Google.");
}
