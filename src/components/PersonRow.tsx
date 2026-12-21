import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  formatBirthday,
  formatDistanceToBirthday,
  type getNextBirthday,
} from '../lib/dates'
import { hasDistinctNickname } from '../lib/text'
import type { Person } from '../types/domain'
import { PersonAvatar } from './PersonAvatar'

interface PersonRowProps {
  person: Person
  nextBirthday: ReturnType<typeof getNextBirthday>
}

export function PersonRow({ person, nextBirthday }: PersonRowProps) {
  const birthdayDate = nextBirthday.date.toISOString().slice(0, 10)
  const distance = formatDistanceToBirthday(nextBirthday.days)
  const isSoon = nextBirthday.days > 0 && nextBirthday.days <= 7

  return (
    <li className="people-list__item">
      <Link
        className="person-row"
        to={`/people/${encodeURIComponent(person.id)}`}
        aria-label={`${person.name}, urodziny ${distance}. Otwórz profil.`}
      >
        <span className="person-row__main">
          <PersonAvatar person={person} />
          <span className="person-row__identity">
            <span className="person-row__name">{person.name}</span>
            {hasDistinctNickname(person) ? (
              <span className="person-row__nickname">mówią na mnie {person.nickname}</span>
            ) : null}
          </span>
        </span>

        <span className="person-row__birthday">
          <time className="person-row__date" dateTime={birthdayDate}>
            {formatBirthday(person.birthdayMd)}
          </time>
          <span
            className={`person-row__distance${isSoon ? ' person-row__distance--soon' : ''}`}
          >
            {distance}
          </span>
        </span>

        <ArrowUpRight className="person-row__arrow" aria-hidden="true" />
      </Link>
    </li>
  )
}
