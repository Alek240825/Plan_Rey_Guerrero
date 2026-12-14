// Guarda y devuelve el estado del plan. Protegido con la clave APP_KEY.
const crypto = require("crypto");
const { createClient } = require("@libsql/client");

let db = null;
let ready = null;

function getDb() {
  if (!db) {
    db = createClient({
      url: process.env.TURSO_DATABASE_URL,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
    ready = db.execute(
      "CREATE TABLE IF NOT EXISTS plan_state (id INTEGER PRIMARY KEY CHECK (id = 1), json TEXT NOT NULL, updated_at TEXT NOT NULL)"
    );
  }
  return ready.then(() => db);
}

function keyOk(given) {
  const real = process.env.APP_KEY || "";
  if (!real || typeof given !== "string") return false;
  const a = crypto.createHash("sha256").update(given).digest();
  const b = crypto.createHash("sha256").update(real).digest();
  return crypto.timingSafeEqual(a, b);
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!keyOk(req.headers["x-key"])) {
    return res.status(401).json({ error: "clave" });
  }
  try {
    const c = await getDb();
    if (req.method === "GET") {
      const r = await c.execute("SELECT json FROM plan_state WHERE id = 1");
      const state = r.rows.length ? JSON.parse(r.rows[0].json) : null;
      return res.status(200).json({ state });
    }
    if (req.method === "PUT") {
      const state = req.body && req.body.state;
      if (!state || typeof state !== "object" || Array.isArray(state)) {
        return res.status(400).json({ error: "estado inválido" });
      }
      const text = JSON.stringify(state);
      if (text.length > 500000) return res.status(413).json({ error: "muy grande" });
      await c.execute({
        sql: "INSERT INTO plan_state (id, json, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at",
        args: [text, new Date().toISOString()],
      });
      return res.status(200).json({ ok: true });
    }
    res.setHeader("Allow", "GET, PUT");
    return res.status(405).json({ error: "método" });
  } catch (e) {
    return res.status(500).json({ error: "servidor" });
  }
};
