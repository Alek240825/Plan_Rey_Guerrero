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

// ---------- evidencias del curso ----------
async function guardarEvidencia(db, { fecha, nombre, mime, nota, contenido }, clave) {
  await db.execute({
    sql: "INSERT INTO evidencias (fecha, nombre, mime, nota, json, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    args: [fecha, nombre, mime, cifrar(nota, clave), cifrar(JSON.stringify(contenido), clave), new Date().toISOString()],
  });
}

async function evidenciasRango(db, ini, fin, clave, conContenido) {
  const r = await db.execute({
    sql: "SELECT id, fecha, nombre, mime, nota, json FROM evidencias WHERE fecha >= ? AND fecha <= ? ORDER BY id",
    args: [ini, fin],
  });
  return r.rows.map((x) => ({
    id: Number(x.id),
    fecha: String(x.fecha),
    nombre: String(x.nombre),
    mime: String(x.mime),
    nota: descifrar(String(x.nota), clave),
    contenido: conContenido ? JSON.parse(descifrar(String(x.json), clave)) : undefined,
  }));
}

async function evaluacionesRango(db, ini, fin) {
  const r = await db.execute({
    sql: "SELECT fecha, lenguaje, puntaje, nivel_estimado FROM evaluaciones WHERE fecha >= ? AND fecha <= ? ORDER BY id",
    args: [ini, fin],
  });
  return r.rows.map((x) => ({ fecha: String(x.fecha), lenguaje: String(x.lenguaje), puntaje: Number(x.puntaje), nivel_estimado: Number(x.nivel_estimado) }));
}

async function diasConEjercicios(db, ini, fin) {
  const r = await db.execute({ sql: "SELECT DISTINCT fecha FROM ejercicios WHERE fecha >= ? AND fecha <= ? ORDER BY fecha", args: [ini, fin] });
  return r.rows.map((x) => String(x.fecha));
}

// ---------- revisiones semanales ----------
async function contarRevisionesDia(db, fecha) {
  const r = await db.execute({ sql: "SELECT COUNT(*) AS n FROM revisiones WHERE fecha = ?", args: [fecha] });
  return Number(r.rows[0].n);
}
async function guardarRevision(db, { inicio, fecha, puntaje, detalle }, clave) {
  await db.execute({
    sql: "INSERT INTO revisiones (inicio, fecha, puntaje, json, created_at) VALUES (?, ?, ?, ?, ?)",
    args: [inicio, fecha, puntaje, cifrar(JSON.stringify(detalle), clave), new Date().toISOString()],
  });
}
async function ultimaRevision(db, inicio, clave) {
  const r = await db.execute({ sql: "SELECT json, created_at FROM revisiones WHERE inicio = ? ORDER BY id DESC LIMIT 1", args: [inicio] });
  if (!r.rows.length) return null;
  return { ...JSON.parse(descifrar(String(r.rows[0].json), clave)), creada: String(r.rows[0].created_at) };
}
async function listaRevisiones(db) {
  const r = await db.execute("SELECT inicio, puntaje, MAX(id) AS id FROM revisiones GROUP BY inicio ORDER BY inicio DESC LIMIT 12");
  return r.rows.map((x) => ({ inicio: String(x.inicio), puntaje: Number(x.puntaje) }));
}

Object.assign(module.exports, {
  guardarEvidencia, evidenciasRango, evaluacionesRango, diasConEjercicios,
  contarRevisionesDia, guardarRevision, ultimaRevision, listaRevisiones,
});
