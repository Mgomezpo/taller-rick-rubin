#!/usr/bin/env node
// Arma "lo que queda" de una sesión del Taller y escribe queda.json (el último archivo: la sala lo toma como el final).
// Uso: node scripts/componer.mjs sesiones/<carpeta> [--revisar]
//   --revisar  solo comprueba la poda y muestra el resultado; no escribe nada.
// Sale con código 1 si la poda rompe una regla (palabra nueva, corte que no está en el texto,
// corte sobre lo intocable o el centro, cortes que se pisan, corte sin principio).
import fs from "node:fs";
import path from "node:path";
import { componer } from "../app/public/lib/poda.mjs";

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith("--"));
const revisar = args.includes("--revisar");
if (!dir) {
  console.error("Uso: node scripts/componer.mjs sesiones/<carpeta> [--revisar]");
  process.exit(2);
}
const leer = (n) => { try { return fs.readFileSync(path.join(dir, n), "utf8"); } catch { return null; } };
const json = (n) => { const t = leer(n); if (!t) return null; try { return JSON.parse(t); } catch (e) { console.error(`${n} no es JSON válido: ${e.message}`); process.exit(1); } };

const obra = leer("obra.md");
if (!obra) { console.error(`No encuentro ${path.join(dir, "obra.md")}`); process.exit(1); }
const escucha = json("escucha.json") || {};
const respuesta = json("respuesta.json") || {};
const poda = json("poda.json");
const ultima = json("ultima.json") || {};
if (!poda) { console.error("Falta poda.json"); process.exit(1); }

const r = componer(obra, { poda, ultima, centro: escucha.centro, intocable: respuesta.intocable || [] });

for (const a of r.avisos) console.log(`aviso: ${a}`);
if (r.errores.length) {
  for (const e of r.errores) console.error(`ERROR: ${e}`);
  console.error("\nLa poda no cumple las reglas del Taller. Corrige poda.json o ultima.json y vuelve a correr.");
  process.exit(1);
}

const s = r.stats;
console.log(`\nLo que queda (${s.palabras_antes} → ${s.palabras_despues} palabras, ${s.porcentaje} %, ${s.cortes_aplicados} cortes, ${s.movimientos} movimientos, ${s.palabras_nuevas} palabras nuevas):\n`);
console.log(r.final);
if (revisar) process.exit(0);

const queda = {
  final: r.final,
  stats: s,
  cortes: r.cortes.map(({ activo, ...c }) => c),
  centro: escucha.centro || "",
  intocable: respuesta.intocable || [],
  verificado: true,
  regla: "La pieza final solo tiene palabras del texto original. Rick quita y mueve; nunca escribe.",
  fecha: new Date().toISOString(),
};
fs.writeFileSync(path.join(dir, "queda.json"), JSON.stringify(queda, null, 2) + "\n");
console.log(`\nEscrito ${path.join(dir, "queda.json")}`);
