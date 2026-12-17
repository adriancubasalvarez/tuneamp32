// Marco común de todas las páginas: tema (oscuro por defecto), logotipo y menú.
// Se carga en <head> sin «defer» para poner el tema antes de pintar nada.
(() => {
  const raiz = document.documentElement;
  let tema = "oscuro";
  try { tema = localStorage.getItem("tema") || "oscuro"; } catch { /* da igual */ }
  if (tema === "claro") raiz.dataset.tema = "claro";

  // Ruta relativa a la carpeta docs/ desde esta página
  const base = new URL("..", document.currentScript.src).href;
  const PAGINAS = [
    ["", "Inicio", "Home"], ["manual/", "Manual", "Manual"], ["instalar/", "Instalar", "Install"],
    ["asistente/", "Asistente", "Assistant"], ["panel/", "Panel", "Panel"], ["ayuda/", "Cómo funciona", "How it works"],
  ];
  // Enlaces comunes a los proyectos de Adrián
  const CAFE = "https://buymeacoffee.com/adriancubas";
  const YOUTUBE = "https://www.youtube.com/@Adriancubas1980";
  const CODIGO = "https://github.com/adriancubasalvarez/tuneamp32";
  const RADIO = "https://github.com/adriancubasalvarez/radio-mundial";
  const enlace = (url, texto) => `<a href="${url}" rel="noopener">${texto}</a>`;
  const apoyo = (es) => es
    ? `<h2>Apoya el proyecto</h2><p>TuneAmp32 es gratis y de código abierto. Si te resulta útil, una propina me ayuda a seguir dedicándole tiempo a funciones y diseños nuevos.</p><a class="boton principal" href="${CAFE}" rel="noopener">☕ Invítame a un café</a>`
    : `<h2>Support the project</h2><p>TuneAmp32 is free and open source. If you find it useful, a tip helps me keep putting time into new features and designs.</p><a class="boton principal" href="${CAFE}" rel="noopener">☕ Buy me a coffee</a>`;
  const pie = (es) => es
    ? `<p>Un proyecto de <b>@Adriancubas1980</b> · ${enlace(base + "manual/", "Manual")} · ${enlace(CAFE, "☕ Deja una propina")} · ${enlace(YOUTUBE, "YouTube")} · ${enlace(CODIGO, "Código en GitHub")}</p><p>Código GPL-3.0 · Contenido CC BY-NC-SA 4.0 · También mío: ${enlace(RADIO, "Radio Mundial")}</p>`
    : `<p>A project by <b>@Adriancubas1980</b> · ${enlace(base + "manual/", "Manual")} · ${enlace(CAFE, "☕ Leave a tip")} · ${enlace(YOUTUBE, "YouTube")} · ${enlace(CODIGO, "Code on GitHub")}</p><p>Code GPL-3.0 · Content CC BY-NC-SA 4.0 · Also mine: ${enlace(RADIO, "Radio Mundial")}</p>`;
  const LOGO = `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="1" y="1" width="30" height="30" rx="8" fill="none" stroke="currentColor" stroke-opacity=".35"/>
    <path d="M6 23 C9 23 10 12 13 11 C15.5 10.3 16 16 18 16 H26" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M6 23 C8.5 21 10 16 14 16 H26" fill="none" stroke="var(--ambar)" stroke-width="2.4" stroke-linecap="round"/></svg>`;

  // Los enlaces a otras webs se abren en otra pestaña, también los que se crean más tarde
  document.addEventListener("click", (ev) => {
    const a = ev.target.closest?.("a[href]");
    if (!a || !/^https?:$/.test(a.protocol) || a.origin === location.origin) return;
    a.target = "_blank";
    a.relList.add("noopener");
  }, true);

  function montar() {
    const cab = document.querySelector("header");
    if (!cab) return;
    const marca = cab.querySelector(".marca");
    if (marca && !marca.querySelector(".logo")) {
      // El texto «TuneAmp32» pasa a ser el logotipo; lo demás (subtítulo) se queda
      for (const n of [...marca.childNodes]) if (n.nodeType === 3) n.textContent = n.textContent.replace("TuneAmp32", "").trimStart();
      const a = document.createElement("a");
      a.className = "logo"; a.href = base;
      a.innerHTML = `${LOGO}<b>TuneAmp<i>32</i></b>`;
      marca.prepend(a);
    }
    // Menú (sustituye a los enlaces sueltos que tenía cada página)
    const aqui = location.href.replace(/index\.html$/, "").split(/[?#]/)[0];
    for (const a of cab.querySelectorAll(".acciones a.boton")) {
      if (PAGINAS.some(([p]) => a.href === base + p)) a.remove();
    }
    const nav = document.createElement("nav");
    nav.className = "menu";
    nav.setAttribute("aria-label", "TuneAmp32");
    for (const [p] of PAGINAS) {
      const a = document.createElement("a");
      a.href = base + p;
      if (aqui === base + p) a.setAttribute("aria-current", "page");
      nav.append(a);
    }
    marca.after(nav);
    // Botón de tema
    const b = document.createElement("button");
    b.className = "tema"; b.type = "button";
    b.onclick = () => {
      const claro = raiz.dataset.tema !== "claro";
      if (claro) raiz.dataset.tema = "claro"; else delete raiz.dataset.tema;
      try { localStorage.setItem("tema", claro ? "claro" : "oscuro"); } catch { /* da igual */ }
      rotular();
      window.dispatchEvent(new Event("cambiotema"));
    };
    (cab.querySelector(".acciones") ?? cab).append(b);

    // Recuadro de apoyo (en las páginas con <body data-apoyo>) y pie común
    const caja = document.createElement("section");
    caja.className = "apoyo";
    const pieEl = document.createElement("footer");
    pieEl.className = "pie";
    if ("apoyo" in document.body.dataset) document.querySelector("main")?.after(caja);
    document.body.append(pieEl);

    // Firefox ve el puerto USB, pero la instalación falla a medias: en las páginas
    // que hablan con la placa (<body data-serie>) se avisa antes de empezar
    const otro = document.createElement("p");
    otro.className = "aviso"; otro.id = "avisoNavegador";
    if ("serie" in document.body.dataset && /firefox/i.test(navigator.userAgent)) document.querySelector("main")?.prepend(otro);

    function rotular() {
      const es = !raiz.lang.startsWith("en");
      caja.innerHTML = apoyo(es);
      pieEl.innerHTML = pie(es);
      otro.textContent = es ? "Estás en Firefox. Para conectar con el ESP32 abre esta página en Chrome o Edge, en un ordenador: en Firefox puede fallar."
        : "You are using Firefox. To connect to the ESP32, open this page in Chrome or Edge on a computer: it can fail in Firefox.";
      nav.querySelectorAll("a").forEach((a, i) => { a.textContent = PAGINAS[i][es ? 1 : 2]; });
      const claro = raiz.dataset.tema === "claro";
      b.textContent = claro ? "☾" : "☀";
      b.title = b.ariaLabel = es ? (claro ? "Tema oscuro" : "Tema claro") : (claro ? "Dark theme" : "Light theme");
    }
    rotular();
    new MutationObserver(rotular).observe(raiz, { attributes: true, attributeFilter: ["lang"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar); else montar();
})();
