import { createBrowserRouter } from 'react-router'
import { RootLayout } from './RootLayout'
import { PortfolioPage } from '@/features/portfolio/pages/PortfolioPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { RequireRole } from '@/features/auth/components/RequireRole'

export const routes = [
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <NotFoundPage />,
    children: [
      { index: true, element: <PortfolioPage /> },
      {
        // Blog secreto: requiere sesión. La protección real está en firestore.rules.
        path: 'secreto',
        lazy: async () => {
          const { BlogLayout } = await import('@/features/blog/components/BlogLayout')
          return {
            Component: () => (
              <RequireRole requires="member">
                <BlogLayout />
              </RequireRole>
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
            path: ':slug',
            lazy: async () => ({
              Component: (await import('@/features/blog/pages/PostPage')).PostPage,
            }),
          },
        ],
      },
      {
        path: 'login',
        lazy: async () => ({
          Component: (await import('@/features/auth/pages/LoginPage')).LoginPage,
        }),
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
