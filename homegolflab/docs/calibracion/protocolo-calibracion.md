# Protocolo de calibración de los rangos del swing (bloque 11, paso 2)

24 nov 2026. **PROPUESTA: la confirma Ryan antes de grabar nada.** Amplía el protocolo de validación de R4 (`docs/protocolo-validacion.md`): los 15 swings de R4 son solo de Ryan y no alcanzan para calibrar, porque un solo golfista no dice si un límite sirve para los demás.

**Regla que manda (R19):** los números de los papers no se copian a la app. Los límites nuevos salen de estos clips. Los estudios solo dicen qué medir y en qué dirección debería cambiar la medida.

## 1. Qué se quiere saber
1. ¿Cada medida de `docs/calibracion/inventario-rangos.md` **cambia más entre un golfista bueno y uno malo que lo que cambia sola** (ruido de la cámara y del modelo de postura)?
2. ¿Los límites de «bien», «mejorar» y «corregir» coinciden con lo que diría una persona que sabe de golf?
3. ¿Funciona con **diestros y zurdos** (hoy todo se probó con un solo zurdo)?

## 2. Golfistas
- **De 6 a 8 golfistas, solo adultos**, de distintos niveles: una profesional o un coach, hándicap bajo, medio y alto.
- **Diestros y zurdos.** Mínimo 2 de cada mano.
- Se consigue con voluntarios que Ryan conozca. Nadie recibe pago ni promesa de nada.
- Cada uno recibe un código (`G01`, `G02`…). El nombre real vive solo en la hoja de autorizaciones y nunca en el nombre de un archivo.

## 3. Qué se graba
| Qué | Cuánto | Para qué |
|---|---|---|
| **Swings** | 5 por golfista y por vista (de frente y desde atrás), con hierro 7: 10 por golfista, de 60 a 80 en total | límites y coincidencia con las etiquetas |
| **Repetibilidad** | 1 golfista graba **10 swings seguidos**, misma vista, mismo palo, misma cámara | cuánto varía cada medida sin que cambie el swing |
| **Sensibilidad de la cámara** | el mismo swing grabado a la vez por **2 teléfonos**, o con el trípode girado unos 5° | cuánto error mete la cámara |

Cómo grabar (igual que pide la app): teléfono fijo a la altura de la cintura y a unos 3 m, cuerpo entero, fondo liso, buena luz, **un solo swing por video**, a velocidad normal (no cámara lenta). Frente: la cámara mira al pecho. Atrás: detrás de las manos, apuntando al objetivo. A 60 fps si se puede.

Nombre de archivo: `swing-G03-atras-01.mp4` (`swing-<código>-<vista>-<número>`). El prefijo `swing-` es el que reconoce el exportador.

## 4. Clips que ya existen (revisados el 24 nov, solo lectura)
- **90 clips del 18 nov:** un solo golfista, zurdo, un teléfono, unos 60 fps, 20 s cada uno. 66 desde atrás y 21 de frente. **Sirven como parte de la repetibilidad con una advertencia:** hay grupos de 5 a 7 swings del mismo palo, vista trasera y misma sesión (`i9`: 7, `i7`: 7, `i6`: 7, `i8`: 6, `i4`: 6, `w60`: 6, `w50`: 6). Entre ellos cambia también el swing real, así que el ruido que salga es un **tope superior** (más de lo que mete la cámara), no el ruido puro.
- **No sirven para el 30 % de evaluación:** las reglas se afinaron mirando estos clips. Un resultado sobre ellos no es independiente.
- **Los 2 a 4 swings de la profesional (Wikimedia Commons):** con ellos se ajustó el tempo; no se usan para evaluar.
- **Diestros:** no hay ninguno. Hacen falta clips nuevos.

## 5. Separación 70/30 por golfista (R11)
Se hace **antes de ver una sola medida o etiqueta**, y se guarda por escrito:
1. Se ordenan los códigos de golfista y se barajan con una semilla fija escrita en `clips.csv` (propuesta: `20261125`).
2. El **70 % de los golfistas** (redondeando hacia abajo, al menos 4 de 6) va a `calibracion`; el resto, a `evaluacion`. Se garantiza al menos un diestro y un zurdo en cada grupo; si el azar no lo da, se vuelve a barajar con la misma regla y se anota.
3. Los clips de repetibilidad y de cámara van **siempre a `calibracion`** (no se evalúa sobre ellos).
4. **El grupo `evaluacion` no se abre hasta el final.** El script lo bloquea por defecto.

## 6. Etiquetas humanas
Quien etiqueta (Ryan o un coach) marca cada medida de cada swing como **bien**, **mejorar** o **corregir**, mirando el video **sin ver lo que dijo la app**.
- Si hay dos personas, las dos etiquetan por separado y se mide cuánto coinciden entre ellas: **ese es el techo de lo que se le puede pedir a la app.**
- Solo se etiquetan las medidas que se pueden ver en el video. Si no se puede juzgar, se deja en blanco (no cuenta).
- La guía para quien etiqueta está al final de este documento.

