"""Coloca en el manual las fotos y los vídeos que vas haciendo.

  1. Haz la foto o el vídeo que pide la lista (MEDIOS/LISTA.md).
  2. Guárdalo en «MEDIOS/1 ORIGINALES» con su código al principio del nombre:
     F03.jpg, «F03 puentes.jpg», V02.mp4...
  3. Ejecuta:  python herramientas/medios.py

El script reduce la foto, le quita los datos ocultos (ubicación GPS, modelo de
móvil, fecha), la copia a docs/manual/img/ y la da por hecha en el manual.
Los originales no se tocan ni se suben a GitHub.

Si hay varias versiones de un código, gana la más reciente. Los vídeos largos
van mejor en YouTube:  python herramientas/medios.py --youtube V03 CODIGO
(el código es lo que va detrás de youtu.be/).

Opciones:
  --lista             solo actualiza y enseña la lista, sin procesar nada
  --quitar F03        vuelve a dejar ese hueco pendiente

Necesita Pillow (python -m pip install pillow) y, para los vídeos, ffmpeg.
"""
import argparse
import hashlib
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FICHAS = RAIZ / "docs" / "manual" / "medios.json"
DESTINO = RAIZ / "docs" / "manual" / "img"
MEDIOS = RAIZ / "MEDIOS"
ORIGINALES = MEDIOS / "1 ORIGINALES"
CARPETAS = (ORIGINALES, MEDIOS / "2 EDICION VIDEO", MEDIOS / "3 PUBLICACIONES")

FOTOS, VIDEOS = {".jpg", ".jpeg", ".png", ".webp"}, {".mp4", ".mov", ".m4v"}
LADO_MAX = 1600            # píxeles del lado largo de la foto publicada
LADO_PIEZA = 900           # las de la lista de piezas (P01, P02...) se ven en pequeño
VIDEO_LIGERO_MB = 9        # por encima de esto se comprime más
VIDEO_MAX_MB = 20          # más grande que esto, mejor en YouTube


def leer():
    return json.loads(FICHAS.read_text(encoding="utf-8"))


def guardar(fichas):
    lineas = [f'  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in fichas.items()]
    FICHAS.write_text("{\n" + ",\n".join(lineas) + "\n}\n", encoding="utf-8", newline="\n")


def original(codigo, tipo):
    """El archivo más reciente cuyo nombre empieza por el código."""
    patron = re.compile(rf"{codigo}(?![0-9])", re.IGNORECASE)
    validos = FOTOS if tipo == "foto" else VIDEOS
    hay = [f for f in ORIGINALES.rglob("*") if f.is_file() and patron.match(f.stem)]
    raros = [f.name for f in hay if f.suffix.lower() not in validos]
    if raros:
        print(f"  ! {codigo}: no puedo usar {', '.join(raros)} (valen {', '.join(sorted(validos))})")
    hay = [f for f in hay if f.suffix.lower() in validos]
    return max(hay, key=lambda f: f.stat().st_mtime) if hay else None


def foto(origen, codigo):
    from PIL import Image, ImageOps
    with Image.open(origen) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")     # derecha, aunque el móvil la guarde girada
        lado = LADO_PIEZA if codigo.startswith("P") else LADO_MAX
        im.thumbnail((lado, lado), Image.LANCZOS)
        limpia = Image.new("RGB", im.size)                  # imagen nueva: sin ningún dato oculto
        limpia.paste(im)
    destino = DESTINO / f"{codigo}.jpg"
    limpia.save(destino, quality=84, optimize=True, progressive=True)
    return destino, limpia.size


def video(origen, codigo):
    if not shutil.which("ffmpeg"):
        print("  ! Falta ffmpeg para preparar vídeos.")
        return None, None
    destino = DESTINO / f"{codigo}.mp4"
    for crf in ("26", "31"):                        # si pesa, otra pasada más ligera
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(origen), "-map_metadata", "-1", "-map_chapters", "-1",
                        "-map", "0:v:0", "-map", "0:a:0?", "-vf", "scale='min(1280,iw)':-2", "-c:v", "libx264", "-crf", crf,
                        "-preset", "slow", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k",
                        "-movflags", "+faststart", str(destino)], check=True)
        mb = destino.stat().st_size / 1e6
        if mb <= VIDEO_LIGERO_MB:
            break
    if mb > VIDEO_MAX_MB:
        destino.unlink()
        print(f"  ! {codigo}: queda en {mb:.0f} MB, demasiado para la web. Córtalo o súbelo a YouTube y usa --youtube.")
        return None, None
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                        "-of", "csv=p=0", str(destino)], check=True, capture_output=True, text=True).stdout
    return destino, tuple(int(x) for x in r.strip().split(",")[:2])


