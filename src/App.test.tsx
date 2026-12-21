import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import { DemoDataProvider } from './data/DemoDataContext'
import { getWarsawDateKey } from './lib/dates'
import { DEMO_ADMIN_CODE, DEMO_MEMBER_CODE } from './lib/demoCredentials'
import { createDemoState } from './data/demoSeed'

function renderApp(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <DemoDataProvider>
        <App />
      </DemoDataProvider>
    </MemoryRouter>,
  )
}

function button(name: string | RegExp) {
  return screen.getByRole('button', { name })
}

function storedState() {
  return JSON.parse(sessionStorage.getItem('sto-lat-demo-v3')!) as ReturnType<typeof createDemoState>
}

async function resetFromGuide(user: UserEvent) {
  await user.click(button('Instrukcja'))
  await user.click(button('Przywróć dane demo'))
  await user.click(button('Tak, przywróć'))
  await user.click(button('Zamknij instrukcję'))
}

async function startWish(user: UserEvent, author = 'person-nina') {
  await user.click(button('Dodaj życzenia'))
  await user.selectOptions(screen.getByLabelText('Autor życzeń'), author)
  await user.type(screen.getByLabelText('Kod demo'), DEMO_MEMBER_CODE)
  await user.click(button('Potwierdź autora'))
}

async function addProfile(user: UserEvent, nickname: string) {
  await user.click(button('Dodaj profil'))
  await user.type(screen.getByLabelText('Imię i nazwisko'), `${nickname} Kos`)
  await user.type(screen.getByLabelText('Nazwa wyświetlana'), nickname)
  await user.type(screen.getByLabelText('Data urodzin'), '09-14')
  await user.click(button('Dodaj osobę'))
}

async function unlockAdmin(user: UserEvent) {
  await user.type(screen.getByLabelText('Kod administratora'), DEMO_ADMIN_CODE)
  await user.click(button('Otwórz panel'))
  await screen.findByRole('heading', { name: 'Zespół od kuchni' })
}

