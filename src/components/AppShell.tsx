import { Component, useRef, useState, type ReactNode } from 'react'
import { CircleHelp, House, Info, Settings2 } from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useDemoData } from '../data/demoDataStore'
import { BrandMark } from './BrandMark'
import { DemoGuide } from './DemoGuide'
import { Toast } from './Toast'

function navLinkClass({ isActive }: { isActive: boolean }) {
  return 'app-nav__link' + (isActive ? ' app-nav__link--active' : '')
}

class PageBoundary extends Component<{ children: ReactNode; onReset: () => void }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <section className="empty-state empty-state--page" role="alert">
        <h1>Nie udało się otworzyć strony</h1>
        <p>Przywrócenie danych demo usunie zmiany z tej sesji.</p>
        <button className="button button--primary" type="button" onClick={this.props.onReset}>
          Przywróć dane demo
        </button>
      </section>
    )
  }
}

export function AppShell() {
  const { persistFailed, resetCount, resetMessage, resetDemo, referenceDate } = useDemoData()
  const { pathname } = useLocation()
  const [guideDay, setGuideDay] = useState<number | null>(null)
  const isGuideOpen = guideDay === referenceDate.getTime()
  const guideButtonRef = useRef<HTMLButtonElement>(null)
  const message = persistFailed
    ? `${resetMessage} Nie udało się zapisać zmian w pamięci sesji. Po odświeżeniu strony zmiany znikną.`.trim()
    : resetMessage

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Przejdź do treści
      </a>

      <header className="app-shell__header">
        <div className="app-shell__header-inner">
          <NavLink
            aria-label="Sto lat!, strona główna"
            className="app-shell__brand-link"
            to="/"
          >
            <BrandMark />
          </NavLink>

          <nav aria-label="Główna nawigacja" className="app-nav">
            <NavLink className={navLinkClass} end to="/">
              <House aria-hidden="true" size={18} strokeWidth={2} />
              <span>Kalendarz</span>
            </NavLink>
            <NavLink className={navLinkClass} to="/admin">
              <Settings2 aria-hidden="true" size={18} strokeWidth={2} />
              <span>Admin</span>
            </NavLink>
            <NavLink className={navLinkClass} to="/o-projekcie">
              <Info aria-hidden="true" size={18} strokeWidth={2} />
              <span>O projekcie</span>
            </NavLink>
            <button
              className="button button--secondary app-nav__guide-button"
              onClick={() => setGuideDay(referenceDate.getTime())}
              ref={guideButtonRef}
              type="button"
            >
              <CircleHelp aria-hidden="true" size={18} strokeWidth={2} />
              <span>Instrukcja</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="app-shell__main" id="main-content" tabIndex={-1}>
        <PageBoundary key={`${pathname}:${resetCount}`} onReset={resetDemo}>
          <Outlet />
        </PageBoundary>
      </main>

      <footer className="app-footer">
        <div className="app-footer__inner">
          <span>Tomasz Zapiór, demo portfolio. Osoby i życzenia są wymyślone.</span>
          <div className="tech-line" aria-label="Technologie">
            <span>React 19</span>
            <span>TypeScript</span>
            <span>Vite</span>
          </div>
        </div>
      </footer>

      {isGuideOpen && (
        <DemoGuide onClose={() => setGuideDay(null)} returnFocusRef={guideButtonRef} />
      )}

      {message && !isGuideOpen && (
        <Toast tone={persistFailed ? 'error' : 'info'} message={message} />
      )}
    </div>
  )
}
