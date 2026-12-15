// Hace las capturas de pantalla del manual, en español y en inglés.
//
//   node herramientas/capturas.mjs              todas
//   node herramientas/capturas.mjs asistente-4  solo esa (en los dos idiomas)
//
// Abre Chrome o Edge sin ventana, recorre la web con una placa simulada y las
// medidas reales de la JVC derecha (medidas/grabaciones/, solo en el PC de
// Adrián) y guarda docs/manual/img/capturas/<idioma>/<nombre>.webp.
// Conviene repetirlo cuando cambie el aspecto de la web. Necesita Node 22 o más.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join, resolve, sep } from "node:path";

const RAIZ = resolve(import.meta.dirname, "..");
const DOCS = join(RAIZ, "docs");
const SALIDA = join(DOCS, "manual", "img", "capturas");
const GRABACIONES = join(RAIZ, "medidas", "grabaciones");
const ANCHO = 920;
const solo = process.argv[2];

const NAVEGADORES = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome", "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
];
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------ servidor local
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml",
                ".png": "image/png", ".webp": "image/webp", ".ttf": "font/ttf", ".wav": "audio/wav", ".py": "text/plain", ".txt": "text/plain" };
const servidor = createServer((q, r) => {
  const ruta = decodeURIComponent(new URL(q.url, "http://x").pathname);
  let f = ruta.startsWith("/_medidas/") ? join(GRABACIONES, ruta.slice(10)) : join(DOCS, ruta);
  if (![DOCS, GRABACIONES].some((b) => f === b || f.startsWith(b + sep))) { r.writeHead(403).end(); return; }
  if (f.endsWith(sep) || ruta.endsWith("/")) f = join(f, "index.html");
  if (!existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { "content-type": TIPOS[extname(f)] ?? "application/octet-stream" }).end(readFileSync(f));
});

// ------------------------------------------------------------ navegador (protocolo de Chrome)
class Pagina {
  static async abrir(puerto) {
    for (let i = 0; i < 50; i++) {
      try {
        const lista = await (await fetch(`http://127.0.0.1:${puerto}/json`)).json();
        const p = lista.find((x) => x.type === "page");
        if (p) return await new Pagina().conectar(p.webSocketDebuggerUrl);
      } catch { /* aún arrancando */ }
      await espera(200);
    }
    throw new Error("el navegador no arranca");
  }

