# Integración con ListApp (Android)

La app **ListApp** se conecta al foro secreto de este portfolio para leer y abrir hilos en la
categoría **ListApp**. La app no guarda credenciales de servicio: usa la configuración pública
de Firebase (la misma API key restringida del proyecto web) y las reglas de Firestore.

## Categoría del foro

Documento `categories/listapp` en producción:

| Campo         | Valor                      |
| ------------- | -------------------------- |
| `name`        | `ListApp`                  |
| `slug`        | `listapp`                  |
| `suit`        | `♦`                        |
| `type`        | `foro`                     |
| `audience`    | `members`                  |
| `whoPosts`    | `members`                  |
| `review`      | `true` (pasan a `pending`) |
| `whoComments` | `members`                  |

`npm run seed:blog` crea la misma categoría en el emulador local.

## Autenticación (Firebase Auth REST)

- **Inicio de sesión:** `POST https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=API_KEY`
  con `{ "email", "password", "returnSecureToken": true }`.
- **Renovación:** `POST https://securetoken.googleapis.com/v1/token?key=API_KEY` con
  `grant_type=refresh_token&refresh_token=...`.
- La API key web está restringida por `Referer` a los dominios del proyecto. Las llamadas de la
  app envían la cabecera `Referer: https://portfolio-maurosh.web.app/`.
- Cuentas válidas: las mismas del portfolio (`members/{uid}` aprobado, es decir
  `status == "active"`). El registro y la aprobación se hacen desde la web.

## Foro (Firestore REST)

- **Estado de miembro:** `GET .../documents/members/{uid}`.
- **Hilos publicados:** `POST .../documents:runQuery` filtrando `categoryId == "listapp"`,
  `status == "published"` y `vipOnly == false`.
- **Hilo nuevo:** escritura con `documents:commit` sobre `posts/{slug}` y las claves que exige
  `validPost` en `firestore.rules`. Como la categoría tiene revisión, nace con
  `status: "pending"`, `kind: "thread"`, `vipOnly: false`, `pinned: false` y `closed: false`;
  `createdAt` y `updatedAt` van como transformación `REQUEST_TIME`.
- **Respuestas:** lectura de `posts/{slug}/comments` y creación con `authorId`, `authorName`,
  `content` y `createdAt` como `REQUEST_TIME`.

Las reglas de Firestore siguen siendo la única barrera de seguridad: un miembro pendiente o
baneado no puede leer ni escribir.

## ListApp web (`/secreto/listapp`)

La zona secreta del portfolio incluye un apartado propio de ListApp que usa la misma sesión y
cuenta que el rincón secreto (no hay un registro separado). Tiene pestañas para **Objetivos**,
**Notas**, **Recetas**, **Menú semanal**, **Proyectos IA** (con plantillas), **Guías** y
**Copia y sincronización**. Los adjuntos de notas y las fotos de recetas solo viven en la app
Android; al importar un backup se conservan sus rutas locales pero no se suben archivos.

### Datos por usuario (`listapp/{uid}`)

| Campo       | Tipo   | Descripción                                           |
| ----------- | ------ | ----------------------------------------------------- |
| `uid`       | string | UID de la cuenta; debe coincidir con el documento.    |
| `payload`   | string | Backup JSON unificado de ListApp (formato v7).        |
| `updatedAt` | int    | Milisegundos desde epoch de la última sincronización. |
| `updatedBy` | string | UID que realizó la escritura.                         |

`updatedAt` se envía como `integerValue` en Firestore REST.

Reglas de `firestore.rules`:

- El **dueño** puede leer, crear, actualizar y borrar su documento `listapp/{uid}`
  (`isMember() && request.auth.uid == uid`).
- El **admin** (claim `role: admin`) cuenta como miembro activo aunque no tenga ficha, así que
  puede leer cualquier documento y escribir/borrar el suyo.
- Campos cerrados: solo `uid`, `payload`, `updatedAt` y `updatedBy`; `payload` no vacío y como
  máximo **1 MB UTF-8 (1.000.000 bytes)** para dejar margen bajo el límite de 1 MiB por
  documento de Firestore (ampliado desde 800 KB en la release 0.16.0 de ListApp).
- La API key pública sigue siendo la misma y las reglas son la única barrera de seguridad.

### Sincronización con la app Android

- En ListApp, _Ajustes → Cuenta web y foro ListApp → Sincronización con ListApp web_ tiene
  **Subir a la web** (escribe `listapp/{uid}` con el backup actual) y **Descargar de la web**
  (carga el `payload` y reemplaza los datos locales de todos los módulos).
- La sincronización es **manual** para no pisar cambios sin querer. Los adjuntos no se suben
  y las rutas locales existentes se conservan si el archivo sigue en el móvil.
- En la web los cambios se autoguardan con un pequeño retardo (y hay botón manual); la copia
  también se puede exportar/importar como JSON desde la pestaña de copia.

## Dónde se configura en la app

En ListApp, `data/PortfolioApi.kt` contiene el proyecto, la categoría y la API key pública
(mantenerla sincronizada con `VITE_FIREBASE_API_KEY` si se rota). La sesión se guarda en
`SharedPreferences` de la app (`AppSettings`) y se borra al cerrar sesión. Si la API key o los
dominios autorizados cambian en Firebase, actualiza este documento y la constante de la app.
