// Visor: las fotos y capturas se abren en una ventana flotante y se amplían.
//
// Cualquier <a data-ampliar href="foto.jpg"> se abre aquí al pulsarlo. Sin
// JavaScript, o con Ctrl + clic, el enlace sigue abriendo la foto entera.
// Ampliar: clic en la foto, rueda, dos dedos, botones o teclas + y −.
const TEXTOS = {
  es: { cerrar: "Cerrar", antes: "Foto anterior", despues: "Foto siguiente", mas: "Ampliar", menos: "Reducir" },
  en: { cerrar: "Close", antes: "Previous photo", despues: "Next photo", mas: "Zoom in", menos: "Zoom out" },
};
const MAX = 8, CLIC = 2.5;

const d = document.createElement("dialog");
d.className = "visor";
d.innerHTML = `<div class="vescena"><img alt="" draggable="false"></div>
  <p class="vpie"></p>
  <button type="button" class="vboton vcerrar" data-v="cerrar">✕</button>
  <button type="button" class="vboton vantes" data-v="antes">‹</button>
  <button type="button" class="vboton vdespues" data-v="despues">›</button>
  <div class="vzoom"><button type="button" class="vboton" data-v="menos">−</button><output>100 %</output><button type="button" class="vboton" data-v="mas">+</button></div>`;
document.body.append(d);
const escena = d.querySelector(".vescena"), img = d.querySelector("img"), pie = d.querySelector(".vpie"), nivel = d.querySelector("output");
const boton = Object.fromEntries([...d.querySelectorAll("[data-v]")].map((b) => [b.dataset.v, b]));

let lista = [], n = 0, s = 1, x = 0, y = 0;

// La foto cabe entera con s = 1; x, y la desplazan desde el centro
function colocar() {
  const W = escena.clientWidth, H = escena.clientHeight;
  const k = img.naturalWidth ? Math.min(W / img.naturalWidth, H / img.naturalHeight) : 0;
  const w = img.naturalWidth * k, h = img.naturalHeight * k;
  const tx = Math.max(0, (w * s - W) / 2), ty = Math.max(0, (h * s - H) / 2);
  x = Math.min(tx, Math.max(-tx, x)); y = Math.min(ty, Math.max(-ty, y));
  img.style.width = `${w}px`; img.style.height = `${h}px`;
  img.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${s})`;
  escena.classList.toggle("ampliada", s > 1);
  nivel.textContent = `${Math.round(s * 100)} %`;
  boton.menos.disabled = s <= 1; boton.mas.disabled = s >= MAX;
}
// Amplía dejando quieto el punto (px, py), medido desde el centro de la escena
function ampliar(nuevo, px = 0, py = 0) {
  nuevo = Math.min(MAX, Math.max(1, nuevo));
  x = px - (px - x) * nuevo / s; y = py - (py - y) * nuevo / s; s = nuevo;
  colocar();
}
const punto = (e) => { const r = escena.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]; };

function ver(i) {
  n = (i + lista.length) % lista.length;
  const a = lista[n], mini = a.querySelector("img");
  const texto = a.closest("figure")?.querySelector("figcaption")?.textContent || mini?.alt || "";
  s = 1; x = y = 0;
  img.src = a.href; img.alt = texto; pie.textContent = texto;
  colocar();
}
function abrir(a) {
  lista = [...a.closest("article").querySelectorAll("a[data-ampliar]")].filter((e) => e.offsetParent);
  const t = TEXTOS[document.documentElement.lang] ?? TEXTOS.es;
  for (const [k, b] of Object.entries(boton)) { b.setAttribute("aria-label", t[k]); b.title = t[k]; }
  boton.antes.hidden = boton.despues.hidden = lista.length < 2;
  d.showModal();
  ver(Math.max(0, lista.indexOf(a)));
}

img.onload = colocar;
new ResizeObserver(colocar).observe(escena);
d.addEventListener("close", () => { img.removeAttribute("src"); dedos.clear(); });
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-ampliar]");
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  abrir(a);
});

boton.cerrar.onclick = () => d.close();
boton.antes.onclick = () => ver(n - 1);
boton.despues.onclick = () => ver(n + 1);
boton.mas.onclick = () => ampliar(s * 1.5);
boton.menos.onclick = () => ampliar(s / 1.5);
d.addEventListener("keydown", (e) => {
  const f = { ArrowLeft: () => ver(n - 1), ArrowRight: () => ver(n + 1), "+": () => ampliar(s * 1.5), "-": () => ampliar(s / 1.5), 0: () => ampliar(1) }[e.key];
  if (f) { e.preventDefault(); f(); }
});
escena.addEventListener("wheel", (e) => { e.preventDefault(); ampliar(s * Math.exp(-e.deltaY * 0.002), ...punto(e)); }, { passive: false });

// Ratón y dedos: arrastrar mueve, dos dedos amplían, un toque amplía o vuelve
const dedos = new Map();
let movido = false, varios = false;
escena.addEventListener("pointerdown", (e) => {
  if (e.button) return;
  escena.setPointerCapture(e.pointerId);
  if (!dedos.size) movido = varios = false;
  dedos.set(e.pointerId, { p: punto(e), ini: punto(e), enFoto: e.target === img });
  if (dedos.size > 1) varios = true;
});
escena.addEventListener("pointermove", (e) => {
  const yo = dedos.get(e.pointerId);
  if (!yo) return;
  const p = punto(e);
  if (Math.hypot(p[0] - yo.ini[0], p[1] - yo.ini[1]) > 6) movido = true;
  const otro = [...dedos].find(([id]) => id !== e.pointerId)?.[1];
  if (otro) {
    const antes = Math.hypot(yo.p[0] - otro.p[0], yo.p[1] - otro.p[1]), ahora = Math.hypot(p[0] - otro.p[0], p[1] - otro.p[1]);
    x += (p[0] - yo.p[0]) / 2; y += (p[1] - yo.p[1]) / 2;
    if (antes > 0) ampliar(s * ahora / antes, (p[0] + otro.p[0]) / 2, (p[1] + otro.p[1]) / 2);
  } else if (movido) { x += p[0] - yo.p[0]; y += p[1] - yo.p[1]; colocar(); }
  yo.p = p;
});
function soltar(e) {
  const yo = dedos.get(e.pointerId);
  if (!yo) return;
  dedos.delete(e.pointerId);
  if (e.type === "pointercancel" || movido || varios) return;
  if (!yo.enFoto) d.close();
  else if (s > 1) ampliar(1);
  else ampliar(CLIC, ...yo.p);
}
escena.addEventListener("pointerup", soltar);
escena.addEventListener("pointercancel", soltar);
