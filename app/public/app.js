// La sala del Taller. Reproduce una sesión (en vivo mientras Claude Code la escribe, o grabada)
// y arma "lo que queda" con el mismo motor que usa el script (lib/poda.mjs).
import { componer, palabras } from "./lib/poda.mjs";

const $ = (id) => document.getElementById(id);
const ESTATICA = document.querySelector('meta[name="taller-fuente"]')?.content === "estatica";
const BASE = ESTATICA ? "datos/" : "/api/";
const url = {
  sesiones: () => (ESTATICA ? `${BASE}sesiones.json` : `${BASE}sesiones`),
  sesion: (id) => (ESTATICA ? `${BASE}${encodeURIComponent(id)}.json` : `${BASE}sesion/${encodeURIComponent(id)}`),
  principios: () => (ESTATICA ? `${BASE}principios.json` : `${BASE}principios`),
};
const QUIETO = matchMedia("(prefers-reduced-motion: reduce)").matches;
const PASOS = ["escucha", "respuesta", "poda", "ultima", "queda"];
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
const chip = (c) => { const p = capitulo(c); return `<span class="chip">Cap. ${esc(p.n)} <b>${esc(p.en)}</b>${p.es ? ` · ${esc(p.es)}` : ""}</span>`; };
const ETIQUETA = { corte: "Fuera", duda: "¿Lo necesitas?", mover: "Muévelo" };
const destino = (c) => (c.a === "final" ? "al final" : typeof c.a === "object" ? "más adelante" : "al inicio");

// ---------- cálculo ----------
function resultado(restaurados = ver.restaurados) {
  if (!S) return null;
  return componer(S.obra, { poda: S.poda, ultima: S.ultima, centro: S.escucha?.centro, intocable: S.respuesta?.intocable || [] }, restaurados);
}

// ---------- la hoja ----------
function pintarHoja() {
  const r = resultado(new Set());
  const obra = S.obra;
  const marcas = new Set([0, obra.length]);
  const rangos = [];
  if (r.centro) rangos.push({ ...r.centro, tipo: "centro" });
  for (const t of r.intocables) rangos.push({ inicio: t.inicio, fin: t.fin, tipo: "intocable" });
  for (const c of r.cortes) if (c.inicio != null) rangos.push({ inicio: c.inicio, fin: c.fin, tipo: "corte", c });
  for (const g of rangos) { marcas.add(g.inicio); marcas.add(g.fin); }
  const cortes = [...marcas].sort((a, b) => a - b);
  let html = "";
  for (let i = 0; i < cortes.length - 1; i++) {
    const a = cortes[i], b = cortes[i + 1];
    const dentro = rangos.filter((g) => g.inicio <= a && b <= g.fin);
    const cls = ["seg"];
    let data = "";
    for (const g of dentro) {
      if (g.tipo === "centro") cls.push("es-centro");
      if (g.tipo === "intocable") cls.push("es-intocable");
      if (g.tipo === "corte") { cls.push("es-corte", g.c.tipo, `ronda-${g.c.ronda}`); data = ` data-corte="${g.c.id}"`; }
    }
    html += `<span class="${cls.join(" ")}"${data}>${esc(obra.slice(a, b))}</span>`;
    const termina = rangos.find((g) => g.tipo === "corte" && g.fin === b);
    if (termina) html += `<span class="num ${termina.c.ronda === "ultima" ? "ultima" : ""} ${termina.c.tipo === "mover" ? "mover" : ""}" data-num="${termina.c.id}" aria-hidden="true">${numero(termina.c.id)}</span>`;
  }
  $("texto").innerHTML = html;
  $("margen").innerHTML = "";
  aplicarEstado();
}
function numero(id) {
  const lista = resultado(new Set()).cortes.map((c) => c.id);
  return lista.indexOf(id) + 1;
}
function aplicarEstado() {
  document.querySelectorAll(".es-centro").forEach((el) => el.classList.toggle("marcado", ver.centro));
  document.querySelectorAll(".es-intocable").forEach((el) => el.classList.toggle("marcado", ver.intocable));
  document.querySelectorAll(".es-corte").forEach((el) => {
    const id = el.dataset.corte;
    const v = ver.visibles.has(id);
    el.classList.toggle("tachado", v);
    el.classList.toggle("trazo", v);
    el.classList.toggle("activo", v);
    el.classList.toggle("devuelto", v && ver.restaurados.has(id));
    if (v) { el.setAttribute("role", "button"); el.tabIndex = 0; el.setAttribute("aria-label", `${ver.restaurados.has(id) ? "Corte devuelto" : "Cortado"}: ${el.textContent}. Activa para ${ver.restaurados.has(id) ? "volver a cortarlo" : "devolverlo"}.`); }
  });
  document.querySelectorAll(".num").forEach((el) => el.classList.toggle("visible", ver.visibles.has(el.dataset.num)));
  $("hoja").classList.toggle("ultima", ver.ultima);
  contarPalabras();
  ubicarNotas();
}
function contarPalabras() {
  if (!S) return;
  const r = resultado(new Set());
  let n = palabras(S.obra).length;
  for (const c of r.cortes) {
    if (c.tipo === "mover" || !ver.visibles.has(c.id) || ver.restaurados.has(c.id) || c.inicio == null) continue;
    n -= palabras(S.obra.slice(c.inicio, c.fin)).length;
  }
  $("cuentaPalabras").textContent = n;
}

