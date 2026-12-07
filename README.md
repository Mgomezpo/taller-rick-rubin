# Taller de Rick Rubin

Habla con Rick cuando estés trabado con algo que creas. Él busca en *The Creative Act* los capítulos que tocan tu caso, los lee y te responde. En tu navegador ves cómo recorre el libro y su respuesta en tinta.

También le puedes pasar un texto (un hook, un guion, un post, una página) para que lo pode sin poner una sola palabra suya. Todo entra por un solo comando, `/rick`, dentro de Claude Code.

> Rick es una simulación hecha con notas propias del libro *The Creative Act: A Way of Being*, de Rick Rubin. No es él, no habla por él y él no participa ni respalda este taller. El taller no trae el texto del libro: para las ideas completas, cómpralo y léelo.

## Dónde funciona

Solo en **Claude Code** (la pestaña Code de la app de escritorio de Claude, la terminal o tu editor). No funciona en el chat normal de Claude, en ChatGPT ni en otras apps. El detalle está en [docs/DONDE-FUNCIONA.md](docs/DONDE-FUNCIONA.md).

## Lo que necesitas

- [Claude Code](https://claude.com/claude-code)
- [Node.js](https://nodejs.org) 20 o más nuevo (para la sala y para los scripts que comprueban el resultado)

No pide llaves ni cuentas: usa el Claude Code que ya tienes.

## Instalar

```
git clone https://github.com/Mgomezpo/taller-rick-rubin.git
cd taller-rick-rubin
```

O abre Claude Code en cualquier carpeta y dile: «Clona github.com/Mgomezpo/taller-rick-rubin y arranca la sala del taller.»

`/rick` aparece cuando abres Claude Code dentro de la carpeta `taller-rick-rubin`.

## Empezar (2 pasos)

1. Abre Claude Code en la carpeta del taller (en la app de escritorio, elige la carpeta; en una terminal, escribe `claude` dentro de ella).
2. Escríbele a Rick:

   ```
   /rick Grabo un video, lo edito tres veces y nunca siento que está listo.
   ```

   La primera vez, Rick abre la sala en tu navegador (http://localhost:4740). Ahí ves qué capítulo lee y después su respuesta, que también te llega en el chat. Sigue escribiéndole y la charla continúa.

¿Quieres abrir la sala sin hablarle todavía? `npm run sala`.

Para podar un texto tuyo:

```
/rick pódame esto: Este es el hook de mi próximo reel: ...
```

## Podar un texto

1. **Escuchar.** Rick lee tu pieza entera, te dice qué quiere ser y marca su centro, la parte con más vida. El centro no se corta.
2. **Una pregunta.** Te pregunta qué no puedes perder. Lo que digas queda intocable.
3. **Podar.** Tacha lo que sobra, marca lo que duda y lo que va en otro lugar. Cada corte dice por qué y de qué capítulo del libro sale el criterio.
4. **Última escucha.** Lee lo que quedó como si fuera nuevo y te dice si ya está.
5. **Lo que queda.** Tu pieza, solo con tus palabras. Toca cualquier tachón para devolverlo y lo que queda se vuelve a armar.

Al final puedes descargar una imagen para compartir (antes y después), un PDF con todos los cortes y sus razones, o copiar el texto.

## Hablar con Rick

Con `/rick` y lo que te tiene trabado. Rick tiene un mapa de los 78 capítulos del libro y de cómo se tocan entre sí: elige los que nombran lo que te pasa, los lee y te responde sobre tu caso. Al final te dice qué capítulos usó. Sigue escribiéndole y la charla continúa.

En la sala lo ves pasar: el anillo corre mientras busca, la pantalla se pone negra y se enciende cada capítulo que lee, y después aparece su respuesta en tinta.

### Con tu copia del libro

Rick responde mejor si lee el capítulo entero. El taller no trae el libro: si lo compraste y lo tienes en texto (`.md`, `.txt` o `.pdf`), cópialo a `libro/`:

```
node scripts/traer-libro.mjs <carpeta-con-tus-capitulos>
```

Sin el libro, Rick lee las notas propias de `cerebro/`. La carpeta `libro/` no se sube a ningún lado.

## La regla: Rick solo quita y mueve

Rick nunca escribe. La versión final se arma con un script, no con la IA, y solo puede usar fragmentos de tu texto original. Otro script, escrito aparte, lo comprueba palabra por palabra:

```
npm run verificar
```

Si alguna palabra de la versión final no estaba en tu texto, sale en rojo. Lo de adentro está en [docs/MECANISMO.md](docs/MECANISMO.md).

## Sin la sala

Puedes podar sin prender la sala. Rick trabaja igual y te deja el resumen en el chat; todo queda guardado en `sesiones/<fecha>-<nombre>/`. Cuando prendas la sala, la sesión aparece en «Sesiones» y se reproduce tal como pasó.

Modo rápido, sin pregunta ni última escucha:

```
/rick pódame esto rápido: <tu pieza>
```

## Carpetas

| Carpeta | Qué hay |
|---|---|
| `.claude/skills/rick/` | La skill `/rick`: cómo habla Rick, el mapa de los capítulos y los pasos de una poda (`poda.md`) |
| `.claude/agents/rick-rubin.md` | Rick: cómo escucha, cómo poda y qué devuelve |
| `cerebro/` | Notas propias, en español, de los capítulos del libro (no es el libro) |
| `sesiones/` | Cada sesión en su carpeta. Las que vienen son de ejemplo |
| `libro/` | Tu copia del libro, si la tienes (opcional, no se sube) |
| `app/` | La sala: un servidor de Node sin dependencias y una página |
| `scripts/` | `componer` arma lo que queda, `verificar` lo comprueba |
| `tests/` | Pruebas del motor (`npm test`) |

## Créditos

- La idea de una sala que solo mira mientras Claude Code trabaja viene del Roast Room de AI Automation Society (Nate Herk) (licencia MIT). Este taller no copia su código.
- [jsPDF](https://github.com/parallax/jsPDF) para el PDF (licencia MIT, en `app/public/vendor/jspdf-LICENSE.txt`).
- Las ideas de fondo son de Rick Rubin, en *The Creative Act: A Way of Being* (Penguin Press, 2023). Las notas de `cerebro/` son paráfrasis propias para comentar y enseñar, no citas.

Hecho por Miguel Gómez. Licencia MIT para el código (ver `LICENSE`).
