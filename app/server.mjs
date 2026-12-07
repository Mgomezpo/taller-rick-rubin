// La sala del Taller: un servidor de Node sin dependencias que muestra las sesiones mientras Claude Code las escribe.
// No llama a ninguna IA: solo lee la carpeta sesiones/ y la sirve al navegador.
// Idea de base tomada del Roast Room de AI Automation Society (licencia MIT): la sala solo mira y reproduce archivos.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { leerSesion, listarSesiones, principios, firma, SESIONES } from "./lib/sesiones.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(AQUI, "public");
const PORT = Number(process.env.PORT) || 4740;
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".json": "application/json; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".ico": "image/x-icon" };

const enviar = (res, code, body, tipo = "application/json; charset=utf-8") => {
  res.writeHead(code, { "content-type": tipo, "cache-control": "no-store" });
  res.end(typeof body === "string" ? body : JSON.stringify(body));
};

// Vivo: un solo vigilante para todos los navegadores abiertos. Cada segundo compara la firma de cada sesión.
const oyentes = new Set();
let firmas = new Map();
function vigilar() {
  const nuevas = new Map();
  for (const s of listarSesiones()) nuevas.set(s.id, firma(s.id));
  for (const [id, f] of nuevas) {
    if (firmas.get(id) !== f) {
      const msg = `data: ${JSON.stringify({ tipo: "cambio", id })}\n\n`;
      for (const res of oyentes) res.write(msg);
    }
  }
  firmas = nuevas;
}
vigilar();
setInterval(vigilar, 900);

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const p = decodeURIComponent(url.pathname);
  try {
    if (p === "/api/sesiones") return enviar(res, 200, { sesiones: listarSesiones() });
    if (p.startsWith("/api/sesion/")) {
      const s = leerSesion(p.slice("/api/sesion/".length));
      return s ? enviar(res, 200, s) : enviar(res, 404, { error: "No existe esa sesión" });
    }
    if (p === "/api/principios") return enviar(res, 200, principios());
    if (p === "/api/vivo") {
      res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive" });
      res.write(": conectado\n\n");
      oyentes.add(res);
      const ping = setInterval(() => res.write(": ping\n\n"), 15000);
      res.on("close", () => { clearInterval(ping); oyentes.delete(res); });
      return;
    }
    const archivo = path.normalize(path.join(PUBLIC, p === "/" ? "index.html" : p));
    if (!archivo.startsWith(PUBLIC) || !fs.existsSync(archivo) || fs.statSync(archivo).isDirectory()) return enviar(res, 404, "No encontrado", "text/plain; charset=utf-8");
    res.writeHead(200, { "content-type": TIPOS[path.extname(archivo)] || "application/octet-stream", "cache-control": "no-store" });
    fs.createReadStream(archivo).pipe(res);
  } catch (e) {
    enviar(res, 500, { error: String(e.message || e) });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Taller de Rick Rubin en http://localhost:${PORT}`);
  console.log(`Sesiones: ${SESIONES}`);
  console.log("La sala solo mira. Para trabajar una pieza, abre Claude Code en esta carpeta y escribe /taller.");
});