// Notas al margen: cada una a la altura de su fragmento, sin pisarse.
const notas = new Map();
function nota(id, html, clase = "") {
  let el = notas.get(id);
  if (!el || !el.isConnected) {
    el = document.createElement("div");
    el.className = `nota ${clase}`;
    el.dataset.nota = id;
    $("margen").appendChild(el);
    notas.set(id, el);
  }
  el.innerHTML = html;
  requestAnimationFrame(() => { ubicarNotas(); el.classList.add("visible"); });
}
function ubicarNotas() {
  const margen = $("margen");
  if (!margen.offsetParent) return;
  const base = margen.getBoundingClientRect().top;
  const items = [...margen.children].map((el) => {
    const id = el.dataset.nota;
    const ancla = id === "centro" ? document.querySelector(".es-centro") : id === "intocable" ? document.querySelector(".es-intocable") : document.querySelector(`[data-corte="${id}"]`);
    return { el, y: ancla ? ancla.getBoundingClientRect().top - base : 0 };
  }).sort((a, b) => a.y - b.y);
  let piso = 0;
  for (const it of items) {
    const top = Math.max(it.y - 4, piso);
    it.el.style.top = `${top}px`;
    piso = top + it.el.offsetHeight + 12;
  }
  margen.style.minHeight = `${piso}px`;
}
addEventListener("resize", () => ubicarNotas());

// ---------- Rick ----------
// En el celular, lo último que dijo Rick flota abajo, para no perderlo mientras miras la hoja.
function subtitulo(etiqueta, texto) {
  const el = $("subtitulo");
  if (!texto) { el.hidden = true; el.innerHTML = ""; return; }
  el.innerHTML = `${etiqueta ? `<p class="mano">${esc(etiqueta)}</p>` : ""}<p>${esc(texto)}</p>`;
  el.hidden = false;
}
function estadoRick(t, escuchando = false) {
  $("rickEstado").textContent = t;
  document.querySelector(".rick").classList.toggle("escuchando", escuchando);
}
async function globo({ etiqueta, texto, clase = "", extra = "" }, tk) {
  const el = document.createElement("div");
  el.className = `globo ${clase}`;
  el.innerHTML = `${etiqueta ? `<p class="etiqueta">${esc(etiqueta)}</p>` : ""}<p class="g-texto" style="margin:0"></p>${extra}`;
  $("habla").appendChild(el);
  mostrar(el, "nearest", !QUIETO);
  const destinoTxt = el.querySelector(".g-texto");
  const palabrasG = String(texto || "").split(/(\s+)/);
  if (texto) subtitulo(etiqueta, texto);
  if (ver.saltar || QUIETO) { destinoTxt.textContent = texto; return el; }
  for (let i = 0; i < palabrasG.length; i++) {
    destinoTxt.textContent += palabrasG[i];
    if (i % 2 === 0) await pausa(34, tk);
  }
  return el;
}
function itemLista(c) {
  const li = document.createElement("li");
  li.className = `${c.ronda === "ultima" ? "ultima" : ""} ${c.tipo === "mover" ? "mover" : ""}`;
  li.dataset.corte = c.id;
  li.innerHTML = `<p class="mano">${numero(c.id)} · ${esc(c.tipo === "mover" ? `Muévelo ${destino(c)}` : ETIQUETA[c.tipo])}</p><p style="margin:.2rem 0">${esc(c.porque || "")}</p>${chip(c)}`;
  $("listaCortes").appendChild(li);
}

// ---------- pasos ----------
function marcarPaso(paso, saltados = []) {
  const i = PASOS.indexOf(paso);
  document.querySelectorAll("#pasos li").forEach((li) => {
    const k = PASOS.indexOf(li.dataset.paso);
    li.classList.toggle("hecho", k < i || (paso === "queda" && ver.terminado));
    li.classList.toggle("activo", k === i && !(paso === "queda" && ver.terminado));
    li.classList.toggle("saltado", saltados.includes(li.dataset.paso));
    if (k === i) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
  });
}

