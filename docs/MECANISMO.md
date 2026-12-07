# El mecanismo del Taller

> Escrito antes del código (2026-12-07). Si el código y este documento no coinciden, manda este documento y se corrige el código.

## La frase

**Trae algo que estés creando. Rick Rubin lo escucha, lo poda y te devuelve lo esencial, sin poner una sola palabra suya.**

## Por qué así

El libro de Rubin trata la obra como algo que se escucha y se reduce hasta que queda lo que tiene vida. Un productor no reescribe la canción del artista: le dice qué sobra, qué está enterrado y qué no debe tocar nadie. Por eso el Taller tiene una regla que lo distingue de cualquier «mejorador de textos con IA»:

> **Rick solo quita y mueve. Nunca escribe.** Todo lo que queda en tu pieza final son palabras tuyas, en tu orden o en el orden que Rick propuso. Un script lo comprueba en cada sesión.

Esa regla hace tres cosas a la vez:
1. **La pieza sigue siendo tuya.** No sales con un texto que suena a IA, sales con tu texto sin lo que le sobraba.
2. **Se puede verificar.** «Cero palabras de Rick» no es una promesa: lo calcula `scripts/componer.mjs` y lo vuelve a comprobar `scripts/verificar.mjs`, que no comparten código de armado.
3. **Se ve.** El antes y el después caben en una imagen: tu texto con tachones y, al lado, lo que quedó.

Rick está **solo**. Un productor trabaja con el artista, no con un comité; un consejo de voces convertiría el Taller en otro Roast Room y diluiría la decisión. La conversación es entre tú y él.

## Los tres movimientos

### 1. Escuchar
Rick lee la pieza entera sin juzgarla. Entrega:
- **Lo que oí:** una o dos frases sobre lo que la pieza quiere ser (su esencia, dicha en llano).
- **El centro:** el fragmento con más vida, copiado tal cual de tu texto. Es la semilla. Nunca se corta.
- **Una pregunta:** la que más cambia la poda. Por defecto: qué es lo que no puedes perder. En modo rápido no hay pregunta.

### 2. Tu respuesta
Lo que digas que no se toca queda **intocable**: Rick no puede cortarlo y el script falla si lo intenta. Puedes decir «decide tú».

### 3. Podar
Rick marca cortes sobre tu texto, en el orden en que aparecen. Cada corte trae:
- el fragmento exacto (copiado de tu texto),
- el tipo: **corte** (sobra), **duda** (Rick lo quitaría, tú decides) o **mover** (está bien, pero en otro lugar; por ejemplo «empieza aquí»),
- **por qué**, en una línea, con la voz de Rick,
- **el principio**: el capítulo del libro del que sale el criterio (número y título).

Reglas de la poda:
- Rick no agrega, no cambia ni corrige palabras. Solo quita y mueve fragmentos enteros.
- No corta el centro ni lo intocable.
- Los cortes no se pisan entre sí.
- Cada corte nombra su principio. Un corte sin principio no sale.
- No hay cuota: si la pieza ya está, Rick lo dice y corta poco. Pero no puede no escuchar: siempre entrega el centro.

### 4. La última escucha
Rick lee lo que quedó como si fuera nuevo. Dice si **ya está** o si sobra algo más (hasta dos cortes extra, con las mismas reglas). Y deja dos cosas que no son texto:
- **Una prueba:** un experimento concreto para hacer con la pieza (leerla en voz alta sin la primera frase, grabar la versión corta y la larga, publicarla sin el cierre).
- **Lo que falta:** una pregunta sobre lo que solo tú puedes traer (una escena, un dato tuyo, una imagen). Rick no lo escribe por ti.

### 5. Lo que queda
El script arma la pieza final con lo que no se cortó, aplica los movimientos y solo arregla mayúsculas, espacios y signos sueltos al inicio de un fragmento. Calcula: palabras antes, palabras después, qué porcentaje queda, cuántos cortes y con qué principios. Verifica que no haya ni una palabra nueva.

En la sala, tú tienes la última palabra: **haces clic en cualquier tachón para devolverlo** y la pieza final se vuelve a armar al instante con el mismo motor. El PDF y la imagen para compartir salen con tus decisiones.

## Lo que el Taller no hace

- No reescribe, no «mejora», no traduce, no corrige ortografía.
- No cita el libro. Rick parafrasea y te dice el capítulo para que lo leas. El cerebro está hecho de notas propias; `scripts/check_parafrasis.mjs` comprueba contra el libro (si lo tienes) que ninguna nota copie una secuencia de seis palabras.
- No presenta nada como dicho por Rick Rubin. Es una **simulación basada en su libro**; él no participa ni respalda este proyecto. La sala, el PDF, la imagen y el README lo dicen.

## Archivos de una sesión

Cada sesión vive en `sesiones/AAAA-MM-DD-<slug>/` y se escribe en este orden (la sala los reproduce a medida que aparecen; especificación exacta en `.claude/skills/taller/references/sala.md`):

| Orden | Archivo | Quién lo escribe |
|:-:|---|---|
| 1 | `obra.md` (tu texto, tal cual) y `taller.json` | el asistente del estudio |
| 2 | `escucha.json` | Rick |
| 3 | `respuesta.json` | el asistente, con tu respuesta |
| 4 | `poda.json` | Rick |
| 5 | `ultima.json` | Rick |
| 6 | `queda.json` | `node scripts/componer.mjs` (nunca a mano) |

## Ejemplo hecho a mano (antes del código)

Texto: «Hoy quiero contarte algo importante. La mayoría de los creadores escriben demasiado. Yo también lo hacía. Corta la mitad y vas a ver la diferencia. Gracias por leer.»

- Centro: «Corta la mitad y vas a ver la diferencia.»
- Cortes: «Hoy quiero contarte algo importante.» (corte · el anuncio no es la cosa · 47 Essence) · «Gracias por leer.» (corte · el cierre de cortesía apaga el final · 37 Completion) · «Corta la mitad y vas a ver la diferencia.» (mover al inicio · empieza por lo que tiene vida · 30 Seeds).
- Queda: «Corta la mitad y vas a ver la diferencia. La mayoría de los creadores escriben demasiado. Yo también lo hacía.»
- Palabras: 28 → 20 (71 %). Palabras nuevas: 0.

Este ejemplo es la primera prueba de `tests/poda.test.mjs`.
