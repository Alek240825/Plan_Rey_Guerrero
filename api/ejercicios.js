// GET: ejercicios de hoy para un lenguaje. POST: los genera con Gemini (o pide otros, máximo 3 al día).
const { handler } = require("../lib/handler");
const { HttpError } = require("../lib/errors");
const T = require("../lib/tutor");
const repo = require("../lib/repo");

module.exports = handler(["GET", "POST"], async ({ req, deps }) => {
  const db = await deps.db();
  const clave = deps.key();
  const lenguaje = T.validarLenguaje(req.method === "GET" ? (req.query || {}).lenguaje : (req.body || {}).lenguaje);
  const fecha = T.hoyBogota();
  const nivel = await repo.getNivel(db, lenguaje);
  const actual = await repo.getEjercicios(db, fecha, lenguaje, clave);

  const respuesta = (fila) => ({
    fecha,
    lenguaje,
    nivel: nivel ? nivel.nivel : null,
    etiqueta: T.etiquetaNivel(nivel ? nivel.nivel : null),
    ejercicios: fila ? fila.ejercicios : null,
    intentos: fila ? fila.intentos : 0,
    maximo: T.MAX_GENERACIONES,
  });

  if (req.method === "GET") return respuesta(actual);

  const pideOtros = !!(req.body && req.body.nuevo);
  if (actual && !pideOtros) return respuesta(actual);
  if (actual && actual.intentos >= T.MAX_GENERACIONES) {
    throw new HttpError(429, "Ya pediste ejercicios nuevos " + T.MAX_GENERACIONES + " veces hoy en este lenguaje.");
  }

  const intento = actual ? actual.intentos + 1 : 1;
  const temas = await repo.temasPrevios(db, lenguaje, clave);
  const { modelo, data } = await deps.gemini({
    system: T.SISTEMA,
    parts: [{ text: T.promptGenerar({ lenguaje, nivel: nivel ? nivel.nivel : null, fecha, intento, temasPrevios: temas }) }],
    temperature: 0.9,
  });
  const ejercicios = T.normalizarEjercicios(data);
  await repo.guardarEjercicios(db, fecha, lenguaje, intento, { ejercicios, modelo }, clave);
  return respuesta({ ejercicios, intentos: intento });
});