// ---------- la reproducción ----------
async function reproducir(id, { vivo = false } = {}) {
  const tk = ++ver.token;
  ver = { ...ver, id, token: tk, saltar: false, restaurados: guardados(id), visibles: new Set(), centro: false, intocable: false, ultima: false, terminado: false };
  notas.clear();
  try {
    S = await json(url.sesion(id));
  } catch { aviso("No pude abrir esa sesión."); return mostrarPortada(); }
  vigente(tk);
  if (!ESTATICA) history.replaceState(null, "", `#s=${encodeURIComponent(id)}`);
  $("portada").hidden = true;
  $("queda").hidden = true;
  if (S.charla) return reproducirCharla(tk, vivo);
  document.body.classList.remove("modo-charla");
  $("charla").hidden = true;
  $("charla").classList.remove("reposo");
  $("estudio").hidden = false;
  $("controles").hidden = false;
  $("habla").innerHTML = "";
  $("listaCortes").innerHTML = "";
  subtitulo();
  $("hojaAyuda").hidden = true;
  $("hojaTipo").textContent = [S.taller.tipo, S.taller.para].filter(Boolean).join(" · ") || "Tu pieza";
  $("hojaTitulo").textContent = S.taller.titulo || "Tu pieza";
  $("controlesInfo").textContent = vivo && S.etapa !== "queda" ? "En vivo" : "Sesión grabada";
  $("texto").classList.remove("visible");
  pintarHoja();
  marcarPaso("escucha");
  try {
    await pausa(250, tk);
    $("texto").classList.add("visible");
    $("hoja").focus({ preventScroll: true });

    // 1. Escuchar
    estadoRick("Escuchando tu pieza…", true);
    await pausa(2600, tk);
    await hasta(() => S.escucha, tk);
    estadoRick("Te escuchó", false);
    await globo({ etiqueta: "Lo que oí", texto: S.escucha.oi }, tk);
    await pausa(500, tk);
    if (S.escucha.centro) {
      pintarHoja();
      ver.centro = true;
      aplicarEstado();
      nota("centro", `<p class="mano">El centro</p><p style="margin:.2rem 0;font-size:.9rem">${esc(S.escucha.porque_centro || "Aquí está la semilla. No se corta.")}</p>`, "centro");
      mostrar(document.querySelector(".es-centro"));
      await globo({ etiqueta: "El centro", texto: `«${S.escucha.centro}»` }, tk);
      await pausa(900, tk);
    }

    // 2. La pregunta
    const sinPregunta = !S.escucha.pregunta;
    if (!sinPregunta) {
      marcarPaso("respuesta");
      const ops = (S.escucha.opciones || []).map((o) => `<span>${esc(o)}</span>`).join("");
      await globo({ etiqueta: "Rick pregunta", texto: S.escucha.pregunta, clase: "pregunta", extra: ops ? `<div class="opciones">${ops}</div>` : "" }, tk);
      if (!S.respuesta) {
        estadoRick("Esperando tu respuesta");
        const g = await globo({ texto: "", clase: "espera", extra: `<p class="mano">Contéstale en Claude Code</p>` }, tk);
        await hasta(() => S.respuesta, tk);
        g.remove();
      }
      await pausa(500, tk);
      await globo({ etiqueta: "Tú", texto: S.respuesta?.respuesta || "Decide tú, Rick", clase: "tu" }, tk);
      if (S.respuesta?.intocable?.length) {
        pintarHoja();
        ver.intocable = true;
        aplicarEstado();
        nota("intocable", `<p class="mano">Intocable</p><p style="margin:.2rem 0;font-size:.9rem">Tú lo pediste. Rick no lo toca.</p>`, "intocable");
      }
      await pausa(700, tk);
    }

    // 3. Podar
    marcarPaso("poda", sinPregunta ? ["respuesta"] : []);
    estadoRick("Podando…", true);
    await hasta(() => S.poda, tk);
    pintarHoja();
    estadoRick("Podando", false);
    if (S.poda.nota) await globo({ etiqueta: "La poda", texto: S.poda.nota }, tk);
    await animarCortes(S.poda.cortes, "poda", tk);

    // 4. Última escucha
    marcarPaso("ultima", sinPregunta ? ["respuesta"] : []);
    estadoRick("Última escucha…", true);
    ver.ultima = true;
    aplicarEstado();
    await pausa(1800, tk);
    await hasta(() => S.ultima, tk);
    pintarHoja();
    estadoRick("Última escucha", false);
    await globo({ etiqueta: "Última escucha", texto: S.ultima.dice }, tk);
    if (S.ultima.cortes?.length) await animarCortes(S.ultima.cortes, "ultima", tk);

    // 5. Lo que queda
    await hasta(() => S.queda, tk);
    ver.terminado = true;
    subtitulo();
    marcarPaso("queda", sinPregunta ? ["respuesta"] : []);
    estadoRick(S.ultima.veredicto === "esta" ? "Está." : "Una más, y está.");
    $("hojaAyuda").hidden = false;
    mostrarQueda(tk);
  } catch (e) {
    if (!(e instanceof Cancelado)) { console.error(e); aviso("Algo falló al reproducir la sesión."); }
  }
}

