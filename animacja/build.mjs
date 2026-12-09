// Scena izometryczna "Wymiana opon krok po kroku" (skill anatomy, rozmiar: Figure).
// Uruchomienie: node build.mjs  ->  figura.html (fragment do wklejenia), figura.js, iso.css, podglad.html
// Dwa kadry: widok całego stanowiska (ten plik) i zbliżenie na piastę (zblizenie.mjs).
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { closeUp } from "./zblizenie.mjs";

// Biblioteka rysunku (anatomy kit, licencja MIT) leży w animacja/kit. Inną kopię wskazuje zmienna ANATOMY_KIT.
const KIT = pathToFileURL(process.env.ANATOMY_KIT || join(dirname(fileURLToPath(import.meta.url)), "kit")).href;
const k = await import(KIT + "/iso-kit.mjs");
const G = await import(KIT + "/lathe.mjs");

const HERE = dirname(fileURLToPath(import.meta.url));
const WIDTH = 760, HEIGHT = 500;

/* ---------- świat (jednostka ~ 1 px, x i y na posadzce, z w górę; auto jedzie wzdłuż +x) ---------- */
const PLATE = { x: -140, y: -58, w: 290, d: 170, r: 10 };
const PLATE_H = 9, FOOT_H = 5;

const BODY = { x: -48, y: -22, w: 96, d: 44, r: 9 };       // nadwozie dolne
const BODY_Z = 5, BODY_H = 13;
const CABIN = { x: -32, y: -19, w: 56, d: 38, r: 8 };      // kabina
const CABIN_Z = BODY_Z + BODY_H, CABIN_H = 12;
const WHEEL_R = 9.5, WHEEL_W = 7, RIM_R = 6.2;
const AXLE = [-29, 29];
const WHEEL_Y = 16.5;                                      // wewnętrzna płaszczyzna kół od strony widza

const LIFT_H = 22, LEG = 24;                               // podnośnik równoległoboczny: wznios i długość ramienia
const UNITS = [{ y: -14, d: 6 }, { y: 8, d: 6 }];           // dwie ramy pod progami
const UNIT_X = [-36, 34];
const LEG_FEET = [-30, 6];

const XA = -62, YA = 84.5, ZA = 14.2;                       // stanowisko czyszczenia felgi (koło na rolkach)
const XB = 50, YB = 86, ZB = 17;                            // wyważarka (koło na wale)
const START_X = -88, END_X = 112;

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), [XA - 24, 86, 35], [-48, 22, 54], [48, -22, 54], [70, 58, 46], [130, -52, 22]],
  WIDTH, HEIGHT, { pad: 22, azimuth: 52 },
);

const at = (point) => k.iso(point, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const poly = (points, closed = false) => k.pathOf(points.map(at), closed);
const frameY = (x, y, z) => G.frameOf([x, y, z], [0, 1, 0], [0, 0, 1], [1, 0, 0]);  // oś koła = y, kąt 0 w górę
const group = (part, body, extra = "") => `<g data-part="${part}"${extra}>${body}</g>`;

/* ---------- płyta, posadzka ---------- */
function plate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  const feet = [...k.corners(PLATE, 24)].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
  for (const [x, y] of feet) {
    out.push(S(k.cylinder(x, y, 8, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 6, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 11);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.4, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.55 }));
  // tory jazdy: dwa pasy pod koła
  for (const y of [-25, 15]) out.push(L(k.planOutline({ x: -128, y, w: 266, d: 10, r: 2 }, 0, P, 3), { tone: "faint" }));
  // podziałka na przedniej krawędzi
  const strip = { x: -112, y: PLATE.y + PLATE.d - 12, w: 228, d: 7, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.6, [2, 3.6], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(D([at([strip.x + 2, strip.y + 3.5, 0.6]), at([strip.x + strip.w - 2, strip.y + 3.5, 0.6])], { size: 0.45 }));
  // tabliczka z trzema liniami
  const label = { x: -132, y: 30, w: 30, d: 16, r: 1.5 };
  out.push(S(k.slabOf(label, 0, 0.7, P, 3), { tone: "lo", crease: "none" }));
  for (const [dy, w] of [[4.5, 18], [8, 22], [11.5, 13]]) out.push(L(k.lineOnTop([label.x + 4, label.y + dy], [label.x + 4 + w, label.y + dy], 0.7, P), { tone: "lo", free: true }));
  out.push(D(k.corners(label, 2.4).map(([x, y]) => at([x, y, 0.7])), { size: 0.4 }));
  return out.join("");
}

/* ---------- rekwizyty z tyłu: agregat podnośnika, wózek narzędziowy ---------- */
function backProps() {
  const out = [];
  const unit = { x: -128, y: -52, w: 24, d: 16, r: 2 };
  out.push(S(k.slabOf(unit, 0, 13, P, 4, 0.6), { tone: "mid", inner: L(k.sideSeam(unit, 9, P, 4), { tone: "faint" }) }));
  out.push(S(k.cylinder(unit.x + 8, unit.y + 8, 4.6, 13, 9, P, 24, 0.5), { tone: "mid" }));
  out.push(L(k.knurl(unit.x + 8, unit.y + 8, 4.6, 13, 22, 22, P, 0), { tone: "lo" }));
  out.push(S(k.cylinder(unit.x + 18, unit.y + 8, 1.5, 13, 5, P, 14), { tone: "mid" }));
  out.push(D([at([unit.x + 18, unit.y + 8, 18])], { size: 0.5, tone: "hi" }));
  out.push(D(k.corners(unit, 2.6).map(([x, y]) => at([x, y, 13])), { size: 0.4 }));
  // przewód hydrauliczny po posadzce do dalszej ramy podnośnika
  out.push(k.wireSvg(at([unit.x + unit.w, unit.y + 12, 2]), at([UNIT_X[0], UNITS[0].y + 3, 1.6]), { via: [at([-96, -40, 0]), at([-62, -40, 0]), at([-50, -11, 0])], tone: "lo" }));

  const cart = { x: 104, y: -52, w: 26, d: 16, r: 2 };
  for (const [x, y] of k.corners(cart, 3).sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P))) out.push(S(k.cylinder(x, y, 1.8, 0, 3, P, 12), { tone: "lo" }));
  out.push(S(k.slabOf(cart, 3, 15, P, 4, 0.6), { tone: "mid", inner: L(k.sideSeam(cart, 8, P, 4) + k.sideSeam(cart, 13, P, 4), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(cart, 2.4), 18, P, 3), { tone: "faint" }));
  out.push(S(k.cylinder(cart.x + 8, cart.y + 8, 2.6, 18, 3, P, 16), { tone: "mid" }));
  out.push(S(k.slabOf({ x: cart.x + 13, y: cart.y + 5, w: 9, d: 3, r: 1 }, 18, 2, P, 2), { tone: "mid" }));
  out.push(D([[cart.x + 15, cart.y + 11], [cart.x + 18, cart.y + 11], [cart.x + 21, cart.y + 11]].map(([x, y]) => at([x, y, 18])), { size: 0.5, tone: "mid" }));
  return out.join("");
}

