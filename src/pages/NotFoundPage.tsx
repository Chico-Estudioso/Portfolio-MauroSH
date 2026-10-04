import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <section className="page">
      <h1>Página no encontrada</h1>
      <p>
        Esta carta no está en la baraja. <Link to="/">Volver al inicio</Link>
      </p>
    </section>
  )
}
