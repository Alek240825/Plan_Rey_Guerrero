// Cifrado AES-256-GCM de lo que se guarda en la base de datos.
// Formato guardado: v1.<iv>.<etiqueta>.<texto cifrado>, todo en base64.
const crypto = require("crypto");
const { ConfigError } = require("./errors");

function claveDesdeEnv() {
  const k = Buffer.from(process.env.ENCRYPTION_KEY || "", "base64");
  if (k.length !== 32) {
    throw new ConfigError("ENCRYPTION_KEY debe ser una clave de 32 bytes en base64");
  }
  return k;
}

function cifrar(texto, clave) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", clave, iv);
  const ct = Buffer.concat([c.update(texto, "utf8"), c.final()]);
  return ["v1", iv.toString("base64"), c.getAuthTag().toString("base64"), ct.toString("base64")].join(".");
}

function descifrar(valor, clave) {
  // Filas guardadas antes del cifrado (JSON en texto plano) se leen tal cual.
  if (typeof valor !== "string" || !valor.startsWith("v1.")) return valor;
  const [, iv, tag, ct] = valor.split(".");
  const d = crypto.createDecipheriv("aes-256-gcm", clave, Buffer.from(iv, "base64"));
  d.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([d.update(Buffer.from(ct, "base64")), d.final()]).toString("utf8");
}

module.exports = { claveDesdeEnv, cifrar, descifrar };
