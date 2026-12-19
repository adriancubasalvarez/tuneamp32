// Manual: idioma, esquemas, fotos y vídeos.
//
// Cada hueco es <figure data-medio="F03">. Si medios.json dice que está listo,
// se muestra la foto o el vídeo. Si no, sale una imagen de espera; en el PC de
// Adrián (localhost) o con ?borrador en la dirección, además dice qué falta.
import { dibujar } from "./esquemas.js";
import "./visor.js";
import "./modelo3d.js";

const borrador = ["localhost", "127.0.0.1"].includes(location.hostname) || new URLSearchParams(location.search).has("borrador");
document.documentElement.classList.toggle("borrador", borrador);

let idioma = "es";
try { idioma = localStorage.getItem("idioma") || (navigator.language.startsWith("es") ? "es" : "en"); } catch { /* da igual */ }
if (idioma !== "en") idioma = "es";
let medios = null;

const DIBUJO = {
  foto: '<path d="M8 20h10l4-7h20l4 7h10a4 4 0 0 1 4 4v26a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V24a4 4 0 0 1 4-4z"/><circle cx="32" cy="36" r="10"/><circle cx="32" cy="36" r="4"/><path d="M50 28h2"/>',
  video: '<rect x="5" y="14" width="54" height="38" rx="6"/><path d="M27 25v16l13-8z"/>',
};
// Cada vídeo se pide al acercarse: si no, los de los dos idiomas a la vez dejan a las fotos sin conexión
const cercanos = new IntersectionObserver(vistos => {
  for (const { isIntersecting, target: v } of vistos) {
    if (!isIntersecting) continue;
    cercanos.unobserve(v);
    v.preload = "metadata"; v.src = v.dataset.src;
  }
}, { rootMargin: "600px" });

function espera(m, es) {
  const c = document.createElement("div");
  c.className = "cartel";
  c.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">${DIBUJO[m.tipo]}</svg><span></span>`;
  c.lastChild.textContent = m.tipo === "video" ? (es ? "Vídeo en camino" : "Video coming soon") : (es ? "Foto en camino" : "Photo coming soon");
  return c;
}

function medio(fig) {
  const id = fig.dataset.medio, m = medios[id], es = fig.closest("article").lang === "es";
  fig.replaceChildren();
  fig.className = "medio";
  if (!m) { fig.hidden = true; return; }
  fig.hidden = false;
  const texto = es ? m.es : m.en;
  // En la lista de piezas la foto es una miniatura: sin pie, y se abre entera al pulsarla
  const mini = !!fig.closest("table");
  if (mini) fig.classList.add("mini");
  if (!m.listo) {
    const c = espera(m, es);
    fig.classList.add("falta");
    fig.append(c);
    if (mini) { c.title = borrador ? `${id} · ${m.toma}` : c.textContent; return; }
    const f = document.createElement("figcaption");
    f.textContent = texto;
    fig.append(f);
    if (borrador) {
      const p = document.createElement("p"), b = document.createElement("b");
      b.textContent = `${id} · `;
      p.className = "toma"; p.append(b, m.toma);
      fig.append(p);
    }
    return;
  }
  if (m.youtube) {
    const a = document.createElement("a");
    a.href = `https://youtu.be/${(!es && m.youtube_en) || m.youtube}`; a.rel = "noopener"; a.className = "boton";
    a.textContent = `▶ ${texto}`;
    fig.append(a);
    return;
  }
  const ruta = `img/${m.archivo}?v=${m.version ?? 1}`;
  const e = document.createElement(m.tipo === "video" ? "video" : "img");
  if (m.tipo === "video") { e.controls = true; e.playsInline = true; } else { e.loading = "lazy"; e.alt = texto; }
  if (m.ancho) { e.width = m.ancho; e.height = m.alto; }
  if (m.tipo === "video") { e.preload = "none"; e.dataset.src = ruta; cercanos.observe(e); } else e.src = ruta;
  if (m.tipo === "video") fig.append(e);
  else {
    const a = document.createElement("a");
    a.href = ruta; a.dataset.ampliar = ""; a.append(e); fig.append(a);
  }
  if (mini) return;
  const c = document.createElement("figcaption");
  c.textContent = texto;
  fig.append(c);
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
  // #gota, sin idioma, lleva al capítulo en el idioma que se esté viendo
  (document.getElementById(id) ?? document.getElementById(`${id}-${idioma}`))?.scrollIntoView();
}
