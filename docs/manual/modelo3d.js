// Visor 3D de las piezas impresas, sin bibliotecas.
//
// <div class="modelo" data-malla="modelos/pieza.malla"> se llena con el dibujo
// al acercarse a él. Opcionales: data-color="r g b" (0 a 1) y data-alto (inclinación). La malla la saca herramientas/modelos.py del STEP. Girar:
// arrastrar o flechas. Acercar: rueda (tras pulsar el visor), dos dedos, + y −.
const TEXTOS = {
  es: { vista: "Pieza en 3D: arrastra para girarla, + y − para acercarla", pista: "Arrastra para girar", mas: "Acercar", menos: "Alejar", inicio: "Vista inicial", pantalla: "Pantalla completa", mal: "Este navegador no puede mostrar la pieza en 3D. Puedes descargarla abajo.", espera: "Cargando la pieza…" },
  en: { vista: "3D part: drag to rotate it, + and − to zoom", pista: "Drag to rotate", mas: "Zoom in", menos: "Zoom out", inicio: "Reset view", pantalla: "Full screen", mal: "This browser cannot show the part in 3D. You can download it below.", espera: "Loading the part…" },
};
const COLOR = [0.80, 0.17, 0.14], GIRO0 = -0.6, ZOOM_MAX = 8;

const VS = `attribute vec3 p; attribute vec3 n; uniform mat3 r; uniform vec4 c; uniform vec2 d; uniform float borde; varying vec3 vn; varying vec3 vp;
void main() { vec3 q = r * p; vn = r * n; vp = q; float w = 1.0 - q.z * .16; gl_Position = vec4((q.xy + d) * c.xy, (q.z * -.5 - borde) * w, w); }`;
const FS = `precision mediump float; varying vec3 vn; varying vec3 vp; uniform vec3 color; uniform float linea;
void main() { if (linea > .5) { gl_FragColor = vec4(color * .28, 1.); return; }
  vec3 n = normalize(vn); vec3 o = normalize(vec3(0., 0., 6.) - vp); if (dot(n, o) < 0.) n = -n;
  float a = max(dot(n, normalize(vec3(-.45, .75, .65))), 0.), b = max(dot(n, normalize(vec3(.8, .1, .45))), 0.);
  float s = pow(max(dot(n, normalize(normalize(vec3(-.45, .75, .65)) + o)), 0.), 42.);
  vec3 f = color * (.46 + .66 * a + .28 * b) + vec3(.20) * s; gl_FragColor = vec4(f, 1.); }`;

function leer(b) {
  const v = new DataView(b);
  if (v.getUint32(0, false) !== 0x54413344) throw new Error("malla");
  const [nv, ni, na] = [4, 8, 12].map((i) => v.getUint32(i, true));
  let k = 32;
  const vert = new Uint8Array(b, k, nv * 12); k += nv * 12;
  const ind = new Uint32Array(b.slice(k, k + ni * 4)); k += ni * 4;
  return { vert, ind, aris: new Uint8Array(b, k, na * 8), ni, na };
}

function programa(gl) {
  const p = gl.createProgram();
  for (const [t, c] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(t);
    gl.shaderSource(s, c); gl.compileShader(s); gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, "p"); gl.bindAttribLocation(p, 1, "n");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "webgl");
  gl.useProgram(p);
  return Object.fromEntries(["r", "c", "d", "borde", "color", "linea"].map((u) => [u, gl.getUniformLocation(p, u)]));
}

