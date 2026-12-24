# Precio del pase sin IA (bloque 12, R19)

24 nov 2026. Para Ryan, que decide el precio. **Nada se activa:** siguen sin pagos reales (`PURCHASES_ENABLED = false`). No es asesoría financiera ni fiscal. Lo que no se midió dice «no medido».

**Cómo se hizo:** con el método de `founder-skill:founder-pricing`, pasos 2 a 4. **El paso 1 (qué dijeron los compradores) no se hizo:** no corrió ningún panel (`/founder-consumer`) y no hay encuestas reales, así que **no hay un rango de precio dicho por compradores**. Tampoco se corrió `unit_economics.py`: no existe `founder/numbers.json` en este proyecto; las cuentas se hicieron a mano con los números de abajo.

## 1. Qué cambia con R19
R19 saca de la versión 1 el coach con IA, el escaneo del Home Lab con fotos y el servidor.

| Concepto | Antes (R8, 23 nov) | Ahora (R19) |
|---|---|---|
| Costo de IA por análisis | ≈ 0,09 USD (**estimado, nunca medido**) | **0**: no hay llamadas a la API |
| Costo de IA de por vida por pase | 29 a 48 USD en 10 años (estimado) | **0** |
| Servidor | Mac mini con túnel (propuesta R16) | **no hay** |
| «De por vida» | atado a un costo que crecía con el uso | atado solo a mantener la app y a lo que cobren las tiendas |
| Qué incluye el pase | Premium + coach con IA con cuota de 20.000 tokens al mes | Premium **sin coach** (ver sección 3) |
| Margen por pase, antes de soporte e impuestos | 36 a 73 USD (a 119,99 USD) | **84 a 102 USD** (a 119,99 USD): ya no se descuenta la IA |

Lo único que no cambia: la comisión de las tiendas y que el pase de por vida compromete a mantener la app.

## 2. Lo que recibe Ryan por pase a distintos precios
Comisión: Apple 15 % con el programa de pequeñas empresas (leído el 23 nov; la tasa estándar sigue sin verificar); Google, rango de trabajo del 20 al 30 % (la tabla exacta sigue **sin verificar**). Cuentas: precio × 0,85 (Apple) y × 0,70 a 0,80 (Google).

| Precio del pase | Por pase (Apple) | Por pase (Google) | Si se venden los 1.000 (rango) |
|---|---|---|---|
| **119,99 USD** (hoy) | 101,99 | 84,00 a 96,00 | 83.990 a 101.990 USD |
| **99,99 USD** | 84,99 | 70,00 a 80,00 | 69.990 a 84.990 USD |
| **79,99 USD** | 67,99 | 56,00 a 64,00 | 55.990 a 67.990 USD |

Costos fijos conocidos: cuenta de Google Play, 25 USD una vez (verificada); cuota anual de Apple Developer: **no verificada**; Codemagic: 500 minutos gratis al mes. Soporte, reembolsos, impuestos y tiempo: **no medidos**. Ingreso por anuncios: **no medido**, no se inventa.

## 3. Qué incluye el pase sin IA
Hoy, en `src/i18n` (`perfil.prem1` a `prem4`): Ball tracking sin anuncios ni pausas; análisis de swing en vivo; análisis de video ilimitados; todo lo que se agregue a Premium. Además, en el código y **detrás de banderas apagadas en la web pública** (R2): revisión de swing con esqueleto, comparar dos clips y exportar sin marca de agua.

**Ojo:** si la beta sale con esas banderas apagadas, el pase vendería poco más que «sin anuncios» y «análisis ilimitados». Antes de cobrar, Ryan decide qué funciones entran al pase y se encienden. **Sin IA el pase vale lo que valga esa lista, medida con calibración (bloque 11).** Hasta que los rangos del swing estén calibrados, las medidas salen «orientativas»; vender de por vida sobre medidas sin calibrar es pedir reembolsos.

