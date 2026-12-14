# Del Guerrero al Rey

Página del plan (HTML) con inicio de sesión de Google, sincronización cifrada y ejercicios de código a mano evaluados por Gemini. Se despliega en Vercel.

## Qué hay

- `index.html`: la página.
- `firebase-config.js`: configuración PÚBLICA de Firebase. Pega **solo el objeto** `firebaseConfig`; si pegas las líneas `import`, la página falla.
- `api/state.js`: guarda tus marcas en Turso, cifradas.
- `api/ejercicios.js`, `api/evaluar.js`, `api/progreso.js`: ejercicios, evaluación con Gemini y nivel por lenguaje.
- `api/evidencia.js`: evidencia diaria del curso (foto o archivo, máximo 3 al día, guardada cifrada en la base).
- `api/semana.js`: calificación semanal de Gemini (máximo 3 al día).
- `lib/`: cifrado, verificación de sesión, base de datos, Gemini.
- `storage.rules`: reglas para Firebase Storage (opcional).
- `test/`: pruebas (`npm test`).

## Pasos (una sola vez)

### 1. Firebase: inicio de sesión con Google
1. Firebase console > tu proyecto > **Configuración del proyecto > Tus apps > Agregar app web**. Copia la configuración y pégala en `firebase-config.js` (apiKey, authDomain, projectId, appId).
2. **Authentication > Método de acceso > Google > Habilitar** y guarda.
3. **Authentication > Configuración > Dominios autorizados > Agregar dominio**: el de tu página en Vercel (por ejemplo `tu-proyecto.vercel.app`).
4. Si el botón "Entrar con Google" no hace nada, abre la consola del navegador (F12). Puede ser la versión del SDK: cámbiala en `SDK_VERSION` de `firebase-config.js`.

### 2. Gemini (gratis)
Crea una clave en Google AI Studio (aistudio.google.com > Get API key). Va solo en Vercel, nunca en el código.

### 3. Clave de cifrado
En PowerShell:

```powershell
$b = New-Object byte[] 32; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
```

Guarda ese texto en un lugar seguro además de Vercel. **Si lo pierdes, pierdes los datos guardados**: no se pueden descifrar.

### 4. Variables en Vercel
Proyecto > Settings > Environment Variables:

| Variable | Valor |
|---|---|
| `FIREBASE_PROJECT_ID` | el projectId de Firebase |
| `ALLOWED_EMAIL` | tu correo de Google |
| `GEMINI_API_KEY` | la clave de AI Studio |
| `ENCRYPTION_KEY` | la clave del paso 3 |
| `TURSO_DATABASE_URL` | la que ya tenías |
| `TURSO_AUTH_TOKEN` | la que ya tenías |
| `GEMINI_MODEL` | opcional: fuerza un modelo |

`APP_KEY` ya no se usa; puedes borrarla. Después haz **Redeploy**.

### 5. Storage (opcional, guarda copia de tus fotos y archivos)
Firebase Storage exige el plan **Blaze** (tarjeta). Hay uso gratis, pero pon una alerta de presupuesto. Si lo activas: pega `storage.rules` en Storage > Reglas (cambia `TU_CORREO@gmail.com`) y escribe tu `storageBucket` en `firebase-config.js`. Sin Storage todo funciona igual: la evaluación no lo necesita.

## Notas

- **Pantalla de entrada:** el plan solo se muestra tras entrar con Google. Es una barrera de la página; la protección real de tus datos está en la API, que rechaza todo sin tu sesión. El HTML del plan sigue siendo público.
- **Control semanal:** la nota combina datos verificables (ejercicios evaluados y evidencias del curso) con tus hábitos declarados, y Gemini no puede alejarse más de 1,5 puntos de una nota calculada (hábitos 30 %, código 30 %, curso 30 %, reflexión 10 %). Un día sin evidencia no cuenta como día de curso.
- **Respaldo:** se quitó. Tus datos viven en Turso, cifrados.
- **Base de datos:** se queda Turso (gratis). Firebase SQL Connect usa Cloud SQL de Postgres: 3 meses gratis y luego desde unos 9 USD al mes. Todo el acceso está en `lib/db.js` por si algún día quieres cambiarlo.
- **Cifrado:** tus marcas, ejercicios y evaluaciones se guardan cifrados (AES-256-GCM) en la base. Los archivos de Storage quedan protegidos por las reglas y el cifrado de Google, no por tu clave.
- **Privacidad de Gemini gratis:** Google puede usar lo que envíes para mejorar sus productos y personas pueden revisarlo. Solo se envían los ejercicios y tu entrega.
- **Límites:** 3 juegos de ejercicios por día y lenguaje, 10 evaluaciones por día. Si Gemini dice que no hay cupo, espera unos minutos.
- **Nivel:** de 1 a 10 por lenguaje. Cada entrega lo mueve como máximo 1 punto.
- **Día cumplido:** ahora exige 4 mínimos: despertar, postulaciones, curso y código a mano.
