# Portfolio personal de Mauro Serrano Hevia

## Qué es

Web con 2 partes:

1. Portfolio público (CV, estudios, proyectos, skills) pensado para atraer reclutadores.
2. Blog "friki" secreto, al que se llega por un minijuego escondido o con sesión iniciada.

## Stack

React + Vite + TypeScript, React Router, Firebase (Auth, Firestore, Hosting), Firebase Emulator Suite.

## Comandos

- npm run dev -> desarrollo
- npm run build -> build de producción
- npm run lint -> ESLint + Stylelint
- npm run typecheck -> TypeScript
- npm run format -> Prettier (format:check para comprobar)
- npm run test -> tests unitarios (Vitest + Testing Library)
- npm run test:rules -> tests de reglas de Firestore y Storage con los emuladores
- npm run emulators -> Auth + Firestore + Storage + UI locales
- npm run seed:blog -> datos de ejemplo del blog en el emulador
- npm run seed:portfolio -- [--emulator] [--force] -> vuelca CONTENT.md a Firestore (no pisa ediciones)
- npm run set-admin -- <email> [--role admin|memberEsp|member] [--revoke] [--emulator] -> rol vía Admin SDK (solo local)
- npm run migrate:media -- [--dry-run] -> pasa los archivos de Firestore (media) a Storage (cuando haya Blaze)
- npm run deploy -> build + firebase deploy --only hosting,firestore:rules (manual)
- npm run deploy:freno / logs:freno -> despliega las Cloud Functions (freno de gasto y cuentas de actividad del blog) / ver los registros del freno
- Deploy automático: cada push a `main` pasa la CI y despliega (.github/workflows/ci-deploy.yml)

## Reglas de código

- TypeScript estricto, sin `any`.
- Componentes funcionales, carpetas por feature: src/features/{portfolio,minigame,blog,auth,admin}.
- Todo el contenido del portfolio vive en Firestore (colecciones editables), nunca hardcodeado.
- Textos de la UI en español de España.
- Accesibilidad: contraste AA, navegación por teclado, `prefers-reduced-motion`.
- Colores y medidas solo con los tokens de `src/styles/tokens.css` (nunca hex sueltos).
- Imports con alias `@/` (= `src/`).

## Seguridad (innegociable)

- El minijuego es solo una puerta de entrada visual, NO es seguridad.
- La seguridad real son las Firestore Security Rules.
- Roles por custom claim `role` de Firebase Auth: `admin` (solo Mauro), `memberEsp` (member especial, por definir) y `member` (sin claim = member). Jerarquía: admin ⊇ memberEsp ⊇ member.
- Solo `admin` puede crear/editar/borrar posts y contenido del portfolio (los miembros solo
  proponen posts `pending` si `settings/blog.membersCanPost` es true).
- Nunca subir claves de servicio ni .env al repositorio.

## Git

- Commits y PR son míos: nunca añadas Co-Authored-By, "Generated with Claude Code" ni menciones a IA.
- Mensajes de commit en español, estilo convencional (feat:, fix:, chore:).

## Forma de trabajar

- Antes de implementar una mecánica o decisión de diseño, pregúntame cómo la quiero.
- Trabaja por fases según docs/ROADMAP.md, una rama por fase, commits pequeños.
- Al terminar cada fase: resumen de lo hecho, qué falta y cómo probarlo.
- No inventes datos míos: usa docs/CONTENT.md y marca con TODO lo que falte.

## Documentación

- docs/ROADMAP.md -> fases y decisiones
- docs/CONTENT.md -> datos reales (CV, estudios...)
- docs/DESIGN.md -> paleta y estilo
- docs/FIREBASE_SETUP.md -> configuración de la consola de Firebase
- docs/LISTAPP.md -> integración de la app Android ListApp con el foro (Auth/Firestore REST)
- docs/SECURITY.md -> checklist de seguridad
- docs/COSTES.md -> presupuesto y freno de gasto (Blaze)