describe('scenariusze aplikacji', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('pokazuje konfetti na Home bez wyszukiwarki i bez duplikowania solenizantów', async () => {
    const { container } = renderApp('/')

    await screen.findByRole('heading', { name: /Dziś świętują/i })

    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    expect(container.querySelector('.celebration-canvas--confetti')).toBeInTheDocument()

    const directory = screen.getByRole('region', {
      name: 'Kto świętuje później?',
    })
    expect(within(directory).queryByRole('link', { name: /Lena Maj/i })).not.toBeInTheDocument()
    expect(within(directory).queryByRole('link', { name: /Nina Mazur/i })).not.toBeInTheDocument()
  })

  it('pokazuje fajerwerki tylko na profilu dzisiejszej solenizantki', () => {
    const todayProfile = renderApp('/people/person-lena')

    expect(
      todayProfile.container.querySelector(
        '.celebration-canvas--fireworks',
      ),
    ).toBeInTheDocument()

    cleanup()

    const upcomingProfile = renderApp('/people/person-maks')
    expect(
      upcomingProfile.container.querySelector(
        '.celebration-canvas--fireworks',
      ),
    ).not.toBeInTheDocument()
  })

  it('nie montuje animacji przy ograniczonym ruchu', async () => {
    vi.stubGlobal('matchMedia', (media: string) => ({
      matches: media === '(prefers-reduced-motion: reduce)',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
    const { container } = renderApp('/')
    await screen.findByRole('heading', { name: /Dziś świętują/ })
    expect(container.querySelector('.celebration-canvas')).toBeNull()
    cleanup()
    const profile = renderApp('/people/person-lena')
    expect(profile.container.querySelector('.celebration-canvas')).toBeNull()
  })

  it('dodaje kolejne osoby, a po odświeżeniu pozwala je edytować', async () => {
    const user = userEvent.setup()
    renderApp('/admin')
    await unlockAdmin(user)
    expect(screen.getByRole('heading', { name: 'Zespół od kuchni' })).toHaveFocus()
    expect(button('Dodaj profil')).toBeEnabled()
    for (const nickname of ['Tola', 'Ala', 'Ada']) {
      await addProfile(user, nickname)
      expect(screen.getByRole('status')).toHaveTextContent(`Profil ${nickname} został dodany.`)
      expect(button(`Edytuj profil: ${nickname} Kos`)).toBeEnabled()
    }
    cleanup()
    renderApp('/admin')
    await unlockAdmin(user)
    expect(storedState().people).toHaveLength(11)
    await user.click(button('Edytuj profil: Ada Kos'))
    expect(screen.getByLabelText('Nazwa wyświetlana')).toHaveValue('Ada')
  })

  it('chroni edytowany profil przed ukryciem i oddaje fokus po cofnięciu', async () => {
    const user = userEvent.setup()
    renderApp('/admin')
    await unlockAdmin(user)
    await user.click(button('Edytuj profil: Lena Maj'))
    const name = screen.getByLabelText('Nazwa wyświetlana')
    await user.type(name, ' Maj')
    const hide = button('Ukryj profil: Lena Maj')
    await user.click(hide)
    expect(storedState().people[0].isActive).toBe(true)
    await user.click(button('Wróć do edycji'))
    expect(name).toHaveFocus()
    expect(name).toHaveValue('Lena Maj')
    await user.click(hide)
    await user.click(button('Porzuć zmiany'))
    expect(storedState().people[0]).toMatchObject({ isActive: false, nickname: 'Lena' })
    expect(button('Przywróć profil: Lena Maj')).toBeEnabled()
    expect(screen.getByRole('status')).toHaveTextContent('Profil Lena jest teraz ukryty.')
    expect(button('Cofnij')).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('status')).toHaveTextContent('Profil Lena został przywrócony.')
    expect(button('Ukryj profil: Lena Maj')).toHaveFocus()
  })

  it('po wygaśnięciu cofnięcia ukrycia przenosi fokus do przywracania profilu', async () => {
    const user = userEvent.setup()
    renderApp('/admin')
    await unlockAdmin(user)
    vi.useFakeTimers()
    fireEvent.click(button('Ukryj profil: Bruno Wilk'))
    expect(button('Cofnij')).toHaveFocus()
    act(() => { vi.advanceTimersByTime(6000) })
    expect(button('Przywróć profil: Bruno Wilk')).toHaveFocus()
  })

  it('po cofnięciu edycji usuwa poprzednie ostrzeżenie przy otwarciu innego panelu', async () => {
    const user = userEvent.setup()
    renderApp('/admin')
    await unlockAdmin(user)
    await user.click(button('Edytuj profil: Lena Maj'))
    const admin = screen.getByRole('checkbox')
    await user.click(admin)
    await user.click(button('Dodaj profil'))
    await user.click(admin)
    await user.click(button('Podgląd e-maila'))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('article')).toBeInTheDocument()
  })

  it('przełącza profil dopiero po porzuceniu zmian i pozwala wrócić do edycji', async () => {
    const user = userEvent.setup()
    renderApp('/admin')
    await unlockAdmin(user)
    await user.click(button('Edytuj profil: Lena Maj'))
    const nickname = screen.getByLabelText('Nazwa wyświetlana')
    await user.type(nickname, ' Maj')
    await user.click(button('Edytuj profil: Nina Mazur'))

    expect(screen.getByRole('alert')).toHaveTextContent('Masz niezapisane zmiany w tym profilu.')
    expect(button('Edytuj profil: Lena Maj')).toHaveAttribute('aria-pressed', 'true')
    expect(nickname).toHaveValue('Lena Maj')

    await user.click(button('Wróć do edycji'))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(nickname).toHaveFocus()
    expect(nickname).toHaveValue('Lena Maj')

    await user.click(button('Edytuj profil: Nina Mazur'))
    await user.click(button('Porzuć zmiany'))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByLabelText('Nazwa wyświetlana')).toHaveValue('Nina')
    expect(storedState().people[0].nickname).toBe('Lena')
  })

  it('zostawia ostrzeżenie po 6 sekundach i usuwa je po zamknięciu formularza', async () => {
    const user = userEvent.setup()
    renderApp('/admin')
    await unlockAdmin(user)
    await user.click(button('Edytuj profil: Lena Maj'))
    await user.click(screen.getByRole('checkbox'))
    vi.useFakeTimers()
    fireEvent.click(button('Reset demo'))
    act(() => { vi.advanceTimersByTime(6001) })
    expect(button('Wróć do edycji')).toHaveFocus()
    fireEvent.click(button('Zamknij edycję profilu'))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(button('Edytuj profil: Lena Maj')).toHaveFocus()
  })

  it('od razu przełącza profil bez zmian i po cofnięciu edycji pola', async () => {
    const user = userEvent.setup()
    renderApp('/admin')
    await unlockAdmin(user)
    await user.click(button('Edytuj profil: Lena Maj'))
    await user.click(button('Edytuj profil: Nina Mazur'))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByLabelText('Nazwa wyświetlana')).toHaveValue('Nina')

    await user.type(screen.getByLabelText('Nazwa wyświetlana'), 'a{Backspace}')
    await user.click(button('Edytuj profil: Lena Maj'))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByLabelText('Nazwa wyświetlana')).toHaveValue('Lena')
  })

  it.each([
    ['Dodaj profil', 'Dodaj osobę'],
    ['Podgląd e-maila', 'Podgląd e-maila z przypomnieniem'],
    ['Reset demo', 'Przywrócić dane początkowe?'],
  ])('po zmianie koloru wstrzymuje akcję „%s” do potwierdzenia', async (action, heading) => {
    const user = userEvent.setup()
    renderApp('/admin')
    await unlockAdmin(user)
    await user.click(button('Dodaj nową osobę'))
    await user.click(screen.getByLabelText('Miętowy'))
    await user.click(button(action))
    expect(screen.getByLabelText('Miętowy')).toBeChecked()
    await user.click(button('Porzuć zmiany'))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('heading', { name: heading })).toHaveFocus()
    if (action === 'Dodaj profil') expect(screen.getByLabelText('Malinowy')).toBeChecked()
  })

  it('reset usuwa komunikat z cofnięciem ukrycia i ponownie pokazuje osobę', async () => {
    const user = userEvent.setup()
    renderApp('/admin')
    await unlockAdmin(user)
    await user.click(button('Ukryj profil: Bruno Wilk'))
    expect(button('Cofnij')).toBeEnabled()
    expect(storedState().people[4].isActive).toBe(false)
    await resetFromGuide(user)
    expect(screen.queryByRole('button', { name: 'Cofnij' })).toBeNull()
    expect(screen.queryByText('Ukryte')).toBeNull()
    expect(button('Ukryj profil: Bruno Wilk')).toBeEnabled()
    expect(storedState().people[4].isActive).toBe(true)
  })

  it('nie pozwala ukryć ostatniego administratora', async () => {
    const user = userEvent.setup()
    renderApp('/admin')
    await unlockAdmin(user)
    await user.click(button('Ukryj profil: Aleksander Lis'))
    expect(screen.getByRole('alert')).toHaveTextContent('Ostatni administrator demo musi pozostać aktywny.')
    expect(storedState().people[5].isActive).toBe(true)
  })

  it('opisuje podgląd jako przykład dla jednej osoby i oddaje fokus po zamknięciu', async () => {
    const user = userEvent.setup()
    renderApp('/admin')
    await unlockAdmin(user)
    await user.click(button('Podgląd e-maila'))
    expect(screen.getByRole('heading', { name: 'Podgląd e-maila z przypomnieniem' })).toHaveFocus()
    expect(screen.getByText(/przykład dla\s+jednej osoby/)).toBeInTheDocument()
    expect(screen.getByRole('article')).toHaveTextContent('Lena ma urodziny dzisiaj')
    await user.click(button('Zamknij podgląd przypomnienia'))
    expect(button('Podgląd e-maila')).toHaveFocus()
  })

  it('nie pozwala odebrać roli ostatniemu administratorowi demo', async () => {
    const user = userEvent.setup()
    renderApp('/admin')
    await unlockAdmin(user)

    await user.click(button('Edytuj profil: Aleksander Lis'))
    await user.click(screen.getByRole('checkbox'))
    await user.click(button('Zapisz zmiany'))

    expect(await screen.findByText('Ostatni administrator demo musi zachować rolę.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Edytuj: Olek' })).toBeInTheDocument()
  })

  it('zastępuje nieczytelny zapis sesji danymi startowymi', async () => {
    sessionStorage.setItem('sto-lat-demo-v3', '{')
    renderApp('/')
    expect(await screen.findByRole('heading', { name: /Dziś świętują/i })).toBeInTheDocument()
    expect(storedState().people).toHaveLength(8)
  })

  it('przy błędzie zapisu sesji ostrzega przez cały czas i nie potwierdza trwałego zapisu', async () => {
    const user = userEvent.setup()
    renderApp('/people/person-lena')
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })

    await startWish(user)
    await user.type(screen.getByLabelText('Za co Cię cenimy'), 'Za dobry humor')
    await user.type(screen.getByLabelText('Czego Ci życzymy'), 'Dużo zdrowia')
    await user.click(button('Dodaj do kartki'))
    expect(screen.getByRole('alert')).toHaveTextContent('Po odświeżeniu strony zmiany znikną.')
    expect(screen.getByRole('status')).toHaveTextContent('Życzenia widać do odświeżenia strony')
    expect(screen.queryByText('Zapisane')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Zamknij komunikat' })).toBeNull()
    expect(storedState().wishes).toHaveLength(3)
    await user.click(button('Wróć do profilu'))
    expect(button(/Odczytaj kartkę/)).toHaveAccessibleName('Odczytaj kartkę 3 wpisy')
    expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zmian')
    write.mockRestore()
    await resetFromGuide(user)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('resetuje dane z instrukcji dopiero po jawnym potwierdzeniu', async () => {
    const user = userEvent.setup()
    renderApp('/')

    await user.click(button('Instrukcja'))
    const guide = within(screen.getByRole('dialog', { name: 'Jak przetestować aplikację' }))
    const write = vi.spyOn(Storage.prototype, 'setItem')
    await user.click(button('Przywróć dane demo'))
    expect(guide.getByRole('group')).toHaveTextContent('Usunąć zmiany z tej sesji')
    expect(button('Anuluj')).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(button('Przywróć dane demo')).toHaveFocus()
    expect(write).not.toHaveBeenCalled()

    await user.click(button('Przywróć dane demo'))
    await user.click(button('Tak, przywróć'))
    expect(write).toHaveBeenCalledTimes(1)
    expect(guide.getByRole('status')).toHaveFocus()
    expect(guide.getByRole('status')).toHaveTextContent('Przywrócono dane początkowe.')
    expect(guide.queryByRole('group')).toBeNull()
  })

  it.each(['Dodaj życzenia', 'Odczytaj kartkę 2 wpisy', 'Instrukcja'])(
    'okno „%s” zamyka się po kliknięciu w tło i po Escape',
    async (label) => {
      const user = userEvent.setup()
      renderApp('/people/person-lena')
      const trigger = button(label)
      await user.click(trigger)
      await user.click(screen.getByRole('dialog').querySelector('h2')!)
      expect(screen.getByRole('dialog')).toBeInTheDocument()
      await user.click(screen.getByRole('dialog'))
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(trigger).toHaveFocus()

      await user.keyboard('{Enter}')
      // W przeglądarce Escape wywołuje zdarzenie cancel.
      fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(trigger).toHaveFocus()
    },
  )

  it('nie zamyka szkicu przy przeciągnięciu z pola życzeń poza okno', async () => {
    const user = userEvent.setup()
    renderApp('/people/person-lena')
    await startWish(user)
    const field = screen.getByLabelText('Czego Ci życzymy')
    await user.type(field, 'Dużo zdrowia')
    await user.pointer([
      { keys: '[MouseLeft>]', target: field },
      { keys: '[/MouseLeft]', target: screen.getByRole('dialog') },
    ])
    expect(field).toBeInTheDocument()
    expect(field).toHaveValue('Dużo zdrowia')
  })

  it('odczytuje istniejącą kartkę Leny kodem demo', async () => {
    const user = userEvent.setup()
    renderApp('/people/person-lena')

    await user.click(button(/Odczytaj kartkę/i))
    const lockPanel = screen.getByRole('dialog', { name: 'Kartka z życzeniami' })
    expect(lockPanel).toHaveTextContent('Twoja kartka czeka, Lena')

    await user.type(within(lockPanel).getByLabelText('Kod demo'), DEMO_MEMBER_CODE)
    await user.click(within(lockPanel).getByRole('button', { name: 'Otwórz kartkę' }))

    expect(await screen.findByRole('heading', { name: 'Życzenia od zespołu' })).toBeInTheDocument()
    expect(screen.getByText(/Za to, że pierwszego dnia oprowadziłaś mnie po biurze/i)).toBeInTheDocument()
    expect(screen.getByText('Maks')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Życzenia od zespołu' })).toHaveFocus()
  })

  it('dodaje kompletne, nieduplikujące się życzenia i pokazuje je na kartce', async () => {
    const user = userEvent.setup()
    renderApp('/people/person-lena')

    await startWish(user)
    const appreciation =
      'Za energię, dzięki której nawet trudne rozmowy kończą się dobrym pomysłem.'
    const wish =
      'Życzę Ci spokojnego roku, wielu podróży i czasu na najważniejsze projekty.'

    await user.type(screen.getByLabelText('Za co Cię cenimy'), appreciation)
    await user.type(screen.getByLabelText('Czego Ci życzymy'), wish)
    await user.click(button('Dodaj do kartki'))
    expect(screen.getByRole('status')).toHaveTextContent('Życzenia są już na kartce')
    await user.click(button('Odczytaj kartkę'))
    await user.type(await screen.findByLabelText('Kod demo'), DEMO_MEMBER_CODE)
    await user.click(button('Otwórz kartkę'))

    expect(await screen.findByText(appreciation)).toBeInTheDocument()
    expect(screen.getByText(wish)).toBeInTheDocument()
    expect(screen.getByText('Nina')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    await user.click(button('Profil'))
    expect(button('Dodaj życzenia')).toHaveFocus()
  })

  it.each(['Instrukcja', 'Admin'])('%s - reset zamyka edycję i usuwa dodany profil', async (source) => {
    const user = userEvent.setup()
    renderApp('/admin')
    await unlockAdmin(user)
    await addProfile(user, 'Tola')
    await user.click(button('Edytuj profil: Tola Kos'))
    expect(screen.getByLabelText('Nazwa wyświetlana')).toHaveValue('Tola')

    if (source === 'Instrukcja') await resetFromGuide(user)
    else {
      await user.click(button('Reset demo'))
      await user.click(button('Tak, przywróć zestaw'))
    }
    expect(screen.queryByLabelText('Nazwa wyświetlana')).toBeNull()
    // Reset czyści dane i formularze, ale nie wyrzuca z panelu admina.
    expect(screen.queryByLabelText('Kod administratora')).toBeNull()
    expect(storedState().people).toHaveLength(8)
    expect(screen.queryByText('Tola Kos')).toBeNull()
    expect(screen.queryByText('Profil Tola został dodany.')).toBeNull()
  })

  it('reset usuwa szkic, potwierdzenie i odblokowanie kartki', async () => {
    const user = userEvent.setup()
    renderApp('/people/person-lena')
    await startWish(user)
    await user.type(screen.getByLabelText('Za co Cię cenimy'), 'Pierwszy szkic')
    await resetFromGuide(user)
    expect(screen.queryByDisplayValue('Pierwszy szkic')).toBeNull()

    await startWish(user)
    expect(screen.getByLabelText('Za co Cię cenimy')).toHaveValue('')
    await user.type(screen.getByLabelText('Za co Cię cenimy'), 'Drugi szkic')
    await user.type(screen.getByLabelText('Czego Ci życzymy'), 'Dobrego dnia')
    await user.click(button('Dodaj do kartki'))
    expect(storedState().wishes).toHaveLength(4)
    await resetFromGuide(user)
    expect(screen.queryByText('Życzenia są już na kartce')).toBeNull()
    expect(storedState().wishes).toHaveLength(3)

    await user.click(button(/Odczytaj kartkę/))
    await user.type(screen.getByLabelText('Kod demo'), DEMO_MEMBER_CODE)
    await user.click(button('Otwórz kartkę'))
    expect(screen.getByText('Życzenia od zespołu')).toBeInTheDocument()
    await resetFromGuide(user)
    expect(screen.queryByText('Życzenia od zespołu')).toBeNull()
    await user.click(button(/Odczytaj kartkę/))
    expect(screen.getByLabelText('Kod demo')).toHaveValue('')
  })

  it.each(['2026-03-29T21:59:59Z', '2026-10-25T22:59:59Z'])(
    'odświeża aktywną kartę o północy po zmianie czasu (%s)',
    (time) => {
      vi.useFakeTimers({ now: new Date(time) })
      renderApp('/people/person-lena')
      const previousDay = storedState().generatedOn
      act(() => { vi.advanceTimersByTime(1000) })
      expect(storedState().generatedOn).not.toBe(previousDay)
      expect(storedState().generatedOn).toBe(getWarsawDateKey())
      expect(screen.getByRole('status')).toHaveTextContent('Zaczął się nowy dzień.')
    },
  )

  it.each(['focus', 'visibilitychange', 'zapis'])('zmienia dzień według czasu warszawskiego przy zdarzeniu %s', async (event) => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-31T22:59:00Z'))
    const user = userEvent.setup()
    renderApp('/people/person-lena')
    await startWish(user)
    await user.type(screen.getByLabelText('Za co Cię cenimy'), 'Za dobre słowo')
    await user.type(screen.getByLabelText('Czego Ci życzymy'), 'Dobrego roku')
    expect(storedState().generatedOn).toBe('2026-12-31')
    vi.setSystemTime(new Date('2026-12-31T23:01:00Z'))
    if (event === 'zapis') await user.click(button('Dodaj do kartki'))
    else if (event === 'focus') fireEvent(window, new Event('focus'))
    else fireEvent(document, new Event('visibilitychange'))

    if (event === 'zapis') expect(screen.getByRole('status')).toHaveTextContent('Nie zapisano zmian.')
    expect(storedState().wishes).toHaveLength(3)
    expect(storedState().generatedOn).toBe('2027-01-01')
    expect(storedState().people[0].birthdayMd).toBe('01-01')
    expect(screen.getByText(/Zaczął się nowy dzień/)).toBeInTheDocument()
    expect(screen.getByText('1 stycznia')).toBeInTheDocument()
    expect(screen.queryByText('Życzenia są już na kartce')).toBeNull()
    if (event !== 'zapis') return
    await startWish(user)
    await user.type(screen.getByLabelText('Za co Cię cenimy'), 'Za dobrą kawę')
    await user.type(screen.getByLabelText('Czego Ci życzymy'), 'Dobrego nowego roku')
    await user.click(button('Dodaj do kartki'))
    cleanup()
    renderApp('/people/person-lena')
    expect(storedState().wishes[3]).toMatchObject({ wishYear: 2027, wishText: 'Dobrego nowego roku' })
    expect(button(/Odczytaj kartkę/)).toHaveAccessibleName('Odczytaj kartkę 3 wpisy')
  })

  it('po powrocie do kalendarza odświeża dzień i zamyka potwierdzenie resetu z poprzedniego dnia', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-07-18T21:59:00Z'))
    const user = userEvent.setup()
    renderApp('/')
    expect(await screen.findByText('18 lipca')).toHaveAttribute('datetime', '2026-07-18')
    await user.click(button('Instrukcja'))
    await user.click(button('Przywróć dane demo'))
    vi.setSystemTime(new Date('2026-07-18T22:00:00Z'))
    fireEvent(window, new Event('focus'))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByText('19 lipca')).toHaveAttribute('datetime', '2026-07-19')
    expect(screen.getByRole('status')).toHaveTextContent('Zaczął się nowy dzień.')
    expect(storedState().generatedOn).toBe('2026-07-19')
  })

  it('blokuje zapis podczas odczytu zdjęcia i zapisuje gotowy obraz', async () => {
    const user = userEvent.setup()
    renderApp('/admin')
    await unlockAdmin(user)
    await user.click(button('Edytuj profil: Lena Maj'))
    const image = document.createElement('img')
    Object.defineProperties(image, { naturalWidth: { value: 64 }, naturalHeight: { value: 64 } })
    vi.stubGlobal('Image', class { constructor() { return image } })
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL() { return 'blob:zdjecie' }
      static revokeObjectURL() {}
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      fillRect: vi.fn(), drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D)
    const photo = 'data:image/jpeg;base64,/9j/2Q=='
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(photo)
    await user.upload(screen.getByLabelText('Wybierz zdjęcie'), new File(['jpg'], 'lena.jpg', { type: 'image/jpeg' }))
    const save = button('Zapisz zmiany')
    expect(save).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent('Przetwarzanie zdjęcia')
    fireEvent.submit(save.closest('form')!)
    expect(screen.getByLabelText('Nazwa wyświetlana')).toHaveValue('Lena')
    await user.click(button('Reset demo'))
    await user.click(button('Wróć do edycji'))
    fireEvent.load(image)
    expect(await screen.findByText('lena.jpg, 1 KB po zmniejszeniu')).toBeInTheDocument()
    await user.click(button('Dodaj profil'))
    await user.click(button('Wróć do edycji'))
    await user.click(save)
    expect(storedState().people[0].avatarUrl).toBe(photo)
  })

  it('zastępuje sesję z uszkodzonym identyfikatorem i otwiera kalendarz', async () => {
    const state = createDemoState()
    state.people[7].id = 'person-\ud800'
    sessionStorage.setItem('sto-lat-demo-v3', JSON.stringify(state))
    renderApp('/')
    expect(await screen.findByRole('link', { name: /Jan Krawiec/ })).toHaveAttribute('href', '/people/person-janek')
    expect(storedState().people[7].id).toBe('person-janek')
  })

  it('po błędzie widoku pozwala przywrócić demo', async () => {
    const user = userEvent.setup()
    const original = window.encodeURIComponent
    const encode = vi.spyOn(window, 'encodeURIComponent').mockImplementation((value) => {
      if (value === 'person-lena') throw new URIError('Nieprawidłowy adres')
      return original(value)
    })
    vi.spyOn(console, 'error').mockImplementation(() => {})
    renderApp('/')
    expect(await screen.findByRole('alert')).toHaveTextContent('Nie udało się otworzyć strony')
    encode.mockRestore()
    await user.click(button('Przywróć dane demo'))
    expect(screen.getByRole('heading', { name: 'Dziś świętują Lena i Nina' })).toBeInTheDocument()
  })

  it('po anulowaniu oddaje fokus nowemu przyciskowi i formatuje datę z klawiatury oraz ze schowka', async () => {
    const user = userEvent.setup()
    renderApp('/admin')
    await unlockAdmin(user)
    await user.click(button('Dodaj nową osobę'))
    const field = screen.getByLabelText('Data urodzin')
    await user.type(field, '07')
    expect(field).toHaveValue('07-')
    await user.keyboard('{Backspace}{Backspace}818')
    expect(field).toHaveValue('08-18')
    await user.clear(field)
    await user.paste('0718')
    expect(field).toHaveValue('07-18')
    await user.click(button('Anuluj'))
    expect(button('Dodaj nową osobę')).toHaveFocus()
  })

  it('na telefonie Tab przechodzi z akcji do formularza przed katalogiem', async () => {
    vi.stubGlobal('matchMedia', (media: string) => ({
      matches: media === '(max-width: 69.99rem)',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
    const user = userEvent.setup()
    renderApp('/admin')
    await unlockAdmin(user)
    await user.click(button('Dodaj profil'))
    const heading = screen.getByRole('heading', { name: 'Dodaj osobę' })
    expect(heading).toHaveFocus()
    button('Reset demo').focus()
    await user.tab()
    expect(button('Zamknij edycję profilu')).toHaveFocus()
    await user.click(button('Anuluj'))
    expect(button('Dodaj profil')).toHaveFocus()
  })

  it('po rezygnacji z błędnego zdjęcia zapisuje profil bez zdjęcia', async () => {
    const user = userEvent.setup({ applyAccept: false })
    renderApp('/admin')
    await unlockAdmin(user)
    await user.click(button('Edytuj profil: Lena Maj'))
    await user.upload(screen.getByLabelText('Wybierz zdjęcie'), new File(['abc'], 'a.txt', { type: 'text/plain' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Wybierz plik graficzny')
    await user.click(button('Anuluj wybór'))
    expect(screen.queryByRole('alert')).toBeNull()
    await user.clear(screen.getByLabelText('Nazwa wyświetlana'))
    await user.type(screen.getByLabelText('Nazwa wyświetlana'), 'Lenka')
    await user.click(button('Zapisz zmiany'))
    expect(storedState().people[0].nickname).toBe('Lenka')
    expect(storedState().people[0].avatarUrl).toBeUndefined()
  })

  it('po korekcie urodzin przenosi oba wpisy na właściwy rok i nadal blokuje duplikat', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-07-18T10:00:00Z'))
    const user = userEvent.setup()
    renderApp('/admin')
    await unlockAdmin(user)
    await user.click(button('Edytuj profil: Lena Maj'))
    await user.clear(screen.getByLabelText('Data urodzin'))
    await user.paste('0717')
    expect(screen.getByLabelText('Data urodzin')).toHaveValue('07-17')
    await user.click(button('Zapisz zmiany'))
    expect(storedState().wishes.map((wish) => wish.wishYear)).toEqual([2027, 2027, 2026])
    cleanup()
    renderApp('/people/person-lena')
    expect(button(/Odczytaj kartkę/)).toHaveAccessibleName('Odczytaj kartkę 2 wpisy')
    await startWish(user, 'person-maks')
    expect(screen.getByRole('heading', { name: 'Ta kartka ma już Twój wpis' })).toHaveFocus()
    expect(storedState().wishes).toHaveLength(3)
  })

  it('pokazuje błąd pod życzeniami z wulgaryzmem i nie zmienia danych sesji', async () => {
    const user = userEvent.setup()
    renderApp('/people/person-lena')
    await startWish(user)
    const before = storedState()
    const wish = screen.getByLabelText('Czego Ci życzymy')
    await user.type(screen.getByLabelText('Za co Cię cenimy'), 'Za pomoc i cierpliwość.')
    await user.type(wish, 'Sto lat, k.u.r.w.a!')
    await user.click(button('Dodaj do kartki'))

    const message = 'Ten tekst zawiera słowo, którego nie można użyć na kartce.'
    expect(screen.getByRole('alert')).toHaveTextContent(message)
    expect(wish).toHaveAccessibleDescription(message)
    expect(wish).toHaveAttribute('aria-invalid', 'true')
    expect(storedState()).toEqual(before)
  })

  it('po błędzie treści pokazuje tylko błędne pole i wraca do autora bez błędu', async () => {
    const user = userEvent.setup()
    renderApp('/people/person-lena')
    await startWish(user)
    expect(screen.getByRole('heading', { name: 'Napisz kilka dobrych słów' })).toHaveFocus()
    const appreciation = screen.getByLabelText('Za co Cię cenimy')
    expect(appreciation).toBeRequired()
    expect(screen.getByLabelText('Czego Ci życzymy')).toBeRequired()
    await user.type(appreciation, ' abcdefgh ')
    await user.type(screen.getByLabelText('Czego Ci życzymy'), 'Dużo zdrowia')
    expect(screen.getByText('8/500')).toBeInTheDocument()
    await user.click(button('Dodaj do kartki'))
    expect(screen.getByRole('alert')).toHaveTextContent('Za co Cię cenimy: Napisz co najmniej 10 znaków.')
    expect(screen.getByRole('alert')).not.toHaveTextContent('Czego Ci życzymy')
    await user.click(button('Autor'))
    expect(screen.getByRole('heading', { name: 'Kto podpisuje życzenia?' })).toHaveFocus()
    expect(screen.getByLabelText('Autor życzeń')).toHaveValue('person-nina')
    expect(screen.getByLabelText('Autor życzeń')).toBeRequired()
    expect(screen.getByLabelText('Kod demo')).toBeRequired()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('łączy oba ostrzeżenia, pozwala na odczyt przed urodzinami i usuwa błąd po zmianie kodu', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-07-18T23:04:00Z'))
    const user = userEvent.setup()
    renderApp('/people/person-maks')
    await startWish(user, 'person-maks')
    expect(screen.getByRole('heading', { name: 'Piszesz życzenia dla siebie' })).toHaveFocus()
    expect(screen.getByText(/Urodziny są 23 lipca/)).toHaveTextContent('od razu odczytać wspólnym kodem')
    await user.click(button('Kontynuuj'))
    await user.type(screen.getByLabelText('Za co Cię cenimy'), 'Za dobrą kawę')
    await user.type(screen.getByLabelText('Czego Ci życzymy'), 'Samych przygód')
    await user.click(button('Dodaj do kartki'))
    expect(screen.getByRole('heading', { name: 'Życzenia są już na kartce' })).toHaveFocus()
    await user.click(button('Odczytaj kartkę'))
    expect(screen.getByText(/Kod jest wspólny dla wszystkich osób/)).toBeInTheDocument()
    const code = screen.getByLabelText('Kod demo')
    expect(code).toBeRequired()
    await user.type(code, '0')
    await user.click(button('Otwórz kartkę'))
    expect(code).toHaveAttribute('aria-invalid', 'true')
    await user.clear(code)
    expect(code).toHaveAttribute('aria-invalid', 'false')
    expect(screen.queryByRole('alert')).toBeNull()
    await user.type(code, DEMO_MEMBER_CODE)
    await user.click(button('Otwórz kartkę'))
    expect(screen.getByText('Samych przygód')).toBeInTheDocument()
    expect(screen.getByText(/19 lipca 2026.*01:04/)).toBeInTheDocument()
  })

  it('liczy osoby o tej samej dacie i odmienia liczbę osób', async () => {
    const state = createDemoState()
    state.people[3].birthdayMd = state.people[2].birthdayMd
    state.people[3].isAdmin = true
    for (const person of state.people.slice(4)) person.isActive = false
    sessionStorage.setItem('sto-lat-demo-v3', JSON.stringify(state))
    renderApp('/')
    expect(await screen.findByText('2 osoby')).toBeInTheDocument()
    expect(within(screen.getByRole('list', { name: 'Urodziny zespołu' })).getAllByRole('link')).toHaveLength(2)
  })

  it.each([
    ['/brak', 'Nie znaleziono strony - Sto lat!'],
    ['/people/brak', 'Nie znaleźliśmy tej osoby - Sto lat!'],
    ['/admin/', 'Panel admina - Sto lat!'],
    ['/o-projekcie/', 'O projekcie - Sto lat!'],
    ['/people/person-nina', 'Profil i życzenia - Sto lat!'],
    ['/', 'Sto lat! - kalendarz urodzin'],
  ])('ustawia tytuł dla %s', (path, title) => {
    renderApp(path)
    expect(document.title).toBe(title)
  })
})
