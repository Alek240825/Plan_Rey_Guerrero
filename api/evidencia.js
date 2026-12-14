// Evidencia diaria del curso: una foto o archivo que demuestre lo que estudiaste hoy (máximo 3 al día).
const { handler } = require("../lib/handler");
const { HttpError } = require("../lib/errors");
const T = require("../lib/tutor");
const repo = require("../lib/repo");

const MAX_DIA = 3;

module.exports = handler(["GET", "POST"], async ({ req, deps }) => {
  const db = await deps.db();
  const clave = deps.key();
  const fecha = T.hoyBogota();

  const listar = async () => ({
    fecha,
    maximo: MAX_DIA,
    evidencias: (await repo.evidenciasRango(db, fecha, fecha, clave, false)).map((e) => ({ id: e.id, nombre: e.nombre, nota: e.nota })),
  });

  if (req.method === "GET") return listar();

  const b = req.body || {};
  const nota = typeof b.nota === "string" ? b.nota.trim().slice(0, 300) : "";
  if (nota.length < 10) throw new HttpError(400, "Escribe en una o dos líneas qué estudiaste (mínimo 10 caracteres)");
  const [a] = T.validarArchivos([b.archivo]);
  const peso = a.texto !== undefined ? a.texto.length : a.datos.length;
  if (peso > 1600000) throw new HttpError(413, "El archivo es muy grande. Sube una foto más pequeña.");
  if ((await repo.evidenciasRango(db, fecha, fecha, clave, false)).length >= MAX_DIA) {
    throw new HttpError(429, "Ya subiste " + MAX_DIA + " evidencias hoy.");
  }
  await repo.guardarEvidencia(
    db,
    {
      fecha,
      nombre: a.nombre,
      mime: a.mime || "text/plain",
      nota,
      contenido: a.texto !== undefined ? { texto: a.texto } : { mime: a.mime, datos: a.datos },
    },
    clave
  );
  return listar();
});
