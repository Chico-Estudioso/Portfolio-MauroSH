import { createBrowserRouter } from 'react-router'
import { RootLayout } from './RootLayout'
import { PortfolioPage } from '@/features/portfolio/pages/PortfolioPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { RouteErrorPage } from '@/pages/RouteErrorPage'
import { RequireRole } from '@/features/auth/components/RequireRole'

export const routes = [
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <PortfolioPage /> },
      {
        // A esta pantalla solo se llega resolviendo el puzzle (si no, vuelve a la home)
        path: 'secreto/entrar',
        lazy: async () => ({
          Component: (await import('@/features/blog/pages/EnterPage')).EnterPage,
        }),
      },
      {
        // Blog secreto: requiere sesión y cuenta aprobada. La protección real está en firestore.rules.
        path: 'secreto',
        lazy: async () => {
          const [{ BlogLayout }, { RequireMember }] = await Promise.all([
            import('@/features/blog/components/BlogLayout'),
            import('@/features/auth/components/RequireMember'),
          ])
          return {
            Component: () => (
              <RequireMember>
                <BlogLayout />
              </RequireMember>
            ),
          }
        },
        children: [
          {
            index: true,
            lazy: async () => ({
              Component: (await import('@/features/blog/pages/BlogHomePage')).BlogHomePage,
            }),
          },
          {
            path: 'editor/:slug?',
            lazy: async () => ({
              Component: (await import('@/features/blog/pages/PostEditorPage')).PostEditorPage,
            }),
          },
          {
            path: 'ajustes',
            lazy: async () => {
              const { BlogSettingsPage } = await import('@/features/blog/pages/BlogSettingsPage')
              return {
                Component: () => (
                  <RequireRole requires="admin">
                    <BlogSettingsPage />
                  </RequireRole>
                ),
              }
            },
          },
          {
            path: 'listapp',
            lazy: async () => ({
              Component: (await import('@/features/listapp/pages/ListAppPage')).ListAppPage,
            }),
          },
          {
            path: 'miembro/:uid',
            lazy: async () => ({
              Component: (await import('@/features/blog/pages/MemberPage')).MemberPage,
            }),
          },
          {
            path: ':slug',
            lazy: async () => ({
              Component: (await import('@/features/blog/pages/PostPage')).PostPage,
            }),
          },
        ],
      },
      {
        // «Mi cuenta». Sin sesión no existe (vuelve a la portada): para entrar o crear cuenta
        // hay que resolver el minijuego, que lleva a /secreto/entrar.
        path: 'login',
        lazy: async () => {
          const [{ LoginPage }, { RequireSession }] = await Promise.all([
            import('@/features/auth/pages/LoginPage'),
            import('@/features/auth/components/RequireSession'),
          ])
          return {
            Component: () => (
              <RequireSession>
                <LoginPage />
              </RequireSession>
            ),
          }
        },
      },
      {
        path: 'admin',
        lazy: async () => {
          const { AdminPage } = await import('@/features/admin/pages/AdminPage')
          return {
            Component: () => (
              <RequireRole requires="admin">
                <AdminPage />
              </RequireRole>
            ),
          }
        },
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
