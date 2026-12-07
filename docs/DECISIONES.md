# Decisiones que tomé solo (2026-12-07)

Miguel pidió construirlo sin preguntas. Esto es lo que decidí y por qué, para revisarlo de un vistazo.

1. **Rick solo quita y mueve.** La versión final la arma un script con fragmentos del original y otro script, escrito aparte, la comprueba. Es lo que hace creíble «no pone ni una palabra suya».
2. **Rick va solo, sin consejo de varios personajes.** El Roast Room usa un consejo; aquí uno solo con un criterio claro se entiende mejor en un video.
3. **Cerebro en paráfrasis propias.** 78 capítulos (03 al 80) resumidos en español, sin citas. `scripts/check_parafrasis.mjs` contra el canon local: 0 coincidencias de 6 palabras seguidas (y 0 de 4). El canon no viaja en el zip.
4. **Las notas intermedias (`cerebro/_partes/`) no salen en el zip.**
5. **Sesiones de ejemplo con piezas reales de Miguel:** el post de LinkedIn de la obsesión (de `postprocessing/li-la-obsesion`), el guion B1 de la ola 1 y la página «Cómo llegué aquí». En las tres la respuesta fue «Decide tú, Rick»: no inventé lo que Miguel habría contestado.
6. **El typo «Escribe mi marca en archivos» de la página Sobre mí se quedó:** Rick no puede corregir palabras por regla. Él mismo lo señala en la última escucha. Queda para que Miguel lo arregle en la web.
7. **Sin retrato de Rick.** El único script de imágenes que existe usa Gemini y devolvió 429 (sin cupo). La sala usa un avatar rosa con ondas. Si quieres una imagen, ponla en `app/public/img/rick.webp` y agrega `<img src="img/rick.webp" alt="">` dentro de `#rickCara` (el CSS ya la soporta).
8. **La sala no llama a ninguna IA ni pide llaves.** Todo el trabajo lo hace Claude Code; la sala solo lee `sesiones/`.
9. **Web:** página nueva `/lab/taller-rick-rubin` (reusa `ResourcePage`), formulario nuevo que guarda el email en `/api/lead` (`source: lab-taller-rick-rubin`) antes de mostrar la descarga, sala estática en `public/lab/taller-rick-rubin-sala/` y una línea nueva en `RESOURCES` (`src/lib/content.ts`). No hice una página índice `/lab`: con un solo recurso no hace falta.
10. **El zip vive en `public/downloads/lab/`** (como los otros zips de la web), no en R2, para que publicar sea un solo despliegue.
