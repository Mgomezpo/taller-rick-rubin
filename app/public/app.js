// La sala del Taller. Reproduce una charla con Rick: en vivo mientras Claude Code la escribe, o grabada.
const $ = (id) => document.getElementById(id);
const ESTATICA = document.querySelector('meta[name="taller-fuente"]')?.content === "estatica";
const BASE = ESTATICA ? "datos/" : "/api/";
const url = {
  sesiones: () => (ESTATICA ? `${BASE}sesiones.json` : `${BASE}sesiones`),
  sesion: (id) => (ESTATICA ? `${BASE}${encodeURIComponent(id)}.json` : `${BASE}sesion/${encodeURIComponent(id)}`),
  principios: () => (ESTATICA ? `${BASE}principios.json` : `${BASE}principios`),
};
const QUIETO = matchMedia("(prefers-reduced-motion: reduce)").matches;
const INCRUSTADA = window.self !== window.top;

/** Lleva un elemento a la vista. Dentro de un iframe solo mueve esta página, nunca la de afuera. */
function mostrar(el, block = "center", suave = !(QUIETO || ver.saltar)) {
  if (!el) return;
  const behavior = suave ? "smooth" : "auto";
  if (!INCRUSTADA) return el.scrollIntoView({ block, behavior });
  const caja = el.closest(".rick-habla");
  if (caja && caja.scrollHeight > caja.clientHeight) caja.scrollTo({ top: caja.scrollHeight, behavior });
  const r = el.getBoundingClientRect();
  if (block === "nearest" && r.top >= 0 && r.bottom <= innerHeight) return;
  const top = block === "start" ? scrollY + r.top - 72 : scrollY + r.top - (innerHeight - Math.min(r.height, innerHeight)) / 2;
  window.scrollTo({ top: Math.max(0, top), behavior });
}

let PRINCIPIOS = {};
let S = null; // la sesión abierta (los archivos que existen hasta ahora)
let ver = { id: null, token: 0, vel: 1, saltar: false, restaurados: new Set(), visibles: new Set(), centro: false, intocable: false, ultima: false, terminado: false };
const esperando = new Set(); // resolvedores que esperan datos nuevos en vivo

// ---------- utilidades ----------
const json = async (u) => { const r = await fetch(u, { cache: "no-store" }); if (!r.ok) throw new Error(`${r.status} ${u}`); return r.json(); };
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function aviso(t) { const el = $("toast"); el.textContent = t; el.hidden = false; clearTimeout(aviso.t); aviso.t = setTimeout(() => (el.hidden = true), 2600); }
class Cancelado extends Error {}
function vigente(tk) { if (tk !== ver.token) throw new Cancelado(); }
function pausa(ms, tk) {
  vigente(tk);
  if (ver.saltar || QUIETO) return Promise.resolve();
  return new Promise((ok) => setTimeout(ok, ms / ver.vel)).then(() => vigente(tk));
}
/** En vivo: espera hasta que la sesión tenga `clave` (o que se cumpla la condición). */
async function hasta(cond, tk) {
  while (!cond()) {
    vigente(tk);
    await new Promise((ok) => { esperando.add(ok); setTimeout(ok, 4000); });
    vigente(tk);
  }
}
const capitulo = (c) => { const k = String(Number(c.capitulo) || ""); const p = PRINCIPIOS[k]; return { n: k, en: p?.en || c.principio || "", es: p?.es || "" }; };

async function reproducir(id, { vivo = false } = {}) {
  const tk = ++ver.token;
  ver = { ...ver, id, token: tk, saltar: false, terminado: false };
  try {
    S = await json(url.sesion(id));
  } catch { aviso("No pude abrir esa sesión."); return mostrarPortada(); }
  vigente(tk);
  if (!S.charla) { aviso("Esa sesión no es una charla con Rick."); return mostrarPortada(); }
  if (!ESTATICA) history.replaceState(null, "", `#s=${encodeURIComponent(id)}`);
  return reproducirCharla(tk, vivo);
}

