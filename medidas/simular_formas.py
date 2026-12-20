"""¿Ayuda la forma de gota contra las ondas estacionarias? Resonancias del aire dentro
de varias cajas con el mismo volumen que la gota JVC.

  python medidas/simular_formas.py            calcula y guarda medidas/resultados/formas
  python medidas/simular_formas.py --validar  compara con las soluciones exactas

Ecuación de ondas en 3D con paredes rígidas, por volúmenes finitos (celdas cortadas en el
borde). El altavoz es un disco que empuja por igual en el plano del frente (z = 0).
Sin espuma, sin imán y sin vibración del plástico: solo cuenta la forma.

El interior de la gota sale de altavoz_gota_jvc.STEP: media esfera de 115 mm de radio que
sigue en un cono de 45°, con un redondeo de 10 mm junto al frente.
"""
import os
for _v in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ.setdefault(_v, "1")
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import eigsh

C, RHO = 343.0, 1.2
R_CONO = 0.050          # radio que empuja (SUPUESTO: típico de 13 cm, no es dato de los JVC)
FONDO = 0.16264         # profundidad interior de la gota
SALIDA = Path(__file__).resolve().parent / "resultados" / "formas"


def radio_gota(z):
    r = np.where(z < 0.115 / np.sqrt(2), np.sqrt(np.maximum(0.115**2 - z**2, 0)), np.maximum(FONDO - z, 0))
    red = 0.10452 + np.sqrt(np.maximum(0.01**2 - (0.01 - np.clip(z, 0, 0.01))**2, 0))
    return np.where(z < 0.01, np.minimum(r, red), r)


_z = (np.arange(200000) + .5) * FONDO / 200000
VOLUMEN = float(np.sum(np.pi * radio_gota(_z)**2) * FONDO / 200000)
LADO = VOLUMEN ** (1 / 3)


def gota(ex=1.0):
    """Gota; con ex ≠ 1, de frente ovalado con la misma área."""
    return (lambda x, y, z: np.hypot(x / ex, y * ex) < radio_gota(z)), (0.115 * ex, 0.115 / ex, FONDO)


def caja(a, b, c):
    """Ancho, alto y fondo en proporción; se escala al volumen de la gota."""
    k = (VOLUMEN / (a * b * c)) ** (1 / 3)
    a, b, c = a * k, b * k, c * k
    return (lambda x, y, z: (abs(x) < a / 2) & (abs(y) < b / 2) & (z < c)), (a / 2, b / 2, c)


# nombre: (forma, centro del altavoz en x, y)
CASOS = {
    "gota": ("gota", gota(), (0, 0)),
    "gota_desc": ("gota con el altavoz 30 mm descentrado", gota(), (0.030, 0)),
    "ovalada": ("gota ovalada, altavoz 40 mm descentrado", gota(1.15), (0.040, 0)),
    "ovalada_centro": ("gota ovalada, altavoz centrado", gota(1.15), (0, 0)),
    "caja": ("caja normal, altavoz centrado", caja(0.8, 1.25, 1), (0, 0)),
    "caja_desc": ("caja normal, altavoz 30 mm descentrado", caja(0.8, 1.25, 1), (0, 0.030)),
    "caja_plana": ("caja menos profunda, altavoz centrado", caja(1, 1.25, 0.8), (0, 0)),
    "cubo": ("cubo, altavoz centrado", caja(1, 1, 1), (0, 0)),
}


