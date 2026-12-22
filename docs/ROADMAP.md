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
- [x] **Plan Blaze** activo, con presupuesto de 5 € y freno automático desplegado
      (docs/COSTES.md).
- [x] **Permisos del freno** dados y comprobados («Freno comprobado: puede cortar»).
- [ ] **Rama por defecto = `main`** en GitHub (Settings → General → Default branch) y borrar
      las ramas viejas ya fusionadas (Branches → papelera).
- [ ] **CSP completa:** revisar la consola de la web publicada y activarla (ver docs/SECURITY.md).
- [ ] **Completar el portfolio desde el modo edición:** LinkedIn, ubicación, foto, enlaces y stack
      de proyectos, meses de STEMDO/DAM, datos privados en `/admin`.
- [ ] **Subir tu foto y tu CV en PDF** (modo edición → Perfil; `/admin` → «Mi CV en PDF»).
- [ ] **Imagen para compartir (SEO):** pon una URL https (las subidas no sirven para redes).
- [ ] **Contarme tu idea del minijuego** (flujo rápido de varios pasos encadenados).
- [ ] **Storage (opcional, no hace falta):** los archivos siguen en Firestore a 0 €. Si algún
      día se quiere, `npm run migrate:media` y `firebase deploy --only storage`.
- [x] **`memberEsp` = VIP** (o `members/{uid}.vip`); sus permisos extra llegan con la fase 6.
- [x] **Crear las categorías reales del blog** en `/secreto/ajustes` (incluida **ListApp**,
      tipo foro, palo ♦, abierta a miembros con revisión previa).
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

## Fase 4.5 — Blog con más vida ✅ (`fase-4-5-blog-caos`)

- Tema joker nuevo: morado chillón `#A020F0` + verde Joker, con contraste AA comprobado.
- Fondo animado solo con CSS (remolino y CRT), carta Joker pixel art propia girando en 3D,
  guiños pixel flotando, palos con color propio, tags como fichas de póker.
- Animación de «acceso concedido» solo la primera vez de cada sesión.
- Sin animaciones con `prefers-reduced-motion`; nada de esto se carga en la home.

## Costes y nombre corto ✅ (`fase-costes`)

- **Freno de gasto** (docs/COSTES.md): presupuesto de 5 €/mes con avisos al 50/90/100 %, tema
  Pub/Sub `avisos-de-presupuesto` y Cloud Function `freno` que desvincula la facturación al
  90 % (4,50 €). Se comprueba a sí misma en frío en cada aviso y distingue «falta un permiso»
  de «no he podido saberlo». Lógica pura con tests; la CI la compila.
- **Nombre corto gratis:** segundo sitio de Hosting `maurosh.web.app` con la misma
  configuración (test que lo vigila), autorizado en Auth y en la API key.

## Fase 5 — Minijuego y acceso con aprobación ✅ (`fase-5-minijuego`)

- **Puerta secreta solo para PC** diseñada por Mauro, con Ctrl:
  - la «o» de Mauro sobre la de Serrano forma un 8, que se vuelca a ∞ (la llave);
  - «Contacto» descubre la cerradura y el código 3 · S · 4 abre la entrada.
  - Ciertos fallos reinician todo.
  - Solución completa en `src/features/minigame/README.md`.
- **Invisible hasta pulsar Ctrl:** el HTML de la home no cambia (comprobado en E2E). El código
  del puzzle se descarga al pulsar Ctrl y las letras se esconden con Custom Highlight, sin tocar
  el DOM.
- **Acceso real con aprobación:**
  - `members/{uid}` con estado `pending` / `active` / `banned` y `vip`;
  - las reglas exigen cuenta aprobada para todo el blog;
  - crear cuenta solo es posible tras el puzzle (`/secreto/entrar`); `/login` ya no ofrece
    registro;
  - `/secreto` sin sesión lleva a la home;
  - en `/admin` → **Miembros**: aprobar, banear y VIP en tiempo real.
- `npm run migrate:members` para dar de alta como aprobadas cuentas antiguas (en producción no
  hacía falta: solo existe la del admin).

## Fase 6 — Foro friki ✅

### 6a. Categorías con tipo y permisos ✅ (`fase-6a-categorias`)

- Cada categoría decide en `/secreto/ajustes`:
  - **qué se publica:** blog, estantería o foro;
  - **quién la ve:** todos o solo VIP; una categoría VIP no existe para el resto, ni en la API;
  - **quién publica:** solo Mauro, VIP o todos;
  - si lo de los miembros **pasa por revisión**;
  - **quién comenta:** todos, VIP o nadie.
