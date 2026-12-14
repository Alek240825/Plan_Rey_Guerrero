// Evalúa con Gemini lo que subiste (código o fotos del cuaderno) y actualiza tu nivel en ese lenguaje.
const { handler } = require("../lib/handler");
const { HttpError } = require("../lib/errors");
const T = require("../lib/tutor");
const repo = require("../lib/repo");

module.exports = handler(["POST"], async ({ req, user, deps }) => {
  const db = await deps.db();
  const clave = deps.key();
  const body = req.body || {};
  const lenguaje = T.validarLenguaje(body.lenguaje);
  const fecha = T.hoyBogota();

  const hoy = await repo.getEjercicios(db, fecha, lenguaje, clave);
  if (!hoy) throw new HttpError(409, "Primero pide los ejercicios de hoy para este lenguaje.");
  if ((await repo.contarEvaluaciones(db, fecha)) >= T.MAX_EVALUACIONES) {
    throw new HttpError(429, "Llegaste al máximo de " + T.MAX_EVALUACIONES + " evaluaciones por hoy.");
  }
  const archivos = T.validarArchivos(body.archivos);
  const rutas = T.validarRutas(body.rutas, user.uid);

  const previo = await repo.getNivel(db, lenguaje);
  const { modelo, data } = await deps.gemini({
    system: T.SISTEMA,
    parts: [
      { text: T.promptEvaluar({ lenguaje, nivel: previo ? previo.nivel : null, ejercicios: hoy.ejercicios }) },
      ...T.partesArchivos(archivos),
    ],
    temperature: 0.3,
  });
  const ev = T.normalizarEvaluacion(data, hoy.ejercicios, previo ? previo.nivel : null);
  const nivelNuevo = T.calcularNivel(previo ? previo.nivel : null, ev.nivel_estimado);

  await repo.guardarEvaluacion(
    db,
    {
      fecha,
      lenguaje,
      puntaje: ev.puntaje_total,
      estimado: ev.nivel_estimado,
      nivelNuevo,
      evaluaciones: (previo ? previo.evaluaciones : 0) + 1,
      detalle: { ...ev, modelo, archivos: archivos.map((a) => a.nombre), rutas },
    },
    clave
  );

  return {
    fecha,
    lenguaje,
    ...ev,
    nivel_anterior: previo ? previo.nivel : null,
    nivel_nuevo: nivelNuevo,
    etiqueta: T.etiquetaNivel(nivelNuevo),
  };
});
