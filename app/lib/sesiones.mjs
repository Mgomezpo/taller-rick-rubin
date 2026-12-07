// Lectura de sesiones y del índice de principios. Lo usan la sala (server.mjs) y la exportación web.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const SESIONES = path.join(RAIZ, "sesiones");
const ARCHIVOS = ["taller.json", "obra.md", "escucha.json", "respuesta.json", "poda.json", "ultima.json", "queda.json", "charla.json"];

const valido = (id) => /^[\w.-]+$/.test(id) && ["obra.md", "charla.json"].some((n) => fs.existsSync(path.join(SESIONES, id, n)));
const leer = (dir, n) => { try { return fs.readFileSync(path.join(dir, n), "utf8"); } catch { return null; } };
const json = (dir, n) => { const t = leer(dir, n); if (!t) return null; try { return JSON.parse(t); } catch { return null; } };

/** La etapa de una sesión según los archivos que ya existen. */
export function etapa(s) {
  if (s.charla) return "charla";
  if (s.queda) return "queda";
  if (s.ultima) return "ultima";
  if (s.poda) return "poda";
  if (s.respuesta) return "respuesta";
  if (s.escucha) return "escucha";
  return "obra";
}

export function leerSesion(id) {
  if (!valido(id)) return null;
  const dir = path.join(SESIONES, id);
  const s = {
    id,
    taller: json(dir, "taller.json") || {},
    obra: (leer(dir, "obra.md") || "").replace(/\r\n?/g, "\n"),
    escucha: json(dir, "escucha.json"),
    respuesta: json(dir, "respuesta.json"),
    poda: json(dir, "poda.json"),
    ultima: json(dir, "ultima.json"),
    queda: json(dir, "queda.json"),
    charla: json(dir, "charla.json"),
  };
  s.etapa = etapa(s);
  s.actualizado = Math.max(0, ...ARCHIVOS.map((n) => { try { return fs.statSync(path.join(dir, n)).mtimeMs; } catch { return 0; } }));
  return s;
}

/** Cambia cuando cambia cualquier archivo de la sesión. */
export function firma(id) {
  const dir = path.join(SESIONES, id);
  return ARCHIVOS.map((n) => { try { const st = fs.statSync(path.join(dir, n)); return `${st.size}:${st.mtimeMs}`; } catch { return "-"; } }).join("|");
}

export function listarSesiones() {
  if (!fs.existsSync(SESIONES)) return [];
  return fs.readdirSync(SESIONES)
    .filter(valido)
    .map((id) => {
      const s = leerSesion(id);
      return { id, modo: s.charla ? "charla" : "taller", turnos: s.charla?.turnos?.length || 0, titulo: s.taller.titulo || id, tipo: s.taller.tipo || "", autor: s.taller.autor || "", fecha: s.taller.fecha || id.slice(0, 10), etapa: s.etapa, stats: s.queda?.stats || null, ejemplo: Boolean(s.taller.ejemplo), actualizado: s.actualizado };
    })
    .sort((a, b) => b.actualizado - a.actualizado);
}

/** Índice de capítulos desde cerebro/principios.md: { "47": { en, es, pregunta } }. */
export function principios() {
  const md = leer(path.join(RAIZ, "cerebro"), "principios.md") || "";
  const out = {};
  for (const bloque of md.split(/\n(?=## )/)) {
    const m = bloque.match(/^## (\d+) · (.+?) · (.+)$/m);
    if (!m) continue;
    const pregunta = (bloque.match(/\*\*Pregunta de Rick:\*\*\s*(.+)/) || [])[1] || "";
    out[String(Number(m[1]))] = { en: m[2].trim(), es: m[3].trim(), pregunta: pregunta.trim(), vecinos: [] };
  }
  // El grafo: qué capítulos se tocan entre sí (cerebro/grafo.json, solo números).
  let grafo = null;
  try { grafo = JSON.parse(leer(path.join(RAIZ, "cerebro"), "grafo.json") || "null"); } catch { grafo = null; }
  for (const [a, b] of grafo?.aristas || []) {
    if (out[a] && out[b]) { out[a].vecinos.push(b); out[b].vecinos.push(a); }
  }
  return out;
}
