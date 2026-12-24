# Calibración de los rangos del swing (bloque 11)

Lee lo que dijo la app sobre cada clip y lo que dijo una persona, y propone límites. **No toca `swing.ts`**: una persona aprueba los límites y los escribe en el código con sus pruebas. El protocolo completo, el consentimiento de los golfistas y la guía para quien etiqueta están en `docs/calibracion/protocolo-calibracion.md`; las medidas y sus límites actuales, en `docs/calibracion/inventario-rangos.md`.

**Estado (24 nov 2026): probado solo con datos sintéticos** (`calibrar.test.mjs`, 25 pruebas, con una mutación que las hace fallar). No hay ni un clip de varios golfistas ni una etiqueta humana: **ninguna medida está calibrada.**

## Pasos
1. Grabar, nombrar (`swing-G03-atras-01.mp4`) y llenar **`clips.csv`**:
   ```
   archivo,golfista,mano,nivel,vista,serie,grupo
   swing-G01-atras-01.mp4,G01,zurdo,pro,atras,normal,calibracion
   ```
   `nivel`: `pro`, `bajo`, `medio` o `alto`. `serie`: `normal`, `repet-<id>` o `camara-<id>`. `grupo`: `calibracion` o `evaluacion` (la separación 70/30 por golfista se hace antes de ver nada).
2. Correr la app sobre los clips (con `npm run dev -- --port 5199 --strictPort` en otra terminal):
   ```powershell
   node scripts/validacion/exportar-salida-app.mjs --clips <carpeta> --out salida-app.json
   ```
   El exportador entrega, por swing, las medidas, lo que dijo la app (clave y gravedad) y la nota.
3. Llenar **`etiquetas.csv`** (una fila por swing y medida; `etiqueta` = `bien`, `mejorar` o `corregir`; una persona o dos):
   ```
   archivo,medida,etiqueta,etiquetador,nota
   swing-G01-atras-01.mp4,hipAdvancePct,mejorar,E1,
   ```
   El `id` de la medida es el de `inventario-rangos.md`; la vista sale de `clips.csv`.
4. Calibrar con el 70 %:
   ```powershell
   node scripts/calibracion/calibrar.mjs --salida salida-app.json --clips clips.csv --etiquetas etiquetas.csv --out calibracion.md --json calibracion.json
   ```
   Da, por medida: ruido (2 × desviación estándar de las series `repet-` y `camara-`), coincidencia de la app con las etiquetas (k/n, Wilson 95 %, matriz), propuesta de límites (solo con 12 o más swings etiquetados), dirección contra el nivel y diestros contra zurdos.
5. Con los límites aprobados escritos en un `limites.json` (`{ "frente:tempoRatio": [ {dir, bien, corregir}, ... ] }`), evaluar el 30 % **una sola vez**:
   ```powershell
   node scripts/calibracion/calibrar.mjs --salida salida-app.json --clips clips.csv --etiquetas etiquetas.csv --evaluar limites.json --una-sola-vez --out evaluacion.md
   ```
   Deja un archivo `limites.json.evaluacion-hecha` y se niega a repetir. `--grupo evaluacion` no está permitido al calibrar.

## Criterio (se fijó antes de evaluar y no se mueve)
Una medida queda **calibrada** si en el grupo `evaluacion` coincide con la etiqueta humana en el 75 % o más de los swings y su ruido (2 × SD) es menor que la mitad de la franja de «mejorar». Si no, queda **orientativa** (no cuenta en la nota) u **oculta**. Ninguna medida sin calibrar puede dar «corregir».

## Límites conocidos
- «No hay mensaje de la app» cuenta como «bien» (algunas reglas solo hablan cuando fallan).
- `headVerticalPct` y `headForwardPct` comparten la clave `head` de la app: su coincidencia se lee junta.
- La propuesta de límites optimiza lado por lado y con los demás fijos: con pocos swings puede inclinarse a lo observado. Sirve para discutir, no para fijar sola.
- Un lado sin «corregir» sigue sin tenerlo; agregar un nivel nuevo a una regla es decisión de una persona.
