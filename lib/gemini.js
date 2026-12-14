// Llamada a la API de Gemini desde el servidor. La clave nunca llega al navegador.
const { ConfigError, HttpError } = require("./errors");

// Se prueban en orden: si un modelo no existe o se quedó sin cupo, pasa al siguiente.
const MODELOS = ["gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-2.5-flash"];
const REINTENTABLES = new Set([404, 429, 500, 503]);

function leerJson(texto) {
  const limpio = String(texto).trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(limpio);
  } catch (e) {
    return null;
  }
}

async function generarJSON({ system, parts, temperature = 0.8, maxOutputTokens = 8192, fetchImpl = fetch }) {
  const clave = process.env.GEMINI_API_KEY;
  if (!clave) throw new ConfigError("Falta GEMINI_API_KEY");
  const modelos = [...new Set([process.env.GEMINI_MODEL, ...MODELOS].filter(Boolean))];
  const limite = Date.now() + 50000;
  let ultimo = null;

  for (const modelo of modelos) {
    const resto = limite - Date.now();
    if (resto < 3000) break;
    let r;
    try {
      r = await fetchImpl(
        "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(modelo) + ":generateContent",
        {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": clave },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: "user", parts }],
            generationConfig: { temperature, maxOutputTokens, responseMimeType: "application/json" },
          }),
          signal: AbortSignal.timeout(Math.min(30000, resto)),
        }
      );
    } catch (e) {
      ultimo = new HttpError(504, "Gemini tardó demasiado. Intenta de nuevo.");
      continue;
    }
    if (r.ok) {
      const j = await r.json();
      const texto = ((j.candidates || [])[0]?.content?.parts || []).map((p) => p.text || "").join("");
      const data = texto ? leerJson(texto) : null;
      if (data && typeof data === "object") return { modelo, data };
      ultimo = new HttpError(502, "Gemini devolvió una respuesta que no pude leer. Intenta de nuevo.");
      continue;
    }
    if (REINTENTABLES.has(r.status)) {
      ultimo = new HttpError(
        r.status === 429 ? 429 : 503,
        r.status === 429
          ? "Gemini se quedó sin cupo gratis por ahora. Intenta en unos minutos."
          : "Gemini no está disponible ahora. Intenta en unos minutos."
      );
      continue;
    }
    if (r.status === 400 || r.status === 401 || r.status === 403) {
      throw new ConfigError("Gemini rechazó la clave o la petición (" + r.status + "). Revisa GEMINI_API_KEY");
    }
    ultimo = new HttpError(502, "Gemini respondió con un error (" + r.status + ").");
  }
  throw ultimo || new HttpError(503, "Gemini no respondió.");
}

module.exports = { generarJSON, MODELOS };
