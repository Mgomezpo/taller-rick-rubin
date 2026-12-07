// Pruebas del motor de poda. Corre con: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { componer, localizar, palabrasNuevas, pulir } from "../app/public/lib/poda.mjs";

const EJEMPLO = "Hoy quiero contarte algo importante. La mayoría de los creadores escriben demasiado. Yo también lo hacía. Corta la mitad y vas a ver la diferencia. Gracias por leer.";
const PODA = {
  cortes: [
    { tipo: "corte", texto: "Hoy quiero contarte algo importante.", porque: "El anuncio no es la cosa.", capitulo: "47", principio: "Essence" },
    { tipo: "mover", texto: "Corta la mitad y vas a ver la diferencia.", a: "inicio", porque: "Empieza por lo que tiene vida.", capitulo: "30", principio: "Seeds" },
    { tipo: "corte", texto: "Gracias por leer.", porque: "La cortesía apaga el final.", capitulo: "37", principio: "Completion" },
  ],
};

test("el ejemplo hecho a mano del MECANISMO", () => {
  const r = componer(EJEMPLO, { poda: PODA, centro: "Corta la mitad y vas a ver la diferencia." });
  assert.deepEqual(r.errores, []);
  assert.equal(r.final, "Corta la mitad y vas a ver la diferencia. La mayoría de los creadores escriben demasiado. Yo también lo hacía.");
  assert.equal(r.stats.palabras_antes, 28);
  assert.equal(r.stats.palabras_despues, 20);
  assert.equal(r.stats.porcentaje, 71);
  assert.equal(r.stats.palabras_nuevas, 0);
  assert.equal(r.stats.cortes_aplicados, 2);
  assert.equal(r.stats.movimientos, 1);
});

test("devolver un corte lo vuelve a poner en su lugar", () => {
  const r = componer(EJEMPLO, { poda: PODA }, ["c3"]);
  assert.match(r.final, /Gracias por leer\.$/);
  assert.equal(r.stats.devueltos, 1);
  const r2 = componer(EJEMPLO, { poda: PODA }, ["c2"]);
  assert.match(r2.final, /^La mayoría/);
});

test("nunca aparece una palabra que no estaba", () => {
  const r = componer(EJEMPLO, { poda: PODA });
  assert.deepEqual(palabrasNuevas(EJEMPLO, r.final), []);
  assert.deepEqual(palabrasNuevas("uno dos", "uno dos tres"), ["tres"]);
  assert.deepEqual(palabrasNuevas("uno dos", "uno uno"), ["uno"], "una palabra repetida cuenta");
});

test("no se puede cortar lo intocable ni el centro", () => {
  const r = componer(EJEMPLO, { poda: PODA, intocable: ["Gracias por leer."] });
  assert.ok(r.errores.some((e) => /intocable/.test(e)));
  const r2 = componer(EJEMPLO, { poda: { cortes: [{ texto: "vas a ver", capitulo: "1", principio: "x", porque: "x" }] }, centro: "Corta la mitad y vas a ver la diferencia." });
  assert.ok(r2.errores.some((e) => /centro/.test(e)));
});

test("un corte sin principio o que no está en el texto es un error", () => {
  const r = componer(EJEMPLO, { poda: { cortes: [{ texto: "Gracias por leer.", porque: "x" }] } });
  assert.ok(r.errores.some((e) => /principio/.test(e)));
  const r2 = componer(EJEMPLO, { poda: { cortes: [{ texto: "esto no existe", capitulo: "1", porque: "x" }] } });
  assert.ok(r2.errores.some((e) => /no está en el texto/.test(e)));
});

test("cortes que se pisan son un error", () => {
  const r = componer(EJEMPLO, { poda: { cortes: [
    { texto: "La mayoría de los creadores", capitulo: "1", porque: "x" },
    { texto: "los creadores escriben", capitulo: "1", porque: "x" },
  ] } });
  assert.ok(r.errores.some((e) => /se pisan/.test(e)));
});

test("localizar tolera comillas, espacios, mayúsculas y el punto final", () => {
  const obra = "Él dijo: “no lo sé”.\nY  se fue.";
  assert.ok(localizar(obra, 'él dijo: "no lo sé"'));
  assert.ok(localizar(obra, "y se fue"));
  const r = localizar("a b a b", "a b", 2);
  assert.equal(r.inicio, 4);
});

test("cortar en medio de una frase deja la unión limpia", () => {
  const obra = "Mi idea es simple, aunque parezca rara, y funciona.";
  const r = componer(obra, { poda: { cortes: [{ texto: ", aunque parezca rara", capitulo: "47", principio: "Essence", porque: "x" }] } });
  assert.equal(r.final, "Mi idea es simple, y funciona.");
  const r2 = componer("Bueno, entonces. lo que importa es esto.", { poda: { cortes: [{ texto: "Bueno, entonces.", capitulo: "1", porque: "x" }] } });
  assert.equal(r2.final, "Lo que importa es esto.");
});

test("párrafos y listas: no quedan líneas vacías ni viñetas huérfanas", () => {
  const obra = "Título\n\nPrimer párrafo que sobra.\n\nSegundo párrafo bueno.\n\n- punto uno\n- punto que sobra\n- punto tres";
  const r = componer(obra, { poda: { cortes: [
    { texto: "Primer párrafo que sobra.", capitulo: "1", porque: "x" },
    { texto: "punto que sobra", capitulo: "1", porque: "x" },
  ] } });
  assert.equal(r.final, "Título\n\nSegundo párrafo bueno.\n\n- Punto uno\n- Punto tres");
});

test("mover antes de otro fragmento", () => {
  const obra = "Uno. Dos. Tres.";
  const r = componer(obra, { poda: { cortes: [{ tipo: "mover", texto: "Tres.", a: { antes_de: "Dos." }, capitulo: "1", porque: "x" }] } });
  assert.equal(r.final, "Uno. Tres. Dos.");
});

test("la última escucha suma cortes con id propio", () => {
  const r = componer(EJEMPLO, { poda: PODA, ultima: { cortes: [{ texto: "Yo también lo hacía.", capitulo: "47", principio: "Essence", porque: "x" }] } });
  assert.ok(r.cortes.some((c) => c.id === "u1"));
  assert.equal(r.final, "Corta la mitad y vas a ver la diferencia. La mayoría de los creadores escriben demasiado.");
});

test("pulir no toca palabras", () => {
  const s = "  ,hola , mundo  ;. fin";
  assert.deepEqual(palabrasNuevas(s, pulir(s)), []);
});
