// Pruebas de la sala: lee las charlas y el mapa del libro sin servidor.
import { test } from "node:test";
import assert from "node:assert/strict";
import { listarSesiones, leerSesion, principios } from "../app/lib/sesiones.mjs";

test("la charla de ejemplo se lista como charla", () => {
  const s = listarSesiones().find((x) => x.id === "2026-12-07-rick-nunca-esta-listo");
  assert.ok(s, "falta la charla de ejemplo");
  assert.equal(s.modo, "charla");
  assert.equal(s.ejemplo, true);
});

test("la charla de ejemplo tiene pregunta y respuesta de Rick", () => {
  const s = leerSesion("2026-12-07-rick-nunca-esta-listo");
  const turnos = s.charla.turnos;
  assert.equal(turnos[0].quien, "tu");
  const rick = turnos.find((t) => t.quien === "rick");
  assert.ok(rick.respuesta.length > 100);
  assert.ok(rick.capitulos.length > 0);
});

test("los ejemplos públicos no traen citas del libro", () => {
  for (const s of listarSesiones().filter((x) => x.ejemplo)) {
    for (const t of leerSesion(s.id).charla.turnos) assert.equal(t.cita, undefined, `${s.id} trae una cita`);
  }
});

test("el mapa del libro tiene los 78 capítulos y sus vecinos", () => {
  const p = principios();
  for (let n = 3; n <= 80; n++) assert.ok(p[n] || p[String(n)], `falta el capítulo ${n}`);
  assert.ok(Object.values(p).some((c) => c.vecinos && c.vecinos.length));
});
