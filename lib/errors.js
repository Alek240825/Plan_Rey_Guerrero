// Errores que los endpoints saben convertir en respuestas HTTP.
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Falta una variable de entorno o está mal escrita.
class ConfigError extends Error {}

module.exports = { HttpError, ConfigError };
