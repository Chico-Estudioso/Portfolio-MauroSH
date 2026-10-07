# Checklist de seguridad

Revisado en la fase 2.5. Marca lo que cambie en cada fase.

## Acceso y datos

- [x] **La seguridad real son las reglas** (`firestore.rules`, `storage.rules`). Las guardas de
      ruta del cliente y el minijuego son solo UX.
- [x] **Roles por custom claim `role`** (`admin` | `memberEsp` | `member`), asignados solo con el
      Admin SDK (`npm run set-admin`). El cliente no puede cambiarlos. Un rol desconocido no da
      permisos.
- [x] **Portfolio:** lectura pública solo de lo `visible == true`; los ocultos solo los ve el
      admin. Escritura solo admin, con validación de campos, tipos y longitudes.
- [x] **Historial:** toda escritura del portfolio exige `updatedBy == uid` y
      `updatedAt == request.time`.
- [x] **Datos privados** (`private/profile`: teléfono, dirección, nacimiento): solo los lee y
      escribe el admin. Nunca van al repo, a la web pública ni al CV público (hay test).
- [x] **Blog:** solo usuarios con sesión leen lo publicado; borradores solo admin; propuestas
      `pending` solo si `settings/blog.membersCanPost`; comentarios: crear (member), borrar
      (autor o admin), nadie edita.
- [x] **Moderación:** listar todos los comentarios (`collectionGroup`) solo admin.
- [x] **Cuentas con aprobación:** `members/{uid}` nace `pending` (lo crea el propio usuario, sin
      poder elegir estado ni VIP); solo el admin aprueba, banea o da VIP. Las reglas del blog
      exigen `status == 'active'`, así que saltarse el puzzle o teclear `/secreto` no da acceso.
- [x] **Permisos por categoría** (`categories/{id}`):
  - qué se publica, quién la ve, quién publica, revisión y quién comenta;
  - las reglas los aplican al crear posts y comentarios;
  - las categorías y posts VIP no se pueden leer ni listar sin ser VIP;
  - un no VIP debe filtrar por `audience` / `vipOnly`, y hay tests que comprueban que una
    consulta sin filtrar falla.
- [x] **El minijuego no protege nada:** su código llega al navegador como cualquier otro. Solo
      decide cuándo se enseña la pantalla de registro.
- [x] **Archivos (`media` en Firestore):** lectura pública, escritura solo admin con historial;
      mime en lista blanca (PNG/JPG/WebP/GIF/AVIF y PDF; SVG no: puede llevar scripts),
      ≤ 4,5 MB, ≤ 8 trozos de ≤ 800.000 caracteres. Se muestran como `blob:` desde el
      navegador, nunca como HTML. Nada privado debe subirse aquí (es público).
- [x] **Storage** (para cuando haya Blaze): mismas restricciones de tipo y tamaño. Escritura
      solo admin.
- [x] **Ajustes** (`settings/site`, `settings/texts`, `settings/seo`) y listas `socials` y
      `customSections`: lectura pública, escritura solo admin, con tamaños limitados. Los
      enlaces de redes pasan por `safeUrl` (solo http/https y `mailto:`).
- [x] **Tests de reglas** con el emulador en la CI (`npm run test:rules`), con casos permitidos
      y denegados para anónimo, member, memberEsp, admin y rol inventado. Pruebas de mutación
      hechas a mano en las reglas críticas.

## Secretos y claves

- [x] Sin claves de servicio en el repo (`.gitignore` bloquea `*service-account*.json`, etc.).
- [x] `.env.local` fuera del repo. La config web de Firebase es pública por diseño.
- [x] **API key restringida por dominio** (localhost, 127.0.0.1, `*.web.app`,
      `*.firebaseapp.com`) en Google Cloud Console.
- [x] **Deploy sin claves:** GitHub Actions usa Workload Identity Federation limitado a este
      repo y a la rama `main`, con una cuenta de servicio de permisos mínimos.
- [ ] La config web estuvo un momento en el historial de git (`.env.example`, commit `ff4f222`).
      No es un secreto (va en el bundle) y la key está restringida; no hace falta reescribir el
      historial.

## Navegador

- [x] **Markdown sin HTML crudo** (react-markdown); enlaces externos con
      `rel="noopener noreferrer"`; URLs del usuario saneadas (`safeUrl`: solo http/https).
- [x] **Cabeceras** en `firebase.json`: `X-Content-Type-Options`, `X-Frame-Options: DENY`,
      `Referrer-Policy`, `Permissions-Policy`, HSTS, COOP compatible con el popup de Google.
- [x] **CSP activa** para lo que no puede romper nada: `object-src 'none'`, `base-uri`,
      `form-action`, `frame-ancestors 'none'`.
- [ ] **CSP completa en modo Report-Only.** Pendiente: abrir la web publicada, iniciar sesión
      con Google y con email, entrar al blog, subir una imagen, descargar el CV mirando la
      consola (F12). Si no hay avisos `[Report Only]`, cambiar la cabecera a
      `Content-Security-Policy` en `firebase.json`.
- [x] Sesión con `browserLocalPersistence`; las redirecciones tras el login solo aceptan rutas
      internas.

## Costes

- [x] **Presupuesto de 5 €/mes** con avisos y **freno automático** que desvincula la
      facturación al 90 % (docs/COSTES.md).
- [x] **Permisos del freno** dados y comprobados en frío con un aviso de prueba (12 %).
