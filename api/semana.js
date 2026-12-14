// Revisión semanal con Gemini: cruza hábitos, código evaluado, evidencias del curso y tu autoevaluación.
const { handler } = require("../lib/handler");
const { HttpError } = require("../lib/errors");
const T = require("../lib/tutor");
const S = require("../lib/semana");
const repo = require("../lib/repo");

const MAX_REVISIONES_DIA = 3;
const MAX_ARCHIVOS_GEMINI = 10;

module.exports = handler(["GET", "POST"], async ({ req, deps }) => {
  const db = await deps.db();
  const clave = deps.key();
  const hoy = T.hoyBogota();

  if (req.method === "GET") {
    const inicio = (req.query || {}).inicio;
    return {
      revision: typeof inicio === "string" && /^\d{4}-\d{2}-\d{2}$/.test(inicio) ? await repo.ultimaRevision(db, inicio, clave) : null,
      historial: await repo.listaRevisiones(db),
    };
  }

  const b = req.body || {};
  const rango = S.rangoSemana(b.inicio, hoy);
  const habitos = S.validarHabitos(b.habitos, rango.dias);
  const respuestas = S.validarRespuestas(b.respuestas);
  if ((await repo.contarRevisionesDia(db, hoy)) >= MAX_REVISIONES_DIA) {
    throw new HttpError(429, "Ya pediste " + MAX_REVISIONES_DIA + " revisiones hoy.");
  }

  const ultimo = rango.dias[rango.dias.length - 1];
  const evals = await repo.evaluacionesRango(db, rango.inicio, ultimo);
  const ejDias = await repo.diasConEjercicios(db, rango.inicio, ultimo);
  const evidencias = await repo.evidenciasRango(db, rango.inicio, ultimo, clave, true);
  const evidenciaDias = [...new Set(evidencias.map((e) => e.fecha))];
  const ref = S.referencia({ dias: rango.dias, habitos, evals, evidenciaDias, respuestas });

  // A Gemini van las evidencias más recientes; el resto cuenta para la nota pero no se envía.
  const enviadas = evidencias.slice(-MAX_ARCHIVOS_GEMINI);
  const partesEv = [];
  for (const e of enviadas) {
    if (e.contenido.texto !== undefined) {
      partesEv.push({ text: "Evidencia " + e.fecha + " (" + e.nombre + "):\n<<<\n" + e.contenido.texto.slice(0, 3000) + "\n>>>" });
    } else {
      partesEv.push({ text: "Evidencia " + e.fecha + " (" + e.nombre + "):" });
      partesEv.push({ inlineData: { mimeType: e.contenido.mime, data: e.contenido.datos } });
    }
  }
  const prompt = S.promptSemana({
    rango, ref, habitos, evals, ejDias, evidencias, omitidas: evidencias.length - enviadas.length, respuestas,
  });
  const { modelo, data } = await deps.gemini({
    system: S.SISTEMA,
    parts: [{ text: prompt }, ...partesEv],
    temperature: 0.2,
    maxOutputTokens: 4096,
  });
  const res = { inicio: rango.inicio, fin: rango.fin, ...S.normalizarSemana(data, ref), modelo };
  await repo.guardarRevision(db, { inicio: rango.inicio, fecha: hoy, puntaje: res.calificacion, detalle: res }, clave);
  return { revision: res, historial: await repo.listaRevisiones(db) };
});
