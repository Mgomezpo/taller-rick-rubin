// Copia tu propia copia del libro a libro/ para que Rick lea los capítulos al responder.
// Uso: node scripts/traer-libro.mjs <carpeta-con-los-capitulos>
// Acepta .md, .txt y .pdf. libro/ no se sube nunca (está en .gitignore). No compartas tu copia.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const origen = process.argv[2];
if (!origen || !fs.existsSync(origen)) { console.error("Uso: node scripts/traer-libro.mjs <carpeta-con-los-capitulos>"); process.exit(2); }
const LIBRO = path.join(RAIZ, "libro");
fs.mkdirSync(LIBRO, { recursive: true });
let n = 0;
for (const f of fs.readdirSync(origen)) {
  if (!/\.(md|txt|pdf)$/i.test(f)) continue;
  fs.copyFileSync(path.join(origen, f), path.join(LIBRO, f));
  n++;
}
console.log(n ? `Listo: ${n} archivos en libro/. Rick los lee al responder.` : "No encontré archivos .md, .txt o .pdf en esa carpeta.");
