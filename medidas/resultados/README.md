# Resultados / Results

Medidas reales de los JVC CS-J520X en su gota, con el micrófono a 1 cm del cono y el protector de pelo puesto. **F3** es la frecuencia donde el grave ha caído 3 dB: cuanto más baja, más grave. El micrófono no está calibrado: sirven para comparar, no como valores absolutos.

*Real measurements of the JVC CS-J520X in their teardrop, 1 cm from the cone with the furry windscreen on. **F3** is where the bass has dropped 3 dB: lower means deeper bass. The microphone is not calibrated, so use them to compare, not as absolute values.*

| Carpeta | Qué es / What it is | F3 |
|---|---|---|
| **`jvc_usb_D`** | **Antes**: derecha sin corregir, joroba de +7 dB / **Before**: right, uncorrected | 116 Hz |
| **`jvc_usb_D_w2a`** | **Después**: con la corrección que propone TuneAmp32 / **After**: with the proposed correction | 90 Hz |
| `jvc_usb_D_eq` | Esa propuesta: valores y curva prevista. Es el perfil JVC publicado / That proposal, used by the published JVC profile | |
| `w2a_verificacion` | Gráfico de la comprobación / Verification chart | |
| `jvc_cerca_I` | Izquierda, agujero del cable cerrado / Left, cable hole sealed | 120 Hz |
| `jvc_cerca_I_agujero_abierto` | Izquierda, agujero abierto / Left, cable hole open | 124 Hz |
| `efecto_agujero` | Las dos anteriores juntas / Both compared | |
| `jvc_cerca_I_eq` | Primera corrección, hasta el 15-dic-2026 en el perfil publicado / First correction, in the published profile until 15 Dec 2026 | |
| `jvc_usb_D_dsp`, `usb_con_y_sin_dsp` | Comprobación de esa primera corrección / Check of that first correction | 112 Hz |
| `usb_frente_bluetooth` | Medir por USB da lo mismo que por Bluetooth / USB and Bluetooth agree | |

Cada medida trae `informe.pdf` (en español), gráficos PNG y datos CSV. Las pruebas viejas están en [`antiguo/`](../../antiguo).
