// Zbliżenie na piastę: drugi kadr tej samej figury, z własną kamerą.
// Pokazuje odkręcanie śrub, zdjęcie koła, czyszczenie piasty szczotką drucianą na wkrętarce
// oraz założenie koła i dokręcenie śrub do czystej piasty.
// closeUp(k, G) zwraca { svg, live, css }: znaczniki SVG, fragment skryptu i style.

export function closeUp(k, G) {
  const P2 = { origin: [445, 222], scale: 7.6 / Math.sqrt(1.6), azimuth: 42, elevation: 24 };
  const BRUSH_R = 4.8, ORBIT = 4.4;
  const B = { R_TYRE: 30, R_RIM: 20, W0: -2, W1: 14, FACE: 14, HUB_R: 9.5, PCD: 5.6, BOLT_R: 1.8, BOLT_H: 2.8, DISC_R: 17.5, BRUSH_R, ORBIT };
  const TAU = Math.PI * 2;

  const at = (point) => k.iso(point, P2);
  const S = (paths, style) => k.solidSvg(paths, style);
  const L = (d, style) => k.lineSvg(d, style);
  const D = (points, style) => k.dotsSvg(points, style);
  const poly = (points, closed = false) => k.pathOf(points.map(at), closed);
  const frame = (x, y, z) => G.frameOf([x, y, z], [0, 1, 0], [0, 0, 1], [1, 0, 0]);   // oś = y (do widza), kąt 0 w górę
  const F0 = frame(0, 0, 0);
  const g = (part, body, extra = "") => `<g data-part="${part}"${extra}>${body}</g>`;
  const annulus = (s, r0, r1, a0, a1, steps = 14) => poly([...G.arcPoints(F0, s, r1, a0, a1, steps), ...G.arcPoints(F0, s, r0, a1, a0, steps)], true);
  const boltAt = (i) => { const a = (i / 5) * TAU; return [B.PCD * Math.sin(a), B.PCD * Math.cos(a)]; };
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  /* ---------- tło kadru: amortyzator, błotnik z łukiem nadkola, tarcza, zacisk, piasta ---------- */
  const back = [];
  back.push(S(k.cylinder(-2, -17, 3.4, 2, 74, P2, 22), { tone: "mid", crease: "none" }));
  back.push(L([16, 21, 26, 31, 36].map((z) => k.sideArc(-2, -17, 3.4, z, P2, 12)).join(""), { tone: "lo" }));

  const ARCH = 39, ARCH_Z = 2, SILL = -16, FY0 = -3, FY1 = 6, XL = -100, XR = 100, ZT = 70;
  const aEnd = Math.acos((SILL - ARCH_Z) / ARCH);
  const arch = [];
  for (let i = 0; i <= 44; i++) { const a = -aEnd + (2 * aEnd * i) / 44; arch.push([ARCH_Z + ARCH * Math.cos(a), ARCH * Math.sin(a)]); }   // [z, x]
  const fp = G.prismOf(F0, [[SILL, XL], ...arch, [SILL, XR], [ZT, XR], [ZT, XL]], FY0, FY1, P2);
  back.push(`<g class="iso-solid">${fp.shades.map((d, i) => (d ? `<path class="iso-shade" data-shade="${i}" d="${d}"/>` : "")).join("")}${fp.top ? `<path class="iso-top" d="${fp.top}"/>` : ""}${fp.crease ? `<path class="iso-line iso-crease" data-tone="lo" d="${fp.crease}"/>` : ""}</g>`);
  const xa = ARCH * Math.sin(aEnd);
  back.push(L(poly(arch.map(([z, x]) => [x, FY1, z])), { tone: "mid" }));
  back.push(L(poly([[XL, FY1, SILL], [-xa, FY1, SILL]]) + poly([[xa, FY1, SILL], [XR, FY1, SILL]]), { tone: "mid", free: true }));   // końce poza kadrem
  const trimEnd = Math.acos((SILL - ARCH_Z) / (ARCH + 2.6));
  const trim = [];
  for (let i = 0; i <= 44; i++) { const a = -trimEnd + (2 * trimEnd * i) / 44; trim.push([(ARCH + 2.6) * Math.sin(a), FY1, ARCH_Z + (ARCH + 2.6) * Math.cos(a)]); }
  back.push(L(poly(trim), { tone: "faint" }));

  back.push(S(G.disc(-8, -5, B.DISC_R, F0, P2, { steps: 64 }), { tone: "mid", inner: L(G.ribsOf(F0, -8, -5, B.DISC_R, 40, P2), { tone: "faint" }) }));
  back.push(L(G.circleOf(F0, -5, 10.8, P2), { tone: "lo" }) + L(G.circleOf(F0, -5, 13, P2) + G.circleOf(F0, -5, 15.2, P2), { tone: "faint" }));
  const cal = { x: -22, y: -11.5, w: 9, d: 9.5, r: 2.2 };
  back.push(S(k.slabOf(cal, 3, 12, P2, 5, 0.5), { tone: "mid", inner: L(k.sideSeam(cal, 9, P2, 5), { tone: "faint" }) }));
  back.push(D([[cal.x + 4.5, cal.y + cal.d, 6], [cal.x + 4.5, cal.y + cal.d, 12]].map(at), { size: 0.7, tone: "hi" }));
  back.push(k.wireSvg(at([cal.x + 4.5, -7, 15]), at([-2, -17, 46]), { via: [at([cal.x + 4, -9, 30])], tone: "lo" }));

  back.push(S(G.disc(-5, 0, B.HUB_R, F0, P2, { steps: 56 }), { tone: "hi" }));
  back.push(`<path class="kb-stal" d="${annulus(0.01, 3.3, B.HUB_R - 0.15, 0, TAU, 56)}"/>`);
  back.push(L(G.circleOf(F0, 0, B.HUB_R - 1, P2), { tone: "lo" }));

  // rdza i brud na powierzchni przylegania: sześć wycinków, które znikają, gdy przejdzie po nich szczotka
  const rust = [];
  for (let i = 0; i < 6; i++) {
    const a0 = (i / 6) * TAU, a1 = ((i + 1) / 6) * TAU;
    let body = `<path class="kb-rdza" d="${annulus(0.02, 3.3, B.HUB_R - 0.15, a0, a1)}"/>`;
    for (let n = 0; n < 7; n++) {
      const c = at(G.pointOf(F0, 0.02, 4.1 + 4.1 * rnd(), a0 + (a1 - a0) * (0.12 + 0.76 * rnd())));
      body += `<circle class="kb-plama" cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${(1.8 + 2.7 * rnd()).toFixed(1)}"/>`;
    }
    rust.push(g("rust", body, ` data-i="${i}"`));
  }
  back.push(rust.join(""));
  const streak = (r, a0, a1) => poly(G.arcPoints(F0, 0.03, r, a0, a1, 10));
  back.push(`<g data-part="shine" opacity="0">${L(G.circleOf(F0, 0, B.HUB_R, P2), { tone: "hi" })}${L(streak(6.9, 5.05, 5.8) + streak(8.1, 5.2, 5.6) + streak(6.9, 1.95, 2.6), { tone: "hi", free: true, className: "kb-blask" })}</g>`);
  back.push([0, 1, 2, 3, 4].map((i) => { const [x, z] = boltAt(i); return `<path class="kb-otwor" d="${G.circleOf(frame(x, 0, z), 0.02, 1.3, P2, 16)}"/>`; }).join(""));
  back.push(S(G.disc(0, 1.8, 3.3, F0, P2, { steps: 32 }), { tone: "mid" }) + `<path class="kb-stal" d="${G.circleOf(F0, 1.81, 3.3, P2)}"/>` + L(G.circleOf(F0, 1.8, 1.8, P2), { tone: "lo" }) + D([at([0, 1.8, 0])], { size: 0.8, tone: "hi" }));
  back.push(g("rust", `<path class="kb-rdza" d="${G.circleOf(F0, 1.82, 3.3, P2)}"/>`, ` data-i="6"`));

  /* ---------- koło: felga, dwie opony (stara i nowa) ---------- */
  const wheel = [];
  const tyre = (lit, dense) => S(G.ringBand(B.W0, B.W1, B.R_RIM, B.R_TYRE, F0, P2, { steps: 80 }), { tone: lit ? "hi" : "mid", lit, inner: L(G.ribsOf(F0, B.W0, B.W1, B.R_TYRE, dense ? 52 : 30, P2), { tone: lit ? "mid" : "lo" }) })
    + L(G.circleOf(F0, B.W1, 25.6, P2), { tone: lit ? "mid" : "faint" }) + L(G.circleOf(F0, B.W1, 22.2, P2), { tone: "faint" });
  wheel.push(g("b-tyre-old", tyre(false, false)) + g("b-tyre-new", tyre(true, true), ` style="display:none"`));
  wheel.push(S(G.disc(B.FACE - 0.6, B.FACE, B.R_RIM, F0, P2, { steps: 72 }), { tone: "hi", lit: true }));   // cienki dysk: felga zamyka otwór opony i nie zasłania bieżnika
  wheel.push(L(G.circleOf(F0, B.FACE, B.R_RIM - 1.4, P2), { tone: "mid" }) + L(G.circleOf(F0, B.FACE, 16.6, P2), { tone: "faint" }) + L(G.circleOf(F0, B.FACE, 8.4, P2), { tone: "mid" }));
  let spokes = "";
  for (let i = 0; i < 5; i++) {
    const a = ((i + 0.5) / 5) * TAU;
    spokes += poly([G.pointOf(F0, B.FACE, 8.4, a - 0.26), G.pointOf(F0, B.FACE, 16.6, a - 0.11)]) + poly([G.pointOf(F0, B.FACE, 8.4, a + 0.26), G.pointOf(F0, B.FACE, 16.6, a + 0.11)]);
  }
  wheel.push(L(spokes, { tone: "lit" }));
  wheel.push([0, 1, 2, 3, 4].map((i) => { const [x, z] = boltAt(i); return `<path class="kb-otwor" d="${G.circleOf(frame(x, 0, z), B.FACE + 0.02, 1.5, P2, 16)}"/>`; }).join(""));
  wheel.push(S(G.disc(B.FACE, B.FACE + 1, 2.8, F0, P2, { steps: 28 }), { tone: "hi", lit: true }) + D([at([0, B.FACE + 1, 0])], { size: 0.8, tone: "hi" }));
  wheel.push(D([at(G.pointOf(F0, B.FACE, 18.3, 3.6))], { size: 1, tone: "hi" }));

  /* ---------- śruby: łeb jedzie wzdłuż osi, trzpień dorysowuje skrypt ---------- */
  const bolts = [0, 1, 2, 3, 4].map((i) => {
    const [x, z] = boltAt(i), Fb = frame(x, 0, z);
    const head = S(G.disc(B.FACE, B.FACE + B.BOLT_H, B.BOLT_R, Fb, P2, { steps: 20 }), { tone: "hi" }) + L(G.circleOf(Fb, B.FACE + B.BOLT_H, 0.95, P2, 6), { tone: "mid" });
    return `<g data-part="bolt" data-i="${i}"><path class="kb-trzpien-b" data-part="shank-b" d=""/><path class="kb-trzpien" data-part="shank" d=""/>${g("bolt-head", head)}</g>`;
  });

  /* ---------- wkrętarka: końcówka w punkcie (0,0,0), oś +y; dwie głowice (nasadka i szczotka druciana) ---------- */
  const tool = [];
  const bat = { x: -3.8, y: 12, w: 7.6, d: 10.5, r: 1.8 };
  tool.push(S(k.slabOf(bat, -23.5, 4.5, P2, 5, 0.5), { tone: "mid", inner: L(k.sideSeam(bat, -21.4, P2, 5), { tone: "faint" }) }));
  const han = { x: -2.4, y: 14, w: 4.8, d: 6, r: 2 };
  tool.push(S(k.slabOf(han, -19, 16, P2, 6, 0.4), { tone: "mid", inner: L([-16, -13.5, -11, -8.5].map((z) => k.sideSeam(han, z, P2, 6)).join(""), { tone: "faint" }) }));
  tool.push(S(k.slabOf({ x: -1.1, y: 12.3, w: 2.2, d: 2, r: 0.7 }, -8.5, 3.5, P2, 3), { tone: "hi", crease: "none" }));
  tool.push(g("head-socket", S(G.disc(0, 5, 2.3, F0, P2, { steps: 28 }), { tone: "hi", inner: L(G.arcOf(F0, 3.8, 2.3, P2), { tone: "lo" }) })));
  const cup = S(G.disc(0, 2.6, BRUSH_R, F0, P2, { steps: 40 }), { tone: "hi", inner: L(G.ribsOf(F0, 0, 2.6, BRUSH_R, 44, P2), { tone: "mid" }) })
    + S(G.disc(2.6, 3.5, 4, F0, P2, { steps: 36 }), { tone: "mid" }) + S(G.disc(3.5, 5.2, 1, F0, P2, { steps: 16 }), { tone: "mid", crease: "none" });
  tool.push(g("head-brush", cup, ` style="display:none"`));
  tool.push(`<path data-part="spin" class="iso-line" data-tone="hi" data-free="" d=""/>`);
  tool.push(S(G.disc(5, 6.2, 1.1, F0, P2, { steps: 16 }), { tone: "mid", crease: "none" }));
  tool.push(S(G.disc(6.2, 9.5, 2.5, F0, P2, { steps: 28 }), { tone: "mid", inner: L(G.ribsOf(F0, 6.2, 9.5, 2.5, 12, P2), { tone: "lo" }) }));
  tool.push(S(G.disc(9.5, 11, 3.6, F0, P2, { steps: 32 }), { tone: "hi", inner: L(G.ribsOf(F0, 9.5, 11, 3.6, 20, P2), { tone: "lo" }) }));
  tool.push(S(G.disc(11, 23, 4.2, F0, P2, { steps: 36 }), { tone: "hi", inner: L(G.arcOf(F0, 13.5, 4.2, P2) + G.arcOf(F0, 20.5, 4.2, P2), { tone: "lo" }) }));
  tool.push(S(G.disc(23, 24, 3.4, F0, P2, { steps: 32 }), { tone: "mid" }) + D([at([0, 24, 0])], { size: 0.8, tone: "hi" }));

  /* ---------- błyski czystej piasty, pył rdzy ---------- */
  const hc = at([0, 0, 0]);
  const glints = [[-66, -62, 8], [58, -84, 7], [70, 46, 8], [-52, 86, 6]]
    .map(([dx, dy, r], i) => `<path data-part="glint" data-i="${i}" class="iso-line" data-tone="hi" data-free="" opacity="0" d="M${(hc[0] + dx - r).toFixed(1)} ${(hc[1] + dy).toFixed(1)}h${2 * r}M${(hc[0] + dx).toFixed(1)} ${(hc[1] + dy - r).toFixed(1)}v${2 * r}"/>`).join("");
  const dust = Array.from({ length: 14 }, (_, i) => `<circle data-part="dust" class="kb-pyl" r="${(1.6 + (i % 3) * 0.6).toFixed(1)}" opacity="0"/>`).join("");

  const svg = `<g data-part="shot-b" opacity="0" style="display:none"><g clip-path="url(#kb-okno)"><rect class="kb-tlo" x="10" y="10" width="740" height="480"/>`
    + `<g data-part="b-zoom">${back.join("")}${g("b-wheel", wheel.join(""))}${bolts.join("")}${dust}${g("tool", tool.join(""), ` opacity="0"`)}${glints}</g></g>`
    + `<rect class="kb-ramka" x="10" y="10" width="740" height="480" rx="14"/></g>`;

  const C = k.cameraOf(P2);
  const live = `
const P2 = ${JSON.stringify({ origin: P2.origin, sinA: C.sinA, cosA: C.cosA, sinE: C.sinE, cosE: C.cosE, k: C.k })};
const KB = ${JSON.stringify(B)};
const vec2 = (x, y, z) => [(x * P2.sinA - y * P2.cosA) * P2.k, ((x * P2.cosA + y * P2.sinA) * P2.sinE - z * P2.cosE) * P2.k];
const pt2 = (x, y, z) => { const v = vec2(x, y, z); return [P2.origin[0] + v[0], P2.origin[1] + v[1]]; };
const move2 = (el, x, y, z) => { const v = vec2(x, y, z); el.setAttribute("transform", "translate(" + f1(v[0]) + " " + f1(v[1]) + ")"); };
const every = (name) => [...svg.querySelectorAll('[data-part="' + name + '"]')];
const shotA = q("shot-a"), shotB = q("shot-b"), bZoom = q("b-zoom"), bWheel = q("b-wheel"), bTyreOld = q("b-tyre-old"), bTyreNew = q("b-tyre-new");
const tool = q("tool"), headSocket = q("head-socket"), headBrush = q("head-brush"), spinLine = q("spin"), shine = q("shine");
const bBolts = every("bolt"), bHeads = every("bolt-head"), bShanks = every("shank"), bShanksB = every("shank-b"), rust = every("rust"), glints = every("glint"), dust = every("dust");
const tag = root.querySelector("[data-tag]");
const TAU = Math.PI * 2;
const BOLT = [0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * TAU; return [KB.PCD * Math.sin(a), KB.PCD * Math.cos(a)]; });
const STAR = [0, 2, 4, 1, 3];                                    // dokręcanie na krzyż
const CU_A = 5.4, CU_A_END = 14.8, CU_B = 25.4, CU_B_END = 30;   // dwa zbliżenia w czasie filmu
const smooth = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };
const closeAlpha = (f) => smooth(span(f, CU_A, CU_A + 0.5)) * (1 - smooth(span(f, CU_A_END - 0.5, CU_A_END))) + smooth(span(f, CU_B, CU_B + 0.5)) * (1 - smooth(span(f, CU_B_END - 0.45, CU_B_END)));
const tipFor = (i, dy) => [BOLT[i][0], KB.FACE + 0.25 + dy, BOLT[i][1]];

function stateB(f) {
  const s = { dy: [0, 0, 0, 0, 0], ba: [0, 0, 0, 0, 0], rust: [1, 1, 1, 1, 1, 1, 1], tip: [0, 44, 0], toolAlpha: 0, brush: false, spin: 0, wheel: [0, 0, 0], wheelAlpha: 1, newTyre: false, zoom: 1, shine: 0, glint: 0, dust: 0, orbit: 0, tag: "" };
  if (f < 20) {
    const u = f - CU_A;
    for (let i = 0; i < 5; i++) { const t0 = 0.8 + i * 0.56; s.dy[i] = 8 * ease(span(u, t0 + 0.14, t0 + 0.44)); s.ba[i] = 1 - clamp01(span(u, t0 + 0.46, t0 + 0.56)); }
    if (u < 4.3) {
      const j = Math.min(4, Math.max(0, Math.floor((u - 0.8) / 0.56))), w = u - 0.8 - j * 0.56;
      if (u < 0.8) s.tip = mix3([BOLT[0][0], KB.FACE + 38, BOLT[0][1] - 5], tipFor(0, 0), out3(span(u, 0.2, 0.8)));
      else if (u < 3.6) s.tip = w < 0.14 && j > 0 ? mix3(tipFor(j - 1, 8), tipFor(j, 0), ease(w / 0.14)) : tipFor(j, s.dy[j]);
      else s.tip = mix3(tipFor(4, 8), [BOLT[4][0], KB.FACE + 46, BOLT[4][1] - 6], in3(span(u, 3.6, 4.2)));
      s.toolAlpha = Math.min(clamp01(span(u, 0.2, 0.55)), 1 - clamp01(span(u, 3.75, 4.2)));
      s.spin = u * 14;
    }
    s.wheel = [-48 * in3(span(u, 4.35, 5.0)), 24 * ease(span(u, 3.85, 4.5)), 0];
    s.wheelAlpha = 1 - clamp01(span(u, 4.5, 5.0));
    s.zoom = 1 + 0.42 * ease(span(u, 4.7, 5.5));
    if (u >= 4.3) {
      s.brush = true;
      const turned = TAU * 2 * clamp01(span(u, 5.7, 8.3));
      s.orbit = turned;
      const enter = out3(span(u, 5.2, 5.7)), leave = in3(span(u, 8.3, 8.8));
      s.tip = [KB.ORBIT * Math.sin(turned), 0.7 + 36 * (1 - enter) + 42 * leave, KB.ORBIT * Math.cos(turned) - 4 * (1 - enter) - 6 * leave];
      s.toolAlpha = Math.min(clamp01(span(u, 5.2, 5.5)), 1 - clamp01(span(u, 8.4, 8.8)));
      s.spin = u * 26;
      for (let i = 0; i < 6; i++) s.rust[i] = 1 - clamp01((turned - i * (TAU / 6) - 0.2) / (TAU / 6 + 0.35));
      s.rust[6] = 1 - clamp01(span(turned, TAU * 0.35, TAU * 0.9));
      s.dust = u > 5.7 && u < 8.3 ? 1 : 0;
      s.shine = clamp01(span(u, 7.0, 8.4));
      s.glint = clamp01(span(u, 8.0, 8.5));
    }
    s.tag = u < 3.75 ? "Zbliżenie: odkręcamy śruby" : u < 5.2 ? "Koło schodzi z piasty. Na piaście rdza i brud" : u < 8.3 ? "Czyścimy piastę szczotką drucianą na wkrętarce" : "Czysta piasta: koło przylega równo";
  } else {
    const v = f - CU_B;
    s.newTyre = true; s.shine = 1; s.glint = 0.6 * (1 - clamp01(span(v, 0.5, 0.9))); s.rust.fill(0);   // błyski tylko dopóki widać piastę
    s.wheel = [-48 * (1 - out3(span(v, 0.15, 0.9))), 24 * (1 - ease(span(v, 0.8, 1.35))), 0];
    s.wheelAlpha = clamp01(span(v, 0.15, 0.6));
    for (let n = 0; n < 5; n++) { const i = STAR[n], t0 = 1.45 + n * 0.5; s.dy[i] = 8 * (1 - ease(span(v, t0 + 0.14, t0 + 0.42))); s.ba[i] = clamp01(span(v, t0 + 0.04, t0 + 0.12)); }
    const j = Math.min(4, Math.max(0, Math.floor((v - 1.45) / 0.5))), w = v - 1.45 - j * 0.5, i = STAR[j];
    if (v < 1.45) s.tip = mix3([BOLT[0][0], KB.FACE + 42, BOLT[0][1] - 5], tipFor(STAR[0], 8), out3(span(v, 0.9, 1.45)));
    else if (v < 3.95) s.tip = w < 0.14 && j > 0 ? mix3(tipFor(STAR[j - 1], 0), tipFor(i, 8), ease(w / 0.14)) : tipFor(i, s.dy[i]);
    else s.tip = mix3(tipFor(STAR[4], 0), [BOLT[STAR[4]][0], KB.FACE + 42, BOLT[STAR[4]][1] - 6], in3(span(v, 3.95, 4.35)));
    s.toolAlpha = Math.min(clamp01(span(v, 0.9, 1.25)), 1 - clamp01(span(v, 4.0, 4.35)));
    s.spin = -v * 14;
    s.tag = v < 1.4 ? "Koło wraca na czystą piastę" : "Dokręcamy śruby do czystej piasty";
  }
  return s;
}

let shownTag = "", shownHead = null, shownTyre = null;
function drawB(f, alpha) {
  const s = stateB(f), o = P2.origin, e = (0.84 + 0.16 * alpha) * s.zoom;
  bZoom.setAttribute("transform", "translate(" + f1(o[0]) + " " + f1(o[1]) + ") scale(" + e.toFixed(3) + ") translate(" + f1(-o[0]) + " " + f1(-o[1]) + ")");
  move2(bWheel, s.wheel[0], s.wheel[1], s.wheel[2]); bWheel.setAttribute("opacity", s.wheelAlpha.toFixed(2));
  if (shownTyre !== s.newTyre) { shownTyre = s.newTyre; bTyreOld.style.display = s.newTyre ? "none" : ""; bTyreNew.style.display = s.newTyre ? "" : "none"; }
  for (let i = 0; i < 5; i++) {
    const dy = s.dy[i], a = s.ba[i];
    bBolts[i].setAttribute("opacity", a.toFixed(2));
    move2(bHeads[i], 0, dy, 0);
    let d = "";
    if (dy > 0.08 && a > 0) { const p = pt2(BOLT[i][0], KB.FACE + Math.max(0, dy - 7), BOLT[i][1]), e2 = pt2(BOLT[i][0], KB.FACE + dy + 0.2, BOLT[i][1]); d = "M" + f1(p[0]) + " " + f1(p[1]) + "L" + f1(e2[0]) + " " + f1(e2[1]); }
    bShanks[i].setAttribute("d", d); bShanksB[i].setAttribute("d", d);
  }
  if (shownHead !== s.brush) { shownHead = s.brush; headSocket.style.display = s.brush ? "none" : ""; headBrush.style.display = s.brush ? "" : "none"; }
  move2(tool, s.tip[0], s.tip[1], s.tip[2]); tool.setAttribute("opacity", s.toolAlpha.toFixed(2));
  const r = s.brush ? KB.BRUSH_R : 2.3, y0 = s.brush ? 0.2 : 0.7, y1 = s.brush ? 2.5 : 4.5, n = s.brush ? 7 : 4;
  let d = "";
  for (let i = 0; i < n && s.toolAlpha > 0; i++) {                 // jasne paski pokazują, że głowica się kręci
    const a = s.spin + (i / n) * TAU, sx = Math.sin(a), cz = Math.cos(a);
    if (sx * P2.cosA * P2.cosE + cz * P2.sinE < 0.12) continue;
    const p = pt2(sx * r, y0, cz * r), e3 = pt2(sx * r, y1, cz * r);
    d += "M" + f1(p[0]) + " " + f1(p[1]) + "L" + f1(e3[0]) + " " + f1(e3[1]);
  }
  spinLine.setAttribute("d", d);
  rust.forEach((el, i) => el.setAttribute("opacity", s.rust[i].toFixed(2)));
  shine.setAttribute("opacity", s.shine.toFixed(2));
  glints.forEach((el, i) => el.setAttribute("opacity", (s.glint * (0.35 + 0.65 * Math.abs(Math.sin(f * 4.6 + i * 1.9)))).toFixed(2)));
  const cx = KB.ORBIT * Math.sin(s.orbit), cz0 = KB.ORBIT * Math.cos(s.orbit);
  dust.forEach((el, i) => {                                         // pył rdzy spod szczotki
    if (!s.dust) { el.setAttribute("opacity", "0"); return; }
    const life = (f * 1.7 + i / dust.length) % 1, a = s.orbit - 1.2 + (((i * 0.618) % 1) - 0.5) * 1.6, far = 3 + 10 * life;
    const p = pt2(cx + Math.sin(a) * far, 1 + 5 * life, cz0 + Math.cos(a) * far - 7 * life * life);
    el.setAttribute("cx", f1(p[0])); el.setAttribute("cy", f1(p[1])); el.setAttribute("opacity", ((1 - life) * 0.9).toFixed(2));
  });
  if (s.tag !== shownTag) { shownTag = s.tag; tag.textContent = s.tag; }
}
`;

  const css = `
.iso[data-figura="wymiana"] .iso-svg{overflow:hidden}
.iso[data-figura="wymiana"] .kb-scena{position:relative}
.iso[data-figura="wymiana"] .kb-tag{position:absolute;left:50%;top:2.4%;transform:translateX(-50%);width:max-content;max-width:94%;padding:.42em .95em;border-radius:999px;background:rgba(15,18,22,.9);border:1px solid rgba(255,106,19,.75);color:#ffe7d8;font:700 clamp(11px,2.7vw,15px)/1.25 Manrope,system-ui,sans-serif;text-align:center;opacity:0;pointer-events:none}
.iso[data-figura="wymiana"] .kb-tlo{fill:#0a0d11;stroke:none}
.iso[data-figura="wymiana"] .kb-ramka{fill:none;stroke:var(--anatomy-faint);stroke-width:1}
.iso[data-figura="wymiana"] .kb-otwor{fill:#06080a;stroke:var(--anatomy-lo);stroke-width:.8}
.iso[data-figura="wymiana"] .kb-stal{fill:#c3ccd7;fill-opacity:.62;stroke:none}
.iso[data-figura="wymiana"] .kb-rdza{fill:#a4562a;fill-opacity:.94;stroke:none}
.iso[data-figura="wymiana"] .kb-plama{fill:#55260f;fill-opacity:.82;stroke:none}
.iso[data-figura="wymiana"] .iso-line.kb-blask{stroke:#fff;stroke-width:1.6}
.iso[data-figura="wymiana"] .kb-pyl{fill:#cf7d45;stroke:none}
.iso[data-figura="wymiana"] .iso-svg path.kb-trzpien-b{fill:none;stroke:var(--anatomy-hi);stroke-width:12;vector-effect:none}
.iso[data-figura="wymiana"] .iso-svg path.kb-trzpien{fill:none;stroke:#2b323c;stroke-width:10;stroke-dasharray:2.2 2.4;vector-effect:none}
`;
  return { svg, live, css, P2 };
}
