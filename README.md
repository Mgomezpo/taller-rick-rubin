# Taller de Rick Rubin

![Taller de Rick Rubin](docs/banner.png)

Habla con Rick cuando estés trabado con algo que creas: no sabes cómo empezar, no terminas, no publicas, te comparas o perdiste las ganas. Él busca en *The Creative Act* los capítulos que tocan tu caso, los lee y te responde. En tu navegador ves cómo recorre el libro y su respuesta en tinta.

> Rick es una simulación hecha con el libro *The Creative Act: A Way of Being*, de Rick Rubin. No es él, no habla por él y él no participa ni respalda este taller. El taller no trae el texto del libro: para las ideas completas, cómpralo y léelo.

## Dónde funciona

Solo en **Claude Code** (la pestaña Code de la app de escritorio de Claude, la terminal o tu editor). No funciona en el chat normal de Claude, en ChatGPT ni en otras apps. El detalle está en [docs/DONDE-FUNCIONA.md](docs/DONDE-FUNCIONA.md).

## Lo que necesitas

- [Claude Code](https://claude.com/claude-code)
- [Node.js](https://nodejs.org) 20 o más nuevo (para la sala)

No pide llaves ni cuentas: usa el Claude Code que ya tienes.

## Instalar

```
git clone https://github.com/Mgomezpo/taller-rick-rubin.git
cd taller-rick-rubin
```

O abre Claude Code en cualquier carpeta y dile: «Clona github.com/Mgomezpo/taller-rick-rubin y arranca la sala del taller.»

`/rick` aparece cuando abres Claude Code dentro de la carpeta `taller-rick-rubin`.

### Usar `/rick` en todas partes (skill global, en prueba)

La carpeta [`skill-global/rick/`](skill-global/rick/) trae una versión de `/rick` que se instala una vez y sirve desde cualquier chat. Si encuentra la carpeta del taller en tu computador, usa el libro y la sala local. Si no, abre la sala como un artifact de claude.ai (cada persona tiene su propia copia) y Rick responde con las notas propias de cada capítulo, sin el libro.

- **Claude Code, en cualquier carpeta:** copia `skill-global/rick/` a `~/.claude/skills/rick/`.
- **Chat de claude.ai y Cowork:** sube [`skill-global/rick.zip`](skill-global/rick.zip) en Configuración › Capacidades › Skills.

## Empezar (2 pasos)

1. Abre Claude Code en la carpeta del taller (en la app de escritorio, elige la carpeta; en una terminal, escribe `claude` dentro de ella).
2. Escríbele a Rick:

   ```
   /rick Grabo un video, lo edito tres veces y nunca siento que está listo.
   ```

La primera vez, Rick te saluda y abre la sala en el navegador de la app de Claude, al lado del chat (en la terminal, en tu navegador: http://localhost:4740). La misma respuesta te llega en el chat. Sigue escribiéndole y la charla continúa.

¿Quieres abrir la sala sin hablarle todavía? `npm run sala`.

## Qué ves en la sala

1. El anillo empieza a correr: Rick está buscando en el libro.
2. La tinta se derrama desde el punto y el anillo se vuelve una rueda con los 78 capítulos. Cada capítulo que Rick lee jala las ondas hacia su marca, y al lado ves su número y su nombre.
3. Todo se escurre de vuelta al punto, el anillo se encoge y desaparece.
4. Aparece tu pregunta y debajo la respuesta, en tinta, línea por línea. A veces trae una cita corta del libro, escrita a mano, y al final los capítulos que usó.

Arriba tienes **Cómo funciona** (los pasos y ejemplos para empezar) y **Sesiones** (tus charlas anteriores, para volver a verlas). Tus charlas se guardan en `sesiones/` y no salen de tu computador.

## Con tu copia del libro

Rick responde mejor si lee los capítulos enteros. El taller no trae el libro: si lo compraste y lo tienes en texto (`.md`, `.txt` o `.pdf`), cópialo a `libro/`:

```
node scripts/traer-libro.mjs <carpeta-con-tus-capitulos>
```

Así Rick puede citar frases cortas, copiadas de tu copia. Sin el libro, lee las notas propias de `cerebro/` y no cita. La carpeta `libro/` no se sube a ningún lado.

## Carpetas

| Carpeta | Qué hay |
|---|---|
| `.claude/skills/rick/` | La skill `/rick`: cómo habla Rick y el mapa de los capítulos |
| `cerebro/` | Notas propias, en español, de los capítulos del libro (no es el libro) y el mapa de cómo se tocan |
| `sesiones/` | Cada charla en su carpeta. La que viene es de ejemplo |
| `libro/` | Tu copia del libro, si la tienes (opcional, no se sube) |
| `app/` | La sala: un servidor de Node sin dependencias y una página |
| `docs/` | Dónde funciona el taller y el banner |
| `scripts/` | Traer tu copia del libro, armar el mapa y exportar la sala |
| `tests/` | Pruebas de la sala (`npm test`) |

## Créditos

- La idea de una sala que solo mira mientras Claude Code trabaja viene del Roast Room de AI Automation Society (Nate Herk) (licencia MIT). Este taller no copia su código.
- Las ideas de fondo son de Rick Rubin, en *The Creative Act: A Way of Being* (Penguin Press, 2023). Las notas de `cerebro/` son paráfrasis propias para comentar y enseñar, no citas.

Hecho por Miguel Gómez. El código tiene licencia MIT: ver `LICENSE`.
