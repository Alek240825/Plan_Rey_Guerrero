# Plan Guerrero al Rey: Vercel + Turso

Qué hace: publica tu plan en una dirección fija y guarda tu historial en una base de datos Turso (SQLite en la nube). Si abres la página en el celular o en el computador, ves lo mismo.

Las cuentas de Turso y Vercel las creas tú. Yo no tengo acceso a ellas.

## 1. Turso (desde el navegador)

1. Crea una cuenta en https://turso.tech
2. Crea una base de datos nueva, por ejemplo `plan-rey`.
3. Copia su URL (empieza por `libsql://`).
4. Genera un token de esa base de datos con permiso de lectura y escritura y cópialo.

## 2. Vercel (PowerShell)

Abre PowerShell dentro de esta carpeta y corre:

    npx vercel login
    npx vercel

Responde: continuar con el despliegue, proyecto nuevo, nombre `plan-guerrero-al-rey`, carpeta `./`, sin cambiar configuración.

Luego guarda las 3 variables (cada comando te pide el valor, pégalo):

    npx vercel env add TURSO_DATABASE_URL production
    npx vercel env add TURSO_AUTH_TOKEN production
    npx vercel env add APP_KEY production

`APP_KEY` es tu clave personal: elige una larga (12 o más caracteres) que no uses en otro sitio.

Publica de nuevo con las variables:

    npx vercel --prod

## 3. Usarlo

1. Abre la dirección que te da Vercel.
2. En la sección de Sincronización, escribe tu `APP_KEY` y toca Conectar.
3. Repite eso una vez en cada dispositivo. Después sincroniza solo.

Si dos dispositivos cambian cosas a la vez, gana el último que guardó. El botón de respaldo sigue sirviendo: úsalo cada domingo.

## Seguridad

La página es pública, pero los datos solo se leen y se escriben con tu clave. No la compartas ni la pegues en el código.
