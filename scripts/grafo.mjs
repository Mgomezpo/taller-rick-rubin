// Arma cerebro/grafo.json: qué capítulos del libro se tocan entre sí.
// Solo guarda números de capítulo (ningún texto del libro). Rick lo usa para leer alrededor del capítulo
// principal, y la sala para dibujar el libro como una red mientras Rick lee.
// Uso: node scripts/grafo.mjs <carpeta de conceptos de Rick V2>
//   Cada nota de concepto trae `fuente_primaria: "[[_canon/37_completion]]"` y una lista «Conceptos Relacionados».
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const carpeta = process.argv[2];
if (!carpeta) { console.error("Uso: node scripts/grafo.mjs <carpeta de conceptos>"); process.exit(2); }

const notas = fs.readdirSync(carpeta).filter((f) => f.endsWith(".md"));
const capDe = new Map(); // nombre del concepto → número de capítulo
const enlaces = new Map(); // nombre → [nombres relacionados]
const norma = (s) => s.normalize("NFKD").replace(/[’']/g, "'").toLowerCase().trim();
for (const f of notas) {
  const md = fs.readFileSync(path.join(carpeta, f), "utf8");
  const n = (md.match(/fuente_primaria:\s*"\[\[_canon\/(\d+)_/) || [])[1];
  if (!n) continue;
  const nombre = norma(f.replace(/\.md$/, ""));
  capDe.set(nombre, Number(n));
  const bloque = (md.split(/^## Conceptos Relacionados/m)[1] || "").split(/^## /m)[0];
  enlaces.set(nombre, [...bloque.matchAll(/\[\[([^\]|]+)/g)].map((m) => norma(m[1])));
}
const aristas = new Set();
for (const [nombre, rel] of enlaces) {
  const a = capDe.get(nombre);
  for (const r of rel) {
    const b = capDe.get(r);
    if (!b || b === a) continue;
    aristas.add([Math.min(a, b), Math.max(a, b)].join("-"));
  }
}
// Solo los capítulos que están en el índice del taller (03 a 80).
const lista = [...aristas].map((x) => x.split("-").map(Number)).filter(([a, b]) => a >= 3 && b <= 80).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
fs.writeFileSync(path.join(RAIZ, "cerebro", "grafo.json"), JSON.stringify({ nota: "Capítulos de The Creative Act que se tocan entre sí. Solo números; ningún texto del libro.", aristas: lista }) + "\n");
console.log(`Grafo: ${capDe.size} capítulos, ${lista.length} conexiones → cerebro/grafo.json`);
