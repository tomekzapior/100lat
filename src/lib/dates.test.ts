import { describe, expect, it } from 'vitest'
import { getInitials, hasDistinctNickname } from './text'
import { formatCount } from './count'
import {
  formatDistanceToBirthday,
  getCelebrationYear,
  getNextBirthday,
  isValidMonthDay,
} from './dates'

describe('birthday date utilities', () => {
  it('wraps the next birthday into a new year', () => {
    const result = getNextBirthday('01-01', new Date('2026-12-31T12:00:00.000Z'))
    expect(result.days).toBe(1)
    expect(result.year).toBe(2027)
  })

  it('finds the next valid leap-day birthday', () => {
    const result = getNextBirthday('02-29', new Date('2025-03-01T12:00:00.000Z'))
    expect(result.year).toBe(2028)
    expect(result.days).toBe(1095)
  })

  it('rejects impossible month-day values', () => {
    expect(isValidMonthDay('02-29')).toBe(true)
    expect(isValidMonthDay('02-30')).toBe(false)
    expect(isValidMonthDay('13-01')).toBe(false)
    expect(isValidMonthDay('7-18')).toBe(false)
  })

  it('pomija różnice w wielkości liter i polskich znakach przy porównaniu imienia', () => {
    expect(hasDistinctNickname({ name: 'Łucja Maj', nickname: ' LUCJA ' })).toBe(false)
    expect(hasDistinctNickname({ name: 'Łucja Maj', nickname: 'Lusia' })).toBe(true)
  })

  it('uses clear distance labels', () => {
    expect(formatDistanceToBirthday(0)).toBe('dzisiaj')
    expect(formatDistanceToBirthday(1)).toBe('jutro')
    expect(formatDistanceToBirthday(12)).toBe('za 12 dni')
  })

  it('assigns wishes written before New Year to the upcoming celebration', () => {
    expect(getCelebrationYear('01-05', new Date('2026-12-31T12:00:00.000Z'))).toBe(2027)
  })

  it('keeps the current year for a birthday celebrated today', () => {
    expect(getCelebrationYear('07-18', new Date('2026-07-18T12:00:00.000Z'))).toBe(2026)
  })
})

describe('polskie etykiety kalendarza', () => {
  it('zachowuje znak spoza podstawowej płaszczyzny Unicode w inicjałach', () => {
    expect(getInitials('𐐀la Nowak')).toBe('𐐀N')
  })

  it.each([
    [0, '0 osób', '0 wpisów'],
    [1, '1 osoba', '1 wpis'],
    [2, '2 osoby', '2 wpisy'],
    [4, '4 osoby', '4 wpisy'],
    [5, '5 osób', '5 wpisów'],
    [12, '12 osób', '12 wpisów'],
    [14, '14 osób', '14 wpisów'],
    [21, '21 osób', '21 wpisów'],
    [22, '22 osoby', '22 wpisy'],
    [112, '112 osób', '112 wpisów'],
  ])('odmienia rzeczowniki przy liczbie %i', (count, people, wishes) => {
    expect(formatCount(count, 'osoba', 'osoby', 'osób')).toBe(people)
    expect(formatCount(count, 'wpis', 'wpisy', 'wpisów')).toBe(wishes)
  })
})
