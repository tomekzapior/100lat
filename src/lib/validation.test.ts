import { describe, expect, it } from 'vitest'
import { hasErrors, validatePerson, validateWish, wishLength } from './validation'

describe('wish validation', () => {
  it('requires an author and both meaningful texts', () => {
    const errors = validateWish({
      recipientId: 'recipient',
      authorId: '',
      appreciationText: 'Za mało',
      wishText: '',
      signatureStyle: 'nickname',
    })

    expect(errors.authorId).toBeTruthy()
    expect(errors.appreciationText).toBeTruthy()
    expect(errors.wishText).toBeTruthy()
    expect(hasErrors(errors)).toBe(true)
  })

  it('nie zalicza niewidocznych znaków do wymaganej długości życzeń', () => {
    expect(validateWish({
      recipientId: 'recipient', authorId: 'author', signatureStyle: 'nickname',
      appreciationText: '\u200b\u200e\u2063'.repeat(10), wishText: 'Sto lat!' + '\u2060'.repeat(3),
    })).toEqual({
      appreciationText: 'Napisz co najmniej 10 znaków.',
      wishText: 'Napisz co najmniej 10 znaków.',
    })
  })

  it('oznacza oba pola kartki, jeśli zawierają wulgaryzmy', () => {
    const message = 'Ten tekst zawiera słowo, którego nie można użyć na kartce.'
    expect(validateWish({
      recipientId: 'recipient',
      authorId: 'author',
      appreciationText: 'Za to, że jesteś k.r.e.t.y.n.e.m.',
      wishText: 'Sto lat, idioto!',
      signatureStyle: 'nickname',
    })).toEqual({ appreciationText: message, wishText: message })
  })

  it('najpierw sprawdza długość każdego pola kartki', () => {
    expect(validateWish({
      recipientId: 'recipient',
      authorId: 'author',
      appreciationText: '  kurwa  ',
      wishText: 'debil ' + 'a'.repeat(495),
      signatureStyle: 'nickname',
    })).toEqual({
      appreciationText: 'Napisz co najmniej 10 znaków.',
      wishText: 'Skróć tekst do 500 znaków.',
    })
  })
})

describe('person validation', () => {
  it('oznacza każde pole tekstowe profilu z wyzwiskiem', () => {
    const message = 'To pole zawiera słowo, którego nie można tu użyć.'
    expect(validatePerson({
      name: 'Jan Debil',
      nickname: 'KRE7YN',
      birthdayMd: '07-18',
      about: 'Co za idiota.',
      avatarTone: 'berry',
      isAdmin: false,
    })).toEqual({ name: message, nickname: message, about: message })
  })

  it('zachowuje błędy długości profilu mimo obecności wyzwisk', () => {
    expect(validatePerson({
      name: 'Jan Debil ' + 'a'.repeat(71),
      nickname: 'kretyn' + 'a'.repeat(25),
      birthdayMd: '07-18',
      about: 'idiota ' + 'a'.repeat(234),
      avatarTone: 'berry',
      isAdmin: false,
    })).toEqual({
      name: 'Skróć imię i nazwisko do 80 znaków.',
      nickname: 'Skróć nazwę wyświetlaną do 30 znaków.',
      about: 'Skróć opis do 240 znaków.',
    })
  })

  it('wymaga imienia, nazwiska i nazwy wyświetlanej, opis może być pusty', () => {
    expect(validatePerson({
      name: ' ', nickname: '\u200b\u200b', birthdayMd: '07-18', about: '', avatarTone: 'berry', isAdmin: false,
    })).toEqual({
      name: 'Wpisz imię i nazwisko oddzielone spacją.',
      nickname: 'Nazwa wyświetlana potrzebuje co najmniej 2 znaków.',
    })
  })

  it('accepts a complete synthetic profile', () => {
    const errors = validatePerson({
      name: 'Alicja Nowak',
      nickname: 'Ala',
      birthdayMd: '07-18',
      about: 'Lubi prostotę.',
      avatarTone: 'berry',
      isAdmin: false,
    })

    expect(errors).toEqual({})
  })

  it('rejects an impossible birthday', () => {
    const errors = validatePerson({
      name: 'Alicja Nowak',
      nickname: 'Ala',
      birthdayMd: '02-30',
      about: '',
      avatarTone: 'berry',
      isAdmin: false,
    })

    expect(errors.birthdayMd).toContain('MM-DD')
  })
})

describe('liczenie znaków i sprawdzanie imienia i nazwiska', () => {
  it.each([
    ['123', 'Imię i nazwisko nie mogą zawierać cyfr.'],
    ['Ala 123', 'Imię i nazwisko nie mogą zawierać cyfr.'],
    ['Ala N2', 'Imię i nazwisko nie mogą zawierać cyfr.'],
    ['Nowak', 'Wpisz imię i nazwisko oddzielone spacją.'],
    ['el', 'Wpisz imię i nazwisko oddzielone spacją.'],
    ['Anna Maria van der Meer', undefined], ['Jean-Luc O’Neill', undefined], ['李 明', undefined],
  ])('sprawdza dane %s', (name, expected) => {
    const errors = validatePerson({
      name, nickname: 'Ola', birthdayMd: '09-30', about: '', avatarTone: 'sun', isAdmin: false,
    })
    expect(errors.name).toBe(expected)
  })

  it('traktuje emoji połączone w rodzinę jako jeden znak', () => {
    expect(wishLength('👨‍👩‍👧‍👦')).toBe(1)
  })

  it('pomija spacje na brzegach także za niewidocznym znakiem', () => {
    expect(wishLength('\u200b    Sto lat!    \u200b')).toBe(8)
  })

  it('liczy znaki graficzne razem z ich modyfikatorami, bez zewnętrznych spacji', () => {
    const input = {
      recipientId: 'person-lena',
      authorId: 'person-nina',
      appreciationText: '  ' + '🎁'.repeat(5) + '  ',
      wishText: 'a\u0301'.repeat(9),
      signatureStyle: 'nickname' as const,
    }
    expect(validateWish(input)).toEqual({
      appreciationText: 'Napisz co najmniej 10 znaków.',
      wishText: 'Napisz co najmniej 10 znaków.',
    })
    expect(validateWish({ ...input, appreciationText: '🎁'.repeat(10), wishText: 'a\u0301'.repeat(500) })).toEqual({})
  })
})