async function animarCortes(lista, ronda, tk) {
  const r = resultado(new Set());
  const mios = r.cortes.filter((c) => c.ronda === ronda && c.inicio != null);
  for (const c of mios) {
    const el = document.querySelector(`[data-corte="${c.id}"]`);
    mostrar(el);
    await pausa(350, tk);
    document.querySelectorAll(`[data-corte="${c.id}"]`).forEach((x) => x.classList.add("tachado"));
    ver.visibles.add(c.id);
    // el trazo se dibuja en el siguiente cuadro para que la transición corra
    requestAnimationFrame(() => aplicarEstado());
    const titulo = c.tipo === "mover" ? `Muévelo ${destino(c)}` : ETIQUETA[c.tipo];
    nota(c.id, `<p class="mano">${numero(c.id)} · ${esc(titulo)}</p><p style="margin:.2rem 0;font-size:.9rem">${esc(c.porque || "")}</p>${chip(c)}`, `${ronda === "ultima" ? "ultima" : ""} ${c.tipo === "mover" ? "mover" : ""}`);
    itemLista(c);
    subtitulo(`${numero(c.id)} · ${titulo}`, c.porque);
    await pausa(1700, tk);
  }
}

// ---------- Rick: la tapa hecha sala ----------
// reposo: el anillo respira · pensando: corre · adentro: lo negro, el libro como red · respondio: el anillo se va y queda la respuesta.
let actual = null; // { q, a, cita, caps }
let leidosVistos = []; // capítulos ya mostrados por dentro (números como texto)
let pensandoDesde = 0;
const sala = () => $("charla");
const leidosDe = (e) => e?.leidos || e?.capitulos || [];
function entrarAura({ reposo = false } = {}) {
  document.body.classList.add("modo-charla");
  for (const id of ["portada", "estudio", "queda", "controles"]) $(id).hidden = true;
  subtitulo();
  marcarPaso("");
  sala().hidden = false;
  sala().className = `aura-sala${reposo ? " reposo" : ""}`;
  $("auraPregunta").textContent = "";
  $("charlaEstado").textContent = "";
  limpiarRespuesta();
  $("turnos").innerHTML = "";
  limpiarLectura();
  tapa(["Rick", "te", "escucha."]);
  actual = null;
}
// El título apilado de la tapa: una o dos palabras por línea, como en el libro.
function tapa(lineas, ultimaSuave = false) {
  $("tapaTitulo").innerHTML = lineas.filter(Boolean).map((l, i, a) => `<span${ultimaSuave && i === a.length - 1 ? ' class="es"' : ""}>${esc(l)}</span>`).join("");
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
  const s = sala().getBoundingClientRect();
  if (!r.width) return;
  sala().style.setProperty("--px", `${r.left + r.width / 2 - s.left}px`);
  sala().style.setProperty("--py", `${r.top + r.height / 2 - s.top}px`);
}
async function entrarAlLibro(tk) {
  if (sala().classList.contains("adentro")) return;
  const falta = 2200 - (Date.now() - pensandoDesde); // que se le vea correr un rato
  if (falta > 0) await pausa(falta, tk);
  dibujarGrafo();
  centroPunto();
  sala().classList.add("adentro");
  await pausa(1150, tk);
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
  await pausa(1700, tk);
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
  li.innerHTML = `<p class="q">${esc(actual.q)}</p><p class="a">${esc(actual.a)}</p>${actual.cita ? `<p class="c">${esc(actual.cita)}</p>` : ""}${actual.caps ? `<p class="k">${esc(actual.caps)}</p>` : ""}`;
  $("turnos").prepend(li);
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
  limpiarLectura();
  limpiarRespuesta();
  $("auraPregunta").textContent = t.texto || "";
  $("lecturaPregunta").textContent = t.texto || "";
  sala().classList.add("pensando");
  pensandoDesde = Date.now();
  $("charlaEstado").textContent = "Rick busca en el libro";
  tapa(["Busca", "en el", "libro."]);
  if (!INCRUSTADA) window.scrollTo({ top: 0, behavior: QUIETO ? "auto" : "smooth" });
  if (!esElUltimo) await pausa(300, tk);
}
// Quita la línea final «Cap. 37 · Completion» si Rick la dejó dentro de la respuesta: la sala la pone aparte.
const sinFirma = (txt) => String(txt || "").replace(/\n+\s*Cap\.\s*\d+[^\n]*\s*$/i, "").trim();
async function turnoRick(t, tk) {
  // 1. Por dentro: termina de leer lo que falte.
  await entrarAlLibro(tk);
  for (const c of t.leidos?.length ? t.leidos : t.capitulos || []) await leerCapitulo(c, tk);
  await pausa(600, tk);
  // 2. Lo negro vuelve al punto.
  centroPunto();
  sala().classList.remove("adentro");
  await pausa(1100, tk);
  // 3. El anillo se comprime en el centro y desaparece.
  sala().classList.remove("pensando");
  sala().classList.add("respondio");
  $("charlaEstado").textContent = "";
  const usados = t.capitulos?.length ? t.capitulos : (t.leidos || []).slice(0, 1);
  const p0 = capitulo(usados[0] || {});
  if (p0.n) tapa([`Cap. ${p0.n}`, p0.en, p0.es], true);
  await pausa(1300, tk);
  // 4. La respuesta, en tinta, línea por línea.
  const lineas = sinFirma(t.respuesta).split(/\n\s*\n|\n/).map((x) => x.trim()).filter(Boolean);
  for (const l of lineas) {
    const p = document.createElement("p");
    p.textContent = l;
    $("auraRespuesta").appendChild(p);
    await pausa(Math.min(2200, 500 + l.length * 22), tk);
  }
  const cita = String(t.cita?.texto || "").trim();
  if (cita) {
    const n = capitulo({ capitulo: t.cita.capitulo || usados[0]?.capitulo }).n;
    $("auraCita").innerHTML = `<blockquote>${esc(cita)}</blockquote><figcaption>Rick Rubin · The Creative Act${n ? ` · Cap. ${esc(n)}` : ""}</figcaption>`;
    $("auraCita").hidden = false;
    await pausa(1400, tk);
  }
  const caps = usados.map(nombreCap).join(" · ");
  $("auraCap").textContent = caps;
  if (actual) Object.assign(actual, { a: lineas.join("\n"), cita, caps });
}

