// El motor de poda del Taller. Corre igual en Node (scripts/componer.mjs) y en el navegador (la sala).
// Regla: la pieza final se arma SOLO con fragmentos del texto original. Rick quita y mueve; nunca escribe.
// Lo único que este motor cambia por su cuenta son mayúsculas, espacios y signos sueltos en las uniones.
// Especificación: docs/MECANISMO.md

/** Texto comparable: comillas y rayas rectas, espacios colapsados. Devuelve el texto y el mapa a posiciones originales. */
function plano(s, sinMayus) {
  let out = "";
  const mapa = [];
  let espacio = false;
  const src = String(s).normalize("NFC");
  for (let i = 0; i < src.length; i++) {
    let c = src[i];
    if (/\s/.test(c)) {
      if (espacio) continue;
      espacio = true;
      out += " ";
      mapa.push(i);
      continue;
    }
    espacio = false;
    if (c === "’" || c === "‘") c = "'";
    else if (c === "“" || c === "”" || c === "«" || c === "»") c = '"';
    else if (c === "—" || c === "–") c = "-";
    out += sinMayus ? c.toLowerCase() : c;
    mapa.push(i);
  }
  return { out, mapa };
}

const RECORTE_BORDES = /^[\s"'.,;:]+|[\s"'.,;:]+$/g;

/**
 * Encuentra la n-ésima aparición de `texto` dentro de `obra`.
 * Primero exacta; si no, ignorando espacios, comillas tipográficas y mayúsculas;
 * si no, sin los signos de los bordes (Rick a veces copia la frase sin su punto final).
 * Devuelve { inicio, fin } en posiciones del original, o null.
 */
export function localizar(obra, texto, n = 1) {
  const t = String(texto || "").normalize("NFC");
  if (!t.trim()) return null;
  const o = String(obra).normalize("NFC");
  const busca = (hay, aguja) => {
    let desde = 0;
    let pos = -1;
    for (let k = 0; k < Math.max(1, n); k++) {
      pos = hay.indexOf(aguja, desde);
      if (pos < 0) return -1;
      desde = pos + 1;
    }
    return pos;
  };
  let p = busca(o, t);
  if (p >= 0) return { inicio: p, fin: p + t.length };
  for (const variante of [t, t.trim().replace(RECORTE_BORDES, "")]) {
    if (!variante) continue;
    const a = plano(o, true);
    const b = plano(variante, true).out.trim();
    p = busca(a.out, b);
    if (p >= 0) {
      const inicio = a.mapa[p];
      const fin = a.mapa[p + b.length - 1] + 1;
      return { inicio, fin };
    }
  }
  return null;
}

/** Palabras comparables de un texto (minúsculas, sin signos). */
export function palabras(s) {
  return String(s || "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .split(/[^\p{L}\p{N}']+/u)
    .map((w) => w.replace(/^'+|'+$/g, ""))
    .filter(Boolean);
}

/** Palabras de `final` que no salen de `obra` (comparación por cantidad: una palabra repetida cuenta). Debe ser []. */
export function palabrasNuevas(obra, final) {
  const bolsa = new Map();
  for (const w of palabras(obra)) bolsa.set(w, (bolsa.get(w) || 0) + 1);
  const nuevas = [];
  for (const w of palabras(final)) {
    const k = bolsa.get(w) || 0;
    if (k <= 0) nuevas.push(w);
    else bolsa.set(w, k - 1);
  }
  return nuevas;
}

const solapa = (a, b) => a.inicio < b.fin && b.inicio < a.fin;

/** Lista plana de cortes con id: primero los de la poda (c1, c2…), luego los de la última escucha (u1, u2…). */
export function cortesDe(poda, ultima) {
  const lista = [];
  (poda?.cortes || []).forEach((c, i) => lista.push({ ...c, id: c.id || `c${i + 1}`, ronda: "poda" }));
  (ultima?.cortes || []).forEach((c, i) => lista.push({ ...c, id: c.id || `u${i + 1}`, ronda: "ultima" }));
  return lista.map((c) => ({ ...c, tipo: ["corte", "duda", "mover"].includes(c.tipo) ? c.tipo : "corte" }));
}

/** Une piezas de texto: pone un espacio solo si hace falta para no pegar dos palabras. */
function unir(partes) {
  let s = "";
  for (const p of partes) {
    if (!p) continue;
    if (s && !/\s$/.test(s) && !/^\s/.test(p)) s += " ";
    s += p;
  }
  return s;
}

/** Limpieza de uniones: espacios, signos huérfanos, líneas vacías y mayúscula al inicio de frase. Nunca cambia palabras. */
export function pulir(s) {
  let t = String(s).replace(/\r\n?/g, "\n");
  t = t
    .split("\n")
    .map((l) =>
      l
        .replace(/[ \t]+/g, " ")
        .replace(/ +([,.;:!?)\]])/g, "$1")
        .replace(/([,;:])(?:\s*[,;:])+/g, "$1")
        .replace(/[,;:]+\s*([.!?])/g, "$1")
        .replace(/([.!?])\s*[,;:]+/g, "$1")
        .replace(/^[\s,;:.)]+/, "")
        .replace(/^([-*•>]|\d+[.)]|#{1,6})\s*[,;:.]+\s*/, "$1 ")
        .replace(/\(\s*\)|¿\s*\?|¡\s*!/g, "")
        .trimEnd(),
    )
    .filter((l) => !/^\s*([-*•>]|#{1,6}|\d+[.)])?\s*[,;:.\-–—]*\s*$/.test(l) || l === "")
    .join("\n");
  t = t.replace(/\n{3,}/g, "\n\n").replace(/^\n+|\n+$/g, "");
  // Mayúscula al empezar el texto, cada línea y cada frase.
  t = t.replace(/(^|\n)((?:[-*•>]\s+|\d+[.)]\s+|#{1,6}\s+)?[¿¡"'«(]*)(\p{Ll})/gu, (m, a, b, c) => a + b + c.toUpperCase());
  t = t.replace(/([.!?]\s+)([¿¡"'«(]*)(\p{Ll})/gu, (m, a, b, c) => a + b + c.toUpperCase());
  return t;
}

/**
 * Arma la pieza final.
 * @param {string} obra texto original
 * @param {object} x { poda, ultima, centro, intocable: string[] }
 * @param {Set<string>|string[]} restaurados ids de cortes que la persona devolvió
 * @returns {{ final, segmentos, cortes, errores, avisos, stats }}
 */
export function componer(obra, x = {}, restaurados = []) {
  const src = String(obra || "").normalize("NFC").replace(/\r\n?/g, "\n");
  const devueltos = new Set(restaurados);
  const errores = [];
  const avisos = [];

  const centro = x.centro ? localizar(src, x.centro) : null;
  if (x.centro && !centro) errores.push(`El centro no está en el texto: «${x.centro}»`);
  const intocables = [];
  for (const t of x.intocable || []) {
    const r = localizar(src, t);
    if (r) intocables.push({ ...r, texto: t });
    else avisos.push(`Lo intocable no está tal cual en el texto: «${t}»`);
  }

  const cortes = cortesDe(x.poda, x.ultima).map((c) => {
    const r = localizar(src, c.texto, c.n || 1);
    return { ...c, rango: r, activo: Boolean(r) && !devueltos.has(c.id) };
  });

  for (const c of cortes) {
    if (!c.rango) { errores.push(`${c.id}: el fragmento no está en el texto: «${c.texto}»`); continue; }
    if (!c.porque) avisos.push(`${c.id}: falta el porqué`);
    if (!c.capitulo && !c.principio) errores.push(`${c.id}: un corte sin principio no sale`);
    if (c.tipo === "mover") continue;
    for (const t of intocables) if (solapa(c.rango, t)) errores.push(`${c.id}: toca algo intocable («${t.texto}»)`);
    if (centro && solapa(c.rango, centro)) errores.push(`${c.id}: corta el centro`);
  }
  const activos = cortes.filter((c) => c.activo && c.rango).sort((a, b) => a.rango.inicio - b.rango.inicio);
  for (let i = 1; i < activos.length; i++) {
    if (solapa(activos[i - 1].rango, activos[i].rango)) errores.push(`${activos[i - 1].id} y ${activos[i].id} se pisan`);
  }

  // Lo que se quita de su lugar: cortes, dudas y movimientos activos.
  const fuera = activos.map((c) => c.rango);
  const base = [];
  let pos = 0;
  for (const r of fuera) {
    if (r.inicio > pos) base.push({ inicio: pos, fin: r.inicio });
    pos = Math.max(pos, r.fin);
  }
  if (pos < src.length) base.push({ inicio: pos, fin: src.length });

  // Movimientos: inicio, final, antes_de o despues_de otro fragmento.
  let orden = base.map((s) => ({ ...s }));
  for (const m of activos.filter((c) => c.tipo === "mover")) {
    const pieza = { inicio: m.rango.inicio, fin: m.rango.fin, movido: m.id };
    const destino = m.a || m.destino || "inicio";
    let ancla = null;
    if (typeof destino === "object") {
      const ref = localizar(src, destino.antes_de || destino.despues_de || "");
      if (ref) ancla = destino.antes_de ? ref.inicio : ref.fin;
      else avisos.push(`${m.id}: no encontré dónde moverlo; va al inicio`);
    }
    if (destino === "final") { orden.push(pieza); continue; }
    if (ancla === null) { orden.unshift(pieza); continue; }
    const k = orden.findIndex((s) => !s.movido && s.inicio <= ancla && ancla <= s.fin);
    if (k < 0) { orden.unshift(pieza); continue; }
    const s = orden[k];
    const partes = [{ ...s, fin: ancla }, pieza, { ...s, inicio: ancla }].filter((p) => p.fin > p.inicio || p.movido);
    orden.splice(k, 1, ...partes);
  }

  // Un movido que llega al inicio de un párrafo se separa con salto de línea si el original tenía párrafos.
  const textoDe = (s) => src.slice(s.inicio, s.fin);
  const segmentos = orden.filter((s) => s.fin > s.inicio).map((s) => ({ ...s, texto: textoDe(s) }));
  const tieneParrafos = /\n\s*\n/.test(src);
  const partes = segmentos.map((s, i) => {
    if (s.movido && tieneParrafos && !/^\s*\n/.test(s.texto)) {
      return i === 0 ? s.texto.trim() + "\n\n" : "\n\n" + s.texto.trim() + "\n\n";
    }
    return s.texto;
  });
  const final = pulir(unir(partes));

  const nuevas = palabrasNuevas(src, final);
  if (nuevas.length) errores.push(`Palabras que no están en el original: ${nuevas.join(", ")}`);
  const antes = palabras(src).length;
  const despues = palabras(final).length;
  const usados = {};
  for (const c of activos) {
    const k = `${c.capitulo || ""} ${c.principio || ""}`.trim();
    usados[k] = (usados[k] || 0) + 1;
  }
  return {
    final,
    segmentos,
    cortes: cortes.map(({ rango, ...c }) => ({ ...c, inicio: rango?.inicio ?? null, fin: rango?.fin ?? null })),
    centro,
    intocables,
    errores,
    avisos,
    stats: {
      palabras_antes: antes,
      palabras_despues: despues,
      porcentaje: antes ? Math.round((despues / antes) * 100) : 100,
      cortes_aplicados: activos.filter((c) => c.tipo !== "mover").length,
      movimientos: activos.filter((c) => c.tipo === "mover").length,
      devueltos: cortes.filter((c) => c.rango && devueltos.has(c.id)).length,
      palabras_nuevas: nuevas.length,
      principios: usados,
    },
  };
}
