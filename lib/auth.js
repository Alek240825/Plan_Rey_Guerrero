// Verifica el token de Firebase Auth (inicio de sesión con Google) sin guardar secretos:
// solo comprueba la firma con las claves públicas de Google.
const { createRemoteJWKSet, jwtVerify } = require("jose");
const { ConfigError } = require("./errors");

const JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
let remoto = null;

function crearVerificador({ projectId, allowedEmail, jwks }) {
  const permitido = String(allowedEmail).trim().toLowerCase();
  return async function verificar(req) {
    const m = /^Bearer (.+)$/.exec(req.headers.authorization || "");
    if (!m) return null;
    try {
      const { payload } = await jwtVerify(m[1], jwks, {
        issuer: "https://securetoken.google.com/" + projectId,
        audience: projectId,
        algorithms: ["RS256"],
        clockTolerance: 10,
      });
      const email = String(payload.email || "").toLowerCase();
      const proveedor = payload.firebase && payload.firebase.sign_in_provider;
      if (!payload.sub || payload.email_verified !== true) return null;
      if (proveedor !== "google.com") return null;
      if (email !== permitido) return null;
      return { uid: payload.sub, email };
    } catch (e) {
      return null;
    }
  };
}

function verificadorDesdeEnv() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const allowedEmail = process.env.ALLOWED_EMAIL;
  if (!projectId || !allowedEmail) {
    throw new ConfigError("Faltan FIREBASE_PROJECT_ID o ALLOWED_EMAIL");
  }
  remoto = remoto || createRemoteJWKSet(new URL(JWKS_URL));
  return crearVerificador({ projectId, allowedEmail, jwks: remoto });
}

module.exports = { crearVerificador, verificadorDesdeEnv };