/* ---------- podnośnik: rama dolna (stała), ramiona (rysowane na żywo), rama górna (jedzie w górę) ---------- */
function liftBase(unit) {
  const plan = { x: UNIT_X[0], y: unit.y, w: UNIT_X[1] - UNIT_X[0], d: unit.d, r: 1.2 };
  return S(k.slabOf(plan, 0, 2.5, P, 3, 0.4), { tone: "mid" }) + D([plan.x + 3, plan.x + plan.w - 3].map((x) => at([x, unit.y + unit.d / 2, 2.5])), { size: 0.4 });
}
function liftRail(unit) {
  const plan = { x: UNIT_X[0] + LEG - 4, y: unit.y, w: UNIT_X[1] - UNIT_X[0] - 6, d: unit.d, r: 1.2 };
  const out = [S(k.slabOf(plan, 2.5, 2.5, P, 3, 0.4), { tone: "mid" })];
  for (const x of [plan.x + 5, plan.x + plan.w - 12]) out.push(S(k.slabOf({ x, y: unit.y + 0.6, w: 7, d: unit.d - 1.2, r: 0.8 }, 5, 0.01, P, 2), { tone: "lo", flat: true }));
  return out.join("");
}
const legPath = (unit, foot, h) => {
  const y = unit.y + unit.d, reach = Math.sqrt(LEG * LEG - h * h);
  return poly([[foot, y, 1.4], [foot + reach, y, 1.4 + h + 2.2], [foot + reach, y, 3.6 + h + 2.2 - 2.2], [foot, y, 3.6 - 0.6]].map(([x, yy, z]) => [x, yy, z]), true);
};

/* ---------- koła ---------- */
function tyre(F, { lit = false, dense = false } = {}) {
  const ribs = L(G.ribsOf(F, 0, WHEEL_W, WHEEL_R, dense ? 46 : 24, P), { tone: lit ? "mid" : "lo" });
  return S(G.ringBand(0, WHEEL_W, RIM_R, WHEEL_R, F, P), { tone: lit ? "hi" : "mid", lit, inner: ribs })
    + L(G.circleOf(F, WHEEL_W, (WHEEL_R + RIM_R) / 2 + 0.5, P), { tone: lit ? "mid" : "faint" });
}
function plainWheel(F, face = true) {
  const ribs = L(G.ribsOf(F, 0, WHEEL_W, WHEEL_R, 24, P), { tone: "lo" });
  let out = S(G.disc(0, WHEEL_W, WHEEL_R, F, P), { tone: "mid", inner: ribs });
  if (face) out += L(G.circleOf(F, WHEEL_W, RIM_R, P), { tone: "mid" }) + L(G.circleOf(F, WHEEL_W, 1.5, P), { tone: "mid" });
  return out;
}