## 7. Cómo se corre (resumen; el paso a paso está en `scripts/calibracion/README.md`)
1. Grabar y nombrar los clips.
2. Llenar `clips.csv` (qué clip es de quién, de qué serie y a qué grupo va).
3. `exportar-salida-app.mjs` (`scripts/validacion/`) corre la app sobre los clips y deja `salida-app.json` con las medidas, lo que dijo la app y la nota.
4. Llenar `etiquetas.csv`.
5. `calibrar.mjs --grupo calibracion` da ruido, coincidencia y propuesta de límites. Ryan revisa la propuesta.
6. Con los límites ya escritos y aprobados: `calibrar.mjs --evaluar limites.json --una-sola-vez` mide la coincidencia en el grupo `evaluacion`, **una vez**.

## 8. Criterio para decir «calibrada» [PROPUESTA: se fija por escrito antes de evaluar]
Una medida queda **calibrada** si en el grupo `evaluacion`:
- coincide con la etiqueta humana en el **75 % o más** de los swings (intervalo de Wilson al 95 % informado), **y**
- su **ruido** (2 × la desviación estándar de la repetibilidad) es **menor que la mitad de la franja de «mejorar»**.

Las demás quedan **orientativas** (no cuentan en la nota) u **ocultas**; Ryan elige. **Ninguna medida sin calibrar puede dar «corregir».** No se mueve un criterio para que algo pase.

## 9. Consentimiento de los golfistas

> **BORRADOR: requiere revisión de un abogado en Costa Rica antes de publicarse.**
>
> ### Autorización para usar mi video solo para calibrar HomeGolf LAB
>
> Yo, ____________________ (nombre), mayor de edad, autorizo a ____________________ (responsable del proyecto) a grabarme haciendo swings de golf y a usar esos videos **solo para calibrar y evaluar las medidas de la aplicación HomeGolf LAB**.
>
> 1. **Qué se graba:** mi cuerpo completo haciendo swings, con el teléfono. Se puede ver mi cara.
> 2. **Para qué se usa:** para medir qué tan bien la app mide el swing. No se usa para publicidad, ni para entrenar modelos de terceros, ni para identificarme.
> 3. **Dónde se guarda:** en la computadora del responsable, en una carpeta privada. **No se publica, no se sube a internet y no se comparte** fuera de quien etiqueta los swings. Si alguien más etiqueta, solo ve el video con mi código, no mi nombre.
> 4. **Mi nombre** no aparece en los nombres de archivo ni en los resultados. Se me asigna un código.
> 5. **Mis datos** (mano con la que juego, nivel o hándicap, si los doy) se usan solo para agrupar resultados.
> 6. **Cuánto tiempo:** hasta que termine la calibración, y como máximo [PLAZO: lo define el abogado]. Después se borran los videos.
> 7. **Puedo retirar este permiso** cuando quiera, sin dar razones, y se borran mis videos y mis datos de lo que aún no se haya usado. Para pedirlo: ____________________ (contacto).
> 8. **No hay pago** ni promesa de beneficio. Participar es voluntario.
> 9. Esta autorización **no** me hace usuario de la aplicación ni cede derechos sobre mi imagen más allá de lo escrito aquí.
>
> Firma: ____________________  Fecha: ____________  Código asignado: ________
>
> *[El abogado define: ley aplicable (Ley 8968 y, si algún golfista está en EE. UU., las leyes de su estado), si los videos con cara son «datos sensibles», plazo de conservación y si hace falta un testigo.]*

## 10. Guía de una página para quien etiqueta
1. **Qué vas a hacer:** ver cada swing y, para cada medida de la lista, decir si **está bien**, **se puede mejorar** o **hay que corregir**. Hazlo como lo harías con un alumno.
2. **No mires lo que dijo la app.** Etiqueta desde el video, sin ver notas, números ni observaciones de la app. Esos datos viven en otra carpeta.
3. **Una medida a la vez.** Ve el swing las veces que haga falta, también en cámara lenta (para etiquetar sí sirve; la app es la que no la acepta).
4. **Bien:** la mayoría de los buenos golfistas lo hacen así. **Mejorar:** se nota y afecta el golpe, pero no es grave. **Corregir:** es un defecto claro que conviene arreglar primero.
5. **Si no se ve, no etiquetes.** Si la mano queda tapada o el cuerpo sale cortado, deja en blanco.
6. **No te corrijas después de ver más swings del mismo golfista.** Etiqueta cada swing por sí solo.
7. Llena `etiquetas.csv`: una fila por swing y medida (`archivo, medida, etiqueta, etiquetador, nota`). Etiqueta: `bien`, `mejorar` o `corregir`. El `id` de la medida es el de la primera columna de `inventario-rangos.md`.

## 11. Formato de los archivos
**`clips.csv`** (uno por clip)
```
archivo,golfista,mano,vista,serie,grupo,semilla
swing-G01-atras-01.mp4,G01,zurdo,atras,normal,calibracion,20261125
swing-G07-frente-03.mp4,G07,diestro,frente,normal,evaluacion,20261125
swing-G01-atras-r01.mp4,G01,zurdo,atras,repet-G01,calibracion,20261125
swing-G02-atras-c1.mp4,G02,diestro,atras,camara-G02a,calibracion,20261125
```
- `serie`: `normal`, `repet-<id>` (10 swings seguidos) o `camara-<id>` (el mismo swing con otra cámara o ángulo).
- `grupo`: `calibracion` o `evaluacion`.

**`etiquetas.csv`** (una fila por swing y medida)
```
archivo,medida,etiqueta,etiquetador,nota
swing-G01-atras-01.mp4,spineAddressDeg,bien,E1,
swing-G01-atras-01.mp4,hipAdvancePct,mejorar,E1,las caderas se adelantan
```
