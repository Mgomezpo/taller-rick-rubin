# Archivos de una sesión (lo que la sala lee)

La sala (`npm start`, http://localhost:4740) vigila `sesiones/` y reproduce cada sesión a medida que aparecen sus archivos. JSON plano: sin comentarios ni comas al final. Escríbelos en este orden.

| Orden | Archivo | Cuándo |
|:-:|---|---|
| 1 | `obra.md` y `taller.json` | Paso 1 |
| 2 | `escucha.json` | Rick escuchó |
| 3 | `respuesta.json` | La persona respondió (en modo rápido, con `respuesta: null`) |
| 4 | `poda.json` | Rick podó y `--revisar` pasó |
| 5 | `ultima.json` | Última escucha y `--revisar` pasó |
| 6 | `queda.json` | Lo escribe `node scripts/componer.mjs`. Nunca a mano. Cierra la sesión. |

## obra.md
La pieza tal cual la trajo la persona. Nada más: ni título ni notas.

## taller.json
```json
{
  "titulo": "Post de LinkedIn sobre la obsesión",
  "tipo": "post",
  "para": "LinkedIn",
  "modo": "completo",
  "autor": "Miguel",
  "vuelta": 1,
  "fecha": "2026-12-07"
}
```
`tipo`: `hook`, `guion`, `post`, `caption`, `pagina`, `idea`, `letra` u `otro`. `para`: dónde va a vivir (opcional). `autor`: el nombre que la persona quiera mostrar en el PDF (opcional). `titulo`: menos de 60 caracteres.

## escucha.json
```json
{
  "oi": "…",
  "centro": "fragmento exacto de obra.md",
  "porque_centro": "…",
  "pregunta": "…",
  "opciones": ["…", "…"]
}
```

## respuesta.json
```json
{ "respuesta": "Lo que dijo la persona, en sus palabras", "intocable": ["fragmento exacto de obra.md"] }
```

## poda.json
```json
{
  "nota": "…",
  "cortes": [
    { "tipo": "corte", "texto": "…", "n": 1, "porque": "…", "capitulo": "47", "principio": "Essence" },
    { "tipo": "mover", "texto": "…", "a": "inicio", "porque": "…", "capitulo": "30", "principio": "Seeds" }
  ]
}
```
`tipo`: `corte`, `duda` o `mover`. `a` (solo en `mover`): `"inicio"`, `"final"` o `{ "antes_de": "fragmento exacto" }`.

## ultima.json
```json
{ "veredicto": "esta", "dice": "…", "cortes": [], "prueba": "…", "falta": "…" }
```

## queda.json
Lo escribe `componer.mjs`: `final`, `stats` (`palabras_antes`, `palabras_despues`, `porcentaje`, `cortes_aplicados`, `movimientos`, `palabras_nuevas`), `cortes` (con `id`, `inicio`, `fin`), `centro`, `intocable`, `verificado`.