  conectar(url) {
    this.n = 0; this.pendientes = new Map();
    this.ws = new WebSocket(url);
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      const p = this.pendientes.get(m.id);
      if (p) { this.pendientes.delete(m.id); m.error ? p.mal(new Error(m.error.message)) : p.bien(m.result); }
    };
    return new Promise((bien, mal) => { this.ws.onopen = () => bien(this); this.ws.onerror = mal; });
  }

  cdp(method, params = {}) {
    const id = ++this.n;
    return new Promise((bien, mal) => { this.pendientes.set(id, { bien, mal }); this.ws.send(JSON.stringify({ id, method, params })); });
  }

  async js(codigo) {
    const r = await this.cdp("Runtime.evaluate", { expression: `(async () => { ${codigo} })()`, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  }

  async ir(url) {
    await this.cdp("Page.navigate", { url });
    for (let i = 0; i < 100; i++) {
      await espera(100);
      if (await this.js(`return document.readyState === "complete" && location.href.startsWith(${JSON.stringify(url)})`).catch(() => false)) break;
    }
    await this.js("await document.fonts.ready");
    await espera(500);
  }

  // Captura el rectángulo que abarca los elementos dados, con un margen
  async foto(idioma, nombre, selectores, margen = 14) {
    if (solo && solo !== nombre) return;
    await this.js("window.scrollTo(0, 0); document.activeElement?.blur();");
    await espera(350);
    const c = await this.js(`
      const r = ${JSON.stringify(selectores)}.map((s) => document.querySelector(s)).filter((e) => e && e.offsetParent !== null).map((e) => e.getBoundingClientRect());
      const x = Math.min(...r.map((q) => q.left)), y = Math.min(...r.map((q) => q.top));
      return { x, y, width: Math.max(...r.map((q) => q.right)) - x, height: Math.max(...r.map((q) => q.bottom)) - y };`);
    const clip = { x: Math.max(0, c.x - margen), y: Math.max(0, c.y - margen), width: c.width + 2 * margen, height: c.height + 2 * margen, scale: 1 };
    const { data } = await this.cdp("Page.captureScreenshot", { format: "webp", quality: 84, clip });
    const carpeta = join(SALIDA, idioma);
    mkdirSync(carpeta, { recursive: true });
    const b = Buffer.from(data, "base64");
    writeFileSync(join(carpeta, nombre + ".webp"), b);
    console.log(`  ✓ ${idioma}/${nombre}.webp  ${Math.round(clip.width)}×${Math.round(clip.height)}  ${Math.round(b.length / 1024)} KB`);
  }

  hasta(condicion, que, ms = 90000) {
    return this.js(`const t = Date.now(); while (!(${condicion})) { if (Date.now() - t > ${ms}) throw new Error("no llega: ${que}"); await new Promise((r) => setTimeout(r, 100)); }`);
  }
}

// ------------------------------------------------------------ placa y micrófono simulados
const SIMULACION = `(() => {
  const d = { on: true, g: -1, pa: 0, jf: 150, jd: 0, jq: 1, gf: 80, gd: 0, gq: 1, lim: true, gm: -6, te: -1 };
  let ctl;
  const linea = () => \`dsp \${d.on ? "on" : "off"} | ganancia \${d.g.toFixed(1)} dB | pasoalto \${d.pa.toFixed(0)} Hz | joroba \${d.jf.toFixed(0)} Hz \${d.jd.toFixed(1)} dB Q \${d.jq.toFixed(2)} | grave \${d.gf.toFixed(0)} Hz \${d.gd.toFixed(1)} dB Q \${d.gq.toFixed(2)} | limitador \${d.lim ? "on" : "off"}, gravesmax \${d.gm.toFixed(1)} dB, techo \${d.te.toFixed(1)} dB | 44100 Hz\`;
  const tx = (s) => ctl.enqueue(new TextEncoder().encode(s + "\\r\\n"));
  const orden = (l) => {
    const a = l.split(" "), n = a.slice(1).map(Number);
    if (a[0] === "ver") return tx(linea());
    if (a[0] === "estado") return tx("pico -8.4 dBFS | grave reducido hasta 0.0 dB | limitador hasta 0.0 dB | recortes 0 | carga 24.0 %");
    if (a[0] === "guardar") return tx("ok guardado");
    if (a[0] === "dsp") d.on = a[1] === "on"; else if (a[0] === "limitador") d.lim = a[1] === "on";
    else if (a[0] === "ganancia") d.g = n[0]; else if (a[0] === "pasoalto") d.pa = n[0];
    else if (a[0] === "joroba") [d.jf, d.jd, d.jq] = n; else if (a[0] === "grave") [d.gf, d.gd, d.gq] = n;
    else if (a[0] === "gravesmax") d.gm = n[0]; else if (a[0] === "techo") d.te = n[0];
    tx("ok " + linea());
  };
  const puerto = {
    async open() {
      puerto.readable = new ReadableStream({ start(c) { ctl = c; } });
      puerto.writable = new WritableStream({ write(b) { new TextDecoder().decode(b).split("\\n").filter(Boolean).forEach((x) => orden(x.trim())); } });
    }, async setSignals() {}, async close() {},
  };
  Object.defineProperty(navigator, "serial", { configurable: true, value: { requestPort: async () => puerto, getPorts: async () => [puerto], addEventListener() {} } });
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { addEventListener() {},
    enumerateDevices: async () => [{ kind: "audioinput", deviceId: "m1", label: "Wireless Microphone RX" }] } });
})();`;

const cargar = (campo, wav) => `
  const b = await (await fetch("/_medidas/${wav}")).blob(), dt = new DataTransfer();
  dt.items.add(new File([b], "${wav}", { type: "audio/wav" }));
  const i = document.getElementById("${campo}"); i.files = dt.files; i.dispatchEvent(new Event("change"));`;
const pulsar = (id) => `document.getElementById("${id}").click();`;

// ------------------------------------------------------------ recorrido
async function recorrer(p, base, idioma) {
  const es = idioma === "es";
  await p.ir(`${base}/instalar/`);
  await p.js("await customElements.whenDefined('esp-web-install-button');");
  await espera(800);
  await p.foto(idioma, "instalar", ["header", "main"], 0);

  const PASO = ["#pasos", ".paso:not([hidden])", ".navegacion"];
  await p.ir(`${base}/asistente/`);
  await p.js(`
    const pon = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event("input")); };
    pon("nombre", ${JSON.stringify(es ? "JVC de gota" : "Teardrop JVC")}); pon("canal", "D"); pon("tamano", "40");
    document.querySelectorAll(".hecho").forEach((c) => { c.checked = true; c.dispatchEvent(new Event("change")); });`);
  await p.foto(idioma, "asistente-1", PASO);
  await p.js(pulsar("siguiente") + "await new Promise((r) => setTimeout(r, 200));" + pulsar("conectar"));
  await p.hasta(`!document.getElementById("siguiente").disabled`, "paso 2");
  await p.foto(idioma, "asistente-2", PASO);
  await p.js(pulsar("siguiente"));
  await p.foto(idioma, "asistente-3", PASO);
  await p.js(cargar("wav", "jvc_usb_D.wav"));
  await p.hasta(`!document.getElementById("siguiente").disabled`, "análisis");
  await p.js(pulsar("siguiente") + "await new Promise((r) => setTimeout(r, 300));" + pulsar("probar"));
  await p.hasta(`document.getElementById("dialogo").open`, "aviso de refuerzo");
  await p.js(pulsar("si"));
  await p.hasta(`!document.getElementById("siguiente").disabled`, "opción cargada");
  await p.foto(idioma, "asistente-4", PASO);
  await p.js(pulsar("siguiente") + cargar("wav5", "jvc_usb_D_w2a.wav"));
  await p.hasta(`!document.getElementById("siguiente").disabled`, "verificación");
  await p.foto(idioma, "asistente-5", PASO);
  await p.js(pulsar("siguiente") + "await new Promise((r) => setTimeout(r, 200));" + pulsar("guardar"));
  await p.hasta(`document.getElementById("estadoPlaca6").textContent.includes("✓")`, "guardar");
  await p.foto(idioma, "asistente-6", PASO);

  await p.ir(`${base}/panel/`);
  await p.js(pulsar("conectar"));
  await espera(600);
  await p.js(`await new Promise((r) => { const t = setInterval(() => { if (document.getElementById("ejemplo").options.length > 1) { clearInterval(t); r(); } }, 50); });
    const s = document.getElementById("ejemplo"); s.selectedIndex = 1; s.dispatchEvent(new Event("change"));`);
  await p.hasta(`document.getElementById("dialogo").open`, "aviso del ejemplo");
  await p.js(pulsar("si"));
  await espera(1800);
  await p.foto(idioma, "panel", ["header", "main"], 0);
}

const navegador = NAVEGADORES.find(existsSync);
if (!navegador) throw new Error("No encuentro Chrome ni Edge.");
for (const f of ["jvc_usb_D.wav", "jvc_usb_D_w2a.wav"]) if (!existsSync(join(GRABACIONES, f))) throw new Error(`Falta medidas/grabaciones/${f}`);
await new Promise((r) => servidor.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${servidor.address().port}`;
const perfil = mkdtempSync(join(tmpdir(), "tuneamp32-capturas-"));
const puerto = 9300 + Math.floor(Math.random() * 500);
const proceso = spawn(navegador, ["--headless=new", `--remote-debugging-port=${puerto}`, `--user-data-dir=${perfil}`, "--no-first-run",
  "--no-default-browser-check", "--hide-scrollbars", "--mute-audio", "about:blank"], { stdio: "ignore" });
let fallo = null;
try {
  const p = await Pagina.abrir(puerto);
  await p.cdp("Page.enable");
  await p.cdp("Emulation.setDeviceMetricsOverride", { width: ANCHO, height: 2600, deviceScaleFactor: 2, mobile: false });
  await p.cdp("Page.addScriptToEvaluateOnNewDocument", { source: SIMULACION });
  for (const idioma of ["es", "en"]) {
    const g = await p.cdp("Page.addScriptToEvaluateOnNewDocument", { source: `try { localStorage.setItem("idioma", "${idioma}"); localStorage.removeItem("asistente"); } catch {}` });
    await recorrer(p, base, idioma);
    await p.cdp("Page.removeScriptToEvaluateOnNewDocument", { identifier: g.identifier });
  }
  await p.cdp("Browser.close").catch(() => {});
} catch (e) { fallo = e; }
proceso.kill();
servidor.close();
await espera(800);
try { rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* lo borrará el sistema */ }
if (fallo) { console.error("✗ " + fallo.message); process.exit(1); }
process.exit(0);
