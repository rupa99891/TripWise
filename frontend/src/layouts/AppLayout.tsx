import { Outlet } from 'react-router-dom'
import { Footer } from '../components/layout/Footer'
import { Header } from '../components/layout/Header'

/** Shared app shell: header, routed content, footer. */
export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Header />
      <main className="container-page flex-1 py-8 sm:py-10">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