- Cada post copia `vipOnly` y `kind` de su categoría; las reglas lo comprueban.
- Sustituye a `settings/blog.membersCanPost`. En producción no había categorías ni posts que
  migrar.

### 6b. Estanterías e hilos de foro ✅ (`fase-6b-estanterias`)

- **Fichas** en las categorías de tipo estantería:
  - nota del 1 al 10, como ficha de póker (verde de 9 a 10, morada de 6 a 8 y oscura de 1 a 5);
  - progreso, plataforma o temporada, y enlace opcional a un post largo;
  - en la vista estantería se filtran por progreso y se ordenan por fecha o por nota.
- **Hilos** en las categorías de foro:
  - aparecen como lista, con los fijados arriba;
  - el admin puede fijarlos y cerrarlos, y en un hilo cerrado solo responde el admin;
  - las reglas impiden a un miembro abrir un hilo ya fijado o cerrado.

### 6c. Dopamina ✅ (`fase-6c-dopamina`)

- **Reacciones con fichas** (🃏 🔥 💜 😂 🤯) al post y a cada comentario:
  - una por persona y por cosa; pulsar la tuya otra vez la quita;
  - se guardan en `posts/{id}/reactions/{uid o uid_comentario}`, y las reglas solo dejan
    escribir la propia.
- **Cuentas que no se pueden trucar:** cuatro Cloud Functions (`contarPublicacion`,
  `contarComentario`, `contarReaccion` y `reflejarMiembro`, en `functions/src/actividad.ts`)
  suman en `profiles/{uid}.stats` y `postStats/{id}`. Ningún cliente puede escribir ahí.
- **Niveles con nombres de póker:** de Carta suelta a Joker.
  - Los puntos y los umbrales se editan en `src/features/blog/utils/levels.ts`.
  - Puntos: post o ficha 10, hilo 8, comentario 3, ficha recibida 2 y ficha dada 1.
  - Reaccionar a lo tuyo no suma fichas recibidas.
- **Medallas en forma de carta** (lista en el mismo archivo):
  - primera palabra y primera carta;
  - coleccionista (10 fichas de reseña);
  - tertulia (hilo con 20 respuestas de otros);
  - montaña de fichas (50 recibidas) y manos generosas (100 dadas);
  - mesa VIP;
  - de la primera partida (entrar en 2026).
- **Perfiles** en `/secreto/miembro/:uid`:
  - carta con avatar pixel (8 propios), bio, nivel con barra, jugadas, medallas y lo publicado;
  - cada uno edita solo su avatar y su bio;
  - el correo sigue privado en `members`.
  - Los nombres de autor en posts, comentarios y foro enlazan al perfil.
- **Premios:**
  - confeti de fichas al publicar, comentar y subir de nivel;
  - aviso con destello al ganar una medalla;
  - contadores que suben;
  - todo se desactiva con `prefers-reduced-motion`.
- En el foro, cada hilo muestra su nº de respuestas y su último movimiento.
- E2E con los emuladores, incluido el de Functions:
  - un miembro responde y gana la medalla «Primera palabra», con aviso y confeti;
  - otro reacciona, quita y cambia fichas;
  - las cuentas cuadran (1 comentario y 1 ficha recibida).

### 6d. Panel del blog ✅ (`fase-6d-panel`)

`/secreto/ajustes` pasa a ser el **Panel del blog**, con pestañas accesibles (flechas, Inicio y
Fin). La pestaña va en la URL (`?pestana=`).

- **Categorías:** lo de antes (tipo, audiencia, quién publica o comenta y revisión).
- **Pendientes:** propuestas de los miembros con previsualización. Se pueden aprobar y publicar,
  editar antes o rechazar.
- **Miembros:** aprobar, banear y VIP, más el nivel y la actividad de cada uno.
- **Moderación:**
  - comentarios recientes;
  - fijar, cerrar o reabrir hilos;
  - quitar reacciones (regla `collectionGroup` solo para el admin).
- **Medallas:** las especiales se dan y se quitan a mano y nadie las ve hasta tenerlas.
  - Son 👑 Leyenda de la mesa, 🐛 Cazabugs, 🎨 Artista del pixel, 🏆 Campeón del torneo y
    🍕 Amigo de la casa.
  - La lista se edita en `utils/levels.ts`.
  - Las reglas solo dejan al admin tocar `profiles/{uid}.medals`.
- E2E con los emuladores, incluido el de Functions:
  - un hilo con revisión se aprueba y cuenta en las stats;
  - una medalla especial avisa en vivo al miembro;
  - quitar una reacción se ve al momento.

