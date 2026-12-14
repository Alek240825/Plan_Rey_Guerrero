# Plan Guerrero al Rey: Vercel + Turso

Qué hace: publica tu plan en una dirección fija y guarda tu historial en una base de datos Turso (SQLite en la nube). Si abres la página en el celular o en el computador, ves lo mismo.

Las cuentas de Turso y Vercel las creas tú. Yo no tengo acceso a ellas.

## 1. Turso (desde el navegador)

1. Crea una cuenta en https://turso.tech
2. Crea una base de datos nueva, por ejemplo `plan-rey`.
3. Copia su URL (empieza por `libsql://`).
4. Genera un token de esa base de datos con permiso de lectura y escritura y cópialo.

## 2. Vercel (desde la web, con tu repositorio de GitHub)

El repositorio ya está subido a GitHub y tu cuenta de Vercel está conectada a GitHub.

1. En https://vercel.com/new elige tu repositorio y toca **Import**.
2. Deja la configuración por defecto: framework **Other**, carpeta raíz `./`, sin comando de build. Vercel instala solo la dependencia de `package.json`.
3. Antes de tocar **Deploy**, abre **Environment Variables** y agrega estas tres, para el entorno **Production**:

| Nombre | Valor |
| --- | --- |
| `TURSO_DATABASE_URL` | la URL `libsql://...` de Turso |
| `TURSO_AUTH_TOKEN` | el token de Turso |
| `APP_KEY` | tu clave personal: elige una larga (12 o más caracteres) que no uses en otro sitio |

4. Toca **Deploy**.

Si ya habías desplegado sin las variables, agrégalas en **Settings → Environment Variables** y luego, en **Deployments**, abre el último despliegue y elige **Redeploy**. Las variables nuevas solo aplican a despliegues nuevos.

Desde ahí, cada `git push` a la rama principal se despliega solo.

## 3. Usarlo

1. Abre la dirección que te da Vercel.
2. En la sección de Sincronización, escribe tu `APP_KEY` y toca Conectar.
3. Repite eso una vez en cada dispositivo. Después sincroniza solo.

Si dos dispositivos cambian cosas a la vez, gana el último que guardó. El botón de respaldo sigue sirviendo: úsalo cada domingo.

## Si algo falla

- **"Sin conexión o clave incorrecta":** revisa que `APP_KEY` sea idéntica a la que pusiste en Vercel y que hiciste Redeploy después de agregarla.
- **Error 500 al sincronizar:** revisa `TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN`, y que el token tenga permiso de escritura. Los errores salen en **Logs** del proyecto en Vercel.
- **Pide iniciar sesión de Vercel al abrir la página:** es la protección de despliegues de Vercel. Usa la dirección de producción del proyecto, no la de una vista previa.

## Seguridad

La página es pública, pero los datos solo se leen y se escriben con tu clave. No la compartas ni la pegues en el código ni en GitHub. Las variables de entorno van únicamente en Vercel.