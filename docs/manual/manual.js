// Manual: idioma, esquemas, fotos y vídeos.
//
// Cada hueco es <figure data-medio="F03">. Si medios.json dice que está listo,
// se muestra la foto o el vídeo. Si no, en el PC de Adrián (localhost) o con
// ?borrador en la dirección sale un recuadro que dice qué falta; en la web
// pública el hueco no aparece.
import { dibujar } from "./esquemas.js";

const borrador = ["localhost", "127.0.0.1"].includes(location.hostname) || new URLSearchParams(location.search).has("borrador");
document.documentElement.classList.toggle("borrador", borrador);

let idioma = "es";
try { idioma = localStorage.getItem("idioma") || (navigator.language.startsWith("es") ? "es" : "en"); } catch { /* da igual */ }
if (idioma !== "en") idioma = "es";
let medios = null;

function medio(fig) {
  const id = fig.dataset.medio, m = medios[id], es = fig.closest("article").lang === "es";
  fig.replaceChildren();
  fig.className = "medio";
  if (!m || (!m.listo && !borrador)) { fig.hidden = true; return; }
  fig.hidden = false;
  const texto = es ? m.es : m.en;
  // En la lista de piezas la foto es una miniatura: sin pie, y se abre entera al pulsarla
  const mini = !!fig.closest("table");
  if (mini) fig.classList.add("mini");
  if (mini && !m.listo) { fig.classList.add("falta"); fig.title = m.toma; fig.textContent = id; return; }
  if (!m.listo) {
    fig.classList.add("falta");
    const b = document.createElement("b"), p = document.createElement("p");
    b.textContent = `${id} · ${m.tipo === "video" ? "vídeo" : "foto"} pendiente`;
    p.textContent = m.toma;
    fig.append(b, p);
    return;
  }
  if (m.youtube) {
    const a = document.createElement("a");
    a.href = `https://youtu.be/${m.youtube}`; a.rel = "noopener"; a.className = "boton";
    a.textContent = `▶ ${texto}`;
    fig.append(a);
    return;
  }
  const ruta = `img/${m.archivo}?v=${m.version ?? 1}`;
  const e = document.createElement(m.tipo === "video" ? "video" : "img");
  if (m.tipo === "video") { e.controls = true; e.preload = "metadata"; e.playsInline = true; } else { e.loading = "lazy"; e.alt = texto; }
  if (m.ancho) { e.width = m.ancho; e.height = m.alto; }
  e.src = ruta;
  if (mini) {
    const a = document.createElement("a");
    a.href = ruta; a.append(e); fig.append(a);
    return;
  }
  const c = document.createElement("figcaption");
  c.textContent = texto;
  fig.append(e, c);
}

function poner() {
  const es = idioma === "es";
  document.documentElement.lang = idioma;
  document.title = es ? "TuneAmp32 · Manual de montaje" : "TuneAmp32 · Build manual";
  document.getElementById("idioma").textContent = es ? "English" : "Español";
  for (const a of document.querySelectorAll("main > article")) {
    a.hidden = a.lang !== idioma;
    if (a.hidden) for (const s of a.querySelectorAll("[data-esquema]")) s.replaceChildren();
  }
  dibujar(idioma);
  if (medios) for (const f of document.querySelectorAll("[data-medio]")) medio(f);
}

document.getElementById("idioma").onclick = () => {
  // Al cambiar de idioma se vuelve al mismo capítulo (los ids acaban en -es / -en)
  const visto = [...document.querySelectorAll(`article[lang=${idioma}] h2[id]`)].filter((h) => h.getBoundingClientRect().top < 160).pop();
  idioma = idioma === "es" ? "en" : "es";
  try { localStorage.setItem("idioma", idioma); } catch { /* da igual */ }
  poner();
  if (visto) document.getElementById(visto.id.replace(/-(es|en)$/, `-${idioma}`))?.scrollIntoView();
};

poner();
fetch("medios.json", { cache: "no-cache" }).then((r) => r.json()).then((m) => { medios = m; poner(); irAlAncla(); }).catch(() => {});

// Un enlace a un capítulo en el otro idioma cambia el idioma de la página
function irAlAncla() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id) return;
  const l = id.match(/-(es|en)$/)?.[1];
  if (l && l !== idioma) { idioma = l; poner(); }
  document.getElementById(id)?.scrollIntoView();
}