/* ---------- auto ---------- */
function car() {
  const out = [];
  for (const x of AXLE) out.push(plainWheel(frameY(x, -WHEEL_Y - WHEEL_W, WHEEL_R), false));          // koła po dalszej stronie
  const sill = L(k.sideSeam(BODY, BODY_Z + 3, P, 8), { tone: "faint" }) + L(k.sideSeam(BODY, BODY_Z + 9.5, P, 8), { tone: "lo" });
  out.push(S(k.slabOf(BODY, BODY_Z, BODY_H, P, 8, 0.9), { tone: "hi", inner: sill }));
  // przód (+x): reflektory, grill, tablica
  const fx = BODY.x + BODY.w;
  for (const y of [-14, 9]) out.push(L(poly([[fx, y, 12.2], [fx, y + 5, 12.2], [fx, y + 5, 15.2], [fx, y, 15.2]], true), { tone: "hi" }));
  for (const z of [12.9, 14.4]) out.push(L(poly([[fx, -9, z], [fx, 9, z]]), { tone: "lo" }));
  out.push(L(poly([[fx, -4.5, 6.4], [fx, 4.5, 6.4], [fx, 4.5, 9], [fx, -4.5, 9]], true), { tone: "mid" }));
  // bok od strony widza (+y): łuki nadkoli, podział drzwi, klamki
  const sy = BODY.y + BODY.d;
  for (const x of AXLE) {
    const arch = [];
    for (let i = 0; i <= 16; i++) { const t = Math.PI * (i / 16); arch.push([x + Math.cos(t) * 11.6, sy, Math.max(BODY_Z, WHEEL_R + Math.sin(t) * 11.6 * 0.74)]); }
    arch.unshift([x + 11.6, sy, BODY_Z]); arch.push([x - 11.6, sy, BODY_Z]);   // łuk schodzi do dolnej krawędzi nadwozia
    out.push(L(poly(arch), { tone: "mid" }));
  }
  for (const x of [-8, 13]) out.push(L(poly([[x, sy, BODY_Z], [x, sy, BODY_Z + BODY_H]]), { tone: "lo" }));
  out.push(D([[-12, 15.6], [9, 15.6]].map(([x, z]) => at([x, sy, z])), { size: 0.5, tone: "hi" }));
  // kabina
  const belt = L(k.sideSeam(CABIN, CABIN_Z + 2, P, 8), { tone: "faint" });
  out.push(S(k.slabOf(CABIN, CABIN_Z, CABIN_H, P, 8, 0.8), { tone: "hi", inner: belt }));
  const cy = CABIN.y + CABIN.d, cx = CABIN.x + CABIN.w, w0 = CABIN_Z + 3, w1 = CABIN_Z + CABIN_H - 2;
  for (const [x0, x1] of [[-24, -9.5], [-7, 14]]) out.push(L(poly([[x0, cy, w0], [x1, cy, w0], [x1 - 1.4, cy, w1], [x0 + 1.4, cy, w1]], true), { tone: "mid" }));
  out.push(L(poly([[cx, -11, w0], [cx, 11, w0], [cx, 9.6, w1], [cx, -9.6, w1]], true), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(CABIN, 5), CABIN_Z + CABIN_H, P, 6), { tone: "faint" }));
  for (const y of [-12, 12]) out.push(L(k.lineOnTop([-26.83, y], [18.83, y], CABIN_Z + CABIN_H, P), { tone: "lo" }));
  out.push(D([at([-26, 0, CABIN_Z + CABIN_H])], { size: 0.5, tone: "hi" }));
  out.push(S(k.slabOf({ x: 18, y: cy - 0.4, w: 3.4, d: 3.6, r: 1 }, CABIN_Z + 1, 2.6, P, 2), { tone: "hi", crease: "none" }));   // lusterko
  // piasta przedniego koła (widać ją, gdy koło jest zdjęte) i iskry czyszczenia piasty
  const FH = frameY(AXLE[1], sy - 1.6, WHEEL_R);
  out.push(S(G.disc(0, 2.2, 4.8, FH, P), { tone: "mid" }) + L(G.circleOf(FH, 2.2, 2.2, P), { tone: "hi" }));
  out.push(D(G.dotsOf(FH, 2.2, 3.4, 5, P, { all: true }), { size: 0.45, tone: "hi" }));
  const hc = at([AXLE[1], sy + 0.6, WHEEL_R]);
  out.push([[-9, -7, 2], [9, -8, 1.7], [10, 5, 2.2], [-8, 6, 1.6]].map(([dx, dy, r], index) => `<path data-part="hub-spark" data-i="${index}" class="iso-line" data-tone="lit" opacity="0" d="M${(hc[0] + dx - r).toFixed(1)} ${(hc[1] + dy).toFixed(1)}h${2 * r}M${(hc[0] + dx).toFixed(1)} ${(hc[1] + dy - r).toFixed(1)}v${2 * r}"/>`).join(""));
  // tylne koło od strony widza (zostaje na aucie); szprychy rysuje skrypt
  const FR = frameY(AXLE[0], WHEEL_Y, WHEEL_R);
  out.push(plainWheel(FR));
  out.push(`<path data-part="spokes-rear" class="iso-line" data-tone="mid" d=""/>`);
  return out.join("");
}

/* ---------- koło obsługiwane: felga (akcent), dwie opony (stara i nowa), iskry czystości, ciężarek ---------- */
function servicedWheel() {
  const F = frameY(AXLE[1], WHEEL_Y, WHEEL_R);
  const out = [];
  const lip = L(G.circleOf(F, WHEEL_W - 0.5, RIM_R - 0.9, P), { tone: "mid" });
  out.push(S(G.disc(0.6, WHEEL_W - 0.5, RIM_R, F, P), { tone: "hi", lit: true }) + lip);
  out.push(`<path data-part="spokes" class="iso-line" data-tone="lit" d=""/>`);
  out.push(`<g data-part="lugs" class="iso-dots" data-tone="hi"></g>`);
  out.push(L(G.circleOf(F, WHEEL_W - 0.5, 1.5, P), { tone: "lit" }));
  out.push(group("tyre-old", tyre(F)));
  out.push(group("tyre-new", tyre(F, { lit: true, dense: true }), ` opacity="0"`));
  const c = at([AXLE[1], WHEEL_Y + WHEEL_W, WHEEL_R]);
  const sparks = [[-13, -9, 2.6], [12, -11, 2], [15, 4, 2.8], [-15, 5, 2], [1, -16, 2.2], [3, 14, 1.8]]
    .map(([dx, dy, r], index) => `<path data-part="spark" data-i="${index}" class="iso-line" data-tone="lit" opacity="0" d="M${(c[0] + dx - r).toFixed(1)} ${(c[1] + dy).toFixed(1)}h${2 * r}M${(c[0] + dx).toFixed(1)} ${(c[1] + dy - r).toFixed(1)}v${2 * r}"/>`);
  out.push(sparks.join(""));
  out.push(`<g data-part="old-weights" fill="var(--anatomy-mid)"></g><g data-part="new-weights" fill="var(--anatomy-lit)" opacity="0"></g>`);
  return out.join("");
}