def modos(forma, h, n=70, sub=4, iman=None, centro=(0, 0)):
    """Frecuencias, formas normalizadas (media de phi² = 1) y malla."""
    dentro, (lx, ly, lz) = forma
    if iman:
        base, (ri, z0, z1) = dentro, iman
        dentro = lambda x, y, z: base(x, y, z) & ~((np.hypot(x - centro[0], y - centro[1]) < ri) & (z > z0) & (z < z1))
    nx, ny, nz = (int(np.ceil(2 * lx / h)), int(np.ceil(2 * ly / h)), int(np.ceil(lz / h)))
    # celda exacta en cada eje: las paredes planas caen en el borde de una celda
    hx, hy, hz = 2 * lx / nx, 2 * ly / ny, lz / nz
    s = (np.arange(sub) + .5) / sub
    ej = lambda m, d, o: ((np.arange(m)[:, None] + s) * d + o).ravel()
    X, Y, Z = np.meshgrid(ej(nx, hx, -lx), ej(ny, hy, -ly), ej(nz, hz, 0), indexing="ij")
    vol = dentro(X, Y, Z).reshape(nx, sub, ny, sub, nz, sub).mean((1, 3, 5))
    del X, Y, Z

    def cara(eje):
        ax = [ej(nx, hx, -lx), ej(ny, hy, -ly), ej(nz, hz, 0)]
        ax[eje] = np.arange(1, (nx, ny, nz)[eje]) * (hx, hy, hz)[eje] + (-lx, -ly, 0)[eje]
        g = dentro(*np.meshgrid(*ax, indexing="ij"))
        f = [nx, sub, ny, sub, nz, sub]
        f[2 * eje], f[2 * eje + 1] = (nx, ny, nz)[eje] - 1, 1
        return g.reshape(f).mean((1, 3, 5))

    ok = vol > 0.02
    idx = -np.ones(vol.shape, int); idx[ok] = np.arange(ok.sum())
    N = int(ok.sum()); masa = vol[ok] * hx * hy * hz
    fi, fj, fv = [], [], []
    for eje, (d, area) in enumerate(((hx, hy * hz), (hy, hx * hz), (hz, hx * hy))):
        a = cara(eje)
        i = np.take(idx, range(idx.shape[eje] - 1), eje); j = np.take(idx, range(1, idx.shape[eje]), eje)
        m = (a > 0) & (i >= 0) & (j >= 0)
        fi.append(i[m]); fj.append(j[m]); fv.append(a[m] * area / d)
    i, j, v = map(np.concatenate, (fi, fj, fv))
    K = coo_matrix((np.r_[-v, -v, v, v], (np.r_[i, j, i, j], np.r_[j, i, i, j])), shape=(N, N)).tocsc()
    q = diags(1 / np.sqrt(masa))
    w, u = eigsh((q @ K @ q).tocsc(), k=n, sigma=-5.0, which="LM")
    o = np.argsort(w); w, u = w[o], u[:, o]
    phi = (q @ u) * np.sqrt(masa.sum())
    f = C / (2 * np.pi) * np.sqrt(np.maximum(w, 0)); f[0] = 0
    x = (np.arange(nx) + .5) * hx - lx; y = (np.arange(ny) + .5) * hy - ly; z = (np.arange(nz) + .5) * hz
    return f, phi, dict(idx=idx, x=x, y=y, z=z, masa=masa, V=masa.sum(), hz=hz)


def en_cono(phi, m, centro, r=R_CONO, z=0.0):
    """Presión media de cada modo sobre el disco del altavoz."""
    X, Y = np.meshgrid(m["x"], m["y"], indexing="ij")
    k = min(int(z / m["hz"] + 1e-6), m["idx"].shape[2] - 1)
    plano = m["idx"][:, :, k]
    # peso suave en el borde del disco, para que no dependa de la malla
    s = (np.arange(8) + .5) / 8 - .5
    dx, dy = m["x"][1] - m["x"][0], m["y"][1] - m["y"][0]
    p = sum(np.hypot(X + a * dx - centro[0], Y + b * dy - centro[1]) < r for a in s for b in s) / 64
    p = np.where(plano >= 0, p, 0)
    b = p > 0
    return (p[b] @ phi[plano[b]]) / p[b].sum()


def respuesta(f, g2, frec, Q):
    """Presión tras el cono respecto a la de un aire que solo hace de muelle (dB)."""
    w, wn = 2 * np.pi * frec[:, None], 2 * np.pi * f[None, 1:]
    suma = 1 - w[:, 0]**2 * (g2[None, 1:] / (wn**2 - w**2 + 1j * w * wn / Q)).sum(1)
    return suma


def efecto_fuera(f, g2, frec, Q, V, masa=0.010, r=R_CONO):
    """dB que las resonancias quitan o ponen al movimiento del cono, y por tanto al sonido.
    La masa móvil (10 g) es un SUPUESTO: no es dato de los JVC."""
    w, Sd = 2 * np.pi * frec, np.pi * r * r
    muelle = Sd**2 * RHO * C**2 / (1j * w * V)
    return 20 * np.log10(abs((1j*w*masa + muelle) / (1j*w*masa + muelle * respuesta(f, g2, frec, Q))))


def caso(a):
    clave, h, iman = a
    nombre, forma, centro = CASOS[clave]
    f, phi, m = modos(forma, h, iman=iman, centro=centro)
    return clave, f, {r: en_cono(phi, m, centro, r) for r in (0.045, 0.050, 0.055)}, m["V"]


