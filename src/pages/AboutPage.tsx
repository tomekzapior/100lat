import { CalendarDays, KeyRound, LockKeyhole, Palette } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePageTitle } from '../lib/usePageTitle'
import { DEMO_ADMIN_CODE, DEMO_MEMBER_CODE } from '../lib/demoCredentials'

const facts = [
  {
    icon: CalendarDays,
    title: 'Kalendarz i kartki',
    copy: 'Z profilu osoby przechodzisz do pisania albo czytania życzeń.',
  },
  {
    icon: LockKeyhole,
    title: 'Wymyślone dane',
    copy: 'Wszystkie osoby są fikcyjne. Zmiany zostają w tej karcie przeglądarki.',
  },
  {
    icon: KeyRound,
    title: 'Jawne kody demo',
    copy: `Życzenia otwiera kod ${DEMO_MEMBER_CODE}, panel admina kod ${DEMO_ADMIN_CODE}.`,
  },
  {
    icon: Palette,
    title: 'Wygląd kartki',
    copy: 'Kolory, kroje pisma i stemple nawiązują do druku na papierze.',
  },
]

export function AboutPage() {
  usePageTitle('O projekcie - Sto lat!')
  return (
    <div className="page-shell about-page">
      <header className="about-hero">
        <div>
          <p className="eyebrow">O projekcie</p>
          <h1>Urodziny zespołu w jednym miejscu</h1>
        </div>
        <div className="about-hero__copy">
          <p>
            Kalendarz pokazuje, kto ma najbliższe urodziny. Na profilu osoby
            dopisujesz życzenia do wspólnej kartki. To demo działa na
            wymyślonych danych.
          </p>
          <Link className="button button--primary" to="/">
            Przejdź do kalendarza
          </Link>
        </div>
      </header>

      <section className="about-facts" aria-labelledby="about-facts-title">
        <h2 id="about-facts-title">Jak działa to demo</h2>
        <div className="about-facts__list">
          {facts.map(({ icon: Icon, title, copy }) => (
            <article className="about-fact" key={title}>
              <Icon aria-hidden="true" size={22} />
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <aside className="about-repo" aria-label="Repozytorium">
        <p>
          W repozytorium jest kod aplikacji z testami, opis wymagań i zasady
          wyglądu interfejsu.
        </p>
        <a
          className="button button--secondary"
          href="https://github.com/tomekzapior/100lat"
          rel="noreferrer"
          target="_blank"
        >
          Kod na GitHubie
        </a>
      </aside>
    </div>
  )
}
