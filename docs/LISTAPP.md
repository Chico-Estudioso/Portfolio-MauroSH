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

## Dónde se configura en la app

En ListApp, `data/PortfolioApi.kt` contiene el proyecto, la categoría y la API key pública
(mantenerla sincronizada con `VITE_FIREBASE_API_KEY` si se rota). La sesión se guarda en
`SharedPreferences` de la app (`AppSettings`) y se borra al cerrar sesión. Si la API key o los
dominios autorizados cambian en Firebase, actualiza este documento y la constante de la app.