// ---------- lo que queda ----------
function mostrarQueda(tk) {
  const r = resultado();
  const s = r.stats;
  $("queda").hidden = false;
  $("queda").classList.remove("antes-despues");
  $("antesBtn").textContent = "Ver antes y después";
  const sello = $("sello");
  sello.hidden = false;
  sello.textContent = S.ultima?.veredicto === "esta" ? "Está." : "Una más.";
  sello.classList.toggle("una-mas", S.ultima?.veredicto !== "esta");
  $("cifras").innerHTML = `
    <div class="cifra"><b>${s.palabras_antes} → ${s.palabras_despues}</b><span>palabras</span></div>
    <div class="cifra"><b>${s.porcentaje} %</b><span>de tu texto se queda</span></div>
    <div class="cifra"><b>${s.cortes_aplicados}</b><span>${s.cortes_aplicados === 1 ? "corte" : "cortes"}${s.devueltos ? ` · ${s.devueltos} devuelto${s.devueltos > 1 ? "s" : ""}` : ""}</span></div>
    <div class="cifra cero"><b>${s.palabras_nuevas}</b><span>palabras de Rick</span></div>`;
  $("final").textContent = r.final;
  $("cero").textContent = r.errores.length
    ? `Atención: ${r.errores.join(" · ")}`
    : "Comprobado: cada palabra de esta versión ya estaba en tu texto.";
  $("prueba").textContent = S.ultima?.prueba || "";
  $("falta").textContent = S.ultima?.falta || "";
  if (tk !== undefined && !QUIETO) setTimeout(() => mostrar($("queda"), "start", true), 150);
}

// Devolver o volver a cortar un fragmento.
function alternar(id) {
  if (!ver.visibles.has(id)) return;
  if (ver.restaurados.has(id)) ver.restaurados.delete(id); else ver.restaurados.add(id);
  guardar(S.id, ver.restaurados);
  aplicarEstado();
  if (!$("queda").hidden) mostrarQueda();
  aviso(ver.restaurados.has(id) ? "Devuelto. Lo que queda se volvió a armar." : "Cortado otra vez.");
}
$("texto").addEventListener("click", (e) => { const el = e.target.closest("[data-corte]"); if (el) alternar(el.dataset.corte); });
$("texto").addEventListener("keydown", (e) => { const el = e.target.closest("[data-corte]"); if (el && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); alternar(el.dataset.corte); } });
$("listaCortes").addEventListener("click", (e) => { const li = e.target.closest("[data-corte]"); if (li) mostrar(document.querySelector(`.seg[data-corte="${li.dataset.corte}"]`), "center", true); });
for (const zona of [$("texto"), $("margen")]) {
  zona.addEventListener("mouseover", (e) => { const id = e.target.closest("[data-corte],[data-nota]")?.dataset; const k = id?.corte || id?.nota; document.querySelectorAll(".seg.foco").forEach((x) => x.classList.remove("foco")); if (k) document.querySelectorAll(`.seg[data-corte="${k}"]`).forEach((x) => x.classList.add("foco")); });
}
const clave = (id) => `taller:devueltos:${id}`;
function guardados(id) { try { return new Set(JSON.parse(localStorage.getItem(clave(id)) || "[]")); } catch { return new Set(); } }
function guardar(id, set) { try { localStorage.setItem(clave(id), JSON.stringify([...set])); } catch { /* sin almacenamiento */ } }

$("antesBtn").addEventListener("click", () => {
  const q = $("queda");
  const on = !q.classList.contains("antes-despues");
  q.classList.toggle("antes-despues", on);
  $("antesBtn").textContent = on ? "Ver solo lo que queda" : "Ver antes y después";
  if (on) mostrar($("hoja"), "start", true);
});
$("copiarBtn").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(resultado().final); aviso("Copiado."); } catch { aviso("No pude copiar. Selecciona el texto a mano."); }
});

