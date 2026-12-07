#!/usr/bin/env node
// Segunda comprobación, independiente del motor (no importa poda.mjs a propósito):
// ¿la pieza final de cada sesión tiene solo palabras del original? ¿quedaron el centro y lo intocable?
// ¿cada corte está en el texto y nombra su principio?
// Uso: node scripts/verificar.mjs [sesiones/<carpeta> ...]   (sin argumentos revisa todas las sesiones)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SESIONES = path.join(RAIZ, "sesiones");

const palabras = (s) =>
  String(s || "").normalize("NFC").toLowerCase().replace(/[’‘]/g, "'")
    .split(/[^\p{L}\p{N}']+/u).map((w) => w.replace(/^'+|'+$/g, "")).filter(Boolean);
const comparable = (s) => palabras(s).join(" ");

function revisar(dir) {
  const fallos = [];
  const leer = (n) => { try { return fs.readFileSync(path.join(dir, n), "utf8"); } catch { return null; } };
  const obra = leer("obra.md");
  const queda = JSON.parse(leer("queda.json") || "null");
  const poda = JSON.parse(leer("poda.json") || "null");
  const ultima = JSON.parse(leer("ultima.json") || "{}");
  if (!obra || !queda || !poda) return { dir, fallos: ["sesión incompleta (faltan obra.md, poda.json o queda.json)"], incompleta: true };

  // 1. Cero palabras nuevas (por cantidad).
  const bolsa = new Map();
  for (const w of palabras(obra)) bolsa.set(w, (bolsa.get(w) || 0) + 1);
  const nuevas = [];
  for (const w of palabras(queda.final)) { const k = bolsa.get(w) || 0; if (!k) nuevas.push(w); else bolsa.set(w, k - 1); }
  if (nuevas.length) fallos.push(`palabras que no están en el original: ${nuevas.join(", ")}`);

  // 2. Cada corte está en el texto y tiene principio.
  const o = comparable(obra);
  for (const c of [...(poda.cortes || []), ...(ultima.cortes || [])]) {
    if (!o.includes(comparable(c.texto))) fallos.push(`corte que no está en el texto: «${c.texto}»`);
    if (!c.capitulo && !c.principio) fallos.push(`corte sin principio: «${c.texto}»`);
  }

  // 3. El centro y lo intocable siguen en la pieza final.
  const f = comparable(queda.final);
  if (queda.centro && !f.includes(comparable(queda.centro))) fallos.push(`el centro no quedó en la pieza final: «${queda.centro}»`);
  for (const t of queda.intocable || []) if (!f.includes(comparable(t))) fallos.push(`algo intocable no quedó: «${t}»`);

  // 4. Las cifras de queda.json coinciden con el texto.
  if (queda.stats?.palabras_despues !== palabras(queda.final).length) fallos.push("el conteo de palabras finales no coincide");
  if (queda.stats?.palabras_antes !== palabras(obra).length) fallos.push("el conteo de palabras originales no coincide");
  return { dir, fallos, stats: queda.stats };
}

const dirs = process.argv.slice(2).length
  ? process.argv.slice(2)
  : (fs.existsSync(SESIONES) ? fs.readdirSync(SESIONES).map((d) => path.join(SESIONES, d)).filter((d) => fs.existsSync(path.join(d, "queda.json"))) : []);
if (!dirs.length) { console.log("No hay sesiones terminadas para verificar."); process.exit(0); }

let mal = 0;
for (const d of dirs) {
  const r = revisar(d);
  const nombre = path.basename(d);
  if (r.fallos.length) {
    mal++;
    console.log(`✗ ${nombre}`);
    for (const x of r.fallos) console.log(`   ${x}`);
  } else {
    console.log(`✓ ${nombre}: ${r.stats.palabras_antes} → ${r.stats.palabras_despues} palabras (${r.stats.porcentaje} %), 0 palabras nuevas`);
  }
}
process.exit(mal ? 1 : 0);