## 4. Comparables (precios verificados el 23 nov; «por año», no de por vida)
| App | Precio | Estado |
|---|---|---|
| Sportsbox, Player | 109,99 USD al año (15,99 al mes) | por un rastreador independiente de paywalls; no abrí su página |
| V1 Golf | 119,99 USD al año (14,99 al mes) | página oficial |
| Onform, Individual Premium | 149,99 USD al año (14,99 al mes, 40,99 por trimestre) | página oficial |
| HackMotion, SwingU, Golfshot, Arccos | no verificados | — |

Dato de contexto (ficha E3, **evidencia baja**, sin verificar): el rango observado para un jugador individual es de gratis a unos 110 USD al año; planes de coach, unos 800 al año.

**Cómo leerlo:** a 119,99 USD de por vida, el pase cuesta lo mismo que **un solo año** de V1 y menos que un año de Onform. Eso atrae, pero los comparables validan sus medidas contra un sistema de referencia (Onform publica un informe verificado) y esta app todavía no. Un pase de por vida al precio de **un año** de una app madura, para un producto sin calibrar, se lee caro.

## 5. Opciones (decide Ryan)
- **A. Mantener 119,99 USD.** Es lo ya decidido (R8). Mayor margen por pase, y es el precio donde la comparación con V1 es más incómoda. El margen no corre riesgo: sin IA ya no hay costo variable.
- **B. Bajar a 99,99 USD.** Queda debajo de un año de V1 y Onform y justo sobre Sportsbox. Sacrifica 15 a 20 USD por pase.
- **C. Bajar a 79,99 USD.** Es el precio de prueba que ya proponía `recomendacion-monetizacion.md` para el caso de 50 a 200 «sí». Sacrifica 28 a 34 USD por pase; sigue dejando 56 a 68 USD sin ningún costo de IA. El precio de lanzamiento es difícil de subir después: **un precio bajo de entrada deja espacio para subir el pase después de los 1.000** (con otro nombre), y uno alto no.
- **D. Dos precios en la lista de espera** (119,99 y 79,99, mitad y mitad), y decidir con datos.

**Mi lectura, sin ser una recomendación financiera:** no hay datos de compradores, así que la decisión de fondo es **D**: medir antes de fijar. El cambio que sí es firme es que **sin IA el margen ya no es lo que limita el precio**: lo limita el valor percibido. Si Ryan quiere fijarlo hoy sin medir, B o C tienen menos riesgo de reembolsos que A mientras las medidas estén sin calibrar.

## 6. Escalera, oferta de apertura y pruebas (estructura del skill)
1. **Escalera:** hoy solo hay una opción de pago (el pase). No hay precios de suscripción mensual o anual decididos (Ryan eligió dejar solo el Early Adopter, 24 nov). No se inventan.
2. **Oferta de apertura:** el propio pase ya es la oferta: 1.000 unidades, de por vida. La escasez **debe ser real** (el servidor la hacía cumplir; con R19 no hay servidor, así que **el tope de 1.000 hoy no lo cuenta nadie**: hay que decidir cómo se hará cumplir con las tiendas, por ejemplo con un producto limitado o desactivándolo al llegar a 1.000).
3. **Qué probar con compradores reales:** dos precios dentro del mismo rango (119,99 y 79,99) en la lista de espera de `recomendacion-monetizacion.md`, con los umbrales ya fijados (200 «sí» en 8 semanas sigue; menos de 50 se repiensa). Intención ≠ compra: sobreestima.
4. **Objeciones de compradores:** no hay (no corrió el panel).

## 7. Qué deja de aplicar de los documentos anteriores
- `spec-cuota-coach.md`: **en pausa** (cuota de 20.000 tokens, 2 a 3 análisis al mes, estimaciones de costo). El código queda en el repo, apagado.
- `recomendacion-monetizacion.md`: las filas de costo de IA y el margen tras 10 años de coach **ya no aplican**; el resto (comisiones, comparables, lista de espera, umbrales) sigue.
- Términos de uso (borrador): el pase ya no puede decir que incluye el coach con IA ni cuota de tokens. Pregunta nueva para el abogado: qué dice «de por vida» sin un servicio con costo variable.
