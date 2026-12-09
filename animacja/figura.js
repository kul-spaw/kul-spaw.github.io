
const P = {"origin":[407.25474924008086,210.8042289034637],"sinA":0.788010753606722,"cosA":0.6156614753256583,"sinE":0.49999999999999994,"cosE":0.8660254037844387,"k":2.1489526133859918};
const K = {"WHEEL_R":9.5,"WHEEL_W":7,"RIM_R":6.2,"WHEEL_Y":16.5,"AXLE":[-29,29],"LIFT_H":22,"LEG":24,"UNITS":[{"y":-14,"d":6},{"y":8,"d":6}],"LEG_FEET":[-30,6],"XA":-62,"YA":84.5,"ZA":14.2,"XB":50,"YB":86,"ZB":17,"START_X":-88,"END_X":112};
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

const P2 = {"origin":[445,222],"sinA":0.6691306063588582,"cosA":0.7431448254773942,"sinE":0.4067366430758002,"cosE":0.9135454576426009,"k":7.6};
const KB = {"R_TYRE":30,"R_RIM":20,"W0":-2,"W1":14,"FACE":14,"HUB_R":9.5,"PCD":5.6,"BOLT_R":1.8,"BOLT_H":2.8,"DISC_R":17.5,"BRUSH_R":4.8,"ORBIT":4.4};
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