async function montar(caja) {
  const ALTO0 = +(caja.dataset.alto ?? 0.28), tinte = caja.dataset.color?.split(" ").map(Number) ?? COLOR;
  const t = TEXTOS[caja.closest("[lang]").lang] ?? TEXTOS.es;
  const aviso = document.createElement("p");
  aviso.className = "maviso"; aviso.textContent = t.espera;
  caja.append(aviso);
  const lienzo = document.createElement("canvas");
  let gl, u, m, buf;
  try {
    const r = await fetch(caja.dataset.malla);
    if (!r.ok) throw new Error(r.status);
    m = leer(await r.arrayBuffer());
    gl = lienzo.getContext("webgl", { antialias: true, alpha: true });
    if (!gl || !gl.getExtension("OES_element_index_uint")) throw new Error("webgl");
    preparar();
  } catch { aviso.textContent = t.mal; return; }

  function preparar() {
    u = programa(gl);
    const nuevo = (tipo, datos) => { const b = gl.createBuffer(); gl.bindBuffer(tipo, b); gl.bufferData(tipo, datos, gl.STATIC_DRAW); return b; };
    buf = { v: nuevo(gl.ARRAY_BUFFER, m.vert), a: nuevo(gl.ARRAY_BUFFER, m.aris), i: nuevo(gl.ELEMENT_ARRAY_BUFFER, m.ind) };
    gl.enable(gl.DEPTH_TEST); gl.enableVertexAttribArray(0);
  }

  // Vista: giro alrededor del eje vertical, inclinación, zoom y desplazamiento
  let g = GIRO0, h = ALTO0, z = 1, dx = 0, dy = 0, pedido = 0, solo = !matchMedia("(prefers-reduced-motion: reduce)").matches, antes = 0;
  function pintar(ahora) {
    pedido = 0;
    if (solo && visible) { if (antes) g += Math.min(50, ahora - antes) * 0.00035; antes = ahora; pedir(); } else antes = 0;
    const k = Math.min(2, devicePixelRatio || 1), W = Math.round(caja.clientWidth * k), H = Math.round(caja.clientHeight * k);
    if (!W || !H) return;
    if (lienzo.width !== W || lienzo.height !== H) { lienzo.width = W; lienzo.height = H; }
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const a = Math.cos(g), b = Math.sin(g), c = Math.cos(h), s = Math.sin(h), e = 0.74 * z, lado = Math.min(W, H);
    gl.uniformMatrix3fv(u.r, false, [a, b * s, -b * c, 0, c, s, b, -a * s, a * c]);
    gl.uniform4f(u.c, e * lado / W, e * lado / H, 0, 0); gl.uniform2f(u.d, dx, dy); gl.uniform3fv(u.color, tinte);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.v); gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 3, gl.SHORT, true, 12, 0); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 12, 8);
    gl.uniform1f(u.linea, 0); gl.uniform1f(u.borde, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf.i); gl.drawElements(gl.TRIANGLES, m.ni, gl.UNSIGNED_INT, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.a); gl.disableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 3, gl.SHORT, true, 8, 0);
    gl.uniform1f(u.linea, 1); gl.uniform1f(u.borde, 0.0015); gl.drawArrays(gl.LINES, 0, m.na);
  }
  function pedir() { if (!pedido) pedido = requestAnimationFrame(pintar); }
  function parar() { solo = false; pista.hidden = true; pedir(); }
  const girar = (a, b) => { g += a; h = Math.max(-1.5, Math.min(1.5, h + b)); parar(); };
  const acercar = (f) => { z = Math.max(0.6, Math.min(ZOOM_MAX, z * f)); if (z <= 1) dx = dy = 0; parar(); };
  const inicio = () => { g = GIRO0; h = ALTO0; z = 1; dx = dy = 0; parar(); };

  // Botones
  const barra = document.createElement("div"), pista = document.createElement("p");
  barra.className = "mbarra"; pista.className = "mpista"; pista.textContent = t.pista;
  const boton = (signo, texto, f) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = signo; b.title = texto; b.setAttribute("aria-label", texto); b.onclick = f;
    barra.append(b);
  };
  boton("−", t.menos, () => acercar(1 / 1.35)); boton("+", t.mas, () => acercar(1.35)); boton("↺", t.inicio, inicio);
  if (caja.requestFullscreen) boton("⛶", t.pantalla, () => (document.fullscreenElement ? document.exitFullscreen() : caja.requestFullscreen()).catch(() => {}));
  lienzo.tabIndex = 0; lienzo.setAttribute("role", "img"); lienzo.setAttribute("aria-label", t.vista);
  caja.replaceChildren(lienzo, pista, barra);

  // Un dedo o el ratón giran; dos dedos acercan y desplazan; Mayús o botón derecho desplazan
  const dedos = new Map();
  lienzo.onpointerdown = (e) => { lienzo.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); parar(); };
  lienzo.onpointermove = (e) => {
    const yo = dedos.get(e.pointerId);
    if (!yo) return;
    const mx = e.clientX - yo[0], my = e.clientY - yo[1], px = 2 / (0.74 * z * Math.min(caja.clientWidth, caja.clientHeight));
    const otro = [...dedos].find(([id]) => id !== e.pointerId)?.[1];
    if (otro) {
      const d0 = Math.hypot(yo[0] - otro[0], yo[1] - otro[1]), d1 = Math.hypot(e.clientX - otro[0], e.clientY - otro[1]);
      dx += mx * px / 2; dy -= my * px / 2;
      if (d0 > 0) acercar(d1 / d0);
    } else if (e.shiftKey || e.buttons & 2) { dx += mx * px; dy -= my * px; pedir(); } else girar(mx * 0.009, my * 0.009);
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
  };
  lienzo.onpointerup = lienzo.onpointercancel = (e) => dedos.delete(e.pointerId);
  lienzo.oncontextmenu = (e) => e.preventDefault();
  // La rueda solo acerca si ya se ha pulsado el visor: si no, la página sigue bajando
  lienzo.addEventListener("wheel", (e) => { if (document.activeElement !== lienzo) return; e.preventDefault(); acercar(Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
  lienzo.onkeydown = (e) => {
    const f = { ArrowLeft: () => girar(-0.12, 0), ArrowRight: () => girar(0.12, 0), ArrowUp: () => girar(0, -0.12), ArrowDown: () => girar(0, 0.12), "+": () => acercar(1.2), "-": () => acercar(1 / 1.2), 0: inicio }[e.key];
    if (f) { e.preventDefault(); f(); }
  };
  lienzo.addEventListener("webglcontextlost", (e) => e.preventDefault());
  lienzo.addEventListener("webglcontextrestored", () => { preparar(); pedir(); });

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) pedir(); }).observe(caja);
  new ResizeObserver(pedir).observe(caja);
  pedir();
}

const cerca = new IntersectionObserver((es) => {
  for (const e of es) if (e.isIntersecting) { cerca.unobserve(e.target); montar(e.target); }
}, { rootMargin: "400px" });
for (const c of document.querySelectorAll(".modelo[data-malla]")) cerca.observe(c);
