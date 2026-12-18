# Configurar Firebase paso a paso

Proyecto: **portfolio-maurosh**. Esto solo hay que hacerlo una vez.

## 1. Registrar la app web

1. Entra en <https://console.firebase.google.com> y abre `portfolio-maurosh`.
2. En la portada del proyecto pulsa el icono **`</>`** (Web).
3. Apodo de la app: `portfolio-web`. Marca **"Configurar también Firebase Hosting"**.
4. Pulsa **Registrar app**. Verás un bloque `const firebaseConfig = { ... }`.
5. En tu ordenador, dentro del repo:
   ```bash
   cp .env.example .env.local
   ```
6. Copia cada valor de `firebaseConfig` a su variable en `.env.local`:

   | firebaseConfig      | .env.local                          |
   | ------------------- | ----------------------------------- |
   | `apiKey`            | `VITE_FIREBASE_API_KEY`             |
   | `authDomain`        | `VITE_FIREBASE_AUTH_DOMAIN`         |
   | `projectId`         | `VITE_FIREBASE_PROJECT_ID`          |
   | `storageBucket`     | `VITE_FIREBASE_STORAGE_BUCKET`      |
   | `messagingSenderId` | `VITE_FIREBASE_MESSAGING_SENDER_ID` |
   | `appId`             | `VITE_FIREBASE_APP_ID`              |

   > La config web no es secreta (acaba en el navegador), pero `.env.local` igualmente no se
   > sube. Lo que nunca debe salir de tu máquina son las **claves de servicio** (Admin SDK).

> **App Android ListApp:** comparte el mismo proyecto y cuenta. Su integración (categoría
> `ListApp` del foro, API key pública, cabecera `Referer` y llamadas REST) está documentada en
> [docs/LISTAPP.md](LISTAPP.md).

## 2. Activar Firestore

1. Menú lateral > **Compilación > Firestore Database > Crear base de datos**.
2. Edición **Standard**, ubicación **`europe-southwest1` (Madrid)**. La ubicación no se
   puede cambiar después.
3. Modo **producción** (todo cerrado). Nuestras reglas se suben desde el repo con
   `firebase deploy --only firestore:rules`.

## 3. Activar Authentication

1. Menú lateral > **Compilación > Authentication > Comenzar**.
2. Pestaña **Método de acceso**:
   - **Correo electrónico/contraseña** > Habilitar (deja "vínculo de correo" desactivado) > Guardar.
   - **Google** > Habilitar > elige tu email como "correo de asistencia" > Guardar.
3. Pestaña **Configuración > Dominios autorizados**: `localhost` ya viene. Cuando hagamos
   deploy, añade también tu dominio si usas uno propio.

## 4. Firebase CLI

`firebase-tools` ya viene como dependencia del proyecto (usa `npx firebase ...`).

```bash
npx firebase login          # abre el navegador para iniciar sesión con tu cuenta de Google
npx firebase projects:list  # deberías ver portfolio-maurosh
```

## 5. Requisito del emulador

El emulador de Firestore necesita **Java 11 o superior**. Compruébalo con `java -version`.
Si no lo tienes: instala Temurin 21 desde <https://adoptium.net>.

## 6. Arrancar en local

```bash
npm install
cp .env.example .env.local   # si no lo hiciste ya
npm run emulators            # terminal 1: Auth + Firestore + UI en http://127.0.0.1:4000
npm run dev                  # terminal 2: la web en http://localhost:5173
```

## 7. Darte el rol admin (solo una vez)

El rol se guarda como custom claim y solo se puede poner con el Admin SDK, desde tu ordenador.

### En el emulador (para probar)

```bash
npm run emulators                                   # terminal 1
npm run seed:blog                                   # (opcional) datos de ejemplo del blog
npm run dev                                         # terminal 2: regístrate en /login
npm run set-admin -- mserranohevia@gmail.com --emulator
```

### En producción

1. Regístrate en la web (con email/contraseña o con Google) usando `mserranohevia@gmail.com`.
2. Elige **una** forma de dar credenciales al script:
   - **A (recomendada) — gcloud:** instala Google Cloud CLI y ejecuta
     `gcloud auth application-default login`, y entra con la cuenta dueña del proyecto.
   - **B — clave de servicio:** Consola de Firebase > ⚙️ Configuración del proyecto >
     **Cuentas de servicio** > **Generar nueva clave privada**. Guarda el JSON **fuera del repo**
     (por ejemplo `~/claves/portfolio-maurosh.json`) y:
     ```bash
     export GOOGLE_APPLICATION_CREDENTIALS=~/claves/portfolio-maurosh.json
     ```
     Nunca lo copies dentro del proyecto (aun así, `.gitignore` bloquea esos nombres).
3. Ejecuta:
   ```bash
   npm run set-admin -- mserranohevia@gmail.com
   ```
4. En la web, ve a **Mi cuenta** y pulsa **Actualizar permisos** (o sal y vuelve a entrar).
   Debería poner "Rol: Administrador".

Para quitar el rol: `npm run set-admin -- <email> --revoke`.
Para dar otro rol: `npm run set-admin -- <email> --role memberEsp` (roles: `admin`, `memberEsp`, `member`).

## 8. Storage (opcional, para subir portadas del blog)

Los buckets nuevos de Cloud Storage requieren el **plan Blaze** (pago por uso con capa gratuita).
Sin él, el blog funciona igual pegando la URL de la imagen.

1. Consola > **Compilación > Storage > Comenzar** (te pedirá pasar a Blaze).
2. Ubicación: la misma región que Firestore si está disponible.
3. Sube las reglas: `npx firebase deploy --only storage`.

## 9. Subir las reglas de Firestore

```bash
npm run test:rules                             # siempre antes de subir
npx firebase deploy --only firestore:rules
```

## 10. Desplegar la web

**Automático:** cada push a `main` (por ejemplo, al fusionar una PR) lanza
`.github/workflows/ci-deploy.yml`, que pasa lint, typecheck, tests y tests de reglas y, si todo
está en verde, despliega Hosting y las reglas de Firestore. Lo ves en GitHub → pestaña
**Actions**. La web queda en https://portfolio-maurosh.web.app

- GitHub se autentica en Google con **Workload Identity Federation** (sin claves guardadas):
  pool `github`, proveedor `github-oidc`, solo para este repo y la rama `main`.
- Cuenta de servicio `github-deployer` con permisos mínimos: Hosting, reglas, índices y
  lectura de Firebase.

**Manual** (si alguna vez hace falta):

```bash
npm run deploy   # build + firebase deploy --only hosting,firestore:rules
```

`npm run build` usa `.env.production`, que fuerza `VITE_USE_EMULATORS=false` aunque tu
`.env.local` diga `true`.
