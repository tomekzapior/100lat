import {
  CheckCircle2,
  Eye,
  EyeOff,
  Mail,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  TriangleAlert,
  Undo2,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { PersonAvatar } from '../components/PersonAvatar'
import { useDemoData } from '../data/demoDataStore'
import { AdminGate } from '../features/admin/AdminGate'
import { PersonEditor, type PersonEditorHandle } from '../features/admin/PersonEditor'
import { ReminderPreview } from '../features/admin/ReminderPreview'
import { ResetConfirmPanel } from '../features/admin/ResetConfirmPanel'
import { formatCount } from '../lib/count'
import { createId } from '../lib/ids'
import { usePageTitle } from '../lib/usePageTitle'
import { formatBirthday } from '../lib/dates'
import type { Person, PersonInput } from '../types/domain'

type InlinePanel = 'reminder' | 'reset'
type Panel = { kind: 'new' | 'edit'; id: string } | { kind: InlinePanel } | null

type Notice =
  | { kind: 'success'; message: string; undo?: Person; restoredId?: string }
  | { kind: 'error'; message: string }
  | { kind: 'warning'; message: string; onDiscard: () => void }

interface AdminPersonRowProps {
  person: Person
  isSelected: boolean
  onEdit: (person: Person, trigger: HTMLButtonElement) => void
  onToggle: (person: Person) => void
}

function AdminPersonRow({
  person,
  isSelected,
  onEdit,
  onToggle,
}: AdminPersonRowProps) {
  const isHidden = !person.isActive
  const action = isHidden ? 'Przywróć' : 'Ukryj'
  const Icon = isHidden ? Eye : EyeOff
  return (
    <li
      className={[
        'admin-person-row',
        isHidden ? 'admin-person-row--hidden' : '',
        isSelected ? 'admin-person-row--selected' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-current={isSelected ? 'true' : undefined}
    >
      <button
        type="button"
        className="admin-person-row__open"
        onClick={(event) => onEdit(person, event.currentTarget)}
        aria-label={`Edytuj profil: ${person.name}`}
        aria-pressed={isSelected}
      >
        <PersonAvatar person={person} size="sm" />
        <span className="admin-person-row__identity">
          <strong>{person.nickname}</strong>
          <span>{person.name}</span>
        </span>
        <span className="admin-person-row__meta">
          <time dateTime={`--${person.birthdayMd}`}>
            {formatBirthday(person.birthdayMd)}
          </time>
          {person.isAdmin && (
            <span className="admin-badge">
              <ShieldCheck aria-hidden="true" />
              Admin
            </span>
          )}
          {isHidden && <span className="admin-badge admin-badge--muted">Ukryty</span>}
        </span>
      </button>

      <button
        type="button"
        id={`toggle-${person.id}`}
        className="button button--ghost admin-person-row__toggle"
        onClick={() => onToggle(person)}
        aria-label={`${action} profil: ${person.name}`}
        title={`${action} profil`}
      >
        <Icon aria-hidden="true" />
        <span>{action}</span>
      </button>
    </li>
  )
}

function focusToggle(id: string) {
  document.getElementById(`toggle-${id}`)?.focus()
}

function readError(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Nie udało się wykonać tej operacji.'
}

export function AdminPage() {
  usePageTitle('Panel admina - Sto lat!')
  const {
    people,
    isLoading,
    referenceDate,
    persistFailed,
    isAdminUnlocked: isUnlocked,
    unlockAdmin,
    addPerson,
    updatePerson,
    setPersonActive,
    resetDemo,
  } = useDemoData()
  const [panel, setPanel] = useState<Panel>(null)
  const editor = panel && 'id' in panel ? panel : null
  const [notice, setNotice] = useState<Notice | null>(null)
  const [narrowScreen] = useState(() => window.matchMedia?.('(max-width: 69.99rem)'))
  const [panelFirst, setPanelFirst] = useState(narrowScreen?.matches ?? false)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const undoRef = useRef<HTMLButtonElement>(null)
  const idleAddRef = useRef<HTMLButtonElement>(null)
  const editorSlotRef = useRef<HTMLElement>(null)
  const editorRef = useRef<PersonEditorHandle>(null)
  const editorTriggerRef = useRef<HTMLButtonElement | null>(null)

  const activePeople = useMemo(
    () => people.filter((person) => person.isActive),
    [people],
  )
  const hiddenPeople = useMemo(
    () => people.filter((person) => !person.isActive),
    [people],
  )
  const editedPerson =
    editor?.kind === 'edit'
      ? people.find((person) => person.id === editor.id) ?? null
      : null

  useEffect(() => {
    if (!narrowScreen) return
    const updateOrder = () => setPanelFirst(narrowScreen.matches)
    narrowScreen.addEventListener('change', updateOrder)
    return () => narrowScreen.removeEventListener('change', updateOrder)
  }, [narrowScreen])

  useEffect(() => {
    if (isUnlocked && !isLoading) titleRef.current?.focus()
  }, [isUnlocked, isLoading])

  useEffect(() => {
    if (!panel) {
      const trigger = editorTriggerRef.current
      if (trigger) {
        const target = trigger.isConnected ? trigger : idleAddRef.current
        target?.focus()
        editorTriggerRef.current = null
      }
      return
    }
    if (narrowScreen?.matches) {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      editorSlotRef.current?.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'start',
      })
    }
    editorSlotRef.current
      ?.querySelector<HTMLElement>('[data-editor-heading]')
      ?.focus({ preventScroll: true })
  }, [panel, narrowScreen])

  const undoPerson = notice?.kind === 'success' ? notice.undo : undefined

  useEffect(() => {
    if (notice?.kind !== 'success') return
    if (notice.undo) undoRef.current?.focus()
    if (notice.restoredId) focusToggle(notice.restoredId)
    const timeout = window.setTimeout(() => {
      if (notice.undo && undoRef.current?.parentElement?.contains(document.activeElement)) {
        focusToggle(notice.undo.id)
      }
      setNotice(null)
    }, 6000)
    return () => window.clearTimeout(timeout)
  }, [notice])

  function requestPanelChange(open: () => void) {
    if (!editorRef.current?.hasChanges) {
      if (notice?.kind === 'warning') setNotice(null)
      open()
      return
    }
    setNotice({
      kind: 'warning',
      message: 'Masz niezapisane zmiany w tym profilu.',
      onDiscard: () => {
        setNotice(null)
        open()
      },
    })
  }

  function returnToEditor() {
    if (notice?.kind === 'warning') setNotice(null)
    editorRef.current?.focus()
  }

  function openEditor(person: Person | null, trigger: HTMLButtonElement) {
    if (person && editor?.id === person.id) {
      returnToEditor()
      return
    }
    requestPanelChange(() => {
      editorTriggerRef.current = trigger
      setNotice(null)
      setPanel(person ? { kind: 'edit', id: person.id } : { kind: 'new', id: createId('new') })
    })
  }

  function closeEditor() {
    if (notice?.kind === 'warning') setNotice(null)
    setPanel(null)
  }

  function togglePanel(kind: InlinePanel, trigger: HTMLButtonElement) {
    requestPanelChange(() => {
      editorTriggerRef.current = trigger
      setPanel(panel?.kind === kind ? null : { kind })
    })
  }

  function savePerson(input: PersonInput) {
    if (!editor) return
    const saved =
      editor.kind === 'new'
        ? addPerson(input)
        : updatePerson(editor.id, input)
    if (!saved) return
    closeEditor()
    setNotice({
      kind: 'success',
      message:
        editor.kind === 'new'
          ? `Profil ${saved.nickname} został dodany.`
          : `Zmiany w profilu ${saved.nickname} są zapisane.`,
    })
  }

  function togglePerson(person: Person) {
    if (!person.isActive) restoreHiddenPerson(person)
    else if (editedPerson?.id === person.id) requestPanelChange(() => hidePerson(person))
    else hidePerson(person)
  }

  function hidePerson(person: Person) {
    try {
      setPersonActive(person.id, false)
      if (editedPerson?.id === person.id) setPanel(null)
      setNotice({
        kind: 'success',
        message: `Profil ${person.nickname} jest teraz ukryty.`,
        undo: person,
      })
    } catch (error) {
      setNotice({ kind: 'error', message: readError(error) })
    }
  }

  function restoreHiddenPerson(person: Person, undo = false) {
    setPersonActive(person.id, true)
    setNotice({
      kind: 'success',
      restoredId: person.id,
      message: undo
        ? `Profil ${person.nickname} został przywrócony.`
        : `Profil ${person.nickname} znów jest widoczny.`,
    })
  }

  if (!isUnlocked) {
    return <AdminGate onUnlock={unlockAdmin} />
  }

  if (isLoading) {
    return (
      <section className="admin-page admin-page--loading" aria-live="polite">
        <p className="eyebrow">Administrator demo</p>
        <h1>Wczytywanie profili…</h1>
      </section>
    )
  }

  function renderGroup(group: Person[], hidden: boolean) {
    const titleId = hidden ? 'hidden-people-title' : 'active-people-title'
    return (
      <section aria-labelledby={titleId}>
        <div className="admin-page__list-heading">
          <h3 id={titleId}>{hidden ? 'Ukryte' : 'Aktywne'}</h3>
          <span>
            <span aria-hidden="true">{group.length}</span>
            <span className="sr-only">{formatCount(group.length, 'osoba', 'osoby', 'osób')}</span>
          </span>
        </div>
        <ul className="admin-page__people-list">
          {group.map((person) => (
            <AdminPersonRow
              key={person.id}
              person={person}
              isSelected={editedPerson?.id === person.id}
              onEdit={openEditor}
              onToggle={togglePerson}
            />
          ))}
        </ul>
      </section>
    )
  }

  const directory = (
    <section key="directory" className="admin-page__directory" aria-label="Profile zespołu">
      <div className="admin-page__people-groups">
        {renderGroup(activePeople, false)}
        {hiddenPeople.length > 0 && renderGroup(hiddenPeople, true)}
      </div>
    </section>
  )
  const editorSlot = (
    <aside
      key="panel"
      className="admin-page__editor-slot"
      aria-label="Panel roboczy"
      ref={editorSlotRef}
    >
      {editor ? (
        <PersonEditor
          key={editor.id}
          ref={editorRef}
          person={editedPerson}
          onSave={savePerson}
          onCancel={closeEditor}
        />
      ) : panel?.kind === 'reminder' ? (
        <ReminderPreview
          people={activePeople}
          referenceDate={referenceDate}
          onClose={() => setPanel(null)}
        />
      ) : panel?.kind === 'reset' ? (
        <ResetConfirmPanel
          onConfirm={resetDemo}
          onCancel={() => setPanel(null)}
        />
      ) : (
        <div className="admin-page__idle-panel">
          <div className="admin-page__idle-mark" aria-hidden="true">
            <Pencil />
          </div>
          <h2>Wybierz profil do edycji</h2>
          <p>Kliknij osobę na liście albo dodaj nową.</p>
          <button
            type="button"
            className="button button--secondary"
            ref={idleAddRef}
            onClick={(event) => openEditor(null, event.currentTarget)}
          >
            <Plus aria-hidden="true" />
            Dodaj nową osobę
          </button>
        </div>
      )}
    </aside>
  )

  return (
    <section className="admin-page" aria-labelledby="admin-page-title">
      <div className="admin-page__masthead">
        <header className="admin-page__header">
          <div>
            <h1 id="admin-page-title" ref={titleRef} tabIndex={-1}>Zespół od kuchni</h1>
            <p>
              Profile są fikcyjne. Ukrycie osoby można cofnąć, a reset przywraca dane
              początkowe.
            </p>
          </div>
        </header>

        <div className="admin-page__actions" aria-label="Działania administratora">
          <button
            type="button"
            className="button button--primary"
            onClick={(event) => openEditor(null, event.currentTarget)}
          >
            <Plus aria-hidden="true" />
            Dodaj profil
          </button>
          <button
            type="button"
            className="button button--secondary"
            onClick={(event) => togglePanel('reminder', event.currentTarget)}
            aria-pressed={panel?.kind === 'reminder'}
          >
            <Mail aria-hidden="true" />
            Podgląd e-maila
          </button>
          <button
            type="button"
            className="button button--ghost"
            onClick={(event) => togglePanel('reset', event.currentTarget)}
            aria-pressed={panel?.kind === 'reset'}
          >
            <RotateCcw aria-hidden="true" />
            Reset demo
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`admin-notice admin-notice--${notice.kind}`}
          role={notice.kind === 'success' ? 'status' : 'alert'}
        >
          {notice.kind === 'success' ? (
            <CheckCircle2 aria-hidden="true" />
          ) : notice.kind === 'warning' ? (
            <TriangleAlert aria-hidden="true" />
          ) : (
            <ShieldCheck aria-hidden="true" />
          )}
          <span>
            {persistFailed && notice.kind === 'success'
              ? 'Zmiana jest widoczna do odświeżenia strony.'
              : notice.message}
          </span>
          {undoPerson && (
            <button
              type="button"
              className="button button--ghost"
              ref={undoRef}
              onClick={() => restoreHiddenPerson(undoPerson, true)}
            >
              <Undo2 aria-hidden="true" />
              Cofnij
            </button>
          )}
          {notice.kind === 'warning' ? (
            <div className="admin-notice__actions">
              <button
                type="button"
                className="button button--ghost button--compact"
                onClick={notice.onDiscard}
              >
                Porzuć zmiany
              </button>
              <button
                type="button"
                className="button button--secondary button--compact"
                onClick={returnToEditor}
                autoFocus
              >
                Wróć do edycji
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="button button--ghost admin-notice__close"
              onClick={() => {
                if (undoPerson) focusToggle(undoPerson.id)
                setNotice(null)
              }}
              aria-label="Zamknij komunikat"
            >
              <X aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      <div
        className={`admin-page__workspace${panel ? ' admin-page__workspace--editing' : ''}`}
      >
        {panelFirst ? [editorSlot, directory] : [directory, editorSlot]}
      </div>
    </section>
  )
}
