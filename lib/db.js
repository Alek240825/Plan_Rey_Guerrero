// Base de datos en Turso (SQLite en la nube). Todo el acceso pasa por aquí.
const { createClient } = require("@libsql/client");
const { ConfigError } = require("./errors");

const TABLAS = [
  "CREATE TABLE IF NOT EXISTS plan_state (id INTEGER PRIMARY KEY CHECK (id = 1), json TEXT NOT NULL, updated_at TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS niveles (lenguaje TEXT PRIMARY KEY, nivel REAL NOT NULL, evaluaciones INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS ejercicios (fecha TEXT NOT NULL, lenguaje TEXT NOT NULL, intentos INTEGER NOT NULL DEFAULT 1, json TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (fecha, lenguaje))",
  "CREATE TABLE IF NOT EXISTS evaluaciones (id INTEGER PRIMARY KEY AUTOINCREMENT, fecha TEXT NOT NULL, lenguaje TEXT NOT NULL, puntaje REAL, nivel_estimado REAL, nivel_nuevo REAL, json TEXT NOT NULL, created_at TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS evidencias (id INTEGER PRIMARY KEY AUTOINCREMENT, fecha TEXT NOT NULL, nombre TEXT NOT NULL, mime TEXT NOT NULL, nota TEXT NOT NULL, json TEXT NOT NULL, created_at TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS revisiones (id INTEGER PRIMARY KEY AUTOINCREMENT, inicio TEXT NOT NULL, fecha TEXT NOT NULL, puntaje REAL NOT NULL, json TEXT NOT NULL, created_at TEXT NOT NULL)",
];

async function abrirDb({ url, authToken }) {
  if (!url) throw new ConfigError("Falta TURSO_DATABASE_URL");
  const db = createClient({ url, authToken });
  await db.batch(TABLAS, "write");
  return db;
}

module.exports = { abrirDb };
