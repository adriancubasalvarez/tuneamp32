// Esquemas de montaje del manual, en SVG y en los dos idiomas.
// Van siempre sobre fondo claro para que los cables se vean con su color real
// (el negro no se vería en el tema oscuro). Pines y colores: hardware/README.md.

const C = { bck: "#d9a400", din: "#8e24aa", lck: "#2e9d3e", gnd: "#1b1b1b", vin: "#d93636",
            audio: "#2a78d6", alt: "#b5651d", papel: "#f6f3ee", tinta: "#17130d" };

const t = (x, y, txt, cls = "", ancla = "middle") => `<text x="${x}" y="${y}" class="${cls}" text-anchor="${ancla}">${txt}</text>`;
const caja = (x, y, w, h, color = "#fff", borde = "#8b8478", r = 10) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}" stroke="${borde}" stroke-width="1.5"/>`;
// Cable con halo del color del papel, para que los cruces se entiendan
const cable = (pts, color, ancho = 4, raya = "") => {
  const p = pts.map((q) => q.join(",")).join(" ");
  return `<polyline points="${p}" fill="none" stroke="${C.papel}" stroke-width="${ancho + 5}" stroke-linejoin="round"/>` +
         `<polyline points="${p}" fill="none" stroke="${color}" stroke-width="${ancho}" stroke-linejoin="round" stroke-linecap="round"${raya ? ` stroke-dasharray="${raya}"` : ""}/>`;
};
const punto = (x, y, color = "#d8b13a", r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="#6d5a1c" stroke-width="1"/>`;
const bloque = (x, y, w, h, titulo, sub = "", color) => caja(x, y, w, h, color) +
  t(x + w / 2, y + h / 2 + (sub ? -3 : 5), titulo, "fuerte") + (sub ? t(x + w / 2, y + h / 2 + 15, sub, "peque") : "");
const svg = (w, h, titulo, cuerpo) =>
  `<svg class="plano" viewBox="0 0 ${w} ${h}" role="img" aria-label="${titulo}" style="min-width:${Math.min(w, 620)}px">` +
  `<defs><marker id="punta" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${C.tinta}"/></marker></defs>${cuerpo}</svg>`;
const flecha = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.tinta}" stroke-width="1.6" marker-end="url(#punta)"/>`;

const DIBUJOS = {
  // ---------------------------------------------------------- vista general
  general(es) {
    const L = es
      ? { m: "Móvil", b: "Bluetooth", e: "ESP32", e2: "corrige el sonido", d: "DAC", d2: "PCM5102A", a: "Aislador", a2: "de masa", p: "Amplificador", p2: "TPA3116D2", al: "Altavoces", f: "Fuente 24 V", i: "Interruptor", r: "Reductor", r2: "salida USB-C 5 V", tit: "Vista general: recorrido del sonido y de la corriente", s: "Sonido", c: "Corriente", u: "Cable USB-C · 5 V" }
      : { m: "Phone", b: "Bluetooth", e: "ESP32", e2: "corrects the sound", d: "DAC", d2: "PCM5102A", a: "Ground loop", a2: "isolator", p: "Amplifier", p2: "TPA3116D2", al: "Speakers", f: "24 V supply", i: "Switch", r: "Step-down", r2: "USB-C output, 5 V", tit: "Overview: the path of sound and power", s: "Sound", c: "Power", u: "USB-C cable · 5 V" };
    let s = t(20, 26, L.s, "seccion", "start") + t(20, 222, L.c, "seccion", "start");
    s += bloque(20, 50, 90, 60, L.m) + bloque(160, 50, 130, 60, L.e, L.e2, "#fbe6c4") + bloque(330, 50, 90, 60, L.d, L.d2) +
         bloque(460, 50, 100, 60, L.a, L.a2) + bloque(600, 50, 120, 60, L.p, L.p2) + bloque(760, 50, 90, 60, L.al);
    s += `<line x1="112" y1="80" x2="156" y2="80" stroke="${C.audio}" stroke-width="2" stroke-dasharray="4 4" marker-end="url(#punta)"/>` + t(134, 42, L.b, "mini");
    for (const [a, b] of [[290, 328], [420, 458], [560, 598], [720, 758]]) s += flecha(a + 2, 80, b, 80);
    // ESP32 → DAC: alimentación, con su vuelta por GND
    s += cable([[250, 112], [250, 138], [385, 138], [385, 112]], C.gnd, 3) + cable([[265, 112], [265, 125], [370, 125], [370, 112]], C.vin, 3) + t(318, 154, "VIN + GND", "mini");
    s += bloque(20, 240, 110, 54, L.f) + bloque(180, 240, 110, 54, L.i) + bloque(330, 240, 130, 54, L.r, L.r2);
    // Positivo: pasa por el interruptor y se reparte. Negativo (GND): va directo al reductor y al amplificador
    s += cable([[310, 267], [310, 322], [645, 322], [645, 112]], C.vin) + cable([[130, 267], [180, 267]], C.vin) + cable([[290, 267], [330, 267]], C.vin) + punto(310, 267, C.vin, 5);
    s += cable([[75, 294], [75, 344], [680, 344], [680, 112]], C.gnd) + cable([[395, 344], [395, 294]], C.gnd) + punto(395, 344, C.gnd, 5);
    s += t(155, 258, "+", "fuerte") + t(87, 314, "−", "fuerte", "start") + t(530, 314, "+24 V", "peque") + t(530, 363, "GND", "peque");
    // Reductor → ESP32: un cable USB-C normal, con un conector en cada punta
    const clavija = (x, y) => `<rect x="${x - 9}" y="${y}" width="18" height="15" rx="4" fill="#3a3835"/>`;
    s += cable([[395, 226], [395, 182], [212, 182], [212, 126]], "#6d6a63", 7) + clavija(395, 225) + clavija(212, 110) + t(303, 204, L.u, "peque");
    return svg(870, 374, L.tit, s);
  },

  // ---------------------------------------------------------- puentes del DAC
  puentes(es) {
    const L = es
      ? { tit: "Puentes que hay que soldar en el DAC", at: "Cara de atrás (pines SCK…VIN a tu derecha)", de: "Cara de delante", u: "unir", cen: "centro", sck: "Une los 2 pads junto a SCK", nota: "Pad izquierdo = 3,3 V · Pad derecho = GND" }
      : { tit: "Solder bridges needed on the DAC", at: "Back side (pins SCK…VIN on your right)", de: "Front side", u: "join", cen: "centre", sck: "Join the 2 pads next to SCK", nota: "Left pad = 3.3 V · Right pad = GND" };
    const grupo = (x, y, nombre, senal, derecha) => {
      const px = (k) => x + 18 + k * 38;
      let g = `<rect x="${x}" y="${y}" width="130" height="62" rx="12" fill="none" stroke="#fff" stroke-width="3"/>`;
      for (let k = 0; k < 3; k++) g += `<rect x="${px(k)}" y="${y + 14}" width="20" height="34" rx="2" fill="#e8d9a6"/>`;
      const a = derecha ? 1 : 0;      // pads que se unen: centro+derecho o izquierdo+centro
      g += `<rect x="${px(a) - 4}" y="${y + 18}" width="66" height="26" rx="13" fill="${derecha ? "#1b1b1b" : C.vin}" stroke="#fff" stroke-width="1.5"/>`;
      g += `<text x="${px(a) + 29}" y="${y + 36}" class="claro" text-anchor="middle">${derecha ? "GND" : "3,3 V"}</text>`;
      g += `<text x="${x + 65}" y="${y + 84}" class="claro fuerte" text-anchor="middle">${nombre}</text><text x="${x + 65}" y="${y + 101}" class="claro mini" text-anchor="middle">${senal}</text>`;
      return g;
    };
    let s = t(20, 26, L.at, "seccion", "start") + `<rect x="20" y="40" width="430" height="280" rx="12" fill="#5e2a82"/>`;
    s += grupo(50, 60, "H2L", "DEMP", true) + grupo(220, 60, "H1L", "FLT", true) + grupo(50, 190, "H4L", "FMT", true) + grupo(220, 190, "H3L", "XSMT", false);
    ["SCK", "BCK", "DIN", "LRCK", "GND", "VIN"].forEach((n, i) => {
      s += punto(432, 70 + i * 44, "#e8d9a6", 7) + `<text x="418" y="${75 + i * 44}" class="claro mini" text-anchor="end">${n}</text>`;
    });
    s += t(235, 342, L.nota, "peque");
    s += t(490, 26, L.de, "seccion", "start") + `<rect x="490" y="40" width="260" height="280" rx="12" fill="#5e2a82"/>`;
    ["SCK", "BCK", "DIN", "LCK", "GND", "VIN"].forEach((n, i) => {
      s += punto(512, 70 + i * 44, "#e8d9a6", 7) + `<text x="528" y="${75 + i * 44}" class="claro fuerte" text-anchor="start">${n}</text>`;
    });
    s += `<rect x="578" y="60" width="13" height="22" fill="#e8d9a6"/><rect x="597" y="60" width="13" height="22" fill="#e8d9a6"/><rect x="574" y="63" width="40" height="16" rx="8" fill="#1b1b1b" stroke="#fff" stroke-width="1.5"/>`;
    s += `<text x="632" y="76" class="claro" text-anchor="start">SCK → GND</text><rect x="640" y="130" width="60" height="90" rx="4" fill="#222"/><text x="670" y="180" class="claro mini" text-anchor="middle">PCM5102A</text>`;
    s += t(620, 342, L.sck, "peque");
    return svg(770, 356, L.tit, s);
  },

  // ---------------------------------------------------------- ESP32 → DAC
  cables(es) {
    const L = es
      ? { tit: "Los 5 cables del ESP32 al DAC", cara: "cara de componentes", nota: "Hay placas con otro orden: guíate por el nombre impreso junto a cada pin.", pu: "(puente a GND)" }
      : { tit: "The 5 wires from the ESP32 to the DAC", cara: "component side", nota: "Some boards use another order: follow the name printed next to each pin.", pu: "(bridged to GND)" };
    const izq = ["EN", "VP", "VN", "D34", "D35", "D32", "D33", "D25", "D26", "D27", "D14", "D12", "D13", "GND", "VIN"];
    const der = ["D23", "D22", "TX0", "RX0", "D21", "D19", "D18", "D5", "TX2", "RX2", "D4", "D2", "D15", "GND", "3V3"];
    const usados = { D25: C.lck, D26: C.bck, VIN: C.vin, D22: C.din };
    const X1 = 90, X2 = 230, Y = (i) => 112 + i * 23;
    let s = caja(70, 44, 180, 412, "#1d2b3a", "#0f1822", 10) + `<rect x="115" y="52" width="90" height="40" rx="3" fill="#b9bdc2"/>` + t(160, 77, "ESP32", "fuerte");
    s += `<text x="160" y="300" class="claro fuerte" text-anchor="middle">DevKit</text><rect x="140" y="444" width="40" height="22" rx="4" fill="#b9bdc2"/>` + t(160, 482, "USB", "peque");
    // cables: los de la izquierda dan la vuelta por arriba
    const dac = { SCK: 150, BCK: 184, DIN: 218, LCK: 252, GND: 286, VIN: 320 }, DX = 590;
    s += cable([[X1, Y(14)], [26, Y(14)], [26, 12], [510, 12], [510, dac.VIN], [DX, dac.VIN]], C.vin);
    s += cable([[X1, Y(7)], [52, Y(7)], [52, 30], [528, 30], [528, dac.LCK], [DX, dac.LCK]], C.lck);
    s += cable([[X1, Y(8)], [39, Y(8)], [39, 21], [546, 21], [546, dac.BCK], [DX, dac.BCK]], C.bck);
    s += cable([[X2, Y(1)], [470, Y(1)], [470, dac.DIN], [DX, dac.DIN]], C.din);
    s += cable([[X2, Y(13)], [490, Y(13)], [490, dac.GND], [DX, dac.GND]], C.gnd);
    izq.forEach((n, i) => { s += punto(X1, Y(i), usados[n] ?? "#d8b13a") + `<text x="${X1 + 11}" y="${Y(i) + 4}" class="claro ${usados[n] ? "fuerte" : "mini"}" text-anchor="start">${n}</text>`; });
    der.forEach((n, i) => { const u = n === "GND" ? C.gnd : usados[n]; s += punto(X2, Y(i), u ?? "#d8b13a") + `<text x="${X2 - 11}" y="${Y(i) + 4}" class="claro ${u ? "fuerte" : "mini"}" text-anchor="end">${n}</text>`; });
    s += `<rect x="570" y="96" width="180" height="256" rx="10" fill="#5e2a82"/><text x="672" y="118" class="claro fuerte" text-anchor="middle">DAC PCM5102A</text>` ;
    const col = { SCK: "#e8d9a6", BCK: C.bck, DIN: C.din, LCK: C.lck, GND: C.gnd, VIN: C.vin };
    for (const [n, y] of Object.entries(dac)) s += `<circle cx="${DX}" cy="${y}" r="7" fill="${col[n]}" stroke="#fff" stroke-width="2"/><text x="${DX + 16}" y="${y + 5}" class="claro fuerte" text-anchor="start">${n}</text>`;
    s += `<text x="${DX + 54}" y="${dac.SCK + 4}" class="claro mini" text-anchor="start">${L.pu}</text>`;
    s += t(660, 372, L.cara, "peque") + t(420, 482, L.nota, "peque");
    return svg(770, 496, L.tit, s);
  },

  // ---------------------------------------------------------- amplificador y alimentación
  amplificador(es) {
    const L = es
      ? { tit: "Amplificador, altavoces y alimentación", f: "Fuente 24 V", i: "Interruptor", r: "Reductor", r2: "24 V → 5 V", e: "ESP32", d: "DAC", j: "jack 3,5 mm", a: "Aislador", a2: "de masa", ent: "entrada", iz: "Altavoz izquierdo", de: "Altavoz derecho", no: "Nunca unas L− y R− entre sí ni a GND", m: "VIN debe marcar unos 5 V" }
      : { tit: "Amplifier, speakers and power", f: "24 V supply", i: "Switch", r: "Step-down", r2: "24 V → 5 V", e: "ESP32", d: "DAC", j: "3.5 mm jack", a: "Ground loop", a2: "isolator", ent: "input", iz: "Left speaker", de: "Right speaker", no: "Never join L− and R− together or to GND", m: "VIN should read about 5 V" };
    let s = bloque(20, 60, 110, 60, L.f) + bloque(180, 60, 110, 60, L.i) + bloque(180, 210, 130, 60, L.r, L.r2);
    s += cable([[130, 78], [180, 78]], C.vin) + cable([[290, 78], [430, 78]], C.vin) + t(150, 70, "+", "fuerte");
    s += cable([[75, 120], [75, 146], [405, 146], [405, 104], [430, 104]], C.gnd) + t(86, 138, "−", "fuerte", "start");
    s += cable([[330, 78], [330, 180], [270, 180], [270, 210]], C.vin) + cable([[220, 146], [220, 210]], C.gnd);
    s += punto(330, 78, C.vin, 5) + punto(220, 146, C.gnd, 5);
    s += bloque(180, 330, 130, 56, L.e, "USB-C", "#fbe6c4") + cable([[245, 270], [245, 330]], "#6d6a63", 5) + t(256, 296, "USB-C · 5 V", "peque", "start");
    s += bloque(370, 330, 100, 56, L.d, L.j) + cable([[310, 358], [370, 358]], C.din, 3) + bloque(530, 330, 110, 56, L.a, L.a2);
    s += cable([[470, 358], [530, 358]], C.audio);
    // amplificador
    s += caja(430, 50, 170, 190, "#dfe8e2", "#5d7466") + t(515, 130, "TPA3116D2", "fuerte") + t(440, 83, "+24 V", "mini", "start") + t(440, 109, "GND", "mini", "start") + t(515, 228, `${L.ent} L · G · R`, "mini");
    s += cable([[585, 330], [585, 290], [515, 290], [515, 240]], C.audio);
    const alt = (y, n) => caja(700, y, 130, 64, "#fff") + `<circle cx="728" cy="${y + 32}" r="18" fill="none" stroke="#8b8478" stroke-width="2"/><circle cx="728" cy="${y + 32}" r="6" fill="#8b8478"/>` + n.split(" ").map((p, i) => t(754, y + 28 + i * 16, p, "peque", "start")).join("");
    s += alt(40, L.iz) + alt(140, L.de);
    for (const [y0, y1, n, c] of [[70, 58, "L+", C.vin], [96, 88, "L−", C.gnd], [160, 158, "R+", C.vin], [186, 188, "R−", C.gnd]]) {
      s += cable([[600, y0], [650, y0], [650, y1], [700, y1]], c) + t(592, y0 + 4, n, "fuerte", "end");
    }
    s += t(690, 262, L.no, "alerta") + t(256, 316, L.m, "alerta", "start");
    return svg(850, 404, L.tit, s);
  },

  // ---------------------------------------------------------- la caja por dentro
  // Posiciones a escala, sacadas de caja_amplificador_04.STEP (200 × 120 mm, 3,8 px/mm)
  // y recorridos del montaje real del 16-dic-2026. Los números son los de la tabla del manual.
  caja(es) {
    const L = es
      ? { tit: "La caja por dentro: dónde va cada pieza y cada cable", dc: "Conector 24 V", ad: "ESP32 en su adaptador", r: "Reductor", am: "TPA3116D2", ai: "Aislador de masa", i: "Interruptor", luz: "luz: sin usar", a1: "Altavoz", b: "Borna de tornillo", s: "Soldado", p: "Enchufe" }
      : { tit: "Inside the box: where each part and wire goes", dc: "24 V socket", ad: "ESP32 in its adapter", r: "Step-down", am: "TPA3116D2", ai: "Ground loop isolator", i: "Switch", luz: "light: not used", a1: "Speaker", b: "Screw terminal", s: "Soldered", p: "Plug" };
    const usb = "#6d6a63", oro = "#c9a24a";
    const borna = (x, y, c) => `<circle cx="${x}" cy="${y}" r="5" fill="#e9e6df" stroke="${c}" stroke-width="2.5"/><path d="M${x - 2.6} ${y - 2.6}l5.2 5.2" stroke="#4a463f" stroke-width="1.6"/>`;
    const sold = (x, y, c) => `<rect x="${x - 4}" y="${y - 4}" width="8" height="8" fill="#cfd3d6" stroke="${c}" stroke-width="2.5" transform="rotate(45 ${x} ${y})"/>`;
    const enchufe = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#2b2b2b" stroke="#fff" stroke-width="1"/>`;
    const num = (x, y, n) => `<circle cx="${x}" cy="${y}" r="10" fill="#fff" stroke="${C.tinta}" stroke-width="1.8"/>` + t(x, y + 4.5, n, "fuerte");
    const claro = (x, y, txt, cls = "", ancla = "middle") => t(x, y, txt, `claro ${cls}`, ancla);
    // caja y piezas
    let s = `<rect x="40" y="70" width="760" height="456" rx="19" fill="#f2c500" stroke="#b08f00" stroke-width="1.5"/><rect x="47.6" y="77.6" width="744.8" height="440.8" rx="13" fill="#fdf0b8" stroke="#b08f00"/>`;
    s += caja(84, 97, 230, 243, "#26241f", "#26241f", 4) + `<rect x="140" y="106" width="112" height="226" rx="4" fill="#1d2b3a" stroke="#5b6b7a"/><rect x="163" y="114" width="66" height="58" rx="2" fill="#b9bdc2"/>` + t(196, 148, "ESP32", "fuerte") + claro(196, 250, L.ad.split(" ").slice(0, 2).join(" "), "mini") + claro(196, 264, L.ad.split(" ").slice(2).join(" "), "mini");
    s += caja(340, 173, 74, 136, "#2b2f36", "#b08f00", 4) + claro(377, 250, L.r, "mini") + claro(350, 216, "−", "fuerte") + claro(404, 216, "+", "fuerte");
    s += caja(448, 112, 325, 254, "#17477a", "#0e2f52", 4) + `<rect x="506" y="178" width="196" height="100" rx="3" fill="#15181c"/>` + claro(604, 233, L.am, "fuerte");
    s += caja(116, 376, 66, 110, "#5e2a82", "#3d1957", 4) + claro(166, 440, "DAC", "fuerte");
    s += caja(478, 430, 214, 68, "#2b2b2b", "#111", 6) + claro(585, 469, L.ai, "fuerte");
    s += caja(211, 472, 76, 54, "#222", "#000", 3) + claro(249, 508, L.i, "mini");
    // conectores de la pared
    s += `<rect x="362" y="44" width="26" height="54" rx="4" fill="#3a3835"/>` + t(375, 32, L.dc, "fuerte");
    for (const [x, aro] of [[572, C.vin], [724, "#111"]]) s += `<rect x="${x - 11}" y="42" width="22" height="28" rx="3" fill="${oro}" stroke="#8a6b22"/><rect x="${x - 13}" y="62" width="26" height="6" fill="${aro}"/><rect x="${x - 14}" y="78" width="28" height="9" rx="2" fill="${oro}" stroke="#8a6b22"/>` + t(x, 32, L.a1, "fuerte");
    // cables. F: fila de las bornas del adaptador (15 por lado)
    const F = (i) => 118 + i * 14.4, G = C.gnd, V = C.vin;
    s += cable([[94, F(14)], [54, F(14)], [54, 513], [179, 513], [179, 478]], V, 3) + cable([[94, F(13)], [62, F(13)], [62, 506], [168, 506], [168, 478]], G, 3) +
         cable([[94, F(7)], [70, F(7)], [70, 499], [157, 499], [157, 478]], C.lck, 3) + cable([[94, F(8)], [78, F(8)], [78, 492], [135, 492], [135, 478]], C.bck, 3) +
         cable([[304, F(1)], [321, F(1)], [321, 353], [146, 353], [146, 478]], C.din, 3);
    s += cable([[377, 312], [377, 368], [196, 368], [196, 338]], usb, 6);
    s += cable([[367, 102], [367, 122], [331, 122], [331, 400], [235, 400], [235, 466]], V, 3.5) + cable([[384, 102], [384, 122], [439, 122], [439, 383], [736, 383], [736, 350]], G, 3.5);
    s += cable([[350, 192], [350, 158], [430, 158], [430, 391], [728, 391], [728, 350]], G, 3) + cable([[404, 192], [421, 192], [421, 400], [718, 400], [718, 350]], V, 3);
    s += cable([[258, 466], [258, 409], [710, 409], [710, 350]], V, 3.5);
    s += cable([[200, 393], [212, 393], [212, 420], [724, 420], [724, 464], [702, 464]], C.audio, 4) + cable([[468, 464], [456, 464], [456, 375], [503, 375], [503, 356]], C.audio, 4);
    for (const x of [533, 678]) s += cable([[x + 18, 130], [x + 18, 92], [x + 26, 92]], G, 3) + cable([[x, 130], [x, 106], [x + (x === 533 ? 39 : 46), 106], [x + (x === 533 ? 39 : 46), 92]], V, 3);
    // extremos: borna, soldadura o enchufe
    for (let i = 0; i < 15; i++) for (const x of [94, 304]) s += `<circle cx="${x}" cy="${F(i)}" r="3.5" fill="#2e9d5a"/>`;
    for (const [i, x, n, c] of [[7, 94, "D25", C.lck], [8, 94, "D26", C.bck], [13, 94, "GND", G], [14, 94, "VIN", V], [1, 304, "D22", C.din]]) s += borna(x, F(i), c) + claro(x === 94 ? 103 : 295, F(i) + 4, n, "mini", x === 94 ? "start" : "end");
    for (const [x, c] of [[135, C.bck], [146, C.din], [157, C.lck], [168, G], [179, V]]) s += sold(x, 478, c);
    s += enchufe(367, 298, 20, 18) + enchufe(186, 324, 20, 18) + enchufe(176, 386, 26, 14) + enchufe(688, 457, 18, 14) + enchufe(464, 457, 18, 14);
    s += sold(367, 102, V) + sold(384, 102, G) + sold(350, 194, G) + sold(404, 194, V) + sold(235, 466, V) + sold(258, 466, V) + `<rect x="274" y="458" width="5" height="14" fill="#b9bdc2"/>` + t(284, 462, L.luz, "mini", "start");
    for (const x of [533, 678]) s += borna(x, 130, V) + borna(x + 18, 130, G) + claro(x, 149, "+", "fuerte") + claro(x + 18, 149, "−", "fuerte") + sold(x === 533 ? 572 : 724, 92, V) + sold(x === 533 ? 558 : 710, 92, G);
    s += borna(714, 350, V) + borna(732, 350, G) + claro(712, 338, "VCC", "mini", "end") + claro(728, 338, "GND", "mini", "start");
    s += `<rect x="480" y="345" width="46" height="15" rx="2" fill="#fff" stroke="#8b8478"/>` + claro(503, 339, "INL · GND · INR", "mini");
    // números
    s += num(331, 290, 1) + num(290, 409, 2) + num(439, 270, 3) + num(425, 340, 4) + num(285, 368, 5) + num(66, 430, 6) + num(330, 420, 7) + num(456, 442, 8) + num(540, 108, 9) + num(690, 108, 9);
    // leyenda
    s += borna(60, 552, C.tinta) + t(74, 557, L.b, "peque", "start") + sold(230, 552, C.tinta) + t(244, 557, L.s, "peque", "start") + enchufe(345, 545, 20, 14) + t(373, 557, L.p, "peque", "start");
    return svg(840, 572, L.tit, s);
  },

  // ---------------------------------------------------------- cable del aislador al amplificador
  audio(es) {
    const L = es
      ? { tit: "Cable del aislador al amplificador", j: "Jack de 3,5 mm (al aislador)", c: "Conector blanco (al amplificador)", p: "Punta", a: "Anillo", m: "Manguito", i: "izquierdo", d: "derecho", g: "masa" }
      : { tit: "Cable from the isolator to the amplifier", j: "3.5 mm jack (to the isolator)", c: "White connector (to the amplifier)", p: "Tip", a: "Ring", m: "Sleeve", i: "left", d: "right", g: "ground" };
    const metal = "#c9c5bb", borde = "#6d6a63";
    let s = t(20, 26, L.j, "seccion", "start") + t(750, 26, L.c, "seccion", "end");
    // jack en vertical: punta arriba, anillo, manguito y cuerpo
    s += `<path d="M78 92 L78 74 L90 56 L102 74 L102 92 Z" fill="${metal}" stroke="${borde}"/><rect x="78" y="92" width="24" height="6" fill="#222"/><rect x="78" y="98" width="24" height="30" fill="${metal}" stroke="${borde}"/><rect x="78" y="128" width="24" height="6" fill="#222"/><rect x="78" y="134" width="24" height="52" fill="${metal}" stroke="${borde}"/><rect x="66" y="186" width="48" height="50" rx="6" fill="#2b2b2b"/>`;
    // conector: INL, GND, INR
    s += caja(640, 56, 90, 150, "#fff", borde, 6);
    const Y = { INL: 82, GND: 131, INR: 180 };
    s += cable([[102, Y.INL], [654, Y.INL]], C.audio) + cable([[102, 160], [400, 160], [400, Y.GND], [654, Y.GND]], C.gnd) + cable([[102, 113], [330, 113], [330, Y.INR], [654, Y.INR]], C.alt);
    for (const [n, y] of Object.entries(Y)) s += punto(654, y, n === "GND" ? C.gnd : n === "INL" ? C.audio : C.alt, 6) + t(668, y + 5, n, "fuerte", "start");
    s += t(116, 71, `${L.p} · ${L.i}`, "peque", "start") + t(116, 104, `${L.a} · ${L.d}`, "peque", "start") + t(116, 151, `${L.m} · ${L.g}`, "peque", "start");
    return svg(770, 250, L.tit, s);
  },

  // ---------------------------------------------------------- medir
  medir(es) {
    const L = es
      ? { tit: "Montaje para medir", pc: "Ordenador", pc2: "Chrome o Edge", e: "ESP32 + DAC", am: "Amplificador", am2: "a 24 V, volumen bajo", al: "Altavoz", mi: "Micrófono", rx: "Receptor USB", u: "cable USB de datos", cm: "1 cm", ce: "centrado en el cono, sin tocarlo", w: "por radio" }
      : { tit: "Setup for measuring", pc: "Computer", pc2: "Chrome or Edge", e: "ESP32 + DAC", am: "Amplifier", am2: "at 24 V, volume low", al: "Speaker", mi: "Microphone", rx: "USB receiver", u: "USB data cable", cm: "1 cm", ce: "centred on the cone, not touching it", w: "wireless" };
    let s = bloque(20, 90, 130, 70, L.pc, L.pc2) + bloque(260, 40, 130, 60, L.e, "", "#fbe6c4") + bloque(450, 40, 150, 60, L.am, L.am2) + bloque(260, 180, 130, 56, L.rx);
    s += cable([[150, 108], [205, 108], [205, 70], [260, 70]], "#6d6a63", 5) + t(200, 34, L.u, "peque") + flecha(392, 70, 448, 70);
    s += cable([[150, 142], [205, 142], [205, 208], [260, 208]], "#6d6a63", 5);
    // altavoz de perfil y micrófono
    s += `<path d="M700 40h60v170h-60z" fill="#fff" stroke="#8b8478" stroke-width="1.5"/><path d="M700 62 L738 106 L738 144 L700 188 Z" fill="#d9d2c6" stroke="#8b8478" stroke-width="1.5"/><path d="M738 106 a10 19 0 0 0 0 38" fill="#b9b1a3" stroke="#8b8478"/>`;
    s += cable([[600, 70], [650, 70], [650, 26], [730, 26], [730, 40]], C.alt) + t(770, 130, L.al, "fuerte", "start");
    s += `<rect x="650" y="114" width="56" height="22" rx="11" fill="#2b2b2b"/><circle cx="700" cy="125" r="8" fill="#777"/>` + t(672, 106, L.mi, "peque");
    s += `<line x1="708" y1="222" x2="728" y2="222" stroke="${C.vin}" stroke-width="2"/><line x1="708" y1="130" x2="708" y2="226" stroke="${C.vin}"/><line x1="728" y1="130" x2="728" y2="226" stroke="${C.vin}"/>` + t(718, 243, L.cm, "alerta");
    s += `<path d="M650 125 C560 125 480 208 392 208" fill="none" stroke="${C.audio}" stroke-width="2" stroke-dasharray="5 5" marker-end="url(#punta)"/>` + t(500, 152, L.w, "mini") + t(718, 262, L.ce, "peque");
    return svg(850, 276, L.tit, s);
  },
};

// Dibuja los esquemas de la página en el idioma actual
export function dibujar(es) {
  for (const e of document.querySelectorAll("[data-esquema]")) {
    if (e.closest("article")?.hidden) continue;      // solo el idioma visible
    const propio = e.closest("article")?.lang;
    e.innerHTML = DIBUJOS[e.dataset.esquema](propio ? propio === "es" : es);
  }
}
