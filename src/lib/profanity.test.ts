import { describe, expect, it } from 'vitest'
import { createDemoState } from '../data/demoSeed'
import { containsProfanity } from './profanity'

describe('containsProfanity', () => {
  it.each([
    'kurwa', 'ty chuju!', 'huj', 'Jebać', 'pojebany', 'spierdalaj', 'wypierdol',
    'pizda', 'kutas', 'skurwysyn', 'gówno', 'dziwka', 'suka', 'suko!', 'cipka',
    'dupa', 'dupku', 'szmato', 'kretynie', 'idiota', 'debil', 'łajdak', 'głupek', 'gnój',
    'fuck', 'FUCKING', 'motherfucker', 'shit', 'bullshit', 'bitch', 'ass',
    'asshole', 'dumbass', 'dickhead', 'cunt', 'bastard', 'moron', 'stupid', 'fiut', 'retard',
  ])('wykrywa słowo lub jego odmianę w tekście „%s”', (text) => {
    expect(containsProfanity(text)).toBe(true)
  })

  it.each([
    'ku.rwa', 'ch.u.j', 'de**bil', 'i_dio_ta', 'kur\u200bwa', 'p.i.zda!',
    'KÚRWĄ', 'gÓwN0', 'Ł4JD4K', 'kUrW@', 'd3b1l', 'p!zd@', '5uk4!',
    '$h!7', 'B1TCH', 'kurrrwa', 'fuuuuuck', 'k.u.r.w.a', 'k u r w a',
    'k*u*r*w*a', 'O k.u.r.w.a!', 'Ty d 3 b 1 l u!', 's_h_i_t', 'a.s.s.h.o.l.e',
    'k.u.rrr.w.a', 'c!p@!', 's.u.k.a z ciebie', '123kurwa123', '@kurwa', '1d1074',
    'k!u!r!w!a', 'k@u@r@w@a',
  ])('wykrywa maskowanie w tekście „%s”', (text) => {
    expect(containsProfanity(text)).toBe(true)
  })

  it.each([
    '', '!!!', 'sukienka', 'sukces', 'poduszka', 'kurtka', 'kurs', 'kurier', 'dupleks',
    'rachunek', 'analiza', 'klasyka', 'assistant', 'class', 'Scunthorpe', 'pasja',
    'studentka', 'pierogi', 'spierzchnięte', 'Hubert', 'Huta', 'as', 'asystent',
    'assessment', 'Dickens', 'cocktail', 'Ciprian', 'przyduży', 'Sto lat!', 'gown',
    'su.kienka', 's.u.k.i.e.n.k.a', 'a s s i s t a n t', 'ku radości wszystkich', 'As i król',
    'suki3nka', 'ass1stant', 'ass!stant',
    'Sukcesów w pracy i w domu!', 'Dużo uśmiechu, pasji i samych sukcesów!',
    'Za głupie żarty w kuchni', 'ciocia', 'ciotka', 'pedały rowerowe', 'pieprz i sól',
    'nigdy', 'Nigeria', 'fagot', 'szmaragd', 'Jan Kurowski', 'Ewa Kurek', 'Dupont',
  ])('przepuszcza „%s”', (text) => {
    expect(containsProfanity(text)).toBe(false)
  })

  it('przepuszcza wszystkie profile i życzenia z demo', () => {
    const { people, wishes } = createDemoState()
    const texts = [
      ...people.flatMap(({ name, nickname, about }) => [name, nickname, about]),
      ...wishes.flatMap(({ appreciationText, wishText }) => [appreciationText, wishText]),
    ]
    expect(texts.filter(containsProfanity)).toEqual([])
  })

  it.each([
    'Wejdź na profil i dopisz życzenia do kartki.',
    'Wybierz osobę i dopisz życzenia do jej kartki.',
    'Życzenia możesz dopisać już teraz, przed urodzinami.',
    'Wejdź na profil i dopisz życzenia do wspólnej kartki.',
    'Napisz kilka dobrych słów',
    'Za co Cię cenimy',
    'Czego Ci życzymy',
    'Na przykład: Za to, że zawsze znajdujesz czas, żeby pomóc.',
    'Na przykład: Dużo zdrowia i długiego urlopu.',
  ])('przepuszcza zachętę „%s”', (text) => {
    expect(containsProfanity(text)).toBe(false)
  })
})
