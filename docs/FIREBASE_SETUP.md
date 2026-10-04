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

## 2. Activar Firestore

1. Menú lateral > **Compilación > Firestore Database > Crear base de datos**.
2. Edición **Standard**, ubicación **`europe-southwest1` (Madrid)**. La ubicación no se
   puede cambiar después.
3. Modo **producción** (todo cerrado). Nuestras reglas se suben desde el repo con
   `firebase deploy --only firestore:rules`.

## 3. Activar Authentication

1. Menú lateral > **Compilación > Authentication > Comenzar**.
2. Los proveedores se activan en la fase de Auth (ver docs/ROADMAP.md).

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
