import { useMemo } from 'react'
import { ArrowRight, SearchX } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Confetti } from '../components/Confetti'
import { PersonAvatar } from '../components/PersonAvatar'
import { PersonRow } from '../components/PersonRow'
import { useDemoData } from '../data/demoDataStore'
import { formatCount } from '../lib/count'
import { usePageTitle } from '../lib/usePageTitle'
import {
  byNextBirthday,
  formatBirthday,
  formatDistanceToBirthday,
} from '../lib/dates'

function joinNames(names: string[]) {
  return new Intl.ListFormat('pl-PL', {
    style: 'long',
    type: 'conjunction',
  }).format(names)
}

function HomePageSkeleton() {
  return (
    <div className="home-page home-loading" aria-busy="true" aria-label="Ładowanie kalendarza">
      <span className="sr-only">Ładujemy kalendarz urodzin.</span>
      <section className="birthday-hero birthday-hero--loading" aria-hidden="true">
        <div className="birthday-hero__paper">
          <div className="skeleton skeleton--stamp" />
          <div className="birthday-hero__content">
            <div className="skeleton skeleton--eyebrow" />
            <div className="skeleton skeleton--title" />
            <div className="skeleton skeleton--copy" />
            <div className="skeleton skeleton--button" />
          </div>
        </div>
      </section>

      <section className="home-directory" aria-hidden="true">
        <div className="skeleton skeleton--heading" />
        <div className="people-list people-list--loading">
          {Array.from({ length: 6 }, (_, index) => (
            <div className="skeleton skeleton--row" key={index} />
          ))}
        </div>
      </section>
    </div>
  )
}

export function HomePage() {
  usePageTitle('Sto lat! - kalendarz urodzin')
  const { people, isLoading, referenceDate } = useDemoData()

  const calendar = useMemo(
    () => byNextBirthday(people.filter((person) => person.isActive), referenceDate),
    [people, referenceDate],
  )

  if (isLoading) return <HomePageSkeleton />

  const featuredBirthday = calendar[0]?.birthday
  const isToday = featuredBirthday?.days === 0
  const featured = isToday
    ? calendar.filter(({ birthday }) => birthday.days === 0)
    : calendar.slice(0, 1)
  const featuredPeople = featured.map(({ person }) => person)
  const directoryPeople = calendar.slice(featuredPeople.length)

  return (
    <div className={`home-page${isToday ? ' home-page--celebrating' : ''}`}>
      <Confetti active={isToday} />
      {featuredBirthday ? (
        <section
          className={`birthday-hero${isToday ? ' birthday-hero--today' : ''}`}
          aria-labelledby="birthday-hero-title"
        >
          <div className="birthday-hero__paper">
            <div className="birthday-hero__side">
              <div className="date-stamp" aria-label={formatDistanceToBirthday(featuredBirthday.days)}>
                <span className="date-stamp__label">
                  {formatDistanceToBirthday(featuredBirthday.days)}
                </span>
                <time
                  className="date-stamp__date"
                  dateTime={featuredBirthday.date.toISOString().slice(0, 10)}
                >
                  {formatBirthday(featuredPeople[0].birthdayMd)}
                </time>
              </div>

              <div className="birthday-hero__faces" aria-hidden="true">
                {featuredPeople.slice(0, 3).map((person) => (
                  <PersonAvatar
                    className="birthday-hero__face"
                    person={person}
                    size="lg"
                    key={person.id}
                  />
                ))}
              </div>
            </div>

            <div className="birthday-hero__content">
              <p className="birthday-hero__eyebrow">
                {isToday ? 'Urodziny dzisiaj' : 'Najbliższe urodziny'}
              </p>
              <h1 className="birthday-hero__title" id="birthday-hero-title">
                {isToday
                  ? `${featuredPeople.length === 1 ? 'Dziś świętuje' : 'Dziś świętują'} ${joinNames(featuredPeople.map((person) => person.nickname))}`
                  : `Następne urodziny ma ${featuredPeople[0].nickname}`}
              </h1>
              <p className="birthday-hero__copy">
                {isToday
                  ? featuredPeople.length === 1
                    ? 'Wejdź na profil i dopisz życzenia do kartki.'
                    : 'Wybierz osobę i dopisz życzenia do jej kartki.'
                  : 'Życzenia możesz dopisać już teraz, przed urodzinami.'}
              </p>

              <div className="birthday-hero__actions" aria-label="Profile solenizantów">
                {featuredPeople.map((person) => (
                  <Link
                    className="button button--primary"
                    to={`/people/${encodeURIComponent(person.id)}`}
                    key={person.id}
                  >
                    <span>
                      {featuredPeople.length === 1 ? 'Otwórz profil' : `Profil: ${person.nickname}`}
                    </span>
                    <ArrowRight aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="empty-state empty-state--hero" aria-labelledby="empty-calendar-title">
          <SearchX aria-hidden="true" />
          <h1 id="empty-calendar-title">Kalendarz czeka na pierwszą osobę</h1>
          <p>Dodaj pierwszą osobę w panelu admina.</p>
          <Link className="button button--primary" to="/admin">
            Przejdź do administracji
            <ArrowRight aria-hidden="true" />
          </Link>
        </section>
      )}

      <section className="home-directory" aria-labelledby="people-heading">
        <div className="home-directory__header">
          <div>
            <p className="home-directory__eyebrow">Dalej w kalendarzu</p>
            <h2 className="home-directory__heading" id="people-heading">
              Kto świętuje później?
            </h2>
          </div>
          <p className="home-directory__intro">
            {formatCount(directoryPeople.length, 'osoba', 'osoby', 'osób')}
          </p>
        </div>

        {directoryPeople.length > 0 ? (
          <ul className="people-list" aria-label="Urodziny zespołu">
            {directoryPeople.map(({ person, birthday }) => (
              <PersonRow person={person} nextBirthday={birthday} key={person.id} />
            ))}
          </ul>
        ) : (
          <div className="empty-state empty-state--directory">
            <SearchX aria-hidden="true" />
            <h3>To cały aktywny zespół</h3>
            <p>Kolejne profile możesz dodać w administracji demo.</p>
          </div>
        )}
      </section>
    </div>
  )
}
