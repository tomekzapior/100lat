import {
  CalendarDays,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type Ref,
} from 'react'
import { PersonAvatar } from '../../components/PersonAvatar'
import { fourDigits } from '../../lib/text'
import { formatBirthday, isValidMonthDay } from '../../lib/dates'
import {
  hasErrors,
  MAX_STORED_AVATAR_CHARS,
  validatePerson,
  type FieldErrors,
} from '../../lib/validation'
import type { AvatarTone, Person, PersonInput } from '../../types/domain'

const MAX_IMAGE_BYTES = 2 * 1024 * 1024
const AVATAR_TARGET_EDGE = 512

async function compressAvatar(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const candidate = new Image()
      candidate.onload = () => resolve(candidate)
      candidate.onerror = () => reject(new Error('image-load'))
      candidate.src = objectUrl
    })

    const longestEdge = Math.max(image.naturalWidth, image.naturalHeight)
    if (!longestEdge) throw new Error('image-empty')
    const scale = Math.min(1, AVATAR_TARGET_EDGE / longestEdge)
    const width = Math.max(1, Math.round(image.naturalWidth * scale))
    const height = Math.max(1, Math.round(image.naturalHeight * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('canvas')
    context.fillStyle = '#fff9ed'
    context.fillRect(0, 0, width, height)
    context.drawImage(image, 0, 0, width, height)

    let quality = 0.85
    let dataUrl = canvas.toDataURL('image/jpeg', quality)
    while (dataUrl.length > MAX_STORED_AVATAR_CHARS && quality > 0.4) {
      quality -= 0.15
      dataUrl = canvas.toDataURL('image/jpeg', quality)
    }
    if (dataUrl.length > MAX_STORED_AVATAR_CHARS) throw new Error('image-too-big')
    return dataUrl
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

const toneOptions: Array<{ value: AvatarTone; label: string }> = [
  { value: 'berry', label: 'Malinowy' },
  { value: 'sun', label: 'Słoneczny' },
  { value: 'mint', label: 'Miętowy' },
  { value: 'sky', label: 'Błękitny' },
  { value: 'plum', label: 'Śliwkowy' },
]

type PersonField = 'name' | 'nickname' | 'birthdayMd' | 'about'

const fieldLabels: Record<PersonField, string> = {
  name: 'Imię i nazwisko',
  nickname: 'Nazwa wyświetlana',
  birthdayMd: 'Data urodzin',
  about: 'Krótki opis',
}

const emptyPerson: PersonInput = {
  name: '',
  nickname: '',
  birthdayMd: '',
  about: '',
  avatarTone: 'berry',
  isAdmin: false,
}

function inputFromPerson(person: Person | null): PersonInput {
  if (!person) return emptyPerson
  return {
    name: person.name,
    nickname: person.nickname,
    birthdayMd: person.birthdayMd,
    about: person.about,
    avatarUrl: person.avatarUrl,
    avatarTone: person.avatarTone,
    isAdmin: person.isAdmin,
  }
}

function formatMonthDay(value: string, previous: string) {
  const digits = fourDigits(value)
  if (digits.length < 2 || (value.length === 2 && previous.endsWith('-'))) return digits
  return digits.slice(0, 2) + '-' + digits.slice(2)
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Nie udało się zapisać profilu. Spróbuj ponownie.'
}

export interface PersonEditorHandle {
  hasChanges: boolean
  focus: () => void
}

interface PersonEditorProps {
  ref?: Ref<PersonEditorHandle>
  person: Person | null
  onSave: (input: PersonInput) => void
  onCancel: () => void
}

export function PersonEditor({ ref, person, onSave, onCancel }: PersonEditorProps) {
  const initialForm = person ?? emptyPerson
  const [form, setForm] = useState(() => inputFromPerson(person))
  const [errors, setErrors] = useState<FieldErrors<PersonField>>({})
  const [processingImage, setProcessingImage] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [imageMeta, setImageMeta] = useState<{
    name: string
    size: number
  } | null>(null)
  const errorSummaryRef = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const lastFieldRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const focusFrame = useRef(0)
  const uploadTokenRef = useRef(0)
  const formId = useId()

  const hasChanges = processingImage || (Object.keys(form) as (keyof PersonInput)[]).some(
    (field) => form[field] !== initialForm[field],
  )
  const errorFields = Object.keys(errors) as PersonField[]
  const activeTone =
    toneOptions.find((tone) => tone.value === form.avatarTone)?.label ??
    'Kolor profilu'
  const validBirthday = isValidMonthDay(form.birthdayMd)
  const previewBirthday = validBirthday
    ? formatBirthday(form.birthdayMd)
    : 'Data do uzupełnienia'

  useImperativeHandle(ref, () => ({
    hasChanges,
    focus: () => (lastFieldRef.current ?? nameRef.current)?.focus(),
  }), [hasChanges])

  useEffect(
    () => () => {
      uploadTokenRef.current += 1
      window.cancelAnimationFrame(focusFrame.current)
    },
    [],
  )

  function updateField<Key extends keyof PersonInput>(
    key: Key,
    value: PersonInput[Key],
  ) {
    setForm((current) => ({ ...current, [key]: value }))
    setSaveError('')
    if (key in errors) {
      setErrors((current) => {
        const next = { ...current }
        delete next[key as PersonField]
        return next
      })
    }
  }

  function validateField(field: PersonField) {
    const nextError = validatePerson(form)[field]
    setErrors((current) => {
      const next = { ...current }
      if (nextError) next[field] = nextError
      else delete next[field]
      return next
    })
  }

  function focusErrorSummary() {
    window.cancelAnimationFrame(focusFrame.current)
    focusFrame.current = window.requestAnimationFrame(() => errorSummaryRef.current?.focus())
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    const token = ++uploadTokenRef.current
    setProcessingImage(false)
    setUploadError('')
    setSaveError('')

    if (!file.type.startsWith('image/')) {
      setImageMeta(null)
      setUploadError('Wybierz plik graficzny, na przykład JPG albo PNG.')
      event.target.value = ''
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setImageMeta(null)
      setUploadError('Zdjęcie może mieć maksymalnie 2 MB.')
      event.target.value = ''
      return
    }

    setProcessingImage(true)
    compressAvatar(file)
      .then((dataUrl) => {
        if (token !== uploadTokenRef.current) return
        setForm((current) => ({ ...current, avatarUrl: dataUrl }))
        setImageMeta({
          name: file.name,
          size: Math.round(dataUrl.length * 0.75),
        })
      })
      .catch(() => {
        if (token !== uploadTokenRef.current) return
        setImageMeta(null)
        setUploadError('Nie udało się przetworzyć zdjęcia. Wybierz inny plik.')
      })
      .finally(() => {
        if (token === uploadTokenRef.current) setProcessingImage(false)
      })
  }

  function removeImage() {
    uploadTokenRef.current += 1
    setProcessingImage(false)
    if (!uploadError && !processingImage) {
      setForm((current) => ({ ...current, avatarUrl: undefined }))
    }
    setUploadError('')
    setImageMeta(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (processingImage) return
    const nextErrors = validatePerson(form)
    setErrors(nextErrors)
    setSaveError('')

    if (hasErrors(nextErrors) || uploadError) {
      focusErrorSummary()
      return
    }

    try {
      onSave({
        ...form,
        name: form.name.trim(),
        nickname: form.nickname.trim(),
        birthdayMd: form.birthdayMd.trim(),
        about: form.about.trim(),
      })
    } catch (error) {
      setSaveError(errorMessage(error))
      focusErrorSummary()
    }
  }

  return (
    <section className="person-editor" aria-labelledby={`${formId}-title`}>
      <div className="person-editor__heading">
        <div>
          <h2 data-editor-heading id={`${formId}-title`} tabIndex={-1}>
            {person ? `Edytuj: ${person.nickname}` : 'Dodaj osobę'}
          </h2>
          <p className="person-editor__intro">
            Rok urodzenia i dane kontaktowe nie są zbierane. Zmiany zostają
            tylko w tej sesji demo.
          </p>
        </div>
        <button
          type="button"
          className="button button--ghost person-editor__close"
          onClick={onCancel}
          aria-label="Zamknij edycję profilu"
        >
          <X aria-hidden="true" />
        </button>
      </div>

      <form
        className="person-editor__form"
        onSubmit={handleSubmit}
        onFocus={({ target }) => {
          if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
            lastFieldRef.current = target
          }
        }}
        noValidate
      >
        <aside className="person-editor__preview" aria-label="Podgląd profilu na żywo">
          <div className="person-editor__preview-kicker">
            <Sparkles aria-hidden="true" />
            Podgląd na żywo
          </div>
          <div className="person-editor__preview-avatar">
            <PersonAvatar person={form} size="lg" />
          </div>
          <div className="person-editor__preview-copy">
            <strong>{form.nickname.trim() || 'Nowa osoba'}</strong>
            <span>{form.name.trim() || 'Imię i nazwisko'}</span>
          </div>
          <div className="person-editor__preview-date">
            <CalendarDays aria-hidden="true" />
            <span>
              Urodziny
              <time dateTime={validBirthday ? `--${form.birthdayMd}` : undefined}>
                {previewBirthday}
              </time>
            </span>
          </div>
          <p className="person-editor__preview-story">
            {form.about.trim() ||
              'Tu pojawi się krótki opis, który zespół zobaczy na profilu.'}
          </p>
          {form.isAdmin ? (
            <div className="person-editor__preview-badges">
              <span>
                <ShieldCheck aria-hidden="true" />
                Admin demo
              </span>
            </div>
          ) : null}
        </aside>

        <div className="person-editor__fields">
          {(errorFields.length > 0 || uploadError || saveError) && (
            <div
              ref={errorSummaryRef}
              className="form-error-summary"
              role="alert"
              tabIndex={-1}
            >
              <h3>Sprawdź formularz</h3>
              <ul>
                {errorFields.map((field) => (
                  <li key={field}>
                    <a href={`#${formId}-${field}`}>
                      {fieldLabels[field]}: {errors[field]}
                    </a>
                  </li>
                ))}
                {uploadError && (
                  <li>
                    <a href={`#${formId}-avatar`}>Zdjęcie: {uploadError}</a>
                  </li>
                )}
                {saveError && <li>{saveError}</li>}
              </ul>
            </div>
          )}

          <div className="person-editor__identity-row">
            <div className="field">
              <label htmlFor={`${formId}-name`}>Imię i nazwisko</label>
              <input
                ref={nameRef}
                id={`${formId}-name`}
                name="name"
                value={form.name}
                onChange={(event) => updateField('name', event.target.value)}
                onBlur={() => validateField('name')}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? `${formId}-name-error` : undefined}
                autoComplete="off"
                maxLength={80}
                required
              />
              {errors.name && (
                <span className="field__error" id={`${formId}-name-error`}>
                  {errors.name}
                </span>
              )}
            </div>

            <div className="field">
              <label htmlFor={`${formId}-nickname`}>Nazwa wyświetlana</label>
              <input
                id={`${formId}-nickname`}
                name="nickname"
                value={form.nickname}
                onChange={(event) => updateField('nickname', event.target.value)}
                onBlur={() => validateField('nickname')}
                aria-invalid={Boolean(errors.nickname)}
                aria-describedby={
                  errors.nickname ? `${formId}-nickname-error` : undefined
                }
                autoComplete="off"
                maxLength={30}
                required
              />
              {errors.nickname && (
                <span className="field__error" id={`${formId}-nickname-error`}>
                  {errors.nickname}
                </span>
              )}
            </div>

            <div className="field">
              <label htmlFor={`${formId}-birthdayMd`}>Data urodzin</label>
              <input
                id={`${formId}-birthdayMd`}
                name="birthdayMd"
                value={form.birthdayMd}
                onChange={(event) =>
                  updateField('birthdayMd', formatMonthDay(event.target.value, form.birthdayMd))
                }
                onBlur={() => validateField('birthdayMd')}
                aria-invalid={Boolean(errors.birthdayMd)}
                aria-describedby={
                  errors.birthdayMd
                    ? `${formId}-birthdayMd-hint ${formId}-birthdayMd-error`
                    : `${formId}-birthdayMd-hint`
                }
                inputMode="numeric"
                placeholder="07-18"
                pattern="[0-9]{2}-[0-9]{2}"
                maxLength={5}
                required
              />
              <span className="field__hint" id={`${formId}-birthdayMd-hint`}>
                Np. 07-18, bez roku.
              </span>
              {errors.birthdayMd && (
                <span
                  className="field__error"
                  id={`${formId}-birthdayMd-error`}
                >
                  {errors.birthdayMd}
                </span>
              )}
            </div>
          </div>

          <div className="field">
            <div className="field__label-row">
              <label htmlFor={`${formId}-about`}>Krótki opis</label>
              <span aria-hidden="true">{form.about.length}/240</span>
            </div>
            <textarea
              id={`${formId}-about`}
              name="about"
              rows={2}
              value={form.about}
              onChange={(event) => updateField('about', event.target.value)}
              onBlur={() => validateField('about')}
              aria-invalid={Boolean(errors.about)}
              aria-describedby={errors.about ? `${formId}-about-error` : undefined}
              maxLength={240}
            />
            {errors.about && (
              <span className="field__error" id={`${formId}-about-error`}>
                {errors.about}
              </span>
            )}
          </div>

          <div className="person-editor__look-row">
            <fieldset className="person-editor__tones">
              <legend>
                Kolor avatara
                <span aria-hidden="true">{activeTone}</span>
              </legend>
              <div className="tone-options">
                {toneOptions.map((tone) => (
                  <label className="tone-choice" key={tone.value} title={tone.label}>
                    <input
                      className="visually-hidden"
                      type="radio"
                      name="avatarTone"
                      value={tone.value}
                      checked={form.avatarTone === tone.value}
                      onChange={() => updateField('avatarTone', tone.value)}
                    />
                    <span
                      className={`tone-choice__swatch tone-choice__swatch--${tone.value}`}
                      aria-hidden="true"
                    />
                    <span className="visually-hidden">{tone.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="person-editor__upload">
              <span className="person-editor__upload-label">Zdjęcie</span>
              <div className="person-editor__upload-actions">
                <label
                  className="button button--secondary"
                  htmlFor={`${formId}-avatar`}
                >
                  <Upload aria-hidden="true" />
                  {form.avatarUrl ? 'Zmień zdjęcie' : 'Wybierz zdjęcie'}
                </label>
                <input
                  ref={fileInputRef}
                  className="visually-hidden"
                  id={`${formId}-avatar`}
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  aria-invalid={Boolean(uploadError)}
                  aria-describedby={
                    uploadError ? `${formId}-avatar-error` : `${formId}-avatar-hint`
                  }
                />
                {(form.avatarUrl || uploadError || processingImage) && (
                  <button
                    type="button"
                    className="button button--ghost"
                    onClick={removeImage}
                  >
                    <Trash2 aria-hidden="true" />
                    {uploadError || processingImage ? 'Anuluj wybór' : 'Usuń'}
                  </button>
                )}
              </div>
              {processingImage ? (
                <span className="field__hint" id={`${formId}-avatar-hint`} role="status">
                  Przetwarzanie zdjęcia…
                </span>
              ) : imageMeta ? (
                <span className="field__hint" id={`${formId}-avatar-hint`} role="status">
                  {imageMeta.name}, {Math.ceil(imageMeta.size / 1024)} KB po zmniejszeniu
                </span>
              ) : (
                <span className="field__hint" id={`${formId}-avatar-hint`}>
                  Opcjonalnie, do 2 MB.
                </span>
              )}
              {uploadError && (
                <span className="field__error" id={`${formId}-avatar-error`}>
                  {uploadError}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="person-editor__actions">
          <label className="person-editor__admin-toggle">
            <input
              type="checkbox"
              checked={form.isAdmin}
              onChange={(event) => updateField('isAdmin', event.target.checked)}
            />
            <span>
              <strong>Administrator demo</strong>
              <small>Może zarządzać fikcyjnym zespołem.</small>
            </span>
          </label>
          <button type="submit" className="button button--primary" disabled={processingImage}>
            {person ? 'Zapisz zmiany' : 'Dodaj osobę'}
          </button>
          <button type="button" className="button button--ghost" onClick={onCancel}>
            Anuluj
          </button>
        </div>
      </form>
    </section>
  )
}
