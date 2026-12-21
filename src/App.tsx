import { useEffect, useRef } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { AboutPage } from './pages/AboutPage'
import { AdminPage } from './pages/AdminPage'
import { HomePage } from './pages/HomePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProfilePage } from './pages/ProfilePage'

function RouteEffects() {
  const { pathname } = useLocation()
  const previousPath = useRef(pathname)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })

    // Fokus przenosi się na treść dopiero po zmianie ekranu, nie przy wejściu na stronę.
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    document.getElementById('main-content')?.focus({ preventScroll: true })
  }, [pathname])

  return null
}

export default function App() {
  return (
    <>
      <RouteEffects />
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="people/:personId" element={<ProfilePage />} />
          <Route path="admin" element={<AdminPage />} />
          <Route path="o-projekcie" element={<AboutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  )
}
