// Dependencias de los endpoints. En producción salen de las variables de entorno;
// las pruebas las reemplazan con setDeps (nunca se llama desde una petición).
const { verificadorDesdeEnv } = require("./auth");
const { abrirDb } = require("./db");
const { generarJSON } = require("./gemini");
const { claveDesdeEnv } = require("./crypto");

let reemplazo = null;
let dbPromesa = null;

function setDeps(o) {
  reemplazo = o;
  dbPromesa = null;
}

function getDeps() {
  if (reemplazo) return reemplazo;
  return {
    verify: (req) => verificadorDesdeEnv()(req),
    db: () => {
      if (!dbPromesa) {
        dbPromesa = abrirDb({
          url: process.env.TURSO_DATABASE_URL,
          authToken: process.env.TURSO_AUTH_TOKEN,
        }).catch((e) => {
          dbPromesa = null;
          throw e;
        });
      }
      return dbPromesa;
    },
    key: claveDesdeEnv,
    gemini: generarJSON,
  };
}

module.exports = { getDeps, setDeps };
