import { isValidMonthDay } from './dates'
import { containsProfanity } from './profanity'
import type { PersonInput, Wish, WishInput } from '../types/domain'

export type FieldErrors<T extends string> = Partial<Record<T, string>>

export const MAX_STORED_AVATAR_CHARS = 220_000

const characters = new Intl.Segmenter('pl-PL', { granularity: 'grapheme' })

export function visibleText(text: string) {
  return text.replace(/\p{Default_Ignorable_Code_Point}/gu, '').trim()
}

export function wishLength(text: string) {
  let count = 0
  let spaces = 0
  // Łącznik w emoji musi zostać do chwili podziału na znaki.
  for (const { segment } of characters.segment(text)) {
    if (!/\P{Default_Ignorable_Code_Point}/u.test(segment)) continue
    if (!segment.trim()) {
      if (count) spaces += 1
      continue
    }
    count += spaces + 1
    spaces = 0
  }
  return count
}

export function hasWish(wishes: Wish[], authorId: string, recipientId: string, year: number) {
  return wishes.some((wish) =>
    wish.authorId === authorId && wish.recipientId === recipientId && wish.wishYear === year,
  )
}

export function validateWish(input: WishInput) {
  const errors: FieldErrors<'authorId' | 'appreciationText' | 'wishText'> = {}
  if (!input.authorId) errors.authorId = 'Wybierz osobę, która podpisze życzenia.'

  for (const field of ['appreciationText', 'wishText'] as const) {
    const length = wishLength(input[field])
    if (length < 10) errors[field] = 'Napisz co najmniej 10 znaków.'
    else if (length > 500) errors[field] = 'Skróć tekst do 500 znaków.'
    else if (containsProfanity(input[field])) {
      errors[field] = 'Ten tekst zawiera słowo, którego nie można użyć na kartce.'
    }
  }

  return errors
}

export function validatePerson(input: PersonInput) {
  const errors: FieldErrors<'name' | 'nickname' | 'birthdayMd' | 'about'> = {}
  const nameLength = input.name.trim().length
  const nicknameLength = visibleText(input.nickname).length

  const parts = input.name.trim().split(/\s+/)
  if (/\p{N}/u.test(input.name)) {
    errors.name = 'Imię i nazwisko nie mogą zawierać cyfr.'
  } else if (parts.length < 2 || parts.some((part) => !/\p{L}/u.test(part))) {
    errors.name = 'Wpisz imię i nazwisko oddzielone spacją.'
  }
  if (nameLength > 80) errors.name = 'Skróć imię i nazwisko do 80 znaków.'
  if (nicknameLength < 2) errors.nickname = 'Nazwa wyświetlana potrzebuje co najmniej 2 znaków.'
  if (input.nickname.trim().length > 30) errors.nickname = 'Skróć nazwę wyświetlaną do 30 znaków.'
  if (!isValidMonthDay(input.birthdayMd)) {
    errors.birthdayMd = 'Podaj poprawny dzień i miesiąc w formacie MM-DD, na przykład 07-18.'
  }
  if (input.about.trim().length > 240) errors.about = 'Skróć opis do 240 znaków.'

  for (const field of ['name', 'nickname', 'about'] as const) {
    if (!errors[field] && containsProfanity(input[field])) {
      errors[field] = 'To pole zawiera słowo, którego nie można tu użyć.'
    }
  }

  return errors
}

export function hasErrors<T extends string>(errors: FieldErrors<T>) {
  return Object.keys(errors).length > 0
}
