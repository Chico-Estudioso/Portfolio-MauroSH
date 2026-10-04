# Roadmap

Una rama por fase (`fase-N-nombre`), commits pequeños y PR contra `main`.
Al cerrar cada fase se actualiza este archivo.

## Pendientes de Mauro 📌

Lo que necesita una acción tuya (se revisa en cada fase):

- [x] Consola de Firebase: app web registrada, Firestore en `europe-southwest1`, proveedores
      Email/contraseña y Google activos.
- [x] Reglas de Firestore subidas a producción.
- [x] Primer deploy en Hosting: https://portfolio-maurosh.web.app
- [x] API key restringida a `localhost`, `127.0.0.1`, `portfolio-maurosh.web.app` y
      `portfolio-maurosh.firebaseapp.com` (si añades un dominio propio, hay que añadirlo).
- [x] Registrado en producción y con rol admin.
- [x] Deploy automático en cada push a `main` (GitHub Actions + Workload Identity Federation).
- [x] Login con Google funcionando en la web publicada.
- [x] Portfolio sembrado en producción con los datos de CONTENT.md (los TODO, vacíos).
- [ ] **Plan Blaze sin cobros** (presupuesto y alertas): pendiente de tu archivo de pasos.
- [ ] **CSP completa:** revisar la consola de la web publicada y activarla (ver docs/SECURITY.md).
- [ ] **Completar el portfolio desde el modo edición:** LinkedIn, ubicación, foto, enlaces y stack
      de proyectos, meses de STEMDO/DAM, datos privados en `/admin`.
- [ ] **Plan Blaze** si quieres subir portadas a Storage en producción (la opción de URL a mano
      funciona sin él). Luego: `npx firebase deploy --only storage`.
- [ ] **Definir qué es `memberEsp`** (de momento tiene los mismos permisos que `member`).
- [ ] **Crear las categorías reales del blog** en `/secreto/ajustes`.
- [ ] **Fechas de DAW** por confirmar (puestas sep 2022 – jun 2024).

## Fase 0 — Base del repo ✅

- AGENTS.md, CLAUDE.md, docs (ROADMAP, CONTENT, DESIGN) y settings de Claude Code.

## Fase 1 — Esqueleto ✅ (`fase-1-esqueleto`)

- Vite + React + TypeScript estricto, React Router (rutas lazy por feature).
- ESLint (typescript-eslint estricto, react-hooks, jsx-a11y), Prettier, Stylelint.
- Estructura `src/features/{portfolio,minigame,blog,auth,admin}`.
- Tokens de diseño en `src/styles/tokens.css` + tema `joker` para el blog secreto.
- Firebase (Auth, Firestore, Hosting) + Emulator Suite. Reglas base: todo denegado.
- Vitest + Testing Library (unit) y `@firebase/rules-unit-testing` (reglas con emulador).

## Fase 2 — Portfolio ✅ (`fase-2-portfolio`, junto con la fase 6)

- Home de una página: hero, sobre mí (markdown), experiencia y formación en línea de tiempo con
  rombos, proyectos, skills por grupos (principales y «también»), idiomas y contacto.
- Menú de secciones fijo con la sección activa resaltada.
- Todo desde Firestore **en tiempo real** (`onSnapshot`): los cambios se ven sin redeploy.
- Elementos `visible`/ocultos, `order` y secciones ocultables (`settings/site`).
- **CV en PDF** generado en el navegador (`@react-pdf/renderer`, cargado bajo demanda): público
  desde la home; completo (con datos privados) desde `/admin`.
- `npm run seed:portfolio` vuelca CONTENT.md a Firestore sin pisar ediciones.

## Fase 3 — Auth ✅ (`fase-3-auth`, adelantada antes del portfolio)

- Firebase Auth con email/contraseña y Google (popup). Recuperación de contraseña.
- Sesión persistente entre visitas (`browserLocalPersistence`).
- `AuthProvider` + `useAuth()` / `useHasRole()`; guarda `RequireRole` (solo UX) en `/admin`.
- Roles por custom claim `role`: `admin` | `memberEsp` | `member`. Sin claim = `member`.
- `scripts/set-admin.ts` (Admin SDK, solo local, también contra el emulador).
- Reglas: lectura pública de `profile`, `education`, `experience`, `skills`, `projects`,
  `languages`; escritura solo `admin`; todo lo demás denegado. 85 tests con el emulador.

## Fase 4 — Blog secreto ✅ (`fase-4-blog`)

- Ruta `/secreto` protegida (requiere sesión; el minijuego solo llevará a login/registro).
- Modelo: `posts/{slug}` (slug = id), `posts/{slug}/comments`, `categories`, `settings/blog`.
- Portada "mesa de cartas": post más reciente como carta Joker + rejilla de cartas con el palo
  de su categoría; filtros por categoría y tag en la URL (`?categoria=&tag=`); chips de
  borradores/pendientes para el admin.
- Post con markdown (react-markdown + GFM, sin HTML crudo) y comentarios en tiempo real.
  Los miembros comentan y borran los suyos; el admin borra cualquiera; nadie edita.
- Editor (`/secreto/editor[/:slug]`): slug automático, categoría, tags, extracto, vista previa y
  portada por URL o subida a Storage (solo admin).
