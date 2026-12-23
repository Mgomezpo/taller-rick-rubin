# Dónde funciona el Taller de Rick

> Esta página habla de la versión de carpeta. Para el chat de Claude y Cowork, instala el plugin: está en el [README](../README.md).

**Corto:** funciona en Claude Code. En ningún otro lugar funciona completo.

## Por qué solo en Claude Code

Cuando le escribes a Rick pasan tres cosas que necesitan tu computador:

1. **Rick lee archivos.** Abre los capítulos del libro (o las notas de `cerebro/`) que están en la carpeta del taller.
2. **Rick escribe archivos.** Guarda cada charla en `sesiones/`, para que la sala la muestre y la puedas volver a ver.
3. **La sala es un programa que corre en tu computador.** Rick la prende y la abre en tu navegador (http://localhost:4740).

Claude Code es la versión de Claude que puede leer y escribir archivos de una carpeta y prender programas en tu computador. Por eso ahí funciona todo.

## Cada lugar, uno por uno

| Dónde | ¿Funciona? | Qué pasa |
|---|---|---|
| **Claude Code**: pestaña Code de la app de escritorio de Claude, la terminal o tu editor (VS Code, JetBrains) | Sí, completo | La charla con Rick y la sala. |
| **Cowork** (en la app de escritorio de Claude) | No lo hemos probado | Cowork trabaja en un espacio aparte de tu computador. Lo más probable es que Rick pueda responder, pero que la sala no se abra en tu navegador. |
| **El chat normal de Claude** (claude.ai o la pestaña Chat de la app) | No | El chat no puede abrir la carpeta del taller ni prender la sala. |
| **ChatGPT, Gemini u otras apps** | No | Están hechas de otra forma y no leen estas instrucciones. |

## Lo que necesitas para usarlo

- **Claude Code.** Viene en la app de escritorio de Claude (pestaña Code) y necesita una cuenta de pago de Claude.
- **Node.js 20 o más nuevo** para la sala. Si no lo tienes, pídele a Claude Code que lo instale y aprueba los permisos que te pida.
- **La carpeta del taller** en tu computador.

## Cómo empezar sin saber de código

1. Abre la app de escritorio de Claude y entra a la pestaña **Code**.
2. Elige la carpeta `taller-rick-rubin` como carpeta de trabajo.
3. Escribe `/rick` y lo que te tiene trabado. La sala se abre sola.

Si `/rick` no aparece, revisa que abriste Claude Code **dentro** de la carpeta `taller-rick-rubin` y no en otra.

## ¿Y el Roast Room?

Pasa lo mismo: también es una sala que mira mientras Claude Code trabaja en tu computador. Funciona en Claude Code y no en el chat normal.
