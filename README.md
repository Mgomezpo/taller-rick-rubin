# Taller de Rick Rubin

Trae algo que estés creando. Rick lo escucha, lo poda y te devuelve lo esencial, sin poner una sola palabra suya.

Funciona con hooks, guiones, posts, páginas y cualquier texto que estés a punto de publicar. También puedes hablar con Rick y preguntarle sobre tu proceso creativo. Corre dentro de Claude Code y se ve en una sala en tu navegador.

> Rick es una simulación hecha con notas propias del libro *The Creative Act: A Way of Being*, de Rick Rubin. No es él, no habla por él y él no participa ni respalda este taller. El taller no trae el texto del libro: para las ideas completas, cómpralo y léelo.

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

`/taller` aparece cuando abres Claude Code dentro de la carpeta `taller-rick-rubin`.

## Empezar (3 pasos)

1. Abre una terminal en la carpeta del taller y prende la sala:

   ```
   npm start
   ```

   Abre http://localhost:4740 en tu navegador. Déjala abierta.

2. En otra terminal, en esta misma carpeta, abre Claude Code:

   ```
   claude
   ```

3. Escribe `/taller` y pega tu pieza. Por ejemplo:

   ```
   /taller Este es el hook de mi próximo reel: ...
   ```

Rick te hace una pregunta (o le dices «Decide tú, Rick») y la sala va mostrando cada paso mientras pasa.

## Qué pasa en la sala

1. **Escuchar.** Rick lee tu pieza entera, te dice qué quiere ser y marca su centro, la parte con más vida. El centro no se corta.
2. **Una pregunta.** Te pregunta qué no puedes perder. Lo que digas queda intocable.
3. **Podar.** Tacha lo que sobra, marca lo que duda y lo que va en otro lugar. Cada corte dice por qué y de qué capítulo del libro sale el criterio.
4. **Última escucha.** Lee lo que quedó como si fuera nuevo y te dice si ya está.
5. **Lo que queda.** Tu pieza, solo con tus palabras. Toca cualquier tachón para devolverlo y lo que queda se vuelve a armar.

Al final puedes descargar una imagen para compartir (antes y después), un PDF con todos los cortes y sus razones, o copiar el texto.

## Hablar con Rick

¿Atascado con algo que estás creando? Pregúntale:

```
/taller pregunta Grabo un video, lo edito tres veces y nunca siento que está listo. ¿Cómo sé cuándo algo está terminado?
```

Rick te responde sobre tu caso, te dice qué capítulo del libro leer y te deja una prueba para hoy. La charla se ve en la sala y puedes seguir preguntando.

### Si tienes el libro

Pon tu copia de *The Creative Act* (en `.md`, `.txt` o `.pdf`) en la carpeta `libro/`. Rick la usa para leer el capítulo antes de responderte, y te sigue respondiendo con sus palabras. Esa carpeta no se sube a ningún lado.

## La regla: Rick solo quita y mueve

Rick nunca escribe. La versión final se arma con un script, no con la IA, y solo puede usar fragmentos de tu texto original. Otro script, escrito aparte, lo comprueba palabra por palabra:

```
npm run verificar
```

Si alguna palabra de la versión final no estaba en tu texto, sale en rojo. Lo de adentro está en [docs/MECANISMO.md](docs/MECANISMO.md).

## Sin la sala

Puedes usar `/taller` sin prender la sala. Rick trabaja igual y te deja el resumen en el chat; todo queda guardado en `sesiones/<fecha>-<nombre>/`. Cuando prendas la sala, la sesión aparece en «Sesiones» y se reproduce tal como pasó.

Modo rápido, sin pregunta ni última escucha:

```
/taller rápido <tu pieza>
```

## Carpetas

| Carpeta | Qué hay |
|---|---|
| `.claude/skills/taller/` | La skill `/taller`: el orden de la sesión |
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