/* ---------- stanowisko czyszczenia felgi ---------- */
function stationA() {
  const out = [];
  const base = { x: XA - 17, y: YA - 3, w: 34, d: 14, r: 2 };
  out.push(S(k.slabOf(base, 0, 2.4, P, 4, 0.5), { tone: "mid" }));
  out.push(D(k.corners(base, 2.4).map(([x, y]) => at([x, y, 2.4])), { size: 0.4 }));
  for (const dx of [-6.5, 6.5]) {
    const F = frameY(XA + dx, YA - 1.5, 4.5);
    out.push(S(G.disc(0, 11, 2.2, F, P), { tone: "mid", inner: L(G.ribsOf(F, 0, 11, 2.2, 10, P), { tone: "lo" }) }));
  }
  const col = [XA - 24, YA + 1.5];
  out.push(S(k.cylinder(col[0], col[1], 4.2, 0, 1.6, P, 22), { tone: "mid" }));
  out.push(S(k.cylinder(col[0], col[1], 1.8, 1.6, 30, P, 16), { tone: "mid", crease: "none" }));
  out.push(L([10, 20].map((z) => k.sideArc(col[0], col[1], 1.8, z, P, 10)).join(""), { tone: "faint" }));
  out.push(S(k.slabOf({ x: col[0] - 1.6, y: col[1] - 1.3, w: 27.5, d: 2.6, r: 1.1 }, 31.6, 2.2, P, 3, 0.3), { tone: "mid" }));
  out.push(S(k.cylinder(XA, col[1], 1.5, 27.6, 4, P, 14), { tone: "mid" }));
  const spray = [-1.6, 0, 1.6].map((dx) => L(poly([[XA + dx * 0.5, col[1], 27.4], [XA + dx, col[1], ZA + WHEEL_R + 0.4]]), { tone: "hi", dotted: true, free: true })).join("");
  out.push(group("spray", spray, ` opacity="0"`));
  return out.join("");
}
function brushArm() {
  const out = [];
  const post = [XA + 17, YA + WHEEL_W + 5];
  out.push(S(k.cylinder(post[0], post[1], 2.6, 0, 1.4, P, 18), { tone: "mid" }));
  out.push(S(k.cylinder(post[0], post[1], 1.5, 1.4, ZA + 0.6, P, 14), { tone: "mid", crease: "none" }));
  const F = frameY(XA + 3.2, YA + WHEEL_W + 0.4, ZA);
  const arm = S(k.slabOf({ x: XA + 3.2, y: post[1] - 1.2, w: post[0] - XA - 3.2 + 1.4, d: 2.4, r: 1 }, ZA - 1, 2, P, 3, 0.3), { tone: "mid" });
  const head = S(G.disc(0, 3, 2.9, F, P), { tone: "hi", inner: L(G.ribsOf(F, 0, 3, 2.9, 14, P), { tone: "lo" }) }) + L(G.circleOf(F, 3, 1, P), { tone: "mid" });
  out.push(group("brush", head + arm));
  return out.join("");
}

/* ---------- wyważarka ---------- */
function stationB() {
  const out = [];
  const cab = { x: XB - 14, y: YB - 30, w: 34, d: 24, r: 3 };
  const face = cab.y + cab.d;
  const seams = L(k.sideSeam(cab, 6, P, 5) + k.sideSeam(cab, 20, P, 5), { tone: "faint" });
  out.push(S(k.slabOf(cab, 0, 24, P, 5, 0.8), { tone: "mid", inner: seams }));
  out.push(L(k.planOutline(k.insetPlan(cab, 3), 24, P, 4), { tone: "faint" }));
  out.push(D([[cab.x + 8, cab.y + 8], [cab.x + 12, cab.y + 8], [cab.x + 16, cab.y + 8], [cab.x + 8, cab.y + 12], [cab.x + 12, cab.y + 12]].map(([x, y]) => at([x, y, 24])), { size: 0.55, tone: "mid" }));
  for (const [z, w] of [[9, 12], [11.5, 9], [14, 12]]) out.push(L(poly([[cab.x + 18, face, z], [cab.x + 18 + w, face, z]]), { tone: "lo", free: true }));
  // słupek z ekranem
  out.push(S(k.cylinder(cab.x + 27, cab.y + 5, 1.4, 24, 11, P, 14), { tone: "mid", crease: "none" }));
  const screen = { x: cab.x + 20, y: cab.y + 3.4, w: 13, d: 3.2, r: 1 };
  out.push(S(k.slabOf(screen, 35, 8, P, 3, 0.4), { tone: "hi" }));
  out.push(L(poly([[screen.x + 2, screen.y + screen.d, 37], [screen.x + 11, screen.y + screen.d, 37], [screen.x + 11, screen.y + screen.d, 41.4], [screen.x + 2, screen.y + screen.d, 41.4]], true), { tone: "mid" }));
  // kołnierz i wał (część za kołem)
  const F = frameY(XB, face, ZB);
  out.push(S(G.disc(0, 1.4, 3.4, F, P), { tone: "mid" }));
  out.push(S(G.disc(1.4, YB - face + 1, 1.3, F, P), { tone: "mid", crease: "none" }));
  return out.join("");
}
function shaftTip() {
  const face = YB - 30 + 24;
  const F = frameY(XB, face, ZB);
  const s0 = YB + WHEEL_W - face;
  return S(G.disc(s0 - 0.4, s0 + 1.2, 1.3, F, P), { tone: "mid", crease: "none" })
    + S(G.disc(s0 + 1.2, s0 + 3.4, 2.7, F, P), { tone: "hi", inner: L(G.ribsOf(F, s0 + 1.2, s0 + 3.4, 2.7, 12, P), { tone: "lo" }) })
    + D([at([XB, face + s0 + 3.4, ZB])], { size: 0.5, tone: "hi" });
}

