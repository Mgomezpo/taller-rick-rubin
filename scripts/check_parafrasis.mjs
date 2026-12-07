#!/usr/bin/env node
// El cerebro de Rick son notas propias, no el libro. Este script lo comprueba:
// ninguna secuencia de N palabras seguidas (6 por defecto) del cerebro puede aparecer en el libro.
// No incluimos el libro en este repositorio. Si tienes tu propio texto de The Creative Act en
// archivos .md o .txt, pásale la carpeta:
//   node scripts/check_parafrasis.mjs --libro <carpeta con el texto del libro> [--n 6]
// Revisa todo lo que Rick lee: cerebro/*.md y .claude/agents/rick-rubin.md.
// Los encabezados (## …) se ignoran: llevan el título del capítulo en inglés a propósito.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const val = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const libro = val("--libro");
const N = Number(val("--n", 6));
if (!libro) {
  console.error("Uso: node scripts/check_parafrasis.mjs --libro <carpeta con el texto del libro> [--n 6]");
  process.exit(2);
}

const palabras = (s) => String(s).normalize("NFC").toLowerCase().replace(/[’‘]/g, "'").split(/[^\p{L}\p{N}']+/u).filter(Boolean);
const leerTodo = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name);
  if (e.isDirectory()) return leerTodo(p);
  return /\.(md|txt)$/i.test(e.name) ? [p] : [];
});

const tejas = new Set();
for (const f of leerTodo(path.resolve(libro))) {
  const w = palabras(fs.readFileSync(f, "utf8"));
  for (let i = 0; i + N <= w.length; i++) tejas.add(w.slice(i, i + N).join(" "));
}
if (!tejas.size) { console.error("No encontré texto del libro en esa carpeta."); process.exit(2); }

const revisar = [
  ...fs.readdirSync(path.join(RAIZ, "cerebro")).filter((f) => f.endsWith(".md")).map((f) => path.join(RAIZ, "cerebro", f)),
  path.join(RAIZ, ".claude", "agents", "rick-rubin.md"),
].filter((f) => fs.existsSync(f));

let total = 0;
for (const f of revisar) {
  // El título del libro se nombra a propósito (es una referencia, no una copia): se quita antes de comparar.
  const lineas = fs.readFileSync(f, "utf8").replace(/The Creative Act:?\s*A Way of Being/gi, " ").split(/\r?\n/).filter((l) => !/^\s*#/.test(l));
  const w = palabras(lineas.join("\n"));
  const hallazgos = new Set();
  for (let i = 0; i + N <= w.length; i++) {
    const t = w.slice(i, i + N).join(" ");
    if (tejas.has(t)) hallazgos.add(t);
  }
  total += hallazgos.size;
  console.log(`${hallazgos.size ? "✗" : "✓"} ${path.relative(RAIZ, f)}: ${hallazgos.size} secuencias de ${N} palabras iguales al libro`);
  for (const h of hallazgos) console.log(`    «${h}»`);
}
console.log(total ? `\n${total} coincidencias: reescribe esas frases con tus palabras.` : `\nCero coincidencias de ${N} palabras con el libro.`);
process.exit(total ? 1 : 0);
