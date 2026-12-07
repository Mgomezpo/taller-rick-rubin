// Exporta la sala como página estática: las sesiones de ejemplo se reproducen sin servidor.
// Uso: node scripts/exportar-web.mjs <carpeta-destino>
// Copia app/public, cambia la fuente a "estatica" y escribe datos/*.json.
// Solo exporta sesiones marcadas "ejemplo": true en taller.json y ya terminadas (con queda.json).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { leerSesion, listarSesiones, principios } from "../app/lib/sesiones.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const destino = process.argv[2];
if (!destino) { console.error("Uso: node scripts/exportar-web.mjs <carpeta-destino>"); process.exit(2); }
const DEST = path.resolve(destino);

fs.rmSync(DEST, { recursive: true, force: true });
fs.cpSync(path.join(RAIZ, "app", "public"), DEST, { recursive: true });

const html = path.join(DEST, "index.html");
const original = fs.readFileSync(html, "utf8");
const cambiado = original.replace('<meta name="taller-fuente" content="api">', '<meta name="taller-fuente" content="estatica">');
if (cambiado === original) { console.error("No encontré la marca de fuente en index.html"); process.exit(1); }
fs.writeFileSync(html, cambiado);

const datos = path.join(DEST, "datos");
fs.mkdirSync(datos, { recursive: true });
const lista = listarSesiones().filter((s) => s.ejemplo && (s.etapa === "queda" || s.etapa === "charla"));
if (!lista.length) { console.error("No hay sesiones de ejemplo terminadas para exportar."); process.exit(1); }
for (const s of lista) {
  const completa = leerSesion(s.id);
  delete completa.actualizado;
  fs.writeFileSync(path.join(datos, `${s.id}.json`), JSON.stringify(completa));
}
// Orden estable para la web: la más cuidada primero.
const orden = ["2026-12-07-la-obsesion", "2026-12-07-ia-y-marketing-mediocre", "2026-12-07-como-llegue-aqui"];
lista.sort((a, b) => (orden.indexOf(a.id) + 1 || 99) - (orden.indexOf(b.id) + 1 || 99));
fs.writeFileSync(path.join(datos, "sesiones.json"), JSON.stringify({ sesiones: lista.map(({ actualizado, ...s }) => s) }));
// Del índice solo van los títulos de capítulo, no las notas.
const p = principios();
fs.writeFileSync(path.join(datos, "principios.json"), JSON.stringify(Object.fromEntries(Object.entries(p).map(([k, v]) => [k, { en: v.en, es: v.es, vecinos: v.vecinos }]))));

console.log(`Sala estática en ${DEST}`);
console.log(`Sesiones: ${lista.map((s) => s.id).join(", ")}`);
