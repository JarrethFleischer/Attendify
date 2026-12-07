import { Link } from 'react-router-dom'
import { ROUTE_PATHS } from '../routes/paths'

export function NotFoundPage() {
  return (
    <main className="home-page">
      <h1>Page not found</h1>
      <p>That route does not exist in this app.</p>
      <Link to={ROUTE_PATHS.home}>Back to home</Link>
    </main>
  )
}
