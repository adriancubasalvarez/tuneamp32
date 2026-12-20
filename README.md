# TuneAmp32

**English** · [Español](README.es.md)

An ESP32 Bluetooth amplifier that **tunes itself to your speakers**: measure with an inexpensive microphone → get a proposed correction → load it into the ESP32 → measure again to verify.

> **Status: works on a classic ESP32** (ESP32-WROOM-32) with a PCM5102A DAC. The manual, web installer, assistant and panel are published.

> **For any speaker.** From the factory TuneAmp32 applies **no correction** (only −1 dB of gain and a limiter). There is no high-pass either, so **start with the volume low**, especially with small speakers. Saved settings from an older version take priority: send `fabrica` and then `guardar`.
>
> **Example 1:** [JVC CS-J520X in a teardrop pod](docs/perfiles/jvc_cs-j520x_gota.json), my own design. Use it only with that speaker.

## Install

**👉 https://adriancubasalvarez.github.io/tuneamp32/** — Chrome or Edge on a computer.

**🎬 Video:** [YouTube](https://youtu.be/1ByXMrKpVJ8)

- **[How it works](https://adriancubasalvarez.github.io/tuneamp32/ayuda/)**: start here if you are new.
- **[Manual](https://adriancubasalvarez.github.io/tuneamp32/manual/)**: how to build it, with a diagram in each step.
- **[Install](https://adriancubasalvarez.github.io/tuneamp32/instalar/)** the firmware on the ESP32, nothing else needed.
- **[Assistant](https://adriancubasalvarez.github.io/tuneamp32/asistente/)**: measure, choose a correction, try it, verify it and save it, step by step.
- **[Panel](https://adriancubasalvarez.github.io/tuneamp32/panel/)**: fine-tune by ear.

## Where to buy

What I used, on Amazon Spain:

| Part | Link |
|---|---|
| ESP32 DevKit (ESP32-WROOM-32) | [2-pack](https://link.amazon/B0iu53Pv9) |
| Screw-terminal adapter for the ESP32, 30 pins | [3-pack](https://link.amazon/B0aVPrJdO) (adapters only, no ESP32) |
| PCM5102A DAC (GY-PCM5102) | [3-pack](https://link.amazon/B0hKIhCR8) |
| TPA3116D2 amplifier | [2 × 120 W](https://link.amazon/B040DFoto) |
| 24 V power supply | [3 A](https://link.amazon/B01PkgWul) (the build itself uses a 2 A one) |
| USB-C step-down (fast charging, 8–32 V) | [65 W](https://link.amazon/B08x0eQ69) |
| JVC CS-J520X speakers (example 1) | [13 cm](https://link.amazon/B0ermaQqD) |
| RCA connectors (optional) | [panel sockets](https://link.amazon/B05jhXfXC) · [solderless plugs](https://link.amazon/B02mn358C) |

Every other part is in the [manual](https://adriancubasalvarez.github.io/tuneamp32/manual/#piezas-en).

<sub>Affiliate links: as an Amazon Associate I earn from qualifying purchases, at no extra cost to you.</sub>

## Layout

| Folder | Contents |
|---|---|
| [`firmware/tuneamp32`](firmware/tuneamp32) | Bluetooth receiver + DSP (Digital Signal Processor): PlatformIO and Arduino IDE |
| [`medidas`](medidas) | Measuring and correction scripts, JVC results |
| [`hardware`](hardware) | Wiring |
| [`carcasa/caja_amplificador`](carcasa/caja_amplificador) | Amplifier case, 3D files |
| [`carcasa/altavoz_gota_jvc`](carcasa/altavoz_gota_jvc) | JVC teardrop speaker, 3D files |
| [`docs`](docs) | Website (GitHub Pages): manual, installer, assistant, panel and speaker profiles |

## Build

- **PlatformIO:** `pio run -t upload` inside `firmware/tuneamp32`.
- **Arduino IDE:** open `firmware/tuneamp32/tuneamp32.ino`; board "ESP32 Dev Module", partition "Huge APP". Install [arduino-audio-tools v1.3.0](https://github.com/pschatzmann/arduino-audio-tools/releases/tag/v1.3.0) and [ESP32-A2DP v1.8.12](https://github.com/pschatzmann/ESP32-A2DP/releases/tag/v1.8.12) from .ZIP.

Pair with **TuneAmp32** over Bluetooth. Serial at 115200 baud: type `ayuda` for the commands.

## Support the project

TuneAmp32 is free and open source. If you find it useful, you can [☕ buy me a coffee](https://buymeacoffee.com/adriancubas): it helps me keep putting time into new features and designs.

## Licenses

- **Code** (firmware, scripts and web): **GPL-3.0**, see [`LICENSE`](LICENSE).
- **Content** (manual, 3D designs, diagrams, photos and measurements): **CC BY-NC-SA 4.0**, see [`LICENSE-CONTENIDO.md`](LICENSE-CONTENIDO.md).

## Credits

A project by [@Adriancubas1980](https://www.youtube.com/@Adriancubas1980). Born from [Radio Mundial](https://github.com/adriancubasalvarez/radio-mundial).

- [arduino-audio-tools](https://github.com/pschatzmann/arduino-audio-tools) and [ESP32-A2DP](https://github.com/pschatzmann/ESP32-A2DP), by Phil Schatzmann.
- Filters: "Audio EQ Cookbook", by Robert Bristow-Johnson. Measurement: exponential sweeps, Angelo Farina's method.
- Web: [ESP Web Tools](https://esphome.github.io/esp-web-tools/), [Pyodide](https://pyodide.org/) and [NumPy](https://numpy.org/).
- Typeface: [Space Grotesk](https://github.com/floriankarsten/space-grotesk) (SIL Open Font License 1.1).
