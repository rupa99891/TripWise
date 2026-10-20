import { Link } from 'react-router-dom'

/** Fallback for unknown routes. */
export function NotFoundPage() {
  return (
    <section className="flex flex-col items-center justify-center gap-4 py-20 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-50 font-display text-2xl font-bold text-sky-600 ring-1 ring-inset ring-sky-600/10">
        404
      </span>
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-bold text-slate-900">Page not found</h1>
        <p className="text-slate-600">
          The page you are looking for does not exist.
        </p>
      </div>
      <Link to="/" className="btn btn-primary">
        Go home
      </Link>
    </section>
  )
}
