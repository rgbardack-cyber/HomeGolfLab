# Inventario de rangos del análisis de swing (bloque 11, paso 1)

24 nov 2026. Fuente: `src/lib/swing.ts` en `release/v1` (`coach` para la vista de frente, `coachDtl` para la vista desde atrás, `tempoRule`, `armRules`, las constantes `TEMPO`, `SPINE_SIDE` y `HIP`). Se leyó el código completo; no se corrió nada.

**Regla del bloque (R19):** los números de los papers NO se copian a la app. Las fichas dicen qué medir y en qué dirección cambia; los límites salen de los clips. Aquí solo se citan fichas marcadas VERIFICADO.

## Cómo se lee la tabla
- **Bien / Mejorar / Corregir:** el `severity` que da la app (`good`, `improve`, `fix`). Un límite escrito como «≥ 75» es el mínimo de «bien».
- **Peso:** puntos que resta a la nota. La nota es `96 − suma de pesos`, limitada entre 35 y 98. Los puntos están escritos como «mejorar / corregir».
- **Origen:**
  - **A mano:** el número se escribió sin datos propios.
  - **Profesional (nov):** se ajustó con los 2 a 4 swings de una profesional de un video de Wikimedia Commons, y unas 50 fotos (`CLAUDE.md` de la app).
  - **90 clips (18 nov):** se afinó mirando los 90 clips de un golfista zurdo.
  - **Sin contrastar:** el propio código dice que es de referencia y que no se contrastó con swings reales (`HIP`: `dtlTop`, `sway`, `slide`).
- **Evidencia de las fichas:** solo las VERIFICADAS (A1 Tinmark 2010; A2 Bourgain 2022, PMC9227529; A3 arXiv 2611.11515 y Yamamoto 2023, DOI 10.3389/fspor.2023.1272038). El resto de la ficha A3 (errores de rodilla y columna, 87 % de inclinación lateral) está **sin verificar y no se usa**.

## Vista de frente (`coach`)

| Id de medida | Qué mide | Bien | Mejorar | Corregir | Peso (mejorar / corregir) | Origen | Ficha verificada |
|---|---|---|---|---|---|---|---|
| `tempoRatio` | subida ÷ bajada | 2,3 a 3,7 | de 1,3 a 2,3 (apresurado) y de 3,7 a 5,0 (lento) | menos de 1,3 o más de 5,0 | 7 / 14 (apresurado), 6 / 12 (lento) | Profesional (nov): la banda se ensanchó porque el mismo swing salió entre 1,2 y 2,8:1 según dónde se marcaba el inicio; error de ±1 cuadro a 30 fps | Ninguna: A1 habla del orden de la secuencia, no del tempo |
| `shoulderTurnDeg` | giro de hombros en el tope | 75 o más | de 55 a 75 | menos de 55 | 7 / 14 | A mano. Varía bastante entre swings iguales (depende de la profundidad que adivina el modelo) | A2/A3: la rotación axial se ve mal en 2D; candidato a «orientativo» |
| `hipTurnDeg` | giro de caderas en el tope | 60 o menos (si el X-factor ≥ 30 da un «bien» extra) | más de 60 (sin límite de «corregir») | no existe | 6 | A mano | A2: «no reprobar por un X-factor bajo»; «no mostrar grados de X-factor como número absoluto». **El código hoy los muestra en el detalle** (`xFactorDeg`) |
| `xFactorDeg` | hombros − caderas | 30 o más (solo da un «bien») | no existe | no existe | 0 | A mano | A2 (ídem); el stretch (~2°) queda por debajo de la precisión de un video 2D |
| `spineChangeDeg` | inclinación lateral al impacto | hasta 15 | de 15 a 22 | más de 22 | 4 / 8 | A mano (`SPINE_SIDE`). «Solo se marca lo grande» | Yamamoto 2023: la estabilidad del ángulo de inclinación frontal caracteriza la pericia (dirección, sin número) |
| `headSwayPct` | movimiento lateral de la cabeza (% ancho de hombros) | hasta 25 | de 25 a 45 | más de 45 | 6 / 12 | A mano; la cabeza se mide con el centro de las orejas y contra la mediana del inicio, sin el desplazamiento rígido del cuerpo (ajuste del 17 nov) | Ninguna |
| `hipSwayPct` | caderas en el tope, lejos del objetivo (% ancho de hombros) | hasta 15 | de 15 a 30 | más de 30 | 4 / 8 | **Sin contrastar** (`HIP.sway`) | Ninguna |
| `hipShiftPct` | caderas al impacto, hacia el objetivo (% ancho de hombros) | de 8 a 55 | menos de 8 (hasta −5) y más de 55 | menos de −5 | 6 (poco) / 12 (hacia atrás), 4 (más de 55) | A mano; el límite de 55 (`HIP.slide`) **sin contrastar** | Ninguna |
| `leadArmDeg` | codo del brazo guía en el tope | 140 o más | menos de 140; además `leadArmAddressDeg` menor de 150 | no existe | 5 y 4 | A mano | Ninguna |
| `handsAddressPct` (frente) | manos respecto al centro del cuerpo al inicio (% ancho de hombros) | de −20 a 85 | menos de −20 y más de 85 | no existe | 4 y 3 | A mano; «las manos se leen solo al inicio y en el tope» | Ninguna |
| `handsTopPct` | altura de las manos sobre la línea de hombros en el tope | 0 o más | menos de 0 | no existe | 4 | A mano | Ninguna |

