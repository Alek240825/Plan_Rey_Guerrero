// Guarda y devuelve el estado del plan (hábitos, notas). Solo con sesión de Google autorizada.
// Lo que se guarda va cifrado con AES-256-GCM (ENCRYPTION_KEY).
const { handler } = require("../lib/handler");
const { HttpError } = require("../lib/errors");
const { cifrar, descifrar } = require("../lib/crypto");

module.exports = handler(["GET", "PUT"], async ({ req, deps }) => {
  const db = await deps.db();
  const clave = deps.key();

  if (req.method === "GET") {
    const r = await db.execute("SELECT json FROM plan_state WHERE id = 1");
    const state = r.rows.length ? JSON.parse(descifrar(String(r.rows[0].json), clave)) : null;
    return { state };
  }

  const state = req.body && req.body.state;
  if (!state || typeof state !== "object" || Array.isArray(state)) throw new HttpError(400, "estado inválido");
  const texto = JSON.stringify(state);
  if (texto.length > 500000) throw new HttpError(413, "muy grande");
  await db.execute({
    sql:
      "INSERT INTO plan_state (id, json, updated_at) VALUES (1, ?, ?) " +
      "ON CONFLICT(id) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at",
    args: [cifrar(texto, clave), new Date().toISOString()],
  });
  return { ok: true };
});
