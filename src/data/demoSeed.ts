import { getWarsawDateKey, monthDayFromOffset } from '../lib/dates'
import type { DemoState, Person, Wish } from '../types/domain'

const profileDefaults = {
  isAdmin: false,
  isActive: true,
  createdAt: '2026-01-15T09:00:00.000Z',
}

function createDemoPeople(date: Date): Person[] {
  return [
    {
      ...profileDefaults,
      id: 'person-lena',
      name: 'Lena Maj',
      nickname: 'Lena',
      birthdayMd: monthDayFromOffset(0, date),
      about: 'Zajmuje się rekrutacją i wdrażaniem nowych osób. Zna każdą knajpę w promieniu kilometra od biura.',
      avatarTone: 'berry',
    },
    {
      ...profileDefaults,
      id: 'person-nina',
      name: 'Nina Mazur',
      nickname: 'Nina',
      birthdayMd: monthDayFromOffset(0, date),
      about: 'Kierowniczka projektów. Po każdym spotkaniu rozsyła listę ustaleń. Po godzinach odnawia stare krzesła.',
      avatarTone: 'sun',
    },
    {
      ...profileDefaults,
      id: 'person-maks',
      name: 'Maks Nowak',
      nickname: 'Maks',
      birthdayMd: monthDayFromOffset(4, date),
      about: 'Programista, pisze aplikacje mobilne. W weekendy jeździ na rowerze.',
      avatarTone: 'mint',
    },
    {
      ...profileDefaults,
      id: 'person-iga',
      name: 'Iga Zielińska',
      nickname: 'Iga',
      birthdayMd: monthDayFromOffset(13, date),
      about: 'Testuje aplikacje przed wydaniem i znajdzie literówkę nawet w stopce. Prowadzi nieoficjalny ranking drożdżówek.',
      avatarTone: 'sky',
    },
    {
      ...profileDefaults,
      id: 'person-bruno',
      name: 'Bruno Wilk',
      nickname: 'Bruno',
      birthdayMd: monthDayFromOffset(28, date),
      about: 'Administrator, odpowiada za serwery i kopie zapasowe. Po pracy gra na gitarze.',
      avatarTone: 'plum',
    },
    {
      ...profileDefaults,
      id: 'person-olek',
      name: 'Aleksander Lis',
      nickname: 'Olek',
      birthdayMd: monthDayFromOffset(62, date),
      about: 'Kieruje zespołem i układa plan tygodnia. Po pracy biega albo gotuje.',
      avatarTone: 'berry',
      isAdmin: true,
    },
    {
      ...profileDefaults,
      id: 'person-tosia',
      name: 'Antonina Bąk',
      nickname: 'Tosia',
      birthdayMd: monthDayFromOffset(96, date),
      about: 'Analityczka, robi raporty miesięczne. Wolny czas spędza w lesie albo przy planszówkach.',
      avatarTone: 'mint',
    },
    {
      ...profileDefaults,
      id: 'person-janek',
      name: 'Jan Krawiec',
      nickname: 'Janek',
      birthdayMd: monthDayFromOffset(155, date),
      about: 'Projektuje ekrany i formularze. W wolnym czasie fotografuje miasto.',
      avatarTone: 'sky',
    },
  ]
}

function createDemoWishes(date: Date, wishYear: number): Wish[] {
  return [
    {
      id: 'wish-lena-maks',
      recipientId: 'person-lena',
      authorId: 'person-maks',
      appreciationText: 'Za to, że pierwszego dnia oprowadziłaś mnie po biurze i że zawsze można do Ciebie przyjść z pytaniem.',
      wishText: 'Dużo zdrowia, uśmiechu i udanego urlopu.',
      signatureStyle: 'nickname',
      signatureLabel: 'Maks',
      wishYear,
      createdAt: new Date(date.getTime() - 52 * 60 * 1000).toISOString(),
    },
    {
      id: 'wish-lena-iga',
      recipientId: 'person-lena',
      authorId: 'person-iga',
      appreciationText: 'Za życzliwość i za to, że zawsze znajdziesz chwilę, żeby pomóc.',
      wishText: 'Wszystkiego najlepszego! Spełnienia marzeń i samych dobrych dni.',
      signatureStyle: 'full-name',
      signatureLabel: 'Iga Zielińska',
      wishYear,
      createdAt: new Date(date.getTime() - 31 * 60 * 1000).toISOString(),
    },
    {
      id: 'wish-nina-bruno',
      recipientId: 'person-nina',
      authorId: 'person-bruno',
      appreciationText: 'Za spokój i dobrą organizację. Z Tobą każdy projekt idzie sprawniej.',
      wishText: 'Sto lat! Dużo zdrowia, radości i czasu dla siebie.',
      signatureStyle: 'first-name',
      signatureLabel: 'Bruno',
      wishYear,
      createdAt: new Date(date.getTime() - 18 * 60 * 1000).toISOString(),
    },
  ]
}

export function createDemoState(date = new Date()): DemoState {
  const generatedOn = getWarsawDateKey(date)
  return {
    version: 1,
    generatedOn,
    people: createDemoPeople(date),
    wishes: createDemoWishes(date, Number(generatedOn.slice(0, 4))),
  }
}
