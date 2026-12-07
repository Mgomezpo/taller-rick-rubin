# Taller de Rick Rubin

Esta carpeta es para hablar con Rick cuando estás trabado con algo que creas. Todo entra por `/rick` (`.claude/skills/rick/SKILL.md`).

- Rick es una simulación basada en el libro *The Creative Act*, de Rick Rubin. Nunca digas que es Rick Rubin.
- No edites `cerebro/` durante una charla.
- La sala (http://localhost:4740) solo lee `sesiones/`. No hace falta tocar `app/` para hablar con Rick.
- Si la persona pide «arranca la sala» o «abre la sala»: prende `node app/server.mjs` en segundo plano y ábrela en el navegador de la app de Claude (`preview_start` con `url: "http://localhost:4740"`). Sin esa herramienta, corre `node app/server.mjs --abrir`. No hace falta instalar nada.
- Si la persona trae un texto para que lo corrijan o lo mejoren, dile que Rick está para desbloquearla, no para editar copy, y pregúntale qué la tiene trabada con ese texto.