### 6e. Categoría ListApp y enlace con la app ✅ (`fase-6e-listapp`)

- Creada en producción la categoría de foro **ListApp** (`categories/listapp`, palo ♦, solo
  miembros, hilos de miembros con revisión previa y comentarios de miembros), con la misma
  estética y permisos del foro; también se siembra en el emulador con `npm run seed:blog`.
- Documentada la integración con la app Android en `docs/LISTAPP.md`: inicio de sesión con
  Firebase Auth REST (misma cuenta del portfolio), lectura de hilos y respuestas con Firestore
  REST y creación de hilos que quedan `pending` hasta que el admin los aprueba.
- La app ListApp incluye pantalla de cuenta web y foro ListApp (listar hilos, leerlos
  renderizados en Markdown, responder y abrir hilos nuevos).

### 6f. ListApp web y sincronización ✅ (`fase-6f-listapp-web`)

- Nuevo apartado **ListApp** dentro de `/secreto` (`/secreto/listapp`) con la misma sesión del
  portfolio: Objetivos, Notas, Recetas, Menú semanal, Proyectos IA y plantillas, Guías y
  Copia y sincronización (exportar/importar JSON, autoguardado y recarga manual).
- Datos por usuario en Firestore `listapp/{uid}` con el backup JSON unificado (`payload`,
  `updatedAt`, `updatedBy`, límite 1 MB UTF-8 ampliado desde 800 KB en la 0.16.0 de ListApp)
  y reglas de dueño/admin; tests de reglas nuevos en `tests/rules/listapp.test.ts`.
- Sincronización manual Android ↔ web en la app (subir/descargar copia); corregido el falso
  «pendiente de aprobación» para cuentas admin en el login de ListApp.
- Documentado el modelo y la sincronización en `docs/LISTAPP.md`.

**Fase 6 completa.**

## Cuentas: formas de entrar ✅ (`fase-7-cuentas`)

- En «Mi cuenta», el bloque **Formas de entrar** permite:
  - vincular Google o añadir una contraseña a la cuenta;
  - quitar un método, siempre que quede al menos uno.
- Es siempre la misma cuenta (mismo uid): no se pierde el rol, la aprobación, el perfil ni lo
  publicado.
- Si alguien entra con Google con un email que ya tiene contraseña, el aviso le explica que
  entre con la contraseña y vincule Google desde «Mi cuenta».
- «He olvidado mi contraseña» ya estaba en el login: Firebase manda el correo.
- Para añadir la contraseña se intenta `linkWithCredential`. Si Firebase responde que el email
  ya existe (es el de la propia cuenta), se usa `updatePassword`, que también vincula el método.
  El emulador siempre responde así.
- La ventana de Google no se puede probar aquí (la red bloquea `apis.google.com`). El E2E entra
  con una credencial de Google falsa del emulador.

## Arte propio ✅ (`fase-8-arte`)

- Nueva pestaña **Arte** en el Panel del blog para sustituir con PNG propios:
  - la carta Joker (cara y dorso);
  - las tres pegatinas del banner;
  - la sonrisa;
  - los 8 avatares de serie.
- También se pueden **añadir avatares nuevos** (hasta 40), que los miembros eligen en su
  perfil. Si se borra uno, quien lo tenía pasa a ver el Joker.
- Cada imagen se encaja sola en su ranura sin deformarse y se reduce si es grande.
  - Con «Pixel art» se guarda como PNG sin pérdida y se escala con bordes nítidos.
  - Sin la imagen, se ve el dibujo de serie. Al cambiarla o quitarla, se borra el archivo
    anterior.
- Se guarda en `settings/arte` y en `media`, como la foto del portfolio: se ve al momento y no
  hace falta desplegar.
- Reglas:
  - `settings/arte` solo lo escribe el admin y lo leen los miembros;
  - un perfil solo acepta avatares de serie o propios que existan.
- Arreglos: tu cuenta de admin ya no sale «Pendiente» en Miembros (sale «Tú · Admin», sin
  botones). Sin categorías, la portada y el editor avisan de que hay que crear la primera.

## Sin rastro de cuentas ✅ (`fase-9-sin-acceso`)

- Sin sesión, la web es un portfolio normal:
  - la cabecera ya no tiene «Acceder»;
  - escribir `/login` o `/admin` a mano lleva a la portada.
- La única forma de entrar o crear cuenta es resolver el minijuego, que lleva a
  `/secreto/entrar`. Mauro también entra así; la sesión se queda guardada en el navegador.
- Con sesión aparece «Mi cuenta», que lleva a `/login`.
- Es solo UX: la seguridad sigue en `firestore.rules`.

