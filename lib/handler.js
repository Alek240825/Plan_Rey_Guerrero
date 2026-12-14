// Envuelve cada endpoint: método permitido, sesión de Google válida y errores en JSON.
const { getDeps } = require("./deps");
const { HttpError, ConfigError } = require("./errors");

function handler(metodos, fn) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!metodos.includes(req.method)) {
      res.setHeader("Allow", metodos.join(", "));
      return res.status(405).json({ error: "método" });
    }
    let autenticado = false;
    try {
      const deps = getDeps();
      const user = await deps.verify(req);
      if (!user) return res.status(401).json({ error: "sesion" });
      autenticado = true;
      const salida = await fn({ req, user, deps });
      return res.status(200).json(salida);
    } catch (e) {
      if (e instanceof HttpError) return res.status(e.status).json({ error: e.message });
      if (e instanceof ConfigError) {
        console.error("config:", e.message);
        // El detalle solo se muestra a quien ya inició sesión.
        return res.status(500).json(autenticado ? { error: "config", detalle: e.message } : { error: "servidor" });
      }
      console.error("error:", e && e.message);
      return res.status(500).json({ error: "servidor" });
    }
  };
}

module.exports = { handler };
