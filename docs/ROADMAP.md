# Roadmap

Una rama por fase (`fase-N-nombre`), commits pequeños y PR contra `main`.
Al cerrar cada fase se actualiza este archivo.

## Fase 0 — Base del repo ✅

- AGENTS.md, CLAUDE.md, docs (ROADMAP, CONTENT, DESIGN) y settings de Claude Code.

## Fase 1 — Esqueleto ✅ (`fase-1-esqueleto`)

- Vite + React + TypeScript estricto, React Router (rutas lazy por feature).
- ESLint (typescript-eslint estricto, react-hooks, jsx-a11y), Prettier, Stylelint.
- Estructura `src/features/{portfolio,minigame,blog,auth,admin}`.
- Tokens de diseño en `src/styles/tokens.css` + tema `joker` para el blog secreto.
- Firebase (Auth, Firestore, Hosting) + Emulator Suite. Reglas base: todo denegado.
- Vitest + Testing Library (unit) y `@firebase/rules-unit-testing` (reglas con emulador).

## Fase 2 — Portfolio (pendiente)

- Colecciones de Firestore (ya con reglas): `profile`, `education`, `experience`, `skills`,
  `projects`, `languages`.
- Script de seed para el emulador a partir de docs/CONTENT.md.
- Páginas públicas del portfolio leyendo de Firestore, con el diseño de docs/DESIGN.md.

## Fase 3 — Auth ✅ (`fase-3-auth`, adelantada antes del portfolio)

- Firebase Auth con email/contraseña y Google (popup). Recuperación de contraseña.
- Sesión persistente entre visitas (`browserLocalPersistence`).
- `AuthProvider` + `useAuth()` / `useHasRole()`; guarda `RequireRole` (solo UX) en `/admin`.
- Roles por custom claim `role`: `admin` | `memberEsp` | `member`. Sin claim = `member`.
- `scripts/set-admin.ts` (Admin SDK, solo local, también contra el emulador).
- Reglas: lectura pública de `profile`, `education`, `experience`, `skills`, `projects`,
  `languages`; escritura solo `admin`; todo lo demás denegado. 85 tests con el emulador.

## Fase 4 — Blog (pendiente)

- Posts legibles solo por `member` / `admin`; crear, editar y borrar solo `admin`.
- Tema oscuro `joker` con más verde neón.

## Fase 5 — Minijuego (pendiente)

- Mecánica por decidir con Mauro. Es solo una puerta visual, no seguridad.

## Fase 6 — Admin (pendiente)

- Panel para editar el contenido del portfolio y los posts del blog.

## Fase 7 — Pulido (pendiente)

- Accesibilidad (auditoría AA, teclado), rendimiento, SEO y meta tags, deploy a Hosting.
- Partir el bundle de Firebase (ahora el chunk principal pasa de 500 kB).

## Decisiones

- **Tipografía:** Bangers (titulares) + Inter (cuerpo), desde Google Fonts.
- **Colores:** solo vía tokens semánticos; Stylelint prohíbe hex fuera de `tokens.css`.
  El verde neón nunca es texto sobre fondo claro (contraste 1.19:1); se usa como relleno con
  texto `#2A1B4D` (11.4:1).
- **Firebase:** proyecto `portfolio-maurosh`. En local se usa el Emulator Suite
  (`VITE_USE_EMULATORS=true`).
- **Tests:** Vitest con dos proyectos: `unit` (jsdom) y `rules` (emulador de Firestore).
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
