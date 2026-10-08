import { isRouteErrorResponse, useRouteError } from 'react-router'
import { NotFoundPage } from './NotFoundPage'

/** Error de una ruta: si es un 404, la página de «no está en la baraja»; si no, un error real */
export function RouteErrorPage() {
  const error = useRouteError()
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />
  console.error(error)
  return (
    <section className="page">
      <h1>Algo ha fallado</h1>
      <p>No se ha podido cargar esta parte de la web. Suele arreglarse recargando la página.</p>
      <button
        type="button"
        className="button button--primary"
        onClick={() => {
          window.location.reload()
        }}
      >
        Recargar
      </button>
    </section>
  )
}
