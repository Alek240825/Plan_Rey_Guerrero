// Tu nivel por lenguaje y las últimas entregas.
const { handler } = require("../lib/handler");
const T = require("../lib/tutor");

module.exports = handler(["GET"], async ({ deps }) => {
  const db = await deps.db();
  const n = await db.execute("SELECT lenguaje, nivel, evaluaciones, updated_at FROM niveles");
  const u = await db.execute(
    "SELECT fecha, lenguaje, puntaje, nivel_estimado, nivel_nuevo FROM evaluaciones ORDER BY id DESC LIMIT 30"
  );
  return {
    lenguajes: T.LENGUAJES,
    niveles: n.rows.map((r) => ({
      lenguaje: String(r.lenguaje),
      nivel: Number(r.nivel),
      etiqueta: T.etiquetaNivel(Number(r.nivel)),
      evaluaciones: Number(r.evaluaciones),
      actualizado: String(r.updated_at),
    })),
    ultimas: u.rows.map((r) => ({
      fecha: String(r.fecha),
      lenguaje: String(r.lenguaje),
      puntaje: Number(r.puntaje),
      nivel_estimado: Number(r.nivel_estimado),
      nivel_nuevo: Number(r.nivel_nuevo),
    })),
  };
});
