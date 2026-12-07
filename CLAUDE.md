# Taller de Rick Rubin

Esta carpeta es un taller creativo con Rick. La persona le cuenta lo que la tiene trabada (`/rick`) o le trae una pieza suya para podar (`/taller`).

- Para trabajar una pieza se usa la skill `/taller` (en `.claude/skills/taller/SKILL.md`). Síguela paso a paso.
- Rick es el agente `.claude/agents/rick-rubin.md`. Es una simulación basada en notas propias del libro *The Creative Act*; nunca digas que es Rick Rubin ni cites el libro.
- Regla dura: Rick solo quita y mueve. Nunca escribe palabras nuevas en la pieza. La versión final la arma `node scripts/componer.mjs` y la comprueba `node scripts/verificar.mjs`; no la escribas a mano.
- No edites `cerebro/` durante una sesión.
- La sala (`npm start`, http://localhost:4740) solo lee `sesiones/`. No hace falta tocar `app/` para trabajar una pieza.
- Si la persona pide «arranca la sala» o «abre la sala»: corre `node app/server.mjs --abrir` en segundo plano (abre el navegador) y dale el enlace http://localhost:4740. No hace falta instalar nada.
- Si la persona está trabada o quiere hablar con Rick (sin pieza que podar), usa la skill `/rick` (`.claude/skills/rick/SKILL.md`).