/* ---------- stosy opon ---------- */
function stack(cx, cy, count, tone) {
  const out = [`<path class="iso-halo" d="${k.haloOf({ x: cx - 8, y: cy - 8, w: 16, d: 16, r: 8 }, 0, 0.1, P)}" style="filter:blur(5px)"/>`];
  for (let i = 0; i < count; i++) {
    const z = i * WHEEL_W;
    out.push(S(k.cylinder(cx, cy, WHEEL_R, z, WHEEL_W, P, 40, 0.5), { tone }));
    out.push(L(k.knurl(cx, cy, WHEEL_R, z, z + WHEEL_W, 30, P, 0), { tone: "lo" }));
  }
  const top = count * WHEEL_W;
  out.push(L(k.ring(cx, cy, RIM_R, top, P, 28), { tone: "mid" }) + L(k.ring(cx, cy, RIM_R - 1.2, top, P, 24), { tone: "faint" }));
  return out.join("");
}

/* ---------- składanie ---------- */
const carShadow = `<path class="iso-halo" d="${k.haloOf(k.insetPlan(BODY, -2), 0, 0.1, P)}" style="filter:blur(7px)"/>`;
const CU = closeUp(k, G);
const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "Stanowisko wymiany opon w rzucie izometrycznym. Auto wjeżdża na podnośnik, który unosi je nad posadzkę. W zbliżeniu widać odkręcanie śrub, zdjęcie koła i czyszczenie zardzewiałej piasty szczotką drucianą na wkrętarce. Potem stara opona i stare ciężarki schodzą z felgi, felga jest czyszczona, dostaje nową oponę i koło jest wyważane od nowa. W drugim zbliżeniu koło wraca na czystą piastę i śruby są dokręcane. Na koniec auto zjeżdża z podnośnika i odjeżdża.",
  body: [
    `<defs><clipPath id="kb-okno"><rect x="10" y="10" width="740" height="480" rx="14"/></clipPath></defs><g data-part="shot-a">`,
    plate(),
    backProps(),
    group("shadow", carShadow, ` opacity="0"`),
    liftBase(UNITS[0]),
    `<path data-part="leg" data-u="0" data-f="0" class="iso-leg" d=""/><path data-part="leg" data-u="0" data-f="1" class="iso-leg" d=""/>`,
    group("rail", liftRail(UNITS[0]), ` data-u="0"`),
    liftBase(UNITS[1]),
    `<path data-part="leg" data-u="1" data-f="0" class="iso-leg" d=""/><path data-part="leg" data-u="1" data-f="1" class="iso-leg" d=""/>`,
    group("rail", liftRail(UNITS[1]), ` data-u="1"`),
    group("car", car(), ` opacity="0"`),
    stack(-114, 72, 2, "mid"),
    stationA(),
    stationB(),
    stack(108, 74, 3, "hi"),
    group("wheel", servicedWheel(), ` opacity="0"`),
    brushArm(),
    shaftTip(),
    `</g>`,
    CU.svg,
  ],
});

