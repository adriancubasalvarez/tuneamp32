# TuneAmp32

[English](README.md) · **Español**

Amplificador Bluetooth con ESP32 que **se afina a tus altavoces**: medir con un micro barato → propuesta de corrección → cargarla en el ESP32 → volver a medir y verificar.

> **Estado: funciona en un ESP32 clásico** (ESP32-WROOM-32) con un DAC PCM5102A. El manual, el instalador web, el asistente y el panel están publicados.

> **Para cualquier altavoz.** De fábrica TuneAmp32 **no corrige nada** (solo −1 dB de ganancia y un limitador). Tampoco lleva paso alto: **empieza con el volumen bajo**, sobre todo con altavoces pequeños. Los ajustes guardados con una versión anterior mandan sobre los de fábrica: manda `fabrica` y luego `guardar`.
>
> **Ejemplo 1:** [JVC CS-J520X en altavoz de gota](docs/perfiles/jvc_cs-j520x_gota.json), diseño mío. Úsalo solo con ese altavoz.

## Instalar

**👉 https://adriancubasalvarez.github.io/tuneamp32/** — Chrome o Edge en un ordenador.

**🎬 Vídeo:** [YouTube](https://youtu.be/M3rDfXBElgg)

- **[Cómo funciona](https://adriancubasalvarez.github.io/tuneamp32/ayuda/)**: empieza por aquí si es tu primera vez.
- **[Manual](https://adriancubasalvarez.github.io/tuneamp32/manual/)**: cómo montarlo, con un esquema en cada paso.
- **[Instalar](https://adriancubasalvarez.github.io/tuneamp32/instalar/)** el firmware en el ESP32, sin nada más.
- **[Asistente](https://adriancubasalvarez.github.io/tuneamp32/asistente/)**: medir, elegir una corrección, probarla, verificarla y guardarla, paso a paso.
- **[Panel](https://adriancubasalvarez.github.io/tuneamp32/panel/)**: ajuste fino a oído.

## Dónde comprar

Lo que yo he usado, en Amazon España:

| Pieza | Enlace |
|---|---|
| ESP32 DevKit (ESP32-WROOM-32) | [2 unidades](https://link.amazon/B0iu53Pv9) |
| Adaptador con bornas para el ESP32, 30 pines | [3 unidades](https://link.amazon/B0aVPrJdO) (solo los adaptadores, sin ESP32) |
| DAC PCM5102A (GY-PCM5102) | [3 unidades](https://link.amazon/B0hKIhCR8) |
| Amplificador TPA3116D2 | [2 × 120 W](https://link.amazon/B040DFoto) |
| Fuente de 24 V | [3 A](https://link.amazon/B01PkgWul) (en el montaje hay una de 2 A) |
| Reductor a USB-C (carga rápida, 8–32 V) | [65 W](https://link.amazon/B08x0eQ69) |
| Altavoces JVC CS-J520X (ejemplo 1) | [13 cm](https://link.amazon/B0ermaQqD) |
| Conectores RCA (opcional) | [hembras de panel](https://link.amazon/B05jhXfXC) · [machos sin soldar](https://link.amazon/B02mn358C) |

El resto de piezas, en el [manual](https://adriancubasalvarez.github.io/tuneamp32/manual/#piezas-es).

<sub>Enlaces de afiliado: en calidad de Afiliado de Amazon, obtengo ingresos por las compras adscritas que cumplen los requisitos aplicables, sin coste extra para ti.</sub>

## Estructura

| Carpeta | Contenido |
|---|---|
| [`firmware/tuneamp32`](firmware/tuneamp32) | Receptor Bluetooth + DSP (Digital Signal Processor): PlatformIO y Arduino IDE |
| [`medidas`](medidas) | Scripts de medida y corrección, resultados de las JVC |
| [`hardware`](hardware) | Conexionado |
| [`carcasa/caja_amplificador`](carcasa/caja_amplificador) | Caja del amplificador, archivos 3D |
| [`carcasa/altavoz_gota_jvc`](carcasa/altavoz_gota_jvc) | Altavoz de gota JVC, archivos 3D |
| [`docs`](docs) | Web (GitHub Pages): manual, instalador, asistente, panel y perfiles de altavoces |

## Compilar

- **PlatformIO:** `pio run -t upload` dentro de `firmware/tuneamp32`.
- **Arduino IDE:** abre `firmware/tuneamp32/tuneamp32.ino`; placa «ESP32 Dev Module», partición «Huge APP». Instala desde .ZIP [arduino-audio-tools v1.3.0](https://github.com/pschatzmann/arduino-audio-tools/releases/tag/v1.3.0) y [ESP32-A2DP v1.8.12](https://github.com/pschatzmann/ESP32-A2DP/releases/tag/v1.8.12).

Empareja con **TuneAmp32** por Bluetooth. Puerto serie a 115200 baudios: escribe `ayuda` para ver los comandos.

## Apoya el proyecto

TuneAmp32 es gratis y de código abierto. Si te resulta útil, puedes [☕ invitarme a un café](https://buymeacoffee.com/adriancubas): me ayuda a seguir dedicándole tiempo a funciones y diseños nuevos.

## Licencias

- **Código** (firmware, scripts y web): **GPL-3.0**, ver [`LICENSE`](LICENSE).
- **Contenido** (manual, diseños 3D, esquemas, fotos y medidas): **CC BY-NC-SA 4.0**, ver [`LICENSE-CONTENIDO.md`](LICENSE-CONTENIDO.md).

## Créditos

Un proyecto de [@Adriancubas1980](https://www.youtube.com/@Adriancubas1980). Nace de [Radio Mundial](https://github.com/adriancubasalvarez/radio-mundial).

- [arduino-audio-tools](https://github.com/pschatzmann/arduino-audio-tools) y [ESP32-A2DP](https://github.com/pschatzmann/ESP32-A2DP), de Phil Schatzmann.
- Filtros: «Audio EQ Cookbook», de Robert Bristow-Johnson. Medida: barridos exponenciales, método de Angelo Farina.
- Web: [ESP Web Tools](https://esphome.github.io/esp-web-tools/), [Pyodide](https://pyodide.org/) y [NumPy](https://numpy.org/).
- Tipografía: [Space Grotesk](https://github.com/floriankarsten/space-grotesk) (SIL Open Font License 1.1).
