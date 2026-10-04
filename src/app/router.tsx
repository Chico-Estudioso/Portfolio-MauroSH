import { createBrowserRouter } from 'react-router'
import { RootLayout } from './RootLayout'
import { HomePage } from '@/features/portfolio/pages/HomePage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { RequireRole } from '@/features/auth/components/RequireRole'

export const routes = [
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <NotFoundPage />,
    children: [
      { index: true, element: <HomePage /> },
      {
        path: 'blog',
        lazy: async () => ({
          Component: (await import('@/features/blog/pages/BlogPage')).BlogPage,
        }),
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