/* ---------- ruch ---------- */
const C = k.cameraOf(P);
const live = `
const P = ${JSON.stringify({ origin: P.origin, sinA: C.sinA, cosA: C.cosA, sinE: C.sinE, cosE: C.cosE, k: C.k })};
const K = ${JSON.stringify({ WHEEL_R, WHEEL_W, RIM_R, WHEEL_Y, AXLE, LIFT_H, LEG, UNITS, LEG_FEET, XA, YA, ZA, XB, YB, ZB, START_X, END_X })};
const vec = (x, y, z) => [(x * P.sinA - y * P.cosA) * P.k, ((x * P.cosA + y * P.sinA) * P.sinE - z * P.cosE) * P.k];
const pt = (x, y, z) => { const v = vec(x, y, z); return [P.origin[0] + v[0], P.origin[1] + v[1]]; };
const f1 = (n) => (Math.round(n * 10) / 10).toFixed(1);
const move = (el, x, y, z) => { const v = vec(x, y, z); el.setAttribute("transform", "translate(" + f1(v[0]) + " " + f1(v[1]) + ")"); };
const root = document.querySelector("[data-figura='wymiana']");
const svg = root.querySelector("svg");
const q = (name) => svg.querySelector('[data-part="' + name + '"]');
const car = q("car"), shadow = q("shadow"), wheel = q("wheel"), spokes = q("spokes"), spokesRear = q("spokes-rear"), lugs = q("lugs");
const tyreOld = q("tyre-old"), tyreNew = q("tyre-new"), brush = q("brush"), spray = q("spray"), oldWeights = q("old-weights"), newWeights = q("new-weights");
const hubSparks = [...svg.querySelectorAll('[data-part="hub-spark"]')];
const OLD_AT = [0.2, 0.62, 1.05, 1.5, 2.6, 3.05, 3.5, 4.4, 5.3], NEW_AT = [1.1, 1.52];   // stare ciężarki: dużo i byle gdzie; nowe: dwa, tam gdzie trzeba
OLD_AT.forEach(() => oldWeights.insertAdjacentHTML("beforeend", '<circle r="1.05"/>'));
NEW_AT.forEach(() => newWeights.insertAdjacentHTML("beforeend", '<circle r="1.35"/>'));
const oldDots = [...oldWeights.children], newDots = [...newWeights.children];
const rails = [...svg.querySelectorAll('[data-part="rail"]')], legs = [...svg.querySelectorAll('[data-part="leg"]')], sparks = [...svg.querySelectorAll('[data-part="spark"]')];
const readout = root.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
for (let i = 0; i < 5; i++) lugs.insertAdjacentHTML("beforeend", '<circle r="0.5"/>');
const lugDots = [...lugs.children];

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => { v = clamp01(v); return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; };   // spokojne przyspieszenie i hamowanie
const out3 = (v) => 1 - Math.pow(1 - clamp01(v), 3);
const in3 = (v) => Math.pow(clamp01(v), 3);
const span = (t, a, b) => (t - a) / (b - a);
const mix = (a, b, v) => a + (b - a) * v;
const mix3 = (a, b, v) => [mix(a[0], b[0], v), mix(a[1], b[1], v), mix(a[2], b[2], v)];

const T = 35;                                                           // długość całego filmu w sekundach
const dxOf = (h) => Math.sqrt(K.LEG * K.LEG - h * h) - K.LEG;          // równoległobok: rama górna cofa się, gdy idzie w górę
const HUB = [dxOf(K.LIFT_H), 0, K.LIFT_H];
const OUT = [HUB[0], 17, K.LIFT_H];
const AT_A = [K.XA - K.AXLE[1], K.YA - K.WHEEL_Y, K.ZA - K.WHEEL_R];
const AT_B = [K.XB - K.AXLE[1], K.YB - K.WHEEL_Y, K.ZB - K.WHEEL_R];
// Czas filmu f (0..T) a czas widoku ogólnego: w trakcie zbliżeń widok ogólny stoi, a po nich rusza dalej.
const tauOf = (f) => f < 5.4 ? f : f < 14.3 ? 5.4 : f < 14.8 ? 6.3 : f < 25.4 ? 6.3 + (f - 14.8) : f < 29.6 ? 16.9 : f < 30 ? 17.6 : 17.6 + (f - 30);
const STEPS = [
  [0, "1 · wjazd na stanowisko"], [3.6, "2 · podnośnik unosi auto"], [5.6, "3 · odkręcamy śruby"], [9.2, "4 · koło schodzi z piasty"],
  [10.6, "5 · czyszczenie piasty szczotką drucianą"], [13.7, "6 · czysta piasta"], [14.6, "7 · koło jedzie na stanowisko"],
  [16.8, "8 · opona i stare ciężarki schodzą z felgi"], [17.5, "9 · czyszczenie felgi"], [19.1, "10 · nowa opona na felgę"], [20.2, "11 · wyważanie koła od nowa"],
  [23.7, "12 · koło wraca do auta"], [25.6, "13 · koło na czystą piastę"], [26.8, "14 · dokręcamy śruby"], [30, "15 · auto na ziemię"], [31.8, "16 · gotowe, odjazd"]
];
const GROUPS = [[0, 1], [9.2, 2], [14.6, 3], [20.2, 4], [23.7, 5]];   // kroki opisane obok rysunku

function state(t) {
  const s = {};
  s.x = t < 3.2 ? mix(K.START_X, 0, out3(span(t, 0, 3.2))) : t < 19.4 ? 0 : mix(0, K.END_X, in3(span(t, 19.4, 22)));
  s.h = t < 3.6 ? 0 : t < 5.2 ? K.LIFT_H * ease(span(t, 3.6, 5.2)) : t < 17.6 ? K.LIFT_H : K.LIFT_H * (1 - ease(span(t, 17.6, 19)));
  s.alpha = Math.min(clamp01(span(t, 0, 0.7)), 1 - clamp01(span(t, 21.3, 22)));
  const dx = dxOf(s.h);
  s.car = [s.x + dx, 0, s.h];
  // koło: na piaście, wysunięte, na stanowiskach
  let w;
  if (t < 5.5) w = [s.car[0], 0, s.h];
  else if (t < 6.3) w = mix3(HUB, OUT, ease(span(t, 5.5, 6.3)));
  else if (t < 8.0) { const v = ease(span(t, 6.3, 8.0)); w = mix3(OUT, AT_A, v); }
  else if (t < 11.7) w = AT_A;
  else if (t < 13.0) { const v = ease(span(t, 11.7, 13.0)); w = mix3(AT_A, AT_B, v); w[2] += Math.sin(v * Math.PI) * 7; }
  else if (t < 15.2) w = AT_B;
  else if (t < 16.9) { const v = ease(span(t, 15.2, 16.9)); w = mix3(AT_B, OUT, v); }
  else if (t < 17.6) w = mix3(OUT, HUB, ease(span(t, 16.9, 17.6)));
  else w = [s.car[0], 0, s.h];
  s.wheel = w;
  // obrót: toczenie + mycie + wyważanie
  const roll = -(s.x - K.START_X) / K.WHEEL_R;
  const wash = Math.PI * 2 * 2 * ease(span(t, 8.9, 10.7));
  const spin = Math.PI * 2 * 6 * ease(span(t, 13.1, 15.0));
  s.roll = roll; s.turn = roll - wash - spin;
  s.oldOut = t < 8.3 ? 0 : ease(span(t, 8.3, 9.0));
  s.oldAlpha = t < 8.6 ? 1 : 1 - clamp01(span(t, 8.6, 9.0));
  s.newOut = t < 10.6 ? 1 : 1 - ease(span(t, 10.6, 11.4));
  s.newAlpha = t < 10.6 ? 0 : clamp01(span(t, 10.6, 10.95));
  s.brush = t < 7.9 ? 1 : t < 8.3 ? 1 - ease(span(t, 7.9, 8.3)) : t < 11.4 ? 0 : ease(span(t, 11.4, 11.8));
  s.wash = Math.min(clamp01(span(t, 9.0, 9.3)), 1 - clamp01(span(t, 10.3, 10.6)));
  s.weight = clamp01(span(t, 14.7, 15.1));
  s.oldWeights = t < 9.0 ? 1 : 1 - clamp01(span(t, 9.0, 9.6));
  s.hubWash = 0;                                                      // czyszczenie piasty pokazuje zbliżenie
  return s;
}

function spokePath(cx, y, cz, r0, r1, turn, count) {
  let d = "";
  for (let i = 0; i < count; i++) {
    const a = turn + (i / count) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
    const p = pt(cx + s * r0, y, cz + c * r0), e = pt(cx + s * r1, y, cz + c * r1);
    d += "M" + f1(p[0]) + " " + f1(p[1]) + "L" + f1(e[0]) + " " + f1(e[1]);
  }
  return d;
}
function legPath(unit, foot, h) {
  const y = unit.y + unit.d, reach = Math.sqrt(K.LEG * K.LEG - h * h);
  const a = pt(foot, y, 1.4), b = pt(foot + reach, y, 1.4 + h + 2.2), c = pt(foot + reach, y, 3.6 + h), e = pt(foot, y, 3.0);
  return "M" + [a, b, c, e].map((p) => f1(p[0]) + " " + f1(p[1])).join("L") + "Z";
}

function drawA(t) {
  const s = state(t);
  move(car, s.car[0], 0, s.car[2]); car.setAttribute("opacity", f1(s.alpha * 10) / 10);
  move(shadow, s.car[0], 0, 0); shadow.setAttribute("opacity", (s.alpha * (1 - 0.35 * s.h / K.LIFT_H)).toFixed(2));
  rails.forEach((rail) => move(rail, s.car[0] - s.x, 0, s.h));
  legs.forEach((leg) => leg.setAttribute("d", legPath(K.UNITS[+leg.dataset.u], K.LEG_FEET[+leg.dataset.f], s.h)));
  move(wheel, s.wheel[0], s.wheel[1], s.wheel[2]); wheel.setAttribute("opacity", f1(s.alpha * 10) / 10);
  const face = K.WHEEL_Y + K.WHEEL_W;
  spokes.setAttribute("d", spokePath(K.AXLE[1], face - 0.5, K.WHEEL_R, 1.5, K.RIM_R - 0.9, s.turn, 5));
  spokesRear.setAttribute("d", spokePath(K.AXLE[0], face, K.WHEEL_R, 1.5, K.RIM_R, s.roll, 5));
  lugDots.forEach((dot, i) => { const a = s.turn + (i / 5) * Math.PI * 2 + 0.63, p = pt(K.AXLE[1] + Math.sin(a) * 2.9, face - 0.5, K.WHEEL_R + Math.cos(a) * 2.9); dot.setAttribute("cx", f1(p[0])); dot.setAttribute("cy", f1(p[1])); });
  move(tyreOld, 0, s.oldOut * 16, 0); tyreOld.setAttribute("opacity", s.oldAlpha.toFixed(2));
  move(tyreNew, 0, s.newOut * 16, 0); tyreNew.setAttribute("opacity", s.newAlpha.toFixed(2));
  move(brush, 0, s.brush * 5, 0);
  spray.setAttribute("opacity", s.wash.toFixed(2));
  sparks.forEach((spark, i) => spark.setAttribute("opacity", (s.wash * (0.35 + 0.65 * Math.abs(Math.sin(t * 5.2 + i * 1.7)))).toFixed(2)));
  const onRim = (dot, a) => { const p = pt(K.AXLE[1] + Math.sin(a) * (K.RIM_R - 0.75), face - 0.4, K.WHEEL_R + Math.cos(a) * (K.RIM_R - 0.75)); dot.setAttribute("cx", f1(p[0])); dot.setAttribute("cy", f1(p[1])); };
  oldDots.forEach((dot, i) => onRim(dot, s.turn + OLD_AT[i])); oldWeights.setAttribute("opacity", s.oldWeights.toFixed(2));
  newDots.forEach((dot, i) => onRim(dot, s.turn + NEW_AT[i])); newWeights.setAttribute("opacity", s.weight.toFixed(2));
  hubSparks.forEach((spark, i) => spark.setAttribute("opacity", (s.hubWash * (0.35 + 0.65 * Math.abs(Math.sin(t * 5.6 + i * 1.9)))).toFixed(2)));
}
${CU.live}
const ZOOM_AT = pt(K.AXLE[1] + dxOf(K.LIFT_H), K.WHEEL_Y + K.WHEEL_W, K.LIFT_H + K.WHEEL_R);   // tu "najeżdża kamera" przed zbliżeniem
let shownStep = "", shownGroup = 0, shownA = null, shownB = null;
function draw(f) {
  const b = closeAlpha(f), onA = b < 0.999, onB = b > 0.001;
  if (onA !== shownA) { shownA = onA; shotA.style.display = onA ? "" : "none"; }
  if (onB !== shownB) { shownB = onB; shotB.style.display = onB ? "" : "none"; }
  if (onA) {
    drawA(tauOf(f));
    shotA.setAttribute("opacity", (1 - b).toFixed(2));
    const z = 1 + 0.9 * b;
    shotA.setAttribute("transform", b > 0 ? "translate(" + f1(ZOOM_AT[0]) + " " + f1(ZOOM_AT[1]) + ") scale(" + z.toFixed(3) + ") translate(" + f1(-ZOOM_AT[0]) + " " + f1(-ZOOM_AT[1]) + ")" : "");
  }
  if (onB) { drawB(f, b); shotB.setAttribute("opacity", b.toFixed(2)); }
  tag.style.opacity = b.toFixed(2);
  let text = STEPS[0][1]; for (const [from, label] of STEPS) if (f >= from) text = label;
  if (text !== shownStep) { shownStep = text; readout.textContent = text; }
  let g = 1; for (const [from, n] of GROUPS) if (f >= from) g = n;
  if (g !== shownGroup) { shownGroup = g; window.dispatchEvent(new CustomEvent("kulspaw:krok", { detail: g })); }
}

let frame = 0, last = 0, clock = 0, visible = false, paused = false;
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 0;
  last = now; clock = (clock + dt) % T;
  draw(clock);
  frame = visible && !paused ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible && !paused && !still.matches && new URLSearchParams(location.search).get("klatka") === null) { last = 0; frame = requestAnimationFrame(tick); } };
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(root);
still.addEventListener?.("change", () => { if (still.matches) draw(12.0); else run(); });
window.addEventListener("kulspaw:animacja", (e) => { paused = e.detail === "stop"; if (!paused) run(); });   // przycisk "Zatrzymaj animację" na stronie
const klatka = new URLSearchParams(location.search).get("klatka");   // ?klatka=9.5 zatrzymuje scenę w danej sekundzie (do sprawdzania)
if (klatka !== null) { visible = false; draw(parseFloat(klatka)); } else draw(still.matches ? 12.0 : 0);
`;

