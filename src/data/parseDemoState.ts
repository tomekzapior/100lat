import { getCelebrationYear } from '../lib/dates'
import { containsProfanity } from '../lib/profanity'
import { SIGNATURE_OPTIONS } from '../lib/signatures'
import { isDemoId } from '../lib/ids'
import {
  hasErrors,
  MAX_STORED_AVATAR_CHARS,
  validatePerson,
  validateWish,
  visibleText,
} from '../lib/validation'
import type { AvatarTone, DemoState, Person, Wish } from '../types/domain'

const AVATAR_TONES: readonly AvatarTone[] = ['berry', 'sun', 'mint', 'sky', 'plum']

function isIsoDateString(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString() === value
}

function isAvatar(value: unknown) {
  return typeof value === 'string' && value.length <= MAX_STORED_AVATAR_CHARS &&
    /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(value)
}

function isPerson(value: unknown): value is Person {
  if (!value || typeof value !== 'object') return false
  const person = value as Person
  return (
    isDemoId(person.id, 'person') &&
    typeof person.name === 'string' &&
    typeof person.nickname === 'string' &&
    typeof person.birthdayMd === 'string' &&
    typeof person.about === 'string' &&
    (person.avatarUrl === undefined || isAvatar(person.avatarUrl)) &&
    AVATAR_TONES.includes(person.avatarTone) &&
    typeof person.isAdmin === 'boolean' &&
    typeof person.isActive === 'boolean' &&
    isIsoDateString(person.createdAt) &&
    !hasErrors(validatePerson(person))
  )
}

function isWish(value: unknown, years: ReadonlyMap<string, number>): value is Wish {
  if (!value || typeof value !== 'object') return false
  const wish = value as Wish
  return (
    isDemoId(wish.id, 'wish') &&
    years.has(wish.authorId) &&
    years.has(wish.recipientId) &&
    wish.wishYear === years.get(wish.recipientId) &&
    typeof wish.appreciationText === 'string' &&
    typeof wish.wishText === 'string' &&
    SIGNATURE_OPTIONS.some((option) => option.value === wish.signatureStyle) &&
    typeof wish.signatureLabel === 'string' &&
    wish.signatureLabel.length <= 80 && visibleText(wish.signatureLabel).length > 0 &&
    !containsProfanity(wish.signatureLabel) &&
    isIsoDateString(wish.createdAt) &&
    !hasErrors(validateWish(wish))
  )
}

export function parseDemoState(value: unknown): DemoState | null {
  if (!value || typeof value !== 'object') return null
  const state = value as Record<string, unknown>
  if (state.version !== 1) return null
  if (typeof state.generatedOn !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(state.generatedOn)) return null
  const date = new Date(state.generatedOn + 'T12:00:00Z')
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== state.generatedOn) return null
  if (!Array.isArray(state.people) || !Array.isArray(state.wishes)) return null
  if (!state.people.every(isPerson)) return null
  if (!state.people.some((person) => person.isAdmin && person.isActive)) return null

  const years = new Map(state.people.map((person) =>
    [person.id, getCelebrationYear(person.birthdayMd, date)],
  ))
  if (years.size !== state.people.length) return null
  const ids = new Set<string>()
  const entries = new Set<string>()
  for (const wish of state.wishes) {
    if (!isWish(wish, years)) return null
    const entry = `${wish.authorId}:${wish.recipientId}:${wish.wishYear}`
    if (ids.has(wish.id) || entries.has(entry)) return null
    ids.add(wish.id)
    entries.add(entry)
  }

  return {
    version: 1,
    generatedOn: state.generatedOn,
    people: state.people,
    wishes: state.wishes,
  }
}