## Vista desde atrás (`coachDtl`)

El tempo no se juzga desde atrás (la subida sale corta: 1,4 a 1,8:1 contra 2,6 a 2,8:1 de frente en la misma jugadora).

| Id de medida | Qué mide | Bien | Mejorar | Corregir | Peso (mejorar / corregir) | Origen | Ficha verificada |
|---|---|---|---|---|---|---|---|
| `spineAddressDeg` | inclinación hacia la bola al inicio | 25 a 45 | de 15 a 25 y de 45 a 55 | menos de 15 o más de 55 | 6 / 10 | A mano; el 17 nov se midieron 31,7° en un clip real | Ninguna usable |
| `kneeFlexDeg` | flexión de rodillas al inicio | 10 a 38 | menos de 10 o más de 38 | no existe | 5 | A mano; null si no se ven los tobillos | Ninguna usable |
| `spineTopChangeDeg` | cambio de inclinación en el tope | hasta 8 (en valor absoluto) | de 8 a 14 | más de 14 | 5 / 10 | A mano | Ninguna |
| `spineImpactChangeDeg` | cambio de inclinación en el impacto (− = te levantas) | hasta 7 (absoluto) | de 7 a 14 | más de 14 (levantarse resta 7 / 14, agacharse 6 / 12) | 7 / 14 y 6 / 12 | A mano («ya existían»); depende de acertar el cuadro del impacto a 20 cuadros por segundo | Yamamoto 2023 (dirección) |
| `hipTopPct` | caderas en el tope hacia la bola (% del torso) | hasta 8 | de 8 a 16 | más de 16 | 4 / 8 | **Sin contrastar** (`HIP.dtlTop`) | Ninguna |
| `hipAdvancePct` | caderas hacia la bola en el impacto (% del torso) | hasta 6 | de 6 a 14 | más de 14 | 7 / 14 | A mano (`HIP.dtlImpact`) | Ninguna |
| `headVerticalPct` | mayor movimiento vertical de la cabeza (% del torso) | hasta 18 | de 18 a 30 | más de 30 | 5 / 10 | A mano | Ninguna |
| `headForwardPct` | mayor movimiento de la cabeza hacia la bola | hasta 22 | de 22 a 35 | más de 35 | 5 / 10 | A mano | Ninguna |
| `handsAddressPct` (atrás) | manos por delante de los hombros al inicio (% del torso) | de −5 a 30 | de 30 a 45 y menos de −5 | más de 45 | 5 / 8 y 4 | A mano | Ninguna |
| `handsDepthTopPct` | manos detrás de los hombros en el tope | de −20 a 65 | más de 65 y menos de −20 | no existe | 4 | A mano; null si no se ven | Ninguna |
| `handsTopPct` | altura de las manos en el tope | 0 o más | menos de 0 | no existe | 4 | A mano | Ninguna |

## Medidas que se calculan pero no se juzgan
`trailElbowTopDeg` (codo trasero: dio 139 a 154° donde lo real ronda 90°, no se muestra), `wristChangeDeg` y los ángulos de muñeca (experimentales, no entran en la nota), el ángulo de la varilla (`club.ts`, experimental).

## Otros umbrales que no son medidas del jugador (no se calibran aquí)
- **Validez del swing:** bajada entre 0,15 y 0,6 s (`MIN_DOWNSWING_SEC`, `MAX_DOWNSWING_SEC`; la mayor bajada válida medida en 90 clips fue 0,43 s) y rechazo si el seguimiento salta en más del 30 % de los cuadros. Se afinaron con los 90 clips.
- **Elección de vista:** `detectView` por el ancho aparente del cuerpo; acertó 85 de 87 en la prueba del 18 nov.
- **Encuadre:** `framingCheck` (pies, aire sobre la cabeza, tamaño y centro).

## Lo que este inventario ya permite decir
1. **Ningún límite de la tabla se contrastó con golfistas distintos.** Los únicos ajustes con datos son el tempo (profesional), la forma de medir la cabeza y la mano dominante (17 nov) y los límites de validez (90 clips de un golfista zurdo). **Todos los demás son «a mano» o «sin contrastar».**
2. **Tres límites declaran en el código no estar contrastados con swings reales:** `HIP.dtlTop` (`hipTopPct`), `HIP.sway` (`hipSwayPct`) y `HIP.slide` (el 55 de `hipShiftPct`).
3. **Dos medidas chocan con las fichas:** el X-factor se muestra con número y la ficha A2 pide no hacerlo; el giro de hombros depende de una profundidad que el modelo adivina en 2D (ficha A3, viabilidad baja).
4. **La nota** suma hasta 14 puntos por medida y llega a restar 60 o más. Si una medida mala (por ejemplo `shoulderTurnDeg`) castiga a un buen jugador, la nota entera se mueve. El bloque 11, paso 8, define qué se hace con las no calibradas.
5. Hay medidas que solo emiten un mensaje cuando fallan (`sway`, `hipsTop`, `top`, `depth`, `height`, `arm`): en la calibración, «no hay mensaje» cuenta como «bien».
