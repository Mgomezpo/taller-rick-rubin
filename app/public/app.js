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

// ---------- El campo: Rick entra al libro ----------
// La tinta se derrama desde el punto, el anillo de la sala se vuelve el borde de la rueda y las ondas caen como una gota.
// Cada capítulo que Rick lee imanta el campo hacia su marca, como un líquido magnético; las ondas que llegan al borde
// se quedan ahí, por dentro, sin pasar por debajo. Al terminar todo se escurre de vuelta al punto.
const SVGNS = "http://www.w3.org/2000/svg";
const C = 130, MARCAS = 78, ONDAS = 7;
const T = { entra: 1600, gota: 1100, marcas: 1100, jala: 1000, sostiene: 2400, suelta: 1000, sale: 1800, cierra: 700 };
const angCap = (n) => -Math.PI / 2 + ((Number(n) - 3) / MARCAS) * Math.PI * 2;
const borde = (a) => 105 + Math.sin(a * 5 + 7) * 1.4 + Math.cos(a * 3 + 14) * 1.1;
const acota = (x) => Math.max(0, Math.min(1, x));
const suave = (x) => { x = acota(x); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
const rebote = (u) => { u = acota(u); return 1 - Math.exp(-5 * u) * Math.cos(9 * u); };
const lerp = (a, b, u) => a + (b - a) * u;
// Como un líquido: al acercarse al borde la onda se frena suave y queda por dentro; las que llegan se apilan pegaditas.
function liquido(dist, lim, k) {
  const m = lim - 2.6 - (ONDAS - 1 - k) * 1.7, s = 12, rodilla = m - s;
  return dist <= rodilla ? dist : rodilla + s * (1 - Math.exp(-(dist - rodilla) / s));
}
const campo = { listo: false, estado: "fuera", desde: 0, cap: null, capDesde: 0, vistos: new Set(), raf: 0, el: {} };
function armarCampo() {
  if (campo.listo) return;
  campo.listo = true;
  const svg = $("campo");
  const crea = (tag, at) => { const e = document.createElementNS(SVGNS, tag); for (const k in at) e.setAttribute(k, at[k]); svg.appendChild(e); return e; };
  campo.el.marcas = Array.from({ length: MARCAS }, (_, i) => {
    const a = angCap(i + 3);
    return crea("line", { class: "marca", x1: C + 108 * Math.cos(a), y1: C + 108 * Math.sin(a), x2: C + 114 * Math.cos(a), y2: C + 114 * Math.sin(a) });
  });
  campo.el.ondas = Array.from({ length: ONDAS }, () => crea("path", { class: "onda" }));
  let d = "";
  for (let j = 0; j <= 90; j++) { const b = (j / 90) * Math.PI * 2, w = borde(b); d += `${j ? "L" : "M"}${(C + w * Math.cos(b)).toFixed(1)} ${(C + w * Math.sin(b)).toFixed(1)}`; }
  campo.el.orilla = crea("path", { class: "orilla", d: `${d}Z` });
  campo.el.jalon = crea("path", { class: "jalon" });
  campo.el.cifra = crea("text", { class: "cifra" });
  campo.el.punto = crea("circle", { class: "punto", r: 6 });
}
function dibujarOndas(t, f, a0, esc) {
  for (let k = 0; k < ONDAS; k++) {
    const onda = campo.el.ondas[k], sc = esc(k);
    if (sc < 0.02) { onda.setAttribute("opacity", 0); continue; }
    onda.setAttribute("opacity", ((0.4 + k * 0.07) * Math.min(1, sc * 1.5)).toFixed(3));
    const r0 = (14 + k * 13) * sc, viaje = f * Math.max(8, 50 - k * 6), punta = f * (9 + k * 2.6);
    const cx = C + Math.cos(a0) * viaje, cy = C + Math.sin(a0) * viaje;
    let d = "";
    for (let j = 0; j <= 120; j++) {
      const a = (j / 120) * Math.PI * 2, da = Math.abs(Math.atan2(Math.sin(a - a0), Math.cos(a - a0)));
      let w = r0 + (Math.sin(a * 5 + t * 1.6 + k) * 2.2 + Math.cos(a * 3 - t * 1.1 + k * 2) * 1.6) * sc;
      w += punta * Math.exp(-Math.pow(da / 0.42, 2));
      w -= f * 4 * Math.max(0, 1 - (Math.PI - da) / 1.2);
      const x = cx + w * Math.cos(a) - C, y = cy + w * Math.sin(a) - C, th = Math.atan2(y, x);
      const nd = liquido(Math.hypot(x, y), borde(th), k);
      d += `${j ? "L" : "M"}${(C + Math.cos(th) * nd).toFixed(1)} ${(C + Math.sin(th) * nd).toFixed(1)}`;
    }
    onda.setAttribute("d", `${d}Z`);
  }
}
function cuadroCampo() {
  campo.raf = 0;
  if (campo.estado === "fuera") return;
  const ahora = performance.now(), t = ahora / 1000, el = campo.el;
  const rapido = QUIETO || ver.saltar;
  const dt = rapido ? 1e9 : ahora - campo.desde;
  // tinta y forma van de 0 (la sala) a 1 (adentro del libro)
  let tinta = 1, forma = 1, marcas = 1, esc = () => 1;
  if (campo.estado === "entra") {
    tinta = forma = suave(dt / T.entra);
    const g = dt - T.entra * 0.85;
    esc = (k) => rebote((g - k * 110) / T.gota);
    marcas = acota((dt - T.entra) / T.marcas);
  } else if (campo.estado === "sale") {
    esc = (k) => 1 - suave((dt - (ONDAS - 1 - k) * 70) / 500);
    marcas = 1 - acota(dt / 600);
    tinta = forma = 1 - suave((dt - 600) / (T.sale - 600));
    if (dt >= T.sale + T.cierra) { limpiarCampo(); return; }
  }
  $("lectura").classList.toggle("lleno", campo.estado === "entra" && dt > T.entra);
  // Dónde está cada cosa en la ventana: el punto de Rick, el anillo de la sala y la rueda.
  const pr = document.querySelector("#aura .rick-punto").getBoundingClientRect();
  const ar = document.querySelector("#aura .anillo").getBoundingClientRect();
  const rr = $("campo").getBoundingClientRect();
  const px = pr.left + pr.width / 2, py = pr.top + pr.height / 2;
  const s = rr.width / 280, wx = rr.left + 140 * s, wy = rr.top + 140 * s;
  // La tinta: una mancha que respira, nace del punto y cubre toda la ventana.
  const lejos = Math.max(Math.hypot(px, py), Math.hypot(innerWidth - px, py), Math.hypot(px, innerHeight - py), Math.hypot(innerWidth - px, innerHeight - py)) * 1.2;
  const R = tinta * lejos;
  if (R > 0.5) {
    let d = "";
    for (let j = 0; j <= 72; j++) {
      const a = (j / 72) * Math.PI * 2, w = R * (1 + 0.07 * Math.sin(a * 5 + t * 3.2) + 0.045 * Math.sin(a * 3 - t * 2.1) + 0.03 * Math.sin(a * 9 + t * 5));
      d += `${j ? "L" : "M"}${(px + w * Math.cos(a)).toFixed(1)} ${(py + w * Math.sin(a)).toFixed(1)}`;
    }
    $("tintaMancha").setAttribute("d", `${d}Z`);
  } else $("tintaMancha").setAttribute("d", "");
  // El anillo de la sala se vuelve el borde de la rueda (y de vuelta).
  // Al final, ese mismo anillo (el único que se ve) se comprime en el punto junto con Rick y desaparece.
  const viaje = $("tintaAnillo"), cierre = campo.estado === "sale" ? suave((dt - T.sale) / T.cierra) : 0;
  const puntoSala = $("tintaPunto");
  puntoSala.setAttribute("cx", px);
  puntoSala.setAttribute("cy", py);
  puntoSala.setAttribute("r", campo.estado === "sale" && R <= pr.width ? (pr.width / 2) * (1 - cierre) : 0);
  if (forma < 1) {
    const ra = ar.width * 0.38, ca = { x: ar.left + ar.width / 2, y: ar.top + ar.height / 2 };
    const r = lerp(ra, 105 * s, forma) * (1 - cierre);
    viaje.setAttribute("cx", lerp(ca.x, wx, forma));
    viaje.setAttribute("cy", lerp(ca.y, wy, forma));
    viaje.setAttribute("r", r);
    viaje.setAttribute("stroke-width", lerp(ar.width * 0.045, 2.6 * s, forma) * (1 - cierre));
    viaje.setAttribute("stroke", R * 0.85 > r + 12 ? "var(--papel)" : "var(--tinta)");
    viaje.setAttribute("opacity", 1);
    el.orilla.setAttribute("opacity", 0);
  } else {
    viaje.setAttribute("opacity", 0);
    el.orilla.setAttribute("opacity", forma >= 1 ? 0.95 : 0);
  }
  // El capítulo que Rick lee jala el campo hacia su marca.
  let f = 0, a0 = 0;
  if (campo.cap) {
    const d = rapido ? T.jala : ahora - campo.capDesde;
    f = d < T.jala ? suave(d / T.jala) : d < T.sostiene ? 1 : 1 - suave((d - T.sostiene) / T.suelta);
    if (campo.estado === "sale") f *= 1 - acota(dt / 500);
    a0 = angCap(campo.cap);
    if (d > T.jala * 1.3) campo.vistos.add(campo.cap);
    const i = Number(campo.cap) - 3, a1 = angCap(i + 3 - 0.6), a2 = angCap(i + 3 + 0.6);
    el.jalon.setAttribute("d", `M${C + 121 * Math.cos(a1)} ${C + 121 * Math.sin(a1)} A 121 121 0 0 1 ${C + 121 * Math.cos(a2)} ${C + 121 * Math.sin(a2)}`);
    el.cifra.setAttribute("x", C + Math.cos(a0) * 133);
    el.cifra.setAttribute("y", C + Math.sin(a0) * 133);
    el.cifra.textContent = campo.cap;
  }
  el.jalon.setAttribute("opacity", f);
  el.cifra.setAttribute("opacity", f);
  el.marcas.forEach((m, i) => {
    const leida = campo.vistos.has(String(i + 3));
    m.classList.toggle("leida", leida);
    m.setAttribute("opacity", ((leida ? 1 : 0.4) * acota((marcas * 1.1 - i / MARCAS) / 0.1)).toFixed(3));
  });
  // El punto de Rick viaja del punto de la sala al centro, y de ahí hacia cada capítulo.
  const pxu = C + (px - wx) / s, pyu = C + (py - wy) / s;
  el.punto.setAttribute("cx", lerp(pxu, C, forma) + Math.cos(a0) * f * 50);
  el.punto.setAttribute("cy", lerp(pyu, C, forma) + Math.sin(a0) * f * 50);
  el.punto.setAttribute("opacity", R > pr.width ? 1 : 0);
  dibujarOndas(t, f, a0, esc);
  campo.raf = requestAnimationFrame(cuadroCampo);
}
function moverCampo() { if (!campo.raf) campo.raf = requestAnimationFrame(cuadroCampo); }
function limpiarCampo() {
  campo.estado = "fuera";
  campo.cap = null;
  campo.vistos.clear();
  if (campo.raf) cancelAnimationFrame(campo.raf);
  campo.raf = 0;
  $("tintaMancha").setAttribute("d", "");
  $("tintaAnillo").setAttribute("opacity", 0);
  $("tintaPunto").setAttribute("r", 0);
  $("lectura").classList.remove("lleno");
  if (!campo.listo) return;
  campo.el.ondas.forEach((o) => o.setAttribute("opacity", 0));
  campo.el.marcas.forEach((m) => { m.setAttribute("opacity", 0); m.classList.remove("leida"); });
  for (const k of ["orilla", "jalon", "cifra", "punto"]) campo.el[k].setAttribute("opacity", 0);
}
function limpiarLectura() {
  leidosVistos = [];
  $("leidosLista").innerHTML = "";
  $("lecturaNum").textContent = "";
  $("lecturaEn").textContent = "";
  $("lecturaEs").textContent = "";
  $("lecturaCap").classList.add("vacio");
  // El anillo de la sala vuelve a verse solo cuando empieza otra pregunta.
  sala().classList.remove("saliendo");
  limpiarCampo();
}
async function entrarAlLibro(tk) {
  if (sala().classList.contains("adentro")) return;
  const falta = 3200 - (Date.now() - pensandoDesde); // que se le vea correr un rato
  if (falta > 0) await pausa(falta, tk);
  armarCampo();
  limpiarCampo();
  campo.estado = "entra";
  campo.desde = performance.now();
  sala().classList.add("adentro");
  moverCampo();
  await pausa(T.entra + 900, tk);
}
async function salirDelLibro(tk) {
  if (!sala().classList.contains("adentro")) return;
  sala().classList.remove("adentro");
  sala().classList.add("saliendo");
  campo.estado = "sale";
  campo.desde = performance.now();
  moverCampo();
  await pausa(T.sale + T.cierra, tk);
}
async function leerCapitulo(c, tk) {
  const p = capitulo(c);
  if (!p.n || leidosVistos.includes(p.n)) return;
  leidosVistos.push(p.n);
  campo.cap = p.n;
  campo.capDesde = performance.now();
  moverCampo();
  $("lecturaNum").textContent = p.n;
  $("lecturaEn").textContent = p.en;
  $("lecturaEs").textContent = p.es;
  const cap = $("lecturaCap");
  cap.classList.remove("vacio", "nuevo"); void cap.offsetWidth; cap.classList.add("nuevo");
  const li = document.createElement("li");
  li.textContent = `${p.n} · ${p.es || p.en}`;
  $("leidosLista").appendChild(li);
  $("charlaEstado").textContent = `Leyendo · ${nombreCap(c)}`;
  await pausa(T.sostiene + T.suelta, tk);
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
  // 2. Todo se escurre de vuelta al punto.
  await salirDelLibro(tk);
  // 3. El anillo se comprime en el centro y desaparece.
  sala().classList.remove("pensando");
  sala().classList.add("respondio");
  $("charlaEstado").textContent = "";
  const usados = t.capitulos?.length ? t.capitulos : (t.leidos || []).slice(0, 1);
  const p0 = capitulo(usados[0] || {});
  await pausa(500, tk);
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