def escribir_lista(fichas):
    hechos = sum(m["listo"] for m in fichas.values())
    lin = ["# Fotos y vídeos de TuneAmp32", "",
           f"**{hechos} de {len(fichas)} hechos.** Esta lista se escribe sola: no la edites.", "",
           "Guarda cada uno en `1 ORIGINALES` con su código al principio del nombre y ejecuta:", "",
           "```powershell", "python D:\\TUNEAMP32\\herramientas\\medios.py", "```", "",
           "Fotos en horizontal, con buena luz y sin nada personal a la vista (pantallas, papeles, gente).", ""]
    for letra, titulo in (("P", "Fotos de las piezas (cuadradas, fondo claro y liso)"), ("F", "Fotos"), ("V", "Vídeos")):
        lin += [f"## {titulo}", ""]
        for k, m in fichas.items():
            if k.startswith(letra):
                lin.append(f"- [{'x' if m['listo'] else ' '}] **{k}** · {m['capitulo']}. {m['toma']}")
        lin.append("")
    (MEDIOS / "LISTA.md").write_text("\n".join(lin), encoding="utf-8")


def main():
    for s in (sys.stdout, sys.stderr):
        s.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--lista", action="store_true")
    ap.add_argument("--youtube", nargs=2, metavar=("CODIGO", "VIDEO"))
    ap.add_argument("--quitar", metavar="CODIGO")
    a = ap.parse_args()
    for c in (*CARPETAS, DESTINO):
        c.mkdir(parents=True, exist_ok=True)
    fichas = leer()

    def ficha(codigo):
        codigo = codigo.upper()
        if codigo not in fichas:
            sys.exit(f"No existe {codigo}. Hay: {', '.join(fichas)}")
        return codigo, fichas[codigo]

    def limpiar(m):
        for k in ("archivo", "ancho", "alto", "version", "origen", "youtube"):
            m.pop(k, None)

    if a.quitar:
        codigo, m = ficha(a.quitar)
        if m.get("archivo"):
            (DESTINO / m["archivo"]).unlink(missing_ok=True)
        limpiar(m)
        m["listo"] = False
        print(f"{codigo} vuelve a estar pendiente.")
        if original(codigo, m["tipo"]):
            print("  Saca también el original de «1 ORIGINALES»: si no, la próxima vez volverá a entrar.")
    elif a.youtube:
        codigo, m = ficha(a.youtube[0])
        if not re.fullmatch(r"[\w-]{11}", a.youtube[1]):
            sys.exit("El código de YouTube tiene 11 letras o números: lo que va detrás de youtu.be/")
        if m["tipo"] != "video":
            sys.exit(f"{codigo} es una foto.")
        if m.get("archivo"):
            (DESTINO / m["archivo"]).unlink(missing_ok=True)
        limpiar(m)
        m.update(listo=True, youtube=a.youtube[1])
        print(f"{codigo} enlazado a YouTube.")
    elif not a.lista:
        for codigo, m in fichas.items():
            if m.get("youtube"):
                continue
            o = original(codigo, m["tipo"])
            if not o:
                continue
            # Huella del original: medios.json es público y no debe llevar su nombre
            marca = hashlib.sha1(f"{o.name}|{o.stat().st_size}|{int(o.stat().st_mtime)}".encode()).hexdigest()[:12]
            if m["listo"] and m.get("origen") == marca and (DESTINO / m.get("archivo", "-")).exists():
                continue                                       # ya está y no ha cambiado
            destino, tam = (foto if m["tipo"] == "foto" else video)(o, codigo)
            if destino:
                m.update(listo=True, archivo=destino.name, ancho=tam[0], alto=tam[1],
                         version=m.get("version", 0) + 1, origen=marca)
                print(f"  ✓ {codigo}: {o.name} → {tam[0]}×{tam[1]}, {destino.stat().st_size / 1024:.0f} KB")

    guardar(fichas)
    escribir_lista(fichas)
    faltan = [k for k, m in fichas.items() if not m["listo"]]
    print(f"\n{len(fichas) - len(faltan)} de {len(fichas)} hechos." + (f" Faltan: {', '.join(faltan)}" if faltan else " ¡Completo!"))
    print(f"Lista con lo que tiene que verse en cada uno: {MEDIOS / 'LISTA.md'}")


if __name__ == "__main__":
    main()