let actual = null; // { q, a, cita, caps }
let leidosVistos = []; // capítulos ya mostrados por dentro (números como texto)
let pensandoDesde = 0;
const sala = () => $("charla");
const leidosDe = (e) => e?.leidos || e?.capitulos || [];
function entrarAura({ reposo = false } = {}) {
  document.body.classList.add("modo-charla");
  sala().hidden = false;
  sala().className = `aura-sala${reposo ? " reposo" : ""}`;
  $("comoBtn").classList.toggle("destacado", reposo);
  $("auraPregunta").textContent = "";
  $("charlaEstado").textContent = "";
  limpiarRespuesta();
  $("turnos").innerHTML = "";
  limpiarLectura();
  actual = null;
}
const nombreCap = (c) => { const p = capitulo(c); return `Cap. ${p.n} · ${p.en}`; };
function limpiarRespuesta() {
  $("auraRespuesta").innerHTML = "";
  $("auraCita").hidden = true;
  $("auraCita").innerHTML = "";
  $("auraCap").textContent = "";
}

// El libro como red: los 78 capítulos en un anillo, unidos por lo que comparten.
const CAPS = Array.from({ length: 78 }, (_, i) => i + 3);
const posCap = (n, r = 410) => { const a = -Math.PI / 2 + ((n - 3) / 78) * Math.PI * 2; return [500 + r * Math.cos(a), 500 + r * Math.sin(a)]; };
let grafoListo = false;
function dibujarGrafo() {
  if (grafoListo) return;
  grafoListo = true;
  const f = (x) => x.toFixed(1);
  let aristas = "", nodos = "";
  const hechas = new Set();
  for (const n of CAPS) {
    for (const v of PRINCIPIOS[n]?.vecinos || []) {
      const k = `${Math.min(n, v)}-${Math.max(n, v)}`;
      if (hechas.has(k)) continue;
      hechas.add(k);
      const [x1, y1] = posCap(n), [x2, y2] = posCap(v);
      const cx = 500 + ((x1 + x2) / 2 - 500) * 0.35, cy = 500 + ((y1 + y2) / 2 - 500) * 0.35;
      aristas += `<path class="arista" data-a="${n}" data-b="${v}" d="M${f(x1)} ${f(y1)} Q${f(cx)} ${f(cy)} ${f(x2)} ${f(y2)}"/>`;
    }
    const [x, y] = posCap(n), [lx, ly] = posCap(n, 452);
    nodos += `<g class="nodo" data-n="${n}"><circle cx="${f(x)}" cy="${f(y)}"/><text x="${f(lx)}" y="${f(ly)}">${n}</text></g>`;
  }
  $("grafo").innerHTML = `<g>${aristas}</g><path class="camino" id="camino" d=""/><g>${nodos}</g>`;
}
function limpiarLectura() {
  leidosVistos = [];
  $("leidosLista").innerHTML = "";
  $("lecturaNum").textContent = "";
  $("lecturaEn").textContent = "";
  $("lecturaEs").textContent = "";
  if (!grafoListo) return;
  $("grafo").querySelectorAll(".encendido, .visto").forEach((x) => x.classList.remove("encendido", "visto"));
  $("camino").setAttribute("d", "");
}
// Lo negro nace del punto: se mide dónde está el punto dentro de la sala.
function centroPunto() {
  const r = document.querySelector("#aura .rick-punto").getBoundingClientRect();
  if (!r.width) return;
  // La pantalla negra cubre la ventana (fija): el círculo nace del punto, en coordenadas de la ventana.
  sala().style.setProperty("--px", `${r.left + r.width / 2}px`);
  sala().style.setProperty("--py", `${r.top + r.height / 2}px`);
}
async function entrarAlLibro(tk) {
  if (sala().classList.contains("adentro")) return;
  const falta = 3200 - (Date.now() - pensandoDesde); // que se le vea correr un rato
  if (falta > 0) await pausa(falta, tk);
  dibujarGrafo();
  centroPunto();
  sala().classList.add("adentro");
  await pausa(1500, tk);
}
async function leerCapitulo(c, tk) {
  const p = capitulo(c);
  if (!p.n || leidosVistos.includes(p.n)) return;
  leidosVistos.push(p.n);
  $("lecturaNum").textContent = p.n;
  $("lecturaEn").textContent = p.en;
  $("lecturaEs").textContent = p.es;
  const cap = $("lecturaCap");
  cap.classList.remove("nuevo"); void cap.offsetWidth; cap.classList.add("nuevo");
  const g = $("grafo");
  g.querySelectorAll(".nodo.encendido").forEach((x) => { x.classList.remove("encendido"); x.classList.add("visto"); });
  g.querySelector(`.nodo[data-n="${p.n}"]`)?.classList.add("encendido");
  g.querySelectorAll(".arista.encendido").forEach((x) => x.classList.remove("encendido"));
  g.querySelectorAll(`.arista[data-a="${p.n}"], .arista[data-b="${p.n}"]`).forEach((x) => x.classList.add("encendido"));
  $("camino").setAttribute("d", leidosVistos.map((n, i) => { const [x, y] = posCap(Number(n)); return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`; }).join(" "));
  const li = document.createElement("li");
  li.textContent = `${p.n} · ${p.en}`;
  $("leidosLista").appendChild(li);
  $("charlaEstado").textContent = `Leyendo · ${nombreCap(c)}`;
  await pausa(2400, tk);
}
// ¿Hay algo del estado que todavía no se mostró?
function pendiente(e) {
  if (e?.fase !== "leyendo") return false;
  return leidosDe(e).some((c) => !leidosVistos.includes(capitulo(c).n));
}
async function mostrarEstado(e, tk) {
  await entrarAlLibro(tk);
  for (const c of leidosDe(e)) await leerCapitulo(c, tk);
}
function guardarEnHistoria() {
  if (!actual || !actual.a) return;
  const li = document.createElement("li");
  const lineas = actual.a.split("\n").map((l) => (actual.cita && esCita(l, actual.cita) ? `<p class="c">${esc(actual.cita)}</p>` : `<p class="a">${esc(l)}</p>`)).join("");
  const citaAparte = actual.cita && !actual.citaEnTexto ? `<p class="c">${esc(actual.cita)}</p>` : "";
  li.innerHTML = `<p class="q">${esc(actual.q)}</p>${lineas}${citaAparte}${actual.caps ? `<p class="k">${esc(actual.caps)}</p>` : ""}`;
  $("turnos").appendChild(li);
}
async function reproducirCharla(tk, vivo) {
  entrarAura();
  if (!vivo) $("charlaEstado").textContent = "Charla grabada";
  let i = 0;
  try {
    for (;;) {
      const turnos = S.charla?.turnos || [];
      if (i < turnos.length) {
        const t = turnos[i++];
        if (t.quien === "rick") await turnoRick(t, tk); else await turnoTu(t, tk, i === turnos.length);
        continue;
      }
      const e = S.charla?.estado;
      if (turnos.at(-1)?.quien === "tu" && pendiente(e)) { await mostrarEstado(e, tk); continue; }
      const firma = JSON.stringify(e || {});
      await hasta(() => (S.charla?.turnos?.length || 0) > i || JSON.stringify(S.charla?.estado || {}) !== firma, tk);
    }
  } catch (e) {
    if (!(e instanceof Cancelado)) { console.error(e); aviso("Algo falló al mostrar la charla."); }
  }
}
async function turnoTu(t, tk, esElUltimo) {
  guardarEnHistoria();
  actual = { q: t.texto || "", a: "", cita: "", caps: "" };
  sala().classList.remove("reposo", "respondio", "adentro");
  $("comoBtn").classList.remove("destacado");
  limpiarLectura();
  limpiarRespuesta();
  $("auraPregunta").textContent = t.texto || "";
  sala().classList.add("pensando");
  pensandoDesde = Date.now();
  $("charlaEstado").textContent = "Rick busca en el libro";
  if (!INCRUSTADA) window.scrollTo({ top: 0, behavior: QUIETO ? "auto" : "smooth" });
  if (!esElUltimo) await pausa(300, tk);
}
// Una línea es la cita si dice lo mismo, con o sin comillas.
const sinComillas = (s) => String(s || "").replace(/^[\s«"“”'‘’]+|[\s»"“”'‘’.]+$/g, "").replace(/\s+/g, " ").toLowerCase();
const esCita = (linea, cita) => { const a = sinComillas(linea), b = sinComillas(cita); return !!b && (a === b || (a.includes(b) && a.length - b.length < 12)); };
// Quita la línea final «Cap. 37 · Completion» si Rick la dejó dentro de la respuesta: la sala la pone aparte.
const sinFirma = (txt) => String(txt || "").replace(/\n+\s*Cap\.\s*\d+[^\n]*\s*$/i, "").trim();
async function turnoRick(t, tk) {
  // 1. Por dentro: termina de leer lo que falte.
  await entrarAlLibro(tk);
  for (const c of t.leidos?.length ? t.leidos : t.capitulos || []) await leerCapitulo(c, tk);
  await pausa(900, tk);
  // 2. Lo negro vuelve al punto.
  centroPunto();
  sala().classList.remove("adentro");
  await pausa(1500, tk);
  // 3. El anillo se comprime en el centro y desaparece.
  sala().classList.remove("pensando");
  sala().classList.add("respondio");
  $("charlaEstado").textContent = "";
  const usados = t.capitulos?.length ? t.capitulos : (t.leidos || []).slice(0, 1);
  const p0 = capitulo(usados[0] || {});
  await pausa(1700, tk);
  if (!INCRUSTADA) window.scrollTo({ top: 0, behavior: QUIETO ? "auto" : "smooth" });
  if ($("turnos").children.length) mostrar($("auraPregunta"), "start");
  // 4. La respuesta, en tinta, línea por línea.
  const lineas = sinFirma(t.respuesta).split(/\n\s*\n|\n/).map((x) => x.trim()).filter(Boolean);
  // Si Rick cita dentro del texto, la cita se dibuja ahí mismo, a mano y con la barra.
  const cita = String(t.cita?.texto || "").trim();
  let citaEnTexto = false;
  for (const l of lineas) {
    let el;
    if (cita && esCita(l, cita)) {
      el = document.createElement("figure");
      el.className = "cita";
      el.innerHTML = `<blockquote>${esc(cita)}</blockquote>`;
      citaEnTexto = true;
    } else {
      el = document.createElement("p");
      el.textContent = l;
    }
    $("auraRespuesta").appendChild(el);
    mostrar(el, "nearest");
    await pausa(Math.min(2600, 800 + l.length * 18), tk);
  }
  if (cita && !citaEnTexto) {
    $("auraCita").innerHTML = `<blockquote>${esc(cita)}</blockquote>`;
    $("auraCita").hidden = false;
    mostrar($("auraCita"), "nearest");
    await pausa(1800, tk);
  }
  const caps = usados.map(nombreCap).join(" · ");
  $("auraCap").textContent = caps;
  mostrar($("auraCap"), "nearest");
  if (actual) Object.assign(actual, { a: lineas.join("\n"), cita, citaEnTexto, caps });
}

// ---------- lo que queda ----------
async function listar() { try { return ((await json(url.sesiones())).sesiones || []).filter((s) => s.modo === "charla"); } catch { return []; } }
// Sin sesión abierta: Rick en silencio alrededor del libro.
function mostrarPortada() {
  ver.token++;
  S = null;
  entrarAura({ reposo: true });
  if (!ESTATICA) history.replaceState(null, "", location.pathname);
}
async function abrirSesiones() {
  const lista = await listar();
  $("sesionesLista").innerHTML = lista.length
    ? lista.map((s) => `<li><button type="button" data-id="${esc(s.id)}"><span class="t">${esc(s.titulo)}</span><span class="m">${esc(`Charla con Rick · ${Math.ceil(s.turnos / 2)} ${s.turnos > 2 ? "preguntas" : "pregunta"}`)} · ${esc(s.fecha)}</span></button></li>`).join("")
    : `<li class="suave">Todavía no hay sesiones. Escribe /rick en Claude Code.</li>`;
  $("sesionesDlg").showModal();
}
$("sesionesLista").addEventListener("click", (e) => { const b = e.target.closest("button[data-id]"); if (b) { $("sesionesDlg").close(); reproducir(b.dataset.id); } });
$("sesionesBtn").addEventListener("click", abrirSesiones);
$("comoBtn").addEventListener("click", () => $("comoDlg").showModal());
$("inicioBtn").addEventListener("click", mostrarPortada);

// ---------- el inicio: copiar el comando y los ejemplos ----------
const BLOQUEOS = [
  "Edito el mismo video una y otra vez y nunca siento que está listo",
  "Tengo muchas ideas y no termino ninguna",
  "Veo lo que publican otros y siento que lo mío no vale",
  "Perdí las ganas de crear",
];
async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); aviso("Copiado. Pégalo en Claude Code."); }
  catch { aviso(`Escribe en Claude Code: ${texto}`); }
}
$("copiarCmd").addEventListener("click", () => copiar("/rick "));
$("ejemplos").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.id) { $("comoDlg").close(); return reproducir(b.dataset.id); }
  copiar(`/rick ${b.dataset.texto}`);
});
$("verGrabada").addEventListener("click", () => { if ($("verGrabada").dataset.id) { $("comoDlg").close(); reproducir($("verGrabada").dataset.id); } });
function conexion(viva) {
  const el = $("conexion");
  el.hidden = false;
  el.classList.toggle("caida", !viva);
  el.textContent = viva ? "Sala conectada. Lo que le escribas a Rick aparece aquí." : "La sala perdió la conexión. Vuelve a abrirla con /rick o npm start.";
}

function escucharVivo() {
  if (ESTATICA || !window.EventSource) return;
  const es = new EventSource("/api/vivo");
  es.onopen = () => conexion(true);
  es.onerror = () => conexion(false);
  es.onmessage = async (m) => {
    const ev = JSON.parse(m.data);
    if (ev.tipo !== "cambio") return;
    if (S && ev.id === S.id) {
      const nuevo = await json(url.sesion(ev.id)).catch(() => null);
      if (nuevo && S && nuevo.id === S.id) { Object.assign(S, nuevo); esperando.forEach((f) => f()); esperando.clear(); }
      return;
    }
    const nueva = await json(url.sesion(ev.id)).catch(() => null);
    if (!nueva || !nueva.charla || nueva.etapa === "queda" || !(nueva.charla.turnos || []).length) return;
    // Una charla nueva en vivo manda: reemplaza lo que se esté mirando.
    reproducir(ev.id, { vivo: true });
  };
}

// ---------- arranque ----------
(async function arrancar() {
  PRINCIPIOS = await json(url.principios()).catch(() => ({}));
  if (ESTATICA) {
    const lista = await listar();
    $("ejemplosRotulo").textContent = "Mira cómo responde. Charlas grabadas:";
    $("ejemplos").innerHTML = lista.map((s) => `<button type="button" data-id="${esc(s.id)}">${esc(s.titulo)}</button>`).join("");
    const pedida = new URLSearchParams(location.search).get("s");
    if (pedida && lista.some((s) => s.id === pedida)) return reproducir(pedida);
    return mostrarPortada();
  }
  escucharVivo();
  addEventListener("hashchange", () => {
    const id = decodeURIComponent((location.hash.match(/s=([^&]+)/) || [])[1] || "");
    if (id && id !== ver.id) reproducir(id);
  });
  const pedida = decodeURIComponent((location.hash.match(/s=([^&]+)/) || [])[1] || "");
  const lista = await listar();
  $("ejemplos").innerHTML = BLOQUEOS.map((t) => `<button type="button" data-texto="${esc(t)}">${esc(t)}</button>`).join("");
  const grabada = lista.find((s) => s.ejemplo) || lista[0];
  if (grabada) { $("verGrabada").dataset.id = grabada.id; $("verGrabada").hidden = false; }
  if (pedida && lista.some((s) => s.id === pedida)) return reproducir(pedida);
  const vivo = lista.find((s) => s.etapa !== "queda" && Date.now() - s.actualizado < 10 * 60 * 1000);
  if (vivo) return reproducir(vivo.id, { vivo: true });
  mostrarPortada();
})();