## Categorías más cómodas ✅ (`fase-10-categorias`)

- La pestaña Categorías se divide en **Existentes** y **+ Crear nueva**.
  - Las existentes salen plegadas, una línea cada una con palo, nombre, tipo y audiencia, y se
    abren para editarlas.
  - Sin categorías, se abre directamente «Crear nueva».
- El **palo** admite cualquier emoji o símbolo (como mucho dos), por ejemplo 🎮, ⚔️ o 🏴‍☠️.
  Tiene atajos para los más comunes. Las reglas aceptan cualquier texto de 1 a 16 caracteres.

## Búsqueda en el blog ✅ (`fase-11-busqueda`)

- Barra de búsqueda en la portada del blog.
  - Busca en título, extracto, tags, autor, plataforma y texto.
  - No distingue mayúsculas ni tildes («pokemon» encuentra «Pokémon»).
  - Con varias palabras, tienen que aparecer todas.
- Se combina con los filtros de categoría, tag y estado, y funciona también en las estanterías
  y en los foros.
- Se guarda en la URL (`?q=`), así que se puede recargar o compartir. Todo se hace en el
  navegador, sin consultas extra a Firestore.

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

## Fase 2.5 — Personalización ✅ (`fase-2-5-personalizacion`)

- **Archivos sin Blaze:** imágenes y PDFs guardados en Firestore (`media/{id}` + trozos base64
  de ≤ 800.000 caracteres en `media/{id}/chunks`). Las imágenes se reducen a WebP de 1200 px
  como máximo en el navegador (una foto de 1 MB queda en ~10-200 KB). Los campos guardan
  `media:<id>` o una URL https. Script `migrate:media` preparado para pasar a Storage.
- **CV propio:** en `/admin` se sube, reemplaza o quita tu PDF. «Descargar CV» en la home da tu
  PDF si existe y, si no, el generado.
- **Temas:** claro más suave (fondo `#E9E1F7`), oscuro nuevo (morado noche) y joker para el
  blog. Interruptor en la cabecera (claro → oscuro → sistema), recordado en el navegador, sin
  parpadeo al cargar. Contraste AA comprobado en los dos temas.
- **Más editable desde el modo edición:**
  - textos de la web (`settings/texts`): títulos de secciones, botones, contacto, pie;
  - redes y enlaces (`socials`): en el hero, en contacto y en el pie;
  - orden de las secciones arrastrando, con mostrar u ocultar, y tema por defecto (`settings/site`);
  - SEO: título, descripción e imagen para compartir (`settings/seo`);
  - secciones propias en markdown (`customSections`), que se pueden ordenar con las demás.
- Reglas nuevas con validación e historial: 136 tests de reglas, 94 unitarios y E2E con
  emuladores (foto, CV propio y generado, tema, textos, redes, sección propia, orden y SEO).

## Fase 7 — Pulido (pendiente)

- Accesibilidad (auditoría AA, teclado), rendimiento móvil ≥ 90, activar la CSP completa.
- SEO: meta Open Graph estáticas en el build (algunas redes no ejecutan JS al generar la vista
  previa).
- Tests E2E de Playwright dentro del repo y en la CI.

## Decisiones

- **Tipografía:** Bangers (titulares) + Inter (cuerpo), alojadas en la propia web (`@fontsource`).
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
- **Archivos en Firestore mientras no haya Blaze** (Storage necesita Blaze). Colección
  `media` de lectura pública, escritura solo admin, mime en lista blanca (imágenes sin SVG y
  PDF), ≤ 4,5 MB y ≤ 8 trozos. Las reglas de Storage (`blog/covers/`, `portfolio/`) se quedan
  listas para cuando se active.
- **Deploy continuo:** GitHub Actions despliega en cada push a `main` tras pasar toda la CI.
  Autenticación sin claves (Workload Identity Federation) restringida a este repo y a `main`.
- **Datos privados en Firestore** (`private/profile`), solo admin. Criterio general: guardar en
  Firestore cuando sea mejor, siempre sin generar costes.
- **Fechas** "AAAA-MM", "AAAA" (solo año) o vacío; `end: null` = actualidad.
- **Sin índices compuestos** en el portfolio: el público filtra `visible == true` y se ordena
  en cliente.
- **Tema:** el visitante manda (localStorage `theme`); si no ha elegido, el ajuste del admin;
  si no, el del sistema. El blog secreto fuerza el tema joker y al salir se restaura.
- **Textos editables con respaldo:** los textos por defecto viven en el código
  (`src/features/portfolio/texts.ts`); en Firestore solo se guardan los cambiados.
