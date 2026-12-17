"""Prepara los modelos 3D para el visor del manual.

  python herramientas/modelos.py

De cada pieza de PIEZAS toma el STEP **subido a git** (no el que tengas a medio
cambiar en la carpeta), así lo que se ve y lo que se descarga son lo mismo.
Deja en docs/manual/modelos/ una copia del STEP, para descargarla, y una malla
ligera (.malla) que dibuja docs/manual/modelo3d.js.

Necesita numpy y cadquery-ocp:  python -m pip install numpy cadquery-ocp

Formato .malla (little-endian): «TA3D», nº de vértices, índices y vértices de
aristas (uint32), centro xyz y escala (float32); vértices int16 xyz + 0 y normal
int8 xyz + 0; índices uint32; aristas int16 xyz + 0.
"""
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from OCP.BRep import BRep_Tool
from OCP.BRepMesh import BRepMesh_IncrementalMesh
from OCP.STEPControl import STEPControl_Reader
from OCP.TopAbs import TopAbs_FACE, TopAbs_REVERSED
from OCP.TopExp import TopExp_Explorer
from OCP.TopLoc import TopLoc_Location
from OCP.TopoDS import TopoDS

RAIZ = Path(__file__).resolve().parent.parent
DESTINO = RAIZ / "docs" / "manual" / "modelos"

# STEP → giro para verla de pie y de frente: filas = derecha, arriba, hacia ti
PIEZAS = {
    "carcasa/altavoz_gota_jvc/altavoz_gota_jvc.step": [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
    "carcasa/caja_amplificador/caja_amplificador.step": [[1, 0, 0], [0, 0, 1], [0, -1, 0]],
    "carcasa/caja_amplificador/tapa_amplificador.step": [[1, 0, 0], [0, 0, 1], [0, -1, 0]],
    "carcasa/caja_amplificador/pata_para_pegar.step": [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
    "carcasa/caja_amplificador/logo_tuneamp32.step": [[-1, 0, 0], [0, 1, 0], [0, 0, -1]],
}
FLECHA_MM, ANGULO = 0.12, 0.22     # finura de la malla
ARISTA_GRADOS = 28                 # ángulo a partir del cual se dibuja la arista


def caras(forma):
    """Vértices y triángulos de cada cara del sólido."""
    e = TopExp_Explorer(forma, TopAbs_FACE)
    a_cara = getattr(TopoDS, "Face_s", None) or TopoDS.Face
    malla = getattr(BRep_Tool, "Triangulation_s", None) or BRep_Tool.Triangulation
    while e.More():
        cara, sitio = a_cara(e.Current()), TopLoc_Location()
        t = malla(cara, sitio)
        if t is not None:
            tr = sitio.Transformation()
            p = [t.Node(i).Transformed(tr) for i in range(1, t.NbNodes() + 1)]
            v = np.array([(q.X(), q.Y(), q.Z()) for q in p])
            i = np.array([t.Triangle(k).Get() for k in range(1, t.NbTriangles() + 1)]) - 1
            yield v, (i[:, ::-1] if cara.Orientation() == TopAbs_REVERSED else i)
        e.Next()


def preparar(ruta, giro):
    datos = subprocess.run(["git", "show", f"HEAD:{ruta}"], cwd=RAIZ, check=True, capture_output=True).stdout
    with tempfile.TemporaryDirectory() as d:
        f = Path(d) / "pieza.step"
        f.write_bytes(datos)
        lector = STEPControl_Reader()
        lector.ReadFile(str(f))
        lector.TransferRoots()
        forma = lector.OneShape()
    BRepMesh_IncrementalMesh(forma, FLECHA_MM, False, ANGULO, True)

    giro = np.array(giro, float)
    V, N, I, bordes, n = [], [], [], {}, 0
    for v, i in caras(forma):
        v = v @ giro.T
        nt = np.cross(v[i[:, 1]] - v[i[:, 0]], v[i[:, 2]] - v[i[:, 0]])
        nv = np.zeros_like(v)                       # normal suave dentro de la cara
        for k in range(3):
            np.add.at(nv, i[:, k], nt)
        nv /= np.maximum(np.linalg.norm(nv, axis=1, keepdims=True), 1e-12)
        # Lados usados una vez: el contorno de la cara
        lados = np.sort(np.concatenate([i[:, [0, 1]], i[:, [1, 2]], i[:, [2, 0]]]), axis=1)
        unicos, veces = np.unique(lados, axis=0, return_counts=True)
        for a, b in unicos[veces == 1]:
            pa, pb = tuple(np.round(v[a], 3)), tuple(np.round(v[b], 3))
            bordes.setdefault((min(pa, pb), max(pa, pb)), []).append(nv[a] + nv[b])
        V.append(v); N.append(nv); I.append(i + n); n += len(v)
    V, N, I = np.concatenate(V), np.concatenate(N), np.concatenate(I)
    limite, A = np.cos(np.radians(ARISTA_GRADOS)), []
    for (a, b), ns in bordes.items():
        if len(ns) == 2 and np.dot(*ns) / (np.linalg.norm(ns[0]) * np.linalg.norm(ns[1]) + 1e-12) < limite:
            A += [a, b]
    A = np.array(A) if A else np.zeros((0, 3))

    centro = (V.max(0) + V.min(0)) / 2
    escala = np.abs(V - centro).max()
    corto = lambda p: np.hstack([np.round((p - centro) / escala * 32767), np.zeros((len(p), 1))]).astype("<i2")
    vert = np.zeros(len(V), dtype=[("p", "<i2", 4), ("n", "i1", 4)])
    vert["p"], vert["n"][:, :3] = corto(V), np.round(N * 127)
    nombre = Path(ruta).stem
    DESTINO.mkdir(parents=True, exist_ok=True)
    (DESTINO / f"{nombre}.malla").write_bytes(
        b"TA3D" + np.array([len(V), I.size, len(A)], "<u4").tobytes() + np.array([*centro, escala], "<f4").tobytes()
        + vert.tobytes() + I.astype("<u4").tobytes() + corto(A).tobytes())
    (DESTINO / f"{nombre}.step").write_bytes(datos)
    print(f"  ✓ {nombre}: {' × '.join(f'{x:.0f}' for x in np.ptp(V, axis=0))} mm, {len(I)} triángulos, "
          f"{len(A) // 2} aristas, {(DESTINO / f'{nombre}.malla').stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    for ruta, giro in PIEZAS.items():
        preparar(ruta, giro)
