import { describe, expect, it } from 'vitest'
import { createDemoState } from './demoSeed'
import { parseDemoState } from './parseDemoState'

describe('parseDemoState', () => {
  it('akceptuje kompletny stan wygenerowany przez seed', () => {
    const state = createDemoState()
    expect(parseDemoState(JSON.parse(JSON.stringify(state)))).toEqual(state)
  })

  it('odrzuca stan bez wymaganych tablic albo w złej wersji', () => {
    expect(parseDemoState(null)).toBeNull()
    expect(parseDemoState({})).toBeNull()
    expect(parseDemoState({ version: 2, generatedOn: '2026-07-18', people: [], wishes: [] })).toBeNull()
    expect(parseDemoState({ version: 1, generatedOn: '2026-07-18', people: {}, wishes: [] })).toBeNull()
  })

  it('odrzuca pusty rekord osoby', () => {
    const state = createDemoState()
    expect(parseDemoState({ ...state, people: [...state.people, null] })).toBeNull()
  })

  it.each(['person-\ud800', 'person-a/b', 'person-', 'wish-lena', 'person-a?b'])(
    'odrzuca niepoprawny identyfikator osoby %s',
    (id) => {
      const state = createDemoState()
      state.people[7].id = id
      expect(parseDemoState(state)).toBeNull()
    },
  )

  it('akceptuje formaty identyfikatorów generatora i zdjęcie zapisane przez edytor', () => {
    const state = createDemoState()
    state.people[7].id = 'person-f7e08ee7-10c4-4000-abcd-532359dd34a6'
    state.people[7].avatarUrl = 'data:image/jpeg;base64,/9j/2Q=='
    state.wishes[0].id = 'wish-1784368800000-abcd1234'
    expect(parseDemoState(state)).toEqual(state)
  })

  it('odrzuca duplikaty wpisów i identyfikatorów', () => {
    const state = createDemoState()
    state.wishes.push({ ...state.wishes[0], id: 'wish-inny-wpis' })
    expect(parseDemoState(state)).toBeNull()
    state.wishes.pop()
    state.wishes[1].id = state.wishes[0].id
    expect(parseDemoState(state)).toBeNull()
  })

  it('odrzuca brak aktywnego administratora', () => {
    const state = createDemoState()
    state.people[5].isActive = false
    expect(parseDemoState(state)).toBeNull()
    state.people[5].isActive = true
    state.people[5].isAdmin = false
    expect(parseDemoState(state)).toBeNull()
  })

  it.each([
    { recipientId: 'person-ghost' }, { signatureLabel: 'idiota' }, { signatureLabel: '\u200b' },
    { wishYear: -1 }, { wishYear: 2027 }, { wishYear: 2026.5 },
    { appreciationText: 'x' }, { wishText: 'a'.repeat(501) }, { id: 'wish-🧁' },
    { createdAt: '2026-02-31T12:00:00.000Z' },
  ])('odrzuca błędne dane wpisu %#', (invalid) => {
    const state = createDemoState(new Date('2026-07-18T12:00:00Z'))
    Object.assign(state.wishes[0], invalid)
    expect(parseDemoState(state)).toBeNull()
  })

  it.each([
    { birthdayMd: '13-45' }, { avatarTone: 'neon' },
    { name: '123' }, { nickname: 'A' }, { about: 'a'.repeat(241) },
    { avatarUrl: 'https://example.org/a.jpg' }, { avatarUrl: 'data:image/svg+xml;base64,YQ==' },
    { avatarUrl: 'data:image/jpeg;base64,/9j/' + 'a'.repeat(220_000) },
  ])('odrzuca błędne dane osoby %#', (invalid) => {
    const state = createDemoState()
    Object.assign(state.people[7], invalid)
    expect(parseDemoState(state)).toBeNull()
  })

  it.each(['2026-02-30', '0001-01-01', '2026-7-8'])('odrzuca błędny dzień sesji %s', (generatedOn) => {
    expect(parseDemoState({ ...createDemoState(), generatedOn })).toBeNull()
  })
})
