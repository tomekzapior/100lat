import { useRef, useState, type CSSProperties } from 'react'
import { ArrowLeft, BookOpen, CalendarDays, CakeSlice, PenLine } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { FlowDialog } from '../components/FlowDialog'
import { Fireworks } from '../components/Fireworks'
import { PersonAvatar } from '../components/PersonAvatar'
import { useDemoData } from '../data/demoDataStore'
import { WishComposer } from '../features/wishes/WishComposer'
import { WishesReader } from '../features/wishes/WishesReader'
import { hasDistinctNickname, tidyText } from '../lib/text'
import { formatCount } from '../lib/count'
import { usePageTitle } from '../lib/usePageTitle'
import {
  formatBirthday,
  formatDistanceToBirthday,
  getNextBirthday,
} from '../lib/dates'

type ProfileMode = 'write' | 'read'

// Miejsca taśmy i kropek na karcie. Każda osoba dostaje własny układ,
// wyliczony z jej identyfikatora, więc karta zawsze wygląda u niej tak samo.
const TAPE_SPOTS = [
  { edge: 'top', x: '7%', rotate: '-3deg' },
  { edge: 'top', x: '33%', rotate: '2deg' },
  { edge: 'top', x: '58%', rotate: '-2deg' },
  { edge: 'top', x: '80%', rotate: '4deg' },
  { edge: 'bottom', x: '12%', rotate: '3deg' },
  { edge: 'bottom', x: '64%', rotate: '-4deg' },
] as const

const DOT_SPOTS = [
  [
    { top: '-0.5rem', left: '6%' },
    { right: '2%', bottom: '14%' },
  ],
  [
    { top: '10%', right: '0%' },
    { left: '-2%', bottom: '22%' },
  ],
  [
    { bottom: '-0.4rem', left: '22%' },
    { top: '-0.3rem', right: '12%' },
  ],
  [
    { top: '34%', left: '-4%' },
    { right: '-2%', bottom: '34%' },
  ],
] as const

const TAPE_COLORS = ['mint', 'sun', 'sky', 'plum'] as const

function getProfileDecor(personId: string, avatarTone: string) {
  // FNV-1a: dobrze rozrzuca podobne identyfikatory po dostępnych miejscach.
  let hash = (2166136261 ^ 40) >>> 0
  for (const char of personId) {
    hash ^= char.charCodeAt(0)
    hash = Math.imul(hash, 16777619) >>> 0
  }
  const colors = TAPE_COLORS.filter((color) => color !== avatarTone)
  return {
    tape: TAPE_SPOTS[hash % TAPE_SPOTS.length],
    dots: DOT_SPOTS[(hash >>> 8) % DOT_SPOTS.length],
    color: colors[(hash >>> 16) % colors.length],
  }
}

export function ProfilePage() {
  const { personId } = useParams()
  const { people, wishes, referenceDate } = useDemoData()
  const [mode, setMode] = useState<ProfileMode | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const person = people.find((candidate) => candidate.id === personId && candidate.isActive)

  usePageTitle(person ? 'Profil i życzenia - Sto lat!' : 'Nie znaleźliśmy tej osoby - Sto lat!')

  function openFlow(mode: ProfileMode, trigger: HTMLButtonElement) {
    triggerRef.current = trigger
    setMode(mode)
  }

  function closeFlow() {
    setMode(null)
  }

  if (!person) {
    return (
      <div className="page-shell narrow-page">
        <div className="empty-state empty-state--page">
          <span className="stamp">404</span>
          <h1>Nie znaleźliśmy tej osoby</h1>
          <p>Profil mógł zostać wyłączony w panelu demo.</p>
          <Link className="button button--primary" to="/">
            <ArrowLeft aria-hidden="true" size={18} />
            Wróć do kalendarza
          </Link>
        </div>
      </div>
    )
  }

  const birthday = getNextBirthday(person.birthdayMd, referenceDate)
  const wishCount = wishes.filter(
    (wish) => wish.recipientId === person.id && wish.wishYear === birthday.year,
  ).length
  const isToday = birthday.days === 0
  const decor = getProfileDecor(person.id, person.avatarTone)

  return (
    <div className="page-shell profile-page">
      <Fireworks active={isToday} />

      <div className="profile-page__topbar">
        <Link className="back-link" to="/">
          <ArrowLeft aria-hidden="true" size={18} />
          Kalendarz
        </Link>
      </div>

      <article
        className={[
          'profile-card',
          `profile-card--tape-${decor.tape.edge}`,
          isToday ? 'profile-card--today' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        style={
          {
            '--tape-x': decor.tape.x,
            '--tape-rotate': decor.tape.rotate,
            '--tape-color': `var(--${decor.color})`,
          } as CSSProperties
        }
      >
        <div className="profile-card__portrait">
          <span
            className="registration-dot registration-dot--one"
            style={decor.dots[0]}
            aria-hidden="true"
          />
          <span
            className="registration-dot registration-dot--two"
            style={decor.dots[1]}
            aria-hidden="true"
          />
          <PersonAvatar person={person} className="profile-avatar" />
          {isToday && <span className="birthday-sticker">Dziś!</span>}
        </div>

        <div className="profile-card__content">
          <p className="eyebrow">
            {isToday ? 'Świętujemy dzisiaj' : 'Nadchodzące urodziny'}
          </p>
          <h1>{person.name}</h1>
          {hasDistinctNickname(person) && (
            <p className="profile-nickname">mówią na mnie {person.nickname}</p>
          )}
          <p className="profile-about">{tidyText(person.about)}</p>

          <dl className="birthday-facts">
            <div>
              <dt>
                <CalendarDays aria-hidden="true" size={18} />
                Data
              </dt>
              <dd>
                <time dateTime={`--${person.birthdayMd}`}>
                  {formatBirthday(person.birthdayMd)}
                </time>
              </dd>
            </div>
            <div>
              <dt>
                <CakeSlice aria-hidden="true" size={18} />
                Do urodzin
              </dt>
              <dd>{formatDistanceToBirthday(birthday.days)}</dd>
            </div>
          </dl>

          <div className="profile-actions" aria-label="Działania dla profilu">
            <button
              className="button button--primary"
              type="button"
              onClick={(event) => openFlow('write', event.currentTarget)}
              aria-pressed={mode === 'write'}
            >
              <PenLine aria-hidden="true" size={18} />
              Dodaj życzenia
            </button>
            <button
              className="button button--secondary"
              type="button"
              onClick={(event) => openFlow('read', event.currentTarget)}
              aria-pressed={mode === 'read'}
              aria-label={`Odczytaj kartkę ${formatCount(wishCount, 'wpis', 'wpisy', 'wpisów')}`}
            >
              <BookOpen aria-hidden="true" size={18} />
              Odczytaj kartkę
              <span className="count-badge" aria-hidden="true">
                {wishCount}
              </span>
            </button>
          </div>
        </div>
      </article>

      {mode && (
        <FlowDialog
          className="flow-dialog"
          returnFocusRef={triggerRef}
          aria-label={mode === 'write' ? 'Formularz dodawania życzeń' : 'Kartka z życzeniami'}
          onDismiss={closeFlow}
        >
          {mode === 'write' ? (
            <WishComposer
              recipient={person}
              onClose={closeFlow}
              onReadWishes={() => setMode('read')}
            />
          ) : (
            <WishesReader recipient={person} onClose={closeFlow} />
          )}
        </FlowDialog>
      )}
    </div>
  )
}
