/* KUL-SPAW: warstwa efektów (GSAP + ScrollTrigger + Lenis).
   Warstwa nad istniejącą stroną: nie zmienia treści ani logiki formularza rezerwacji.
   Bez bibliotek, przy błędzie albo przy "ogranicz ruch" w systemie strona działa dalej, tylko bez tych efektów.
   Zasada: chowamy tylko to, czego gość jeszcze nie widzi. To, co już jest na ekranie, zostaje w spokoju (zero mignięć). */
(function () {
  "use strict";
  var korzen = document.documentElement;
  if (!korzen.classList.contains("v2")) return;
  if (!window.gsap || !window.ScrollTrigger) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  var KURSOR = window.matchMedia("(hover: hover) and (pointer: fine)").matches;   // komputer z myszą
  var SZEROKO = window.matchMedia("(min-width: 981px)").matches;
  if (KURSOR) korzen.classList.add("v2-kursor");
  var wszystkie = function (s, w) { return Array.prototype.slice.call((w || document).querySelectorAll(s)); };
  var schowane = [];                      // wszystko, co schowaliśmy przed animacją (do awaryjnego odkrycia)
  var lenis = null;

  /* Gdyby cokolwiek poszło źle, nic nie może zostać niewidoczne. */
  function ratunek(gdzie, blad) {
    if (window.console) console.warn("KUL-SPAW v2: efekt wyłączony (" + gdzie + ")", blad);
    try { gsap.killTweensOf(schowane); gsap.set(schowane, { clearProps: "opacity,transform,visibility" }); } catch (e) { /* nic */ }
  }
  function bezpiecznie(nazwa, funkcja) { try { funkcja(); } catch (blad) { ratunek(nazwa, blad); } }

  function naEkranie(e) { var r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight; }
  function juzWidac(e) { return naEkranie(e) && parseFloat(window.getComputedStyle(e).opacity) > 0.3; }
  /* Chowa przed animacją tylko elementy, których gość jeszcze nie widzi. Zwraca listę schowanych. */
  function schowaj(cele, stan) {
    var doAnimacji = cele.filter(function (e) {
      if (juzWidac(e)) { e.classList.add("v2-wszedl"); return false; }
      return true;
    });
    if (doAnimacji.length) { gsap.set(doAnimacji, stan); schowane = schowane.concat(doAnimacji); }
    return doAnimacji;
  }

  /* ---------- 1. Płynne przewijanie (tylko komputer; na dotyku zostaje natywne) ---------- */
  function przewijanie() {
    if (!KURSOR || !window.Lenis) return;
    lenis = new window.Lenis({
      lerp: 0.11, smoothWheel: true,
      prevent: function (w) {                                                          // pola z własnym przewijaniem (np. długi tekst w polu uwag) przewijają się po staremu
        if (!w || w === document.body || w === korzen || !w.scrollHeight || w.scrollHeight <= w.clientHeight + 1) return false;
        var o = window.getComputedStyle(w).overflowY;
        return o === "auto" || o === "scroll";
      }
    });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (czas) { lenis.raf(czas * 1000); });
    gsap.ticker.lagSmoothing(0);
    document.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var id = a.getAttribute("href");
      if (!id || id.length < 2) return;
      var cel = null;
      try { cel = document.querySelector(id); } catch (blad) { return; }
      if (!cel) return;
      e.preventDefault();
      try { window.history.pushState(null, "", id); } catch (blad) { /* adres zostaje bez kotwicy */ }
      lenis.scrollTo(cel, { offset: id === "#gora" ? 0 : -84, duration: 1.15 });
    });
  }

  /* ---------- 2. Baner: nagłówek znak po znaku, paralaksa zdjęć, poświata, magnetyczny przycisk ---------- */
  function baner() {
    var b = document.querySelector(".baner");
    if (!b) return;
    var h1 = b.querySelector("h1");
    /* Wejście przejmujemy tylko wtedy, gdy bazowe (CSS) jeszcze się nie zaczęło. Przy wolnym łączu zostaje wejście z wersji 1. */
    if (h1 && parseFloat(window.getComputedStyle(h1).opacity) < 0.3) wejscieBanera(b, h1);
    else window.setTimeout(function () { magnes(b); }, 1300);

    if (KURSOR && SZEROKO) {
      var slajdy = b.querySelector(".slajdy");
      if (slajdy) gsap.fromTo(slajdy, { yPercent: -5 }, { yPercent: 5, ease: "none", scrollTrigger: { trigger: b, start: "top bottom", end: "bottom top", scrub: true } });
      var poswiata = document.createElement("div");
      poswiata.className = "v2-poswiata"; poswiata.setAttribute("aria-hidden", "true");
      b.insertBefore(poswiata, b.firstChild);
      var px = gsap.quickTo(poswiata, "x", { duration: 0.6, ease: "power3" }), py = gsap.quickTo(poswiata, "y", { duration: 0.6, ease: "power3" });
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        px(e.clientX - r.left); py(e.clientY - r.top);
        gsap.to(poswiata, { opacity: 1, duration: 0.4, overwrite: "auto" });
      });
      b.addEventListener("pointerleave", function () { gsap.to(poswiata, { opacity: 0, duration: 0.6, overwrite: "auto" }); });
    }
  }

  function wejscieBanera(b, h1) {
    var znaki = [], wstawione = [], tekst = h1.firstChild;
    if (tekst && tekst.nodeType === 3 && tekst.textContent.trim()) {
      var kawalek = document.createDocumentFragment();
      tekst.textContent.trim().split(/\s+/).forEach(function (slowo) {
        var s = document.createElement("span");
        s.className = "v2-slowo";
        slowo.split("").forEach(function (litera) {
          var z = document.createElement("span");
          z.className = "v2-znak"; z.textContent = litera; s.appendChild(z); znaki.push(z);
        });
        var odstep = document.createTextNode(" ");
        kawalek.appendChild(s); kawalek.appendChild(odstep); wstawione.push(s, odstep);
      });
      h1.replaceChild(kawalek, tekst);
    }
    var nadtytul = b.querySelector(".nadtytul"), rotator = b.querySelector(".rotator"), lid = b.querySelector(".lid");
    var akcje = wszystkie(".hero-akcje > *", b), odznaki = wszystkie(".baner-odznaki > *", b);
    var reszta = [nadtytul, rotator, lid].filter(Boolean).concat(akcje, odznaki);
    gsap.set(reszta, { opacity: 0 }); gsap.set(znaki, { yPercent: 118 });
    schowane = schowane.concat(reszta, znaki);
    korzen.classList.add("v2-hero");                                                    // od teraz bazowe wejście banera (CSS) jest wyłączone

    var os = gsap.timeline({ defaults: { ease: "power3.out" }, onComplete: function () { magnes(b); } });
    if (nadtytul) os.fromTo(nadtytul, { opacity: 0, x: -18 }, { opacity: 1, x: 0, duration: 0.55, clearProps: "transform,opacity" }, 0.05);
    if (znaki.length) os.to(znaki, {
      yPercent: 0, duration: 0.75, stagger: 0.03, ease: "power4.out",
      onComplete: function () {                                                       // po animacji wraca zwykły tekst nagłówka (czytniki ekranu, kopiowanie)
        if (wstawione[0] && wstawione[0].parentNode === h1) { h1.insertBefore(tekst, wstawione[0]); wstawione.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); }); }
      }
    }, 0.12);
    if (rotator) os.fromTo(rotator, { opacity: 0, yPercent: 40 }, { opacity: 1, yPercent: 0, duration: 0.6, clearProps: "transform,opacity" }, 0.5);
    if (lid) os.fromTo(lid, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.6, clearProps: "transform,opacity" }, 0.62);
    if (akcje.length) os.fromTo(akcje, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.55, stagger: 0.09, clearProps: "transform,opacity" }, 0.74);
    if (odznaki.length) os.fromTo(odznaki, { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.1, clearProps: "transform,opacity" }, 0.85);
  }

  /* Główny przycisk lekko "ciągnie" do kursora. Włączany po zakończeniu wejścia banera. */
  function magnes(b) {
    if (!KURSOR) return;
    var p = b.querySelector(".przycisk.duzy");
    if (!p) return;
    var mx = gsap.quickTo(p, "x", { duration: 0.4, ease: "power3" }), my = gsap.quickTo(p, "y", { duration: 0.4, ease: "power3" });
    b.addEventListener("pointermove", function (e) {
      var r = p.getBoundingClientRect();
      var sx = r.left + r.width / 2 - gsap.getProperty(p, "x"), sy = r.top + r.height / 2 - gsap.getProperty(p, "y");
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) < r.width / 2 + 70 && Math.abs(dy) < r.height / 2 + 60) { mx(dx * 0.22); my(dy * 0.3); } else { mx(0); my(0); }
    });
    b.addEventListener("pointerleave", function () { mx(0); my(0); });
  }

  /* ---------- 3. Nagłówki sekcji odsłaniane liniami ---------- */
  function naglowki() {
    wszystkie("section h2, .dok-historia h3, .dok-film h3").forEach(function (h) {
      if (naEkranie(h)) return;                                                         // nagłówek już widoczny: zostaje bez animacji
      var maski = [], slowa = [];
      (function idz(wezel) {
        Array.prototype.slice.call(wezel.childNodes).forEach(function (n) {
          if (n.nodeType === 1) { idz(n); return; }
          if (n.nodeType !== 3 || !n.textContent.trim()) return;
          var kawalek = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (czesc) {
            if (!czesc) return;
            if (/^\s+$/.test(czesc)) { kawalek.appendChild(document.createTextNode(" ")); return; }
            var maska = document.createElement("span"), srodek = document.createElement("span");
            maska.className = "v2-slowo"; srodek.textContent = czesc; maska.appendChild(srodek);
            kawalek.appendChild(maska); maski.push(maska); slowa.push(srodek);
          });
          wezel.replaceChild(kawalek, n);
        });
      })(h);
      if (!slowa.length) return;
      var linia = -1, gora = null, opoznienia = slowa.map(function (s) {          // słowa z tej samej linii ruszają razem
        var t = s.parentNode.offsetTop;
        if (gora === null || Math.abs(t - gora) > 6) { linia++; gora = t; }
        return linia * 0.11;
      });
      gsap.set(slowa, { yPercent: 112 }); schowane = schowane.concat(slowa);
      var posprzataj = function () {                                                   // po animacji wraca zwykły tekst, a elementy w nagłówku zostają te same
        maski.forEach(function (m) { if (m.parentNode) m.parentNode.replaceChild(document.createTextNode(m.textContent), m); });
        h.normalize();
      };
      ScrollTrigger.create({
        trigger: h, start: "top 88%", once: true,
        onEnter: function () {
          gsap.to(slowa, { yPercent: 0, duration: 0.8, ease: "power4.out", delay: function (i) { return opoznienia[i]; }, onComplete: posprzataj });
        }
      });
    });
  }

  /* ---------- 4. Kaskady: karty, kroki, bloki ---------- */
  function kaskada(selektor, opcje) {
    opcje = opcje || {};
    var cele = schowaj(wszystkie(selektor), { opacity: 0, y: opcje.y == null ? 38 : opcje.y, scale: opcje.skala || 1 });
    if (!cele.length) return;
    ScrollTrigger.batch(cele, {
      start: "top 90%", once: true,
      onEnter: function (grupa) {
        gsap.to(grupa, {
          opacity: 1, y: 0, scale: 1, duration: opcje.czas || 0.8, ease: "power3.out", stagger: opcje.co || 0.09,
          clearProps: "transform,opacity",
          onComplete: function () { grupa.forEach(function (e) { e.classList.add("v2-wszedl"); }); }
        });
      }
    });
  }
  function kaskady() {
    kaskada(".atuty li", { y: 26, co: 0.08 });
    kaskada(".sek-nagl p, .dokladnie .wstep, .dokladnie .nadtytul, .opinie .nadtytul, .opinie .wstep, .cytat", { y: 20 });
    kaskada(".usluga", { y: 46, co: 0.1 });
    kaskada(".figura-ramka", { y: 30, skala: 0.965, czas: 1 });
    kaskada(".etapy li", { y: 24, co: 0.12 });
    kaskada(".dok-historia", { y: 36 });
    kaskada(".dok-film > div", { y: 34, co: 0.14 });
    kaskada(".kroki li", { y: 44, co: 0.12 });
    kaskada(".ocena, .opinie-pas", { y: 34, co: 0.12 });
    kaskada(".dojazd .kontener > div", { y: 36, co: 0.14 });
  }

  /* ---------- 5. Karty usług: reflektor pod kursorem i lekki przechył 3D ---------- */
  function karty() {
    wszystkie(".usluga").forEach(function (k) {
      var r = document.createElement("div");
      r.className = "v2-reflektor"; r.setAttribute("aria-hidden", "true"); k.appendChild(r);
      if (!KURSOR) return;
      var rx = null, ry = null, ty = null;
      k.addEventListener("pointermove", function (e) {
        var p = k.getBoundingClientRect(), u = (e.clientX - p.left) / p.width, v = (e.clientY - p.top) / p.height;
        k.style.setProperty("--mx", (u * 100).toFixed(1) + "%"); k.style.setProperty("--my", (v * 100).toFixed(1) + "%");
        if (!k.classList.contains("v2-wszedl")) return;                               // przechył dopiero po wejściu karty
        if (!rx) {
          gsap.set(k, { transformPerspective: 900 });
          rx = gsap.quickTo(k, "rotationX", { duration: 0.45, ease: "power2" });
          ry = gsap.quickTo(k, "rotationY", { duration: 0.45, ease: "power2" });
          ty = gsap.quickTo(k, "y", { duration: 0.45, ease: "power2" });
        }
        ry((u - 0.5) * 7); rx((0.5 - v) * 6); ty(-6);
      });
      k.addEventListener("pointerleave", function () { if (rx) { rx(0); ry(0); ty(0); } });
    });
  }

  /* ---------- 6. Taśma z usługami: przyspiesza i zmienia kierunek razem z przewijaniem ---------- */
  function tasma() {
    var tor = document.querySelector(".tasma-tor");
    if (!tor || !tor.firstElementChild) return;
    var szer = tor.firstElementChild.getBoundingClientRect().width;
    if (!szer) return;
    tor.style.animation = "none";
    var x = 0, kierunek = -1, zryw = 0;
    window.addEventListener("resize", function () { szer = tor.firstElementChild.getBoundingClientRect().width || szer; });
    ScrollTrigger.create({
      start: 0, end: "max",
      onUpdate: function (st) { var v = st.getVelocity(); if (Math.abs(v) > 60) { kierunek = v > 0 ? -1 : 1; zryw = Math.min(Math.abs(v) / 5, 620); } }
    });
    gsap.ticker.add(function (czas, delta) {
      zryw *= 0.93;
      x += kierunek * (48 + zryw) * (Math.min(delta, 100) / 1000);
      if (x <= -szer) x += szer;
      if (x > 0) x -= szer;
      tor.style.transform = "translate3d(" + x.toFixed(1) + "px,0,0)";
    });
  }

  /* ---------- 7. Galeria: wejście i paralaksa kolumn ---------- */
  function galeria() {
    var zdjecia = wszystkie(".galeria-siatka figure");
    if (!zdjecia.length) return;
    var paralaksa = KURSOR && SZEROKO;
    var doWejscia = schowaj(zdjecia, { opacity: 0, scale: 0.93, y: 0 });               // y: 0, bo bazowe .pokaz ma przesunięcie, którego GSAP nie może zapamiętać
    if (doWejscia.length) ScrollTrigger.batch(doWejscia, {
      start: "top 92%", once: true,
      onEnter: function (grupa) { gsap.to(grupa, { opacity: 1, scale: 1, duration: 0.9, ease: "power3.out", stagger: 0.1, clearProps: paralaksa ? "opacity,scale" : "transform,opacity" }); }
    });
    if (!paralaksa) return;
    var kolumny = {}, siatka = document.querySelector(".galeria-siatka");
    zdjecia.forEach(function (f) { var k = Math.round(f.offsetLeft / 20); (kolumny[k] = kolumny[k] || []).push(f); });
    Object.keys(kolumny).sort(function (a, b) { return a - b; }).forEach(function (k, i) {
      var skok = [26, -22, 14][i % 3];
      gsap.fromTo(kolumny[k], { y: skok }, { y: -skok, ease: "none", scrollTrigger: { trigger: siatka, start: "top bottom", end: "bottom top", scrub: 0.6 } });
    });
  }

  /* ---------- 8. Ciężarki: najpierw kilkanaście starych, potem kilka nowych ---------- */
  function ciezarki() {
    var pole = document.querySelector(".ciezarki");
    if (!pole) return;
    var stare = wszystkie("i.stare", pole), nowe = wszystkie("i:not(.stare)", pole);
    if (!stare.length || !nowe.length) return;
    if (naEkranie(pole) && parseFloat(window.getComputedStyle(stare[0]).opacity) > 0.3) return;   // już pokazane przez wersję podstawową
    gsap.set(stare.concat(nowe), { opacity: 0, scale: 0.4, y: 10 }); schowane = schowane.concat(stare, nowe);
    gsap.timeline({ defaults: { lazy: false }, scrollTrigger: { trigger: pole, start: "top 84%", once: true } })
      .to(stare, { opacity: 1, scale: 1, y: 0, duration: 0.32, ease: "back.out(2.2)", stagger: 0.055 })
      .fromTo(stare, { opacity: 1 }, { opacity: 0.4, duration: 0.5, immediateRender: false }, "+=0.25")
      .to(nowe, { opacity: 1, scale: 1, y: 0, duration: 0.5, ease: "back.out(2.6)", stagger: 0.15 }, "-=0.15");
  }

  /* ---------- 9. Iskry po kliknięciu głównych przycisków ---------- */
  function iskry() {
    document.addEventListener("click", function (e) {
      var p = e.target.closest ? e.target.closest(".przycisk.glowny") : null;
      if (!p || p.disabled || (!e.clientX && !e.clientY)) return;                      // bez iskier przy obsłudze z klawiatury
      for (var i = 0; i < 9; i++) {
        (function (i) {
          var s = document.createElement("span"), kat = (i / 9) * Math.PI * 2 + Math.random() * 0.5, zasieg = 26 + Math.random() * 30;
          s.className = "v2-iskra"; s.setAttribute("aria-hidden", "true");
          document.body.appendChild(s);
          gsap.fromTo(s, { x: e.clientX, y: e.clientY, rotation: kat * 180 / Math.PI, scaleX: 0.3, opacity: 1 },
            { x: e.clientX + Math.cos(kat) * zasieg, y: e.clientY + Math.sin(kat) * zasieg, scaleX: 1, opacity: 0, duration: 0.5 + Math.random() * 0.2, ease: "power2.out", onComplete: function () { if (s.parentNode) s.parentNode.removeChild(s); } });
        })(i);
      }
    });
  }

  bezpiecznie("przewijanie", przewijanie);
  bezpiecznie("baner", baner);
  bezpiecznie("kaskady", kaskady);
  bezpiecznie("karty", karty);
  bezpiecznie("tasma", tasma);
  bezpiecznie("galeria", galeria);
  bezpiecznie("ciezarki", ciezarki);
  bezpiecznie("iskry", iskry);
  /* Dopiero teraz wyłączamy bazowe odsłanianie (.pokaz): wszystko, co miało zniknąć, jest już schowane przez GSAP. */
  korzen.classList.add("v2-gsap");
  /* Nagłówki dzielimy dopiero po wczytaniu czcionek, bo od nich zależy łamanie linii. */
  var poCzcionkach = function () { bezpiecznie("naglowki", naglowki); ScrollTrigger.refresh(); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(poCzcionkach); else poCzcionkach();
  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
})();