const plate_ = k.plateHtml({
  fig: "Rys. 1",
  title: "Wymiana opon krok po kroku",
  hint: "Animacja w pętli",
  readout: "1 · wjazd na stanowisko",
  keys: [
    { mark: "lit", label: "Koło, przy którym właśnie pracujemy" },
    { mark: "dotted", label: "Szare kropki: stare ciężarki. Pomarańczowe: nowe, po wyważeniu od zera" },
  ],
  caption: "Auto wjeżdża na podnośnik. Odkręcamy śruby, zdejmujemy koło i czyścimy piastę szczotką drucianą na wkrętarce: znikają rdza i brud, więc koło przylega równo. Potem zdejmujemy oponę i stare ciężarki, czyścimy felgę, zakładamy oponę, wyważamy koło od nowa i dokręcamy je do czystej piasty. Tak samo obsługujemy każde z czterech kół.",
  body: `<div class="iso-stage kb-scena">${svg}<div class="kb-tag" data-tag aria-hidden="true"></div></div>`,
});

const EXTRA_CSS = `
.iso .iso-leg{fill:var(--anatomy-face);stroke:var(--anatomy-mid);stroke-width:var(--anatomy-weight);stroke-linejoin:round;vector-effect:non-scaling-stroke}
.iso[data-figura="wymiana"]{
  --anatomy-lit:#ff6a13;--anatomy-card:#12151a;--anatomy-paper:#12151a;--anatomy-face:#1b2027;--anatomy-top:#222831;
  --anatomy-shade-0:#0d1014;--anatomy-shade-1:#11151a;--anatomy-shade-2:#161b21;--anatomy-shade-3:#1b2128;
  --anatomy-lit-top:#3a2a1f;--anatomy-lit-shade:#2a1f18;
  --anatomy-hi:#eef1f5;--anatomy-mid:#98a2af;--anatomy-lo:#5c6672;--anatomy-faint:#363e49;--anatomy-dot:#eef1f5;
  --anatomy-text:#b9c1cc;--anatomy-strong:#ffffff;--anatomy-muted:#8b95a2;--anatomy-weight:.85px;--anatomy-halo:#07090b}
`;
const CSS = EXTRA_CSS + CU.css;
const fragment = `<div class="iso" data-figura="wymiana">${plate_}</div>`;
writeFileSync(join(HERE, "figura.html"), fragment);
writeFileSync(join(HERE, "figura.js"), live);
writeFileSync(join(HERE, "iso.css"), k.ISO_CSS + CSS);
writeFileSync(join(HERE, "podglad.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Podgląd animacji</title><style>${k.ISO_CSS}${CSS}body{margin:0;background:#0b0b0b;font:14px/1.6 system-ui,sans-serif}main{width:min(860px,100% - 32px);margin:40px auto}</style></head><body><main>${fragment}</main><script type="module">${live}</script></body></html>`);
console.log("zapisano figura.html", Math.round(fragment.length / 1024), "KB; skrypt", Math.round(live.length / 1024), "KB");