- Ajustes (`/secreto/ajustes`, admin): categorías (palo ♠♥♦♣🃏, nombre, orden) y el interruptor
  `settings/blog.membersCanPost` (false por defecto). Con él activo, los miembros proponen
  posts que quedan `pending` hasta que el admin los publica.
- Reglas Firestore + Storage con 141 tests en el emulador; `npm run seed:blog` para datos de
  ejemplo en local.

## Fase 5 — Minijuego (pendiente)

- Mecánica por decidir con Mauro. Es solo una puerta visual, no seguridad.

## Fase 6 — Admin ✅ (`fase-2-portfolio`)

- **Modo edición** en la propia web (solo admin, cargado en lazy): interruptor flotante, lápiz
  por sección y **panel lateral** con formularios, **drag & drop** accesible con teclado y táctil
  (`@dnd-kit`), visible/oculto, añadir y borrar con confirmación, editor markdown con vista
  previa, imágenes por URL o subida a Storage, «Última edición» (updatedAt/updatedBy).
- **`/admin`:** exportar CV (público/completo), datos privados, moderación de comentarios de
  todo el blog, `membersCanPost` y accesos al editor del blog.
- Reglas con historial obligatorio, `private/profile` solo admin y `collectionGroup` de
  comentarios solo admin. Tests de reglas, unitarios y E2E con emuladores.
- Seguridad: checklist en docs/SECURITY.md, cabeceras HTTP y CSP (completa en Report-Only).
- Rendimiento: fuentes propias, markdown/Storage/popup de Google en lazy, robots.txt, esqueleto
  de carga. Lighthouse local (escritorio): 99 / 100 / 96 / 100. Lighthouse en la CI tras cada
  deploy contra la web publicada.

## Fase 7 — Pulido (pendiente)

- Accesibilidad (auditoría AA, teclado), rendimiento móvil ≥ 90, SEO (Open Graph desde el
  perfil), activar la CSP completa.
- Tests E2E de Playwright dentro del repo y en la CI.

## Decisiones

- **Tipografía:** Bangers (titulares) + Inter (cuerpo), desde Google Fonts.
- **Colores:** solo vía tokens semánticos; Stylelint prohíbe hex fuera de `tokens.css`.
  El verde neón nunca es texto sobre fondo claro (contraste 1.19:1); se usa como relleno con
  texto `#2A1B4D` (11.4:1).
- **Firebase:** proyecto `portfolio-maurosh`. En local se usa el Emulator Suite
  (`VITE_USE_EMULATORS=true`).
- **Tests:** Vitest con dos proyectos: `unit` (jsdom) y `rules` (emuladores de Firestore y Storage).
- **Ramas:** `main` estable, una rama por fase.
- **Roles:** un único claim `role` (`'admin' | 'memberEsp' | 'member'`) en vez de booleanos sueltos.
  Jerarquía admin ⊇ memberEsp ⊇ member. Qué añade `memberEsp` está **por definir (Mauro)**. Solo se
  asigna con el Admin SDK (`npm run set-admin`); el cliente no puede tocarlo.
- **Member por defecto sin Cloud Functions:** un usuario recién registrado no tiene claim y
  tanto las reglas como el cliente lo tratan como `member`. Así no hace falta el plan Blaze.
  Un `role` desconocido no da ningún permiso. Si más adelante se quiere bloquear a alguien:
  desactivar la cuenta en la consola, o añadir una Cloud Function (requiere Blaze).
- **Google:** con `signInWithPopup`. Si un usuario ya tiene cuenta con email/contraseña con el
  mismo email, se le pide que entre por ese método.
- **Blog: slug como id del post.** Garantiza unicidad sin índices y URLs limpias. El slug no se
  puede cambiar después de crear el post. `editor` y `ajustes` están reservados.
- **Blog: sin índices compuestos.** Los miembros piden `status == published` (las reglas lo
  exigen) y se ordena en el cliente; suficiente para el tamaño del blog.
- **Blog: el nombre público** de autores y comentaristas es su `displayName` o «Miembro
  anónimo»; nunca el email.
- **Blog: propuestas de miembros.** No pueden editarlas ni borrarlas tras enviarlas; el admin
  las publica, edita o borra. Un member no puede pisar un post existente (las reglas lo
  tratan como edición).
- **Storage:** solo `blog/covers/`, imágenes PNG/JPG/WebP/GIF/AVIF de menos de 5 MB (SVG no,
  por seguridad). Lectura con sesión; escritura solo admin.
- **Deploy continuo:** GitHub Actions despliega en cada push a `main` tras pasar toda la CI.
  Autenticación sin claves (Workload Identity Federation) restringida a este repo y a `main`.
- **Datos privados en Firestore** (`private/profile`), solo admin. Criterio general: guardar en
  Firestore cuando sea mejor, siempre sin generar costes.
- **Fechas** "AAAA-MM", "AAAA" (solo año) o vacío; `end: null` = actualidad.
- **Sin índices compuestos** en el portfolio: el público filtra `visible == true` y se ordena
  en cliente.
- **Firebase Storage** en su propio módulo (`src/lib/storage.ts`) para no cargarlo en la home.
