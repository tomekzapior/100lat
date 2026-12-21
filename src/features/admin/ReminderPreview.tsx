import { ArrowRight, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PersonAvatar } from '../../components/PersonAvatar'
import { byNextBirthday, formatBirthday, formatDistanceToBirthday } from '../../lib/dates'
import type { Person } from '../../types/domain'

interface ReminderPreviewProps {
  people: Person[]
  referenceDate: Date
  onClose: () => void
}

export function ReminderPreview({ people, referenceDate, onClose }: ReminderPreviewProps) {
  const next = byNextBirthday(people, referenceDate)[0]
  const person = next?.person
  const distance = next && formatDistanceToBirthday(next.birthday.days)

  return (
    <section
      className="admin-inline-panel admin-reminder"
      aria-labelledby="reminder-preview-title"
    >
      <div className="admin-inline-panel__heading">
        <div>
          <h2 data-editor-heading id="reminder-preview-title" tabIndex={-1}>
            Podgląd e-maila z przypomnieniem
          </h2>
          <p className="admin-reminder__intro">
            Taką wiadomość dostawałby zespół przed urodzinami. To przykład dla
            jednej osoby, demo niczego nie{'\u00a0'}wysyła.
          </p>
        </div>
        <button
          type="button"
          className="button button--ghost admin-inline-panel__close"
          onClick={onClose}
          aria-label="Zamknij podgląd przypomnienia"
        >
          <X aria-hidden="true" />
        </button>
      </div>

      {person ? (
        <article className="admin-reminder__mail" aria-label="Treść wiadomości">
          <dl className="admin-reminder__meta">
            <div>
              <dt>Od</dt>
              <dd>Sto lat!</dd>
            </div>
            <div>
              <dt>Do</dt>
              <dd>cały zespół</dd>
            </div>
            <div>
              <dt>Temat</dt>
              <dd>{person.nickname} ma urodziny {distance}</dd>
            </div>
          </dl>
          <div className="admin-reminder__message">
            <div className="admin-reminder__person">
              <PersonAvatar person={person} />
              <div>
                <strong>{person.name}</strong>
                <span>{formatBirthday(person.birthdayMd)}, {distance}</span>
              </div>
            </div>
            <p>Cześć!</p>
            <p>
              {formatBirthday(person.birthdayMd)} urodziny ma{' '}
              <strong>{person.nickname}</strong>. Wejdź na profil i dopisz
              życzenia do wspólnej kartki.
            </p>
            <Link
              className="button button--primary"
              to={`/people/${encodeURIComponent(person.id)}`}
            >
              Otwórz profil
              <ArrowRight aria-hidden="true" />
            </Link>
            <span className="admin-reminder__footer">
              Wiadomość z aplikacji Sto lat!
            </span>
          </div>
        </article>
      ) : (
        <p className="admin-empty">
          Dodaj aktywną osobę, żeby zobaczyć przykładowe przypomnienie.
        </p>
      )}
    </section>
  )
}