def validar():
    ok = True
    for h in (0.007, 0.005, 0.004):
        a, b, c = 0.14, 0.21, 0.17
        f, _, _ = modos(((lambda x, y, z: (abs(x) < a/2) & (abs(y) < b/2) & (z < c)), (a/2, b/2, c)), h, 20)
        ex = np.sort([C/2*np.sqrt((i/a)**2+(j/b)**2+(k/c)**2) for i in range(6) for j in range(6) for k in range(6)])[1:12]
        e1 = 100 * np.max(abs(f[1:12] / ex - 1))
        R = 0.11
        esf = (lambda x, y, z: x*x + y*y + (z - R)**2 < R*R), (R, R, 2*R)
        f, _, _ = modos(esf, h, 20)
        ka = np.array([2.08158]*3 + [3.34209]*5 + [4.49341] + [4.51410]*7)
        e2 = 100 * np.max(abs(f[1:17] / (ka * C / (2*np.pi*R)) - 1))
        print(f"malla {h*1000:.0f} mm: error máximo, caja {e1:.2f} %, esfera {e2:.2f} %")
        ok = e1 < 2 and e2 < 2
    print("VALIDACIÓN", "correcta" if ok else "MAL")


def main():
    if "--validar" in sys.argv:
        return validar()
    print(f"volumen {VOLUMEN*1000:.2f} litros; cubo de {LADO*1000:.0f} mm de lado")
    iman = (0.040, 0.020, 0.050)     # radio, inicio y fin SUPUESTOS, para ver si cambia la conclusión
    tareas = [(k, h, i) for k in CASOS for h, i in ((0.005, None), (0.004, None), (0.005, iman))]
    res = {}
    with ProcessPoolExecutor(8) as ex:
        for t, r in zip(tareas, ex.map(caso, tareas)):
            res[t] = r
    frec = np.geomspace(200, 3000, 4000)
    sal = {}
    SALIDA.mkdir(parents=True, exist_ok=True)
    for k in CASOS:
        _, f, g, V = res[k, 0.004, None]
        g2 = g[0.050]**2
        fila = dict(nombre=CASOS[k][0], volumen_l=V*1000, f=f.tolist(), fuerza=g2.tolist())
        print(f"\n{CASOS[k][0]}  ({V*1000:.2f} l)")
        print("   modos fuertes:", ", ".join(f"{a:.0f} Hz ({b:.2f})" for a, b in zip(f[1:], g2[1:]) if b > .05 and a < 3000))
        for nom, t, r in (("base", (k, .004, None), .05), ("malla 5", (k, .005, None), .05), ("cono 45", (k, .004, None), .045),
                          ("cono 55", (k, .004, None), .055), ("con imán", (k, .005, iman), .05)):
            _, f1, g1, _ = res[t]; e = g1[r]**2
            s = (f1 > 100) & (f1 < 3000)
            # energía almacenada por las resonancias que el cono excita: suma de fuerza·f (área bajo los picos)
            area = float((e[s] * f1[s]).sum()); p = int(np.argmax(np.where(s, e * f1, 0)))
            pr = f1[1:][e[1:] > .05][0]
            fila[nom] = dict(primer=float(pr), area=area, peor_f=float(f1[p]), peor=float(e[p]))
            print(f"   {nom:9s} primera {pr:5.0f} Hz | suma {area:6.0f} | peor {f1[p]:5.0f} Hz ({e[p]:.2f})")
        for nom, t in (("sin imán", (k, .004, None)), ("con imán", (k, .005, iman))):
            _, f1, g1, V1 = res[t]; e = g1[.05]**2
            for q, mm in ((30, .010), (30, .006), (30, .015), (5, .010)):
                d = efecto_fuera(f1, e, frec, q, V1, mm); b = frec < 2000
                rms = lambda s: float(np.sqrt(np.mean(d[s]**2)))
                print(f"   {nom} Q{q:<2d} {mm*1000:.0f} g: hasta 2 kHz {rms(b):.2f} dB rms, extremos {d[b].min():+.1f}/{d[b].max():+.1f} | hasta 3 kHz {rms(d==d):.2f} rms, {d.min():+.1f}/{d.max():+.1f}")
                fila[f"fuera {nom} Q{q} {mm*1000:.0f}g"] = [rms(b), float(d[b].min()), float(d[b].max()), rms(d==d), float(d.min()), float(d.max())]
        np.savez_compressed(SALIDA / f"{k}.npz", f=f, g2=g2, V=V, f_iman=res[k, .005, iman][1], g2_iman=res[k, .005, iman][2][.05]**2, V_iman=res[k, .005, iman][3])
        sal[k] = fila
    (SALIDA / "formas.json").write_text(json.dumps(sal, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
