// Consultas a la base de datos del tutor. Lo sensible se guarda cifrado.
const { cifrar, descifrar } = require("./crypto");

async function getNivel(db, lenguaje) {
  const r = await db.execute({ sql: "SELECT nivel, evaluaciones FROM niveles WHERE lenguaje = ?", args: [lenguaje] });
  return r.rows.length ? { nivel: Number(r.rows[0].nivel), evaluaciones: Number(r.rows[0].evaluaciones) } : null;
}

async function getEjercicios(db, fecha, lenguaje, clave) {
  const r = await db.execute({
    sql: "SELECT intentos, json FROM ejercicios WHERE fecha = ? AND lenguaje = ?",
    args: [fecha, lenguaje],
  });
  if (!r.rows.length) return null;
  const data = JSON.parse(descifrar(String(r.rows[0].json), clave));
  return { intentos: Number(r.rows[0].intentos), ejercicios: data.ejercicios, modelo: data.modelo };
}

async function guardarEjercicios(db, fecha, lenguaje, intentos, data, clave) {
  await db.execute({
    sql:
      "INSERT INTO ejercicios (fecha, lenguaje, intentos, json, updated_at) VALUES (?, ?, ?, ?, ?) " +
      "ON CONFLICT(fecha, lenguaje) DO UPDATE SET intentos = excluded.intentos, json = excluded.json, updated_at = excluded.updated_at",
    args: [fecha, lenguaje, intentos, cifrar(JSON.stringify(data), clave), new Date().toISOString()],
  });
}

async function temasPrevios(db, lenguaje, clave) {
  const r = await db.execute({
    sql: "SELECT json FROM ejercicios WHERE lenguaje = ? ORDER BY fecha DESC LIMIT 14",
    args: [lenguaje],
  });
  const temas = [];
  for (const row of r.rows) {
    try {
      const d = JSON.parse(descifrar(String(row.json), clave));
      for (const e of d.ejercicios || []) if (e.tema) temas.push(e.tema);
    } catch (e) {
      // una fila ilegible no debe impedir pedir ejercicios nuevos
    }
  }
  return [...new Set(temas)].slice(0, 30);
}

async function contarEvaluaciones(db, fecha) {
  const r = await db.execute({ sql: "SELECT COUNT(*) AS n FROM evaluaciones WHERE fecha = ?", args: [fecha] });
  return Number(r.rows[0].n);
}

async function guardarEvaluacion(db, { fecha, lenguaje, puntaje, estimado, nivelNuevo, evaluaciones, detalle }, clave) {
  const ahora = new Date().toISOString();
  await db.batch(
    [
      {
        sql: "INSERT INTO evaluaciones (fecha, lenguaje, puntaje, nivel_estimado, nivel_nuevo, json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        args: [fecha, lenguaje, puntaje, estimado, nivelNuevo, cifrar(JSON.stringify(detalle), clave), ahora],
      },
      {
        sql:
          "INSERT INTO niveles (lenguaje, nivel, evaluaciones, updated_at) VALUES (?, ?, ?, ?) " +
          "ON CONFLICT(lenguaje) DO UPDATE SET nivel = excluded.nivel, evaluaciones = excluded.evaluaciones, updated_at = excluded.updated_at",
        args: [lenguaje, nivelNuevo, evaluaciones, ahora],
      },
    ],
    "write"
  );
}

module.exports = { getNivel, getEjercicios, guardarEjercicios, temasPrevios, contarEvaluaciones, guardarEvaluacion };
