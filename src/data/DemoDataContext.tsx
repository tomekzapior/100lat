import { useCallback, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { createId } from '../lib/ids'
import { getCelebrationYear, getWarsawDateKey } from '../lib/dates'
import { signaturePreview } from '../lib/signatures'
import { hasWish } from '../lib/validation'
import type { DemoDataContextValue, DemoState, Person, Wish } from '../types/domain'
import { createDemoState } from './demoSeed'
import { DemoDataContext } from './demoDataStore'
import { parseDemoState } from './parseDemoState'

const SESSION_KEY = 'sto-lat-demo-v3'
const NEW_DAY = 'Zaczął się nowy dzień. Wczytano świeże dane demo.'

function readInitialState() {
  const now = new Date()
  try {
    const stored = window.sessionStorage.getItem(SESSION_KEY)
    const parsed = stored && parseDemoState(JSON.parse(stored))
    if (parsed) {
      return parsed.generatedOn === getWarsawDateKey(now)
        ? { data: parsed, message: '' }
        : { data: createDemoState(now), message: NEW_DAY }
    }
  } catch {
    // Bez dostępu do sesji demo działa w pamięci karty.
  }
  return { data: createDemoState(now), message: '' }
}

function isLastAdmin(people: Person[], target: Person) {
  return target.isActive && target.isAdmin &&
    !people.some((person) => person.id !== target.id && person.isActive && person.isAdmin)
}

export function DemoDataProvider({ children }: { children: ReactNode }) {
  const [{ data, message }, setSession] = useState(readInitialState)
  const [resetCount, setResetCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [persistFailed, setPersistFailed] = useState(false)
  // Odblokowanie panelu admina przeżywa reset danych, znika po odświeżeniu strony.
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false)
  const { people, wishes, generatedOn } = data
  const referenceDate = useMemo(() => new Date(generatedOn + 'T12:00:00Z'), [generatedOn])

  const reset = useCallback((now: Date, message: string) => {
    setSession({ data: createDemoState(now), message })
    setResetCount((count) => count + 1)
  }, [])

  const checkDay = useCallback((now: Date, saving = false) => {
    if (generatedOn === getWarsawDateKey(now)) return true
    reset(now, saving ? NEW_DAY + ' Nie zapisano zmian.' : NEW_DAY)
    return false
  }, [generatedOn, reset])

  useEffect(() => {
    const timeout = window.setTimeout(() => setIsLoading(false), 320)
    return () => window.clearTimeout(timeout)
  }, [])

  useEffect(() => {
    if (!message) return
    const timeout = window.setTimeout(() => {
      setSession((current) => ({ ...current, message: '' }))
    }, 6000)
    return () => window.clearTimeout(timeout)
  }, [message, resetCount])

  useEffect(() => {
    function onReturn() {
      if (!document.hidden) checkDay(new Date())
    }
    // Warszawska północ zawsze wypada o pełnej godzinie UTC.
    let timer: number
    function scheduleCheck() {
      const hour = 3_600_000
      timer = window.setTimeout(() => {
        if (checkDay(new Date())) scheduleCheck()
      }, hour - Date.now() % hour)
    }
    scheduleCheck()
    window.addEventListener('focus', onReturn)
    document.addEventListener('visibilitychange', onReturn)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('focus', onReturn)
      document.removeEventListener('visibilitychange', onReturn)
    }
  }, [checkDay])

  useLayoutEffect(() => {
    if (!checkDay(new Date())) return
    try {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(data))
      setPersistFailed(false)
    } catch {
      setPersistFailed(true)
    }
  }, [data, checkDay])

  function save(change: (current: DemoState) => DemoState) {
    if (!checkDay(new Date(), true)) return false
    setSession((current) => ({ ...current, data: change(current.data) }))
    return true
  }

  const value: DemoDataContextValue = {
    people,
    wishes,
    referenceDate,
    resetCount,
    resetMessage: message,
    isLoading,
    persistFailed,
    isAdminUnlocked,
    unlockAdmin: () => setIsAdminUnlocked(true),
    addWish(input) {
      const author = people.find((person) => person.id === input.authorId)
      const recipient = people.find((person) => person.id === input.recipientId)
      if (!author || !recipient) throw new Error('Nie znaleziono wybranej osoby.')

      const wishYear = getCelebrationYear(recipient.birthdayMd, referenceDate)
      if (hasWish(wishes, author.id, recipient.id, wishYear)) {
        throw new Error('Ta osoba dodała już życzenia w tym roku.')
      }
      const wish: Wish = {
        ...input,
        id: createId('wish'),
        signatureLabel: signaturePreview(author, input.signatureStyle),
        wishYear,
        createdAt: new Date().toISOString(),
      }
      return save((current) => ({ ...current, wishes: [...current.wishes, wish] }))
    },
    addPerson(input) {
      const person: Person = {
        ...input,
        id: createId('person'),
        isActive: true,
        createdAt: new Date().toISOString(),
      }
      const saved = save((current) => ({ ...current, people: [...current.people, person] }))
      return saved ? person : null
    },
    updatePerson(id, input) {
      const existing = people.find((person) => person.id === id)
      if (!existing) throw new Error('Nie znaleziono profilu do edycji.')
      if (!input.isAdmin && isLastAdmin(people, existing)) {
        throw new Error('Ostatni administrator demo musi zachować rolę.')
      }
      const person: Person = { ...existing, ...input }
      const oldYear = getCelebrationYear(existing.birthdayMd, referenceDate)
      const newYear = getCelebrationYear(person.birthdayMd, referenceDate)
      const saved = save((current) => ({
        ...current,
        people: current.people.map((item) => (item.id === id ? person : item)),
        wishes: oldYear === newYear ? current.wishes : current.wishes.map((wish) =>
          wish.recipientId === id && wish.wishYear === oldYear
            ? { ...wish, wishYear: newYear }
            : wish,
        ),
      }))
      return saved ? person : null
    },
    setPersonActive(id, isActive) {
      const target = people.find((person) => person.id === id)
      if (!target || target.isActive === isActive) return
      if (!isActive && isLastAdmin(people, target)) {
        throw new Error('Ostatni administrator demo musi pozostać aktywny.')
      }
      save((current) => ({
        ...current,
        people: current.people.map((person) =>
          person.id === id ? { ...person, isActive } : person,
        ),
      }))
    },
    resetDemo() {
      const now = new Date()
      if (checkDay(now)) reset(now, 'Przywrócono początkowy zestaw danych demo.')
    },
  }

  return <DemoDataContext.Provider value={value}>{children}</DemoDataContext.Provider>
}
