import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { BookOpen, ChevronLeft, LockKeyhole } from 'lucide-react'
import { fourDigits } from '../../lib/text'
import { useDemoData } from '../../data/demoDataStore'
import { DEMO_MEMBER_CODE } from '../../lib/demoCredentials'
import { getCelebrationYear, WARSAW_TIME_ZONE } from '../../lib/dates'
import type { Person } from '../../types/domain'

interface WishesReaderProps {
  recipient: Person
  onClose: () => void
}

const dateFormatter = new Intl.DateTimeFormat('pl-PL', {
  timeZone: WARSAW_TIME_ZONE,
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function WishesReader({ recipient, onClose }: WishesReaderProps) {
  const { wishes, referenceDate } = useDemoData()
  const [isUnlocked, setIsUnlocked] = useState(false)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const errorRef = useRef<HTMLDivElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const id = useId()

  useEffect(() => {
    if (isUnlocked) headingRef.current?.focus()
    else if (error) errorRef.current?.focus()
  }, [isUnlocked, error])

  const celebrationYear = getCelebrationYear(recipient.birthdayMd, referenceDate)
  const recipientWishes = useMemo(
    () =>
      wishes
        .filter(
          (wish) =>
            wish.recipientId === recipient.id && wish.wishYear === celebrationYear,
        )
        .sort(
          (first, second) =>
            new Date(first.createdAt).getTime() - new Date(second.createdAt).getTime(),
        ),
    [celebrationYear, recipient.id, wishes],
  )

  function unlock(event: React.FormEvent) {
    event.preventDefault()
    if (code !== DEMO_MEMBER_CODE) {
      setError(`Wpisz kod demo: ${DEMO_MEMBER_CODE}.`)
      errorRef.current?.focus()
      return
    }
    setError('')
    setIsUnlocked(true)
  }

  if (!isUnlocked) {
    return (
      <section className="wish-panel wish-reader-lock" aria-labelledby={`${id}-title`}>
        <div className="lock-mark" aria-hidden="true">
          <LockKeyhole size={28} />
        </div>
        <div>
          <p className="eyebrow">Kartka demo</p>
          <h2 id={`${id}-title`}>Twoja kartka czeka, {recipient.nickname}</h2>
          <p className="supporting-copy">
            W demo każdy może od razu odczytać kartkę. Kod jest wspólny dla wszystkich osób.
          </p>
        </div>

        {error && (
          <div
            className="form-summary form-summary--error"
            ref={errorRef}
            id={`${id}-code-error`}
            tabIndex={-1}
            role="alert"
          >
            <strong>Nie udało się otworzyć kartki.</strong>
            <span>{error}</span>
          </div>
        )}

        <form className="form-stack" onSubmit={unlock} noValidate>
          <div className="field">
            <label htmlFor={`${id}-code`}>Kod demo</label>
            <div className="input-with-icon">
              <LockKeyhole aria-hidden="true" size={18} />
              <input
                id={`${id}-code`}
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                required
                onChange={(event) => {
                  setCode(fourDigits(event.target.value))
                  setError('')
                }}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-code-error` : `${id}-code-help`}
                placeholder={DEMO_MEMBER_CODE}
                autoFocus
              />
            </div>
            <p className="field-help" id={`${id}-code-help`}>
              Kod publicznego demo: <strong>{DEMO_MEMBER_CODE}</strong>
            </p>
          </div>
          <div className="button-row">
            <button className="button button--primary" type="submit">
              <BookOpen aria-hidden="true" size={18} />
              Otwórz kartkę
            </button>
            <button className="button button--ghost" type="button" onClick={onClose}>
              Anuluj
            </button>
          </div>
        </form>
      </section>
    )
  }

  return (
    <section className="wish-panel wish-reader" aria-labelledby={`${id}-reader-title`}>
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Kartka na rok {celebrationYear}</p>
          <h2 id={`${id}-reader-title`} ref={headingRef} tabIndex={-1}>
            Życzenia od zespołu
          </h2>
        </div>
        <button
          className="button button--ghost button--compact"
          type="button"
          onClick={onClose}
        >
          <ChevronLeft aria-hidden="true" size={18} />
          Profil
        </button>
      </div>

      {recipientWishes.length === 0 ? (
        <div className="empty-state">
          <BookOpen aria-hidden="true" size={28} />
          <h3>Na kartce nie ma jeszcze życzeń</h3>
          <p>Życzenia dodane w demo pojawią się tutaj od razu.</p>
        </div>
      ) : (
        <ol className="wish-notes" aria-label="Życzenia urodzinowe">
          {recipientWishes.map((wish, index) => (
            <li className="wish-note" key={wish.id}>
              <span className="wish-note__number" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div className="wish-note__body">
                <p className="wish-note__label">Cenimy Cię</p>
                <p>{wish.appreciationText}</p>
                <p className="wish-note__label">Życzymy Ci</p>
                <p>{wish.wishText}</p>
                <footer>
                  <strong>{wish.signatureLabel}</strong>
                  <time dateTime={wish.createdAt}>
                    {dateFormatter.format(new Date(wish.createdAt))}
                  </time>
                </footer>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