// ---------- imagen para compartir (1080 × 1440, perfil carrusel) ----------
async function imagen() {
  const W = 1080, H = 1440, M = 84;
  await Promise.all(['400 60px "Bagel Fat One"', '500 30px "Hanken Grotesk"', '700 30px "Hanken Grotesk"', '700 24px "Space Mono"', '700 36px "Caveat"'].map((f) => document.fonts.load(f).catch(() => null)));
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  const r = resultado();
  const s = r.stats;
  g.fillStyle = "#f6efdd"; g.fillRect(0, 0, W, H);
  // tarjeta
  const cx = 48, cy = 48, cw = W - 96 - 12, ch = H - 96 - 12;
  g.fillStyle = "#1f7a63"; g.fillRect(cx + 12, cy + 12, cw, ch);
  g.fillStyle = "#fdfaf1"; g.fillRect(cx, cy, cw, ch);
  g.lineWidth = 4; g.strokeStyle = "#100f0d"; g.strokeRect(cx, cy, cw, ch);
  // cabecera
  g.fillStyle = "#100f0d";
  g.font = '700 22px "Space Mono"';
  g.fillText("TALLER DE RICK RUBIN", M + 10, M + 56);
  const tituloAncho = g.measureText("TALLER DE RICK RUBIN").width;
  g.fillStyle = "#ef9ac2"; g.fillRect(M + 10 + tituloAncho + 16, M + 36, 150, 28);
  g.fillStyle = "#100f0d"; g.font = '700 26px "Caveat"'; g.fillText("lo que queda", M + 10 + tituloAncho + 26, M + 58);
  g.font = '400 92px "Bagel Fat One"';
  g.fillText(`${s.palabras_antes} → ${s.palabras_despues}`, M + 10, M + 170);
  g.font = '500 28px "Hanken Grotesk"'; g.fillStyle = "#5a5550";
  g.fillText(`palabras · queda el ${s.porcentaje} % · ${s.cortes_aplicados} cortes`, M + 10, M + 212);
  // pastilla de cero palabras
  const pill = "0 palabras de Rick";
  g.font = '700 28px "Hanken Grotesk"';
  const pw = g.measureText(pill).width + 40;
  const px = W - M - 10 - pw, py = M + 128;
  g.fillStyle = "#ffd60a"; g.fillRect(px, py, pw, 54); g.lineWidth = 3; g.strokeStyle = "#100f0d"; g.strokeRect(px, py, pw, 54);
  g.fillStyle = "#100f0d"; g.fillText(pill, px + 20, py + 37);

  // tokens del original con marca de cortado
  const cortados = r.cortes.filter((c) => c.inicio != null && c.tipo !== "mover" && ver.visibles.has(c.id) && !ver.restaurados.has(c.id));
  const tokens = [...S.obra.matchAll(/\n+|[^\s]+|[ \t]+/g)].map((m) => ({ t: m[0], i: m.index, f: m.index + m[0].length, cortado: cortados.some((c) => m.index >= c.inicio && m.index + m[0].length <= c.fin) || (/\S/.test(m[0]) && cortados.some((c) => m.index < c.fin && m.index + m[0].length > c.inicio)) }));
  const x0 = M + 10, ancho = W - 2 * M - 20;

  function bloque(y0, alto, rotulo, dibujar) {
    g.fillStyle = "#100f0d"; g.font = '700 30px "Caveat"'; g.fillText(rotulo, x0, y0 + 26);
    g.save(); g.beginPath(); g.rect(x0 - 4, y0 + 40, ancho + 8, alto - 40); g.clip();
    const usado = dibujar(y0 + 40, alto - 40);
    g.restore();
    if (usado > alto - 40) { // degradado al final si no cupo
      const gr = g.createLinearGradient(0, y0 + alto - 90, 0, y0 + alto);
      gr.addColorStop(0, "rgba(253,250,241,0)"); gr.addColorStop(1, "rgba(253,250,241,1)");
      g.fillStyle = gr; g.fillRect(x0 - 4, y0 + alto - 90, ancho + 8, 90);
    }
  }
  function medirYDibujar(lista, tam, peso, color, y, alto, tachar, dibujar = true) {
    g.font = `${peso} ${tam}px "Hanken Grotesk"`;
    const lh = tam * 1.42;
    let x = x0, yy = y + tam;
    for (const tk of lista) {
      if (/\n/.test(tk.t)) { x = x0; yy += tk.t.length > 1 ? lh * 1.45 : lh; continue; }
      const w = g.measureText(tk.t).width;
      if (/^\s+$/.test(tk.t)) { if (x > x0) { if (dibujar && tachar && tk.cortado) { g.fillStyle = "#100f0d"; g.fillRect(x, yy - tam * 0.32, w, 3); } x += w; } continue; }
      if (x + w > x0 + ancho && x > x0) { x = x0; yy += lh; }
      if (dibujar) {
        g.fillStyle = tachar && tk.cortado ? "rgba(16,15,13,.38)" : color;
        g.fillText(tk.t, x, yy);
        if (tachar && tk.cortado) { g.fillStyle = "#100f0d"; g.fillRect(x, yy - tam * 0.32, w, 3); }
      }
      x += w;
    }
    return yy + tam * 0.4 - y;
  }
  const ajustar = (lista, alto, max, min, tachar, peso, color) => {
    let tam = max;
    while (tam > min && medirYDibujar(lista, tam, peso, color, 0, alto, tachar, false) > alto) tam -= 1;
    return tam;
  };
  const finalTokens = [...r.final.matchAll(/\n+|[^\s]+|[ \t]+/g)].map((m) => ({ t: m[0], cortado: false }));
  const yA = M + 270, altoA = 560, yB = yA + altoA + 30, altoB = H - M - 90 - yB;
  const tA = ajustar(tokens, altoA - 40, 30, 17, true, 500, "#262320");
  bloque(yA, altoA, "Antes", (y, alto) => medirYDibujar(tokens, tA, 500, "#262320", y, alto, true));
  g.fillStyle = "#ef9ac2"; g.fillRect(x0, yB - 14, ancho, 4);
  const tB = ajustar(finalTokens, altoB - 40, 40, 20, false, 600, "#100f0d");
  bloque(yB, altoB, "Lo que queda (solo tus palabras)", (y, alto) => medirYDibujar(finalTokens, tB, 600, "#100f0d", y, alto, false));
  // pie
  g.fillStyle = "#5a5550"; g.font = '500 20px "Hanken Grotesk"';
  g.fillText("Rick es una simulación basada en el libro The Creative Act, de Rick Rubin. No es él.", x0, H - M - 30);
  g.fillStyle = "#100f0d"; g.font = '700 20px "Space Mono"';
  g.fillText("Taller de Miguel Gómez", x0, H - M + 2);
  return cv;
}
$("pngBtn").addEventListener("click", async () => {
  const cv = await imagen();
  cv.toBlob((b) => descargar(b, `${S.id}-lo-que-queda.png`), "image/png");
});
function descargar(blob, nombre) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

