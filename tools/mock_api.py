"""Serwer testowy: podaje stronę z folderu site/ i udaje opinie z Google.

Uruchomienie:  python -I -X utf8 tools/mock_api.py 8795

Opinie „na żywo” bez klucza Google (dane zmyślone i podpisane jako przykład, nigdy nie trafiają na stronę):
  http://localhost:8795/?opinie=przyklad   pięć opinii, ocena 4,8 z 41
  http://localhost:8795/?opinie=jedna      jedna opinia bez treści
  http://localhost:8795/?opinie=blad       Google odmawia (np. wyczerpany limit): zostają karty zapasowe
"""
import datetime
import json
import mimetypes
import os
import re
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlparse

SITE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "site")


MAPY = """
const tryb = new URLSearchParams(location.search).get("opinie");
const o = (n, gw, tekst) => ({ rating: gw, text: tekst, relativePublishTimeDescription: n + " tyg. temu", googleMapsURI: "https://www.google.com/maps/reviews/przyklad" + n,
  authorAttribution: { displayName: "Przykład " + n, uri: "https://www.google.com/maps/contrib/" + n, photoURI: null } });
const lista = [o(1, 5, "PRZYKŁAD. " + "Dłuższa treść opinii, żeby sprawdzić ucinanie po sześciu wierszach. ".repeat(6)), o(2, 5, "PRZYKŁAD. Krótka opinia."),
  o(3, 4, "PRZYKŁAD. Cztery gwiazdki."), o(4, 5, null), o(5, 2, 'PRZYKŁAD <b>znaczniki</b> & "cudzysłowy". Dwie gwiazdki.')];
window.google = { maps: { importLibrary: async () => ({ Place: class {
  async fetchFields(p) { window.__zapytania = (window.__zapytania || 0) + 1; window.__pola = p.fields; if (tryb === "blad") throw new Error("RESOURCE_EXHAUSTED");
    this.rating = tryb === "jedna" ? 5 : 4.8; this.userRatingCount = 41; this.reviews = tryb === "jedna" ? [lista[3]] : lista; } } }) } };
window.__mapyGotowe();
"""


class Atrapa(BaseHTTPRequestHandler):
    def _tekst(self, tekst, typ):
        dane = tekst.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", typ + "; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(dane)))
        self.end_headers()
        self.wfile.write(dane)

    def _json(self, obiekt, kod=200):
        dane = json.dumps(obiekt, ensure_ascii=False).encode("utf-8")
        self.send_response(kod)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(dane)))
        self.end_headers()
        self.wfile.write(dane)

    def _plik(self, sciezka):
        wzgledna = unquote(sciezka).lstrip("/") or "index.html"
        pelna = os.path.normpath(os.path.join(SITE, wzgledna))
        if not pelna.startswith(SITE) or not os.path.isfile(pelna):      # nic spoza folderu site/
            return self._json({"ok": False, "blad": "nie_ma"}, 404)
        dane = open(pelna, "rb").read()
        self.send_response(200)
        self.send_header("Content-Type", mimetypes.guess_type(pelna)[0] or "application/octet-stream")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(dane)))
        self.end_headers()
        self.wfile.write(dane)

    def do_GET(self):
        adres = urlparse(self.path)
        q = parse_qs(adres.query)
        if adres.path == "/mapy-atrapa.js":
            return self._tekst(MAPY, "text/javascript")
        if adres.path == "/" and "opinie" in q:
            html = open(os.path.join(SITE, "index.html"), encoding="utf-8").read()
            for stare, nowe in (('google: { klucz: ""', 'google: { klucz: "TEST"'), ("https://maps.googleapis.com/maps/api/js?key=", "/mapy-atrapa.js?key=")):
                assert html.count(stare) == 1, stare
                html = html.replace(stare, nowe)
            html = re.sub(r"(<body[^>]*>)", r'\1<div style="position:fixed;z-index:999;left:0;right:0;bottom:0;background:#c0392b;color:#fff;font:700 16px sans-serif;padding:10px;text-align:center">PODGLĄD TESTOWY: ocena i opinie są zmyślone</div>', html, count=1)
            return self._tekst(html, "text/html")
        return self._plik(adres.path)

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8795
    print("serwer testowy: http://localhost:%d/" % port, flush=True)
    ThreadingHTTPServer(("127.0.0.1", port), Atrapa).serve_forever()
