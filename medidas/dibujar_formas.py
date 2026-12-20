"""Gráficas de simular_formas.py (ejecutarlo antes) para la página docs/formas, en español e inglés."""
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import simular_formas as S          # fija los hilos antes de cargar numpy
import numpy as np

WEB = Path(__file__).resolve().parent.parent / "docs" / "formas"
FONDO, TINTA, SUAVE, MALLA = "#16161a", "#f2eee6", "#b9b3a8", "#33333b"
COL = {"gota": "#f2a541", "caja": "#a9b4c2", "ovalada": "#5aa2f0"}
VER = {"gota": 2080, "caja": 1145, "ovalada": 2726}
T = {
    "es": dict(gota="Mi gota", caja="Caja normal", ovalada="Ovalada y descentrada", frec="Frecuencia (Hz)",
               pres="Presión detrás del cono (dB)", t1="La gota retrasa las resonancias, pero las junta en un pico más fuerte",
               s1="Simulación. Mismo volumen (3,36 litros), sin espuma y sin imán. 0 dB = sin resonancias.",
               t2="Dónde se acumula el sonido", s2="Rojo y azul: más presión, en sentidos opuestos. Claro: casi nada. Barra blanca: el altavoz.",
               fondo="Fondo (mm)", corte="Corte horizontal (mm)", rel="Presión relativa"),
    "en": dict(gota="My teardrop", caja="Plain box", ovalada="Oval, driver off center", frec="Frequency (Hz)",
               pres="Pressure behind the cone (dB)", t1="The teardrop delays the resonances, but piles them into a stronger peak",
               s1="Simulation. Same volume (3.36 liters), no foam, no magnet. 0 dB = no resonances.",
               t2="Where the sound builds up", s2="Red and blue: more pressure, in opposite directions. Pale: almost none. White bar: the driver.",
               fondo="Depth (mm)", corte="Horizontal slice (mm)", rel="Relative pressure"),
}


def corte(k):
    """Corte horizontal de la resonancia VER[k]."""
    f, phi, m = S.modos(S.CASOS[k][1], 0.003, n=40)
    g = S.en_cono(phi, m, S.CASOS[k][2])
    n = int(np.argmin(abs(f - VER[k])))
    i = m["idx"][:, len(m["y"]) // 2, :]
    return k, f[n], np.where(i >= 0, phi[np.maximum(i, 0), n] * np.sign(g[n]), np.nan), m["x"], m["z"]


def main():
    import matplotlib; matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    plt.rcParams.update({"font.family": ["Segoe UI", "DejaVu Sans"], "font.size": 13, "axes.spines.top": False, "axes.spines.right": False,
                         "figure.facecolor": FONDO, "axes.facecolor": FONDO, "savefig.facecolor": FONDO, "text.color": TINTA,
                         "axes.labelcolor": SUAVE, "xtick.color": SUAVE, "ytick.color": SUAVE, "axes.edgecolor": MALLA})
    with ProcessPoolExecutor(3) as ex:
        cortes = list(ex.map(corte, ("caja", "gota", "ovalada")))
    fr = np.geomspace(300, 3000, 5000)
    for idi, t in T.items():
        fig, ax = plt.subplots(figsize=(10, 6))
        for k in ("caja", "ovalada", "gota"):
            d = np.load(S.SALIDA / f"{k}.npz")
            o = k == "ovalada"
            ax.plot(fr, 20 * np.log10(abs(S.respuesta(d["f"], d["g2"], fr, 30))), color=COL[k], lw=1.8 if o else 2.6, ls="--" if o else "-", label=t[k])
        ax.set_xscale("log"); ax.set_xticks([300, 500, 1000, 2000, 3000], ["300", "500", "1000", "2000", "3000"]); ax.minorticks_off()
        ax.set_xlim(300, 3000); ax.set_ylim(-45, 52); ax.grid(color=MALLA, lw=.8); ax.axhline(0, color=SUAVE, lw=1)
        ax.set_xlabel(t["frec"]); ax.set_ylabel(t["pres"])
        fig.text(.02, .945, t["t1"], fontsize=16, weight="bold"); fig.text(.02, .895, t["s1"], color=SUAVE)
        ax.legend(frameon=False, loc="lower right"); fig.subplots_adjust(left=.085, right=.97, top=.86, bottom=.11)
        fig.savefig(WEB / f"comparacion-{idi}.webp", dpi=140, pil_kwargs={"quality": 88}); plt.close(fig)

        fig, axs = plt.subplots(1, 3, figsize=(12, 5.6), sharey=True)
        for a, (k, f, p, x, z) in zip(axs, cortes):
            im = a.pcolormesh(z * 1000, x * 1000, p, cmap="RdBu_r", vmin=-4, vmax=4, shading="nearest", rasterized=True)
            cx = S.CASOS[k][2][0] * 1000
            a.plot([-7, -7], [cx - 50, cx + 50], color="#fff", lw=5, solid_capstyle="butt")
            a.set_title(f"{t[k]}\n{VER[k]} Hz", weight="bold", color=COL[k], fontsize=14); a.set_aspect("equal")
            a.set_xlim(-14, 175); a.set_ylim(-140, 140); a.set_xlabel(t["fondo"])
        axs[0].set_ylabel(t["corte"])
        fig.text(.02, .935, t["t2"], fontsize=16, weight="bold"); fig.text(.02, .88, t["s2"], color=SUAVE)
        fig.subplots_adjust(left=.075, right=.9, top=.75, bottom=.11)
        fig.colorbar(im, cax=fig.add_axes([.92, .16, .013, .54])).set_label(t["rel"])
        fig.savefig(WEB / f"mapas-{idi}.webp", dpi=140, pil_kwargs={"quality": 88}); plt.close(fig)
    from PIL import Image
    for p in sorted(WEB.glob("*.webp")): print(p.name, Image.open(p).size, p.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