// ---------- PDF ----------
$("pdfBtn").addEventListener("click", () => {
  const J = window.jspdf?.jsPDF;
  if (!J) return aviso("El PDF todavía está cargando. Prueba otra vez.");
  const r = resultado();
  const s = r.stats;
  const doc = new J({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 56, A = W - 2 * M;
  let y = M;
  const pie = () => {
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(90, 85, 80);
    doc.text("Rick es una simulación basada en el libro The Creative Act: A Way of Being, de Rick Rubin. No es él, no habla por él y no participa en este taller.", M, H - 30, { maxWidth: A });
    doc.text("Taller de Rick Rubin · Miguel Gómez", W - M, H - 18, { align: "right" });
  };
  const hueco = (h) => { if (y + h > H - 60) { pie(); doc.addPage(); y = M; } };
  const rotulo = (t) => { hueco(30); doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor(31, 122, 99); doc.text(t.toUpperCase(), M, y); y += 15; };
  const parrafo = (t, { tam = 10.5, estilo = "normal", color = [38, 35, 32], sangria = 0, despues = 8 } = {}) => {
    doc.setFont("helvetica", estilo); doc.setFontSize(tam); doc.setTextColor(...color);
    for (const linea of doc.splitTextToSize(String(t || ""), A - sangria)) { hueco(tam * 1.4); doc.text(linea, M + sangria, y); y += tam * 1.4; }
    y += despues;
  };
  // cabecera
  doc.setFillColor(239, 154, 194); doc.rect(0, 0, W, 8, "F");
  doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(16, 15, 13);
  doc.text("TALLER DE RICK RUBIN", M, y); y += 26;
  doc.setFontSize(22); doc.text(doc.splitTextToSize(S.taller.titulo || "Tu pieza", A), M, y); y += 30;
  parrafo([S.taller.autor, S.taller.tipo, S.taller.para, S.taller.fecha].filter(Boolean).join(" · "), { tam: 9, color: [90, 85, 80], despues: 14 });
  // cifras
  doc.setDrawColor(16, 15, 13); doc.setLineWidth(1.2); doc.setFillColor(255, 214, 10);
  doc.rect(M, y, A, 46, "FD");
  doc.setFont("helvetica", "bold"); doc.setFontSize(15); doc.setTextColor(16, 15, 13);
  doc.text(`${s.palabras_antes} palabras antes · ${s.palabras_despues} después · queda el ${s.porcentaje} % · ${s.palabras_nuevas} palabras de Rick`, M + 14, y + 29, { maxWidth: A - 28 });
  y += 66;
  rotulo("Lo que queda (solo tus palabras)");
  parrafo(r.final, { tam: 12, despues: 16 });
  rotulo("Lo que oyó Rick");
  parrafo(S.escucha?.oi);
  if (S.escucha?.centro) { rotulo("El centro (no se corta)"); parrafo(`«${S.escucha.centro}»`, { estilo: "italic" }); }
  if (S.escucha?.pregunta) { rotulo("La pregunta"); parrafo(S.escucha.pregunta, { despues: 2 }); parrafo(`Tú: ${S.respuesta?.respuesta || "Decide tú, Rick"}`, { color: [90, 85, 80] }); }
  rotulo("Los cortes");
  r.cortes.filter((c) => c.inicio != null).forEach((c, i) => {
    const p = capitulo(c);
    const estado = ver.restaurados.has(c.id) ? " (lo devolviste)" : "";
    parrafo(`${i + 1}. ${c.tipo === "mover" ? `Muévelo ${destino(c)}` : ETIQUETA[c.tipo]}${estado}${c.ronda === "ultima" ? " · última escucha" : ""}`, { estilo: "bold", tam: 10, despues: 1 });
    parrafo(`«${c.texto.trim()}»`, { estilo: "italic", tam: 9.5, color: [90, 85, 80], sangria: 12, despues: 1 });
    parrafo(c.porque, { tam: 10, sangria: 12, despues: 1 });
    parrafo(`Capítulo ${p.n}: ${p.en}${p.es ? ` (${p.es})` : ""}`, { tam: 8.5, color: [31, 122, 99], sangria: 12, despues: 8 });
  });
  rotulo("Última escucha");
  parrafo(S.ultima?.dice);
  rotulo("Una prueba");
  parrafo(S.ultima?.prueba);
  rotulo("Lo que falta (lo traes tú)");
  parrafo(S.ultima?.falta);
  rotulo("Tu texto original");
  parrafo(S.obra, { tam: 9, color: [90, 85, 80] });
  pie();
  doc.save(`${S.id}-taller-rick-rubin.pdf`);
});

// ---------- portada, sesiones y vivo ----------
async function listar() { try { return (await json(url.sesiones())).sesiones || []; } catch { return []; } }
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
    ? lista.map((s) => `<li><button type="button" data-id="${esc(s.id)}"><span class="t">${esc(s.titulo)}</span><span class="m">${esc([s.tipo, s.autor, s.fecha].filter(Boolean).join(" · "))}${s.modo === "charla" ? " · charla" : s.etapa !== "queda" ? " · en curso" : ""}</span><span class="p">${s.modo === "charla" ? `${Math.ceil(s.turnos / 2)} ${s.turnos > 2 ? "preguntas" : "pregunta"}` : s.stats ? `${s.stats.porcentaje} %` : "…"}</span></button></li>`).join("")
    : `<li class="suave">Todavía no hay sesiones. Escribe /taller en Claude Code.</li>`;
  $("sesionesDlg").showModal();
}
$("sesionesLista").addEventListener("click", (e) => { const b = e.target.closest("button[data-id]"); if (b) { $("sesionesDlg").close(); reproducir(b.dataset.id); } });
$("sesionesBtn").addEventListener("click", abrirSesiones);
for (const b of ["comoBtn", "comoBtn2"]) $(b).addEventListener("click", () => $("comoDlg").showModal());
$("inicioBtn").addEventListener("click", mostrarPortada);
$("ejemploBtn").addEventListener("click", async () => {
  const lista = await listar();
  const s = lista.find((x) => x.etapa === "queda");
  if (s) reproducir(s.id); else aviso("Todavía no hay sesiones terminadas.");
});
$("saltarBtn").addEventListener("click", () => { ver.saltar = true; esperando.forEach((f) => f()); });
$("repetirBtn").addEventListener("click", () => { if (S) reproducir(S.id); });
document.querySelectorAll(".velocidad button").forEach((b) => b.addEventListener("click", () => {
  ver.vel = Number(b.dataset.vel);
  document.documentElement.style.setProperty("--vel", ver.vel);
  document.querySelectorAll(".velocidad button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
}));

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
  if (b.dataset.id) return reproducir(b.dataset.id);
  copiar(`/rick ${b.dataset.texto}`);
});
$("verGrabada").addEventListener("click", () => { if ($("verGrabada").dataset.id) reproducir($("verGrabada").dataset.id); });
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
    if (!nueva || nueva.etapa === "queda" || (nueva.charla && !(nueva.charla.turnos || []).length)) return;
    // Una charla nueva en vivo manda: reemplaza lo que se esté mirando, salvo una poda en curso.
    if (!S || ver.terminado || S.charla) reproducir(ev.id, { vivo: true });
    else aviso(`Nueva sesión en vivo: ${nueva.taller.titulo || ev.id}`);
  };
}

// ---------- arranque ----------
(async function arrancar() {
  PRINCIPIOS = await json(url.principios()).catch(() => ({}));
  if (ESTATICA) {
    const lista = await listar();
    $("ejemplosRotulo").textContent = "Mira cómo responde. Charlas grabadas:";
    $("ejemplos").innerHTML = lista.map((s) => `<button type="button" data-id="${esc(s.id)}">${esc(s.titulo)}</button>`).join("");
    $("ejemploBtn").hidden = true;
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
  const grabada = lista.find((s) => s.modo === "charla" && s.ejemplo) || lista.find((s) => s.modo === "charla");
  if (grabada) { $("verGrabada").dataset.id = grabada.id; $("verGrabada").hidden = false; }
  if (pedida && lista.some((s) => s.id === pedida)) return reproducir(pedida);
  const vivo = lista.find((s) => s.etapa !== "queda" && Date.now() - s.actualizado < (s.modo === "charla" ? 10 : 45) * 60 * 1000);
  if (vivo) return reproducir(vivo.id, { vivo: true });
  mostrarPortada();
})();
