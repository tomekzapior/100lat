import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Check, ChevronLeft, LockKeyhole, Send } from 'lucide-react'
import { fourDigits } from '../../lib/text'
import { useDemoData } from '../../data/demoDataStore'
import { DEMO_MEMBER_CODE } from '../../lib/demoCredentials'
import { formatBirthday, getNextBirthday } from '../../lib/dates'
import { SIGNATURE_OPTIONS, signaturePreview } from '../../lib/signatures'
import { hasErrors, hasWish, validateWish, wishLength, type FieldErrors } from '../../lib/validation'
import type { Person, SignatureStyle } from '../../types/domain'

type Step = 'identity' | 'confirm' | 'content' | 'duplicate' | 'success'

const textFields = [
  {
    field: 'appreciationText',
    label: 'Za co Cię cenimy',
    placeholder: 'Na przykład: Za to, że zawsze znajdujesz czas, żeby pomóc.',
  },
  {
    field: 'wishText',
    label: 'Czego Ci życzymy',
    placeholder: 'Na przykład: Dużo zdrowia i długiego urlopu.',
  },
] as const

interface WishComposerProps {
  recipient: Person
  onClose: () => void
  onReadWishes: () => void
}

export function WishComposer({ recipient, onClose, onReadWishes }: WishComposerProps) {
  const { people, wishes, addWish, referenceDate, persistFailed } = useDemoData()
  const [step, setStep] = useState<Step>('identity')
  const [authorId, setAuthorId] = useState('')
  const [code, setCode] = useState('')
  const [texts, setTexts] = useState({ appreciationText: '', wishText: '' })
  const [signatureStyle, setSignatureStyle] = useState<SignatureStyle>('nickname')
  const [errors, setErrors] = useState<FieldErrors<'authorId' | 'code' | 'appreciationText' | 'wishText'>>({})
  const [submitError, setSubmitError] = useState('')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const errorSummaryRef = useRef<HTMLDivElement>(null)
  const id = useId()
  const hasFeedback = hasErrors(errors) || Boolean(submitError)

  useEffect(() => {
    if (hasFeedback) errorSummaryRef.current?.focus()
  }, [hasFeedback])

  const activePeople = useMemo(
    () => people.filter((person) => person.isActive).sort((a, b) => a.name.localeCompare(b.name, 'pl')),
    [people],
  )
  const author = people.find((person) => person.id === authorId)
  const birthday = getNextBirthday(recipient.birthdayMd, referenceDate)
  const self = authorId === recipient.id

  useEffect(() => {
    headingRef.current?.focus()
  }, [step])

  function backToIdentity() {
    setErrors({})
    setSubmitError('')
    setStep('identity')
  }

  function clearFieldError(field: keyof typeof errors) {
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
    setSubmitError('')
  }

  function verifyIdentity(event: React.FormEvent) {
    event.preventDefault()
    const nextErrors: typeof errors = {}
    if (!authorId) nextErrors.authorId = 'Wybierz autora życzeń.'
    if (code !== DEMO_MEMBER_CODE) nextErrors.code = `Kod demo ma wartość ${DEMO_MEMBER_CODE}.`
    setErrors(nextErrors)
    if (hasErrors(nextErrors)) {
      errorSummaryRef.current?.focus()
      return
    }

    if (hasWish(wishes, authorId, recipient.id, birthday.year)) {
      setStep('duplicate')
    } else {
      setStep(self || birthday.days > 0 ? 'confirm' : 'content')
    }
  }

  function submitWish(event: React.FormEvent) {
    event.preventDefault()
    const input = {
      recipientId: recipient.id,
      authorId,
      appreciationText: texts.appreciationText.trim(),
      wishText: texts.wishText.trim(),
      signatureStyle,
    }
    const nextErrors = validateWish(input)
    setErrors(nextErrors)
    setSubmitError('')
    if (hasErrors(nextErrors)) {
      errorSummaryRef.current?.focus()
      return
    }

    try {
      if (addWish(input)) setStep('success')
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Nie udało się zapisać życzeń. Spróbuj ponownie.')
      errorSummaryRef.current?.focus()
    }
  }

  if (step === 'success') {
    return (
      <section className="wish-panel wish-panel--success" aria-labelledby={`${id}-success-title`}>
        <div className="success-seal" aria-hidden="true">{persistFailed ? 'W karcie' : 'Zapisane'}</div>
        <div role="status">
          <p className="eyebrow">Kartka uzupełniona</p>
          <h2 ref={headingRef} tabIndex={-1} id={`${id}-success-title`}>
            {persistFailed ? 'Życzenia widać do odświeżenia strony' : 'Życzenia są już na kartce'}
          </h2>
          <p className="supporting-copy">
            Podpis: {signaturePreview(author, signatureStyle)}. W demo kartkę można
            odczytać od razu wspólnym kodem.
          </p>
        </div>
        <div className="button-row">
          <button className="button button--primary" type="button" onClick={onClose}>
            Wróć do profilu
          </button>
          <button className="button button--ghost" type="button" onClick={onReadWishes}>
            Odczytaj kartkę
          </button>
        </div>
      </section>
    )
  }

  if (step === 'duplicate') {
    return (
      <section className="wish-panel" aria-labelledby={`${id}-duplicate-title`}>
        <p className="eyebrow">Życzenia już zapisane</p>
        <h2 ref={headingRef} tabIndex={-1} id={`${id}-duplicate-title`}>Ta kartka ma już Twój wpis</h2>
        <p className="supporting-copy">
          Ta osoba podpisała już tegoroczną kartkę. Każdy zostawia na niej
          jeden wpis w roku.
        </p>
        <div className="button-row">
          <button className="button button--secondary" type="button" onClick={backToIdentity}>
            <ChevronLeft aria-hidden="true" size={18} />
            Wybierz inną osobę
          </button>
          <button className="button button--ghost" type="button" onClick={onClose}>
            Wróć do profilu
          </button>
        </div>
      </section>
    )
  }

  if (step === 'confirm') {
    return (
      <section className="wish-panel" aria-labelledby={`${id}-confirm-title`}>
        <p className="eyebrow">Jeszcze jedno sprawdzenie</p>
        <h2 ref={headingRef} tabIndex={-1} id={`${id}-confirm-title`}>
          {self ? 'Piszesz życzenia dla siebie' : `Urodziny są ${formatBirthday(recipient.birthdayMd)}`}
        </h2>
        <p className="supporting-copy">
          {self && birthday.days > 0 && `Urodziny są ${formatBirthday(recipient.birthdayMd)}. `}
          {birthday.days > 0
            ? 'Kartkę możesz podpisać już teraz. W demo każdy może ją od razu odczytać wspólnym kodem.'
            : 'W demo możesz iść dalej i zobaczyć, jak działa kartka.'}
        </p>
        <div className="button-row">
          <button className="button button--primary" type="button" onClick={() => setStep('content')}>
            Kontynuuj
          </button>
          <button className="button button--ghost" type="button" onClick={backToIdentity}>
            Zmień autora
          </button>
          <button className="button button--ghost" type="button" onClick={onClose}>
            Wróć do profilu
          </button>
        </div>
      </section>
    )
  }

  if (step === 'content') {
    const summary = textFields
      .filter(({ field }) => errors[field])
      .map(({ field, label }) => `${label}: ${errors[field]}`)
      .join(' ')

    return (
      <section className="wish-panel" aria-labelledby={`${id}-content-title`}>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Krok 2 z 2</p>
            <h2 ref={headingRef} tabIndex={-1} id={`${id}-content-title`}>Napisz kilka dobrych słów</h2>
          </div>
          <button className="button button--ghost button--compact" type="button" onClick={backToIdentity}>
            <ChevronLeft aria-hidden="true" size={18} />
            Autor
          </button>
        </div>

        {hasFeedback && (
          <div className="form-summary form-summary--error" ref={errorSummaryRef} tabIndex={-1} role="alert">
            <strong>Sprawdź formularz.</strong>
            <span>{submitError || summary}</span>
          </div>
        )}

        <form className="form-stack" onSubmit={submitWish} noValidate>
          {textFields.map(({ field, label, placeholder }) => {
            const fieldId = `${id}-${field}`
            const error = errors[field]
            return (
              <div className="field" key={field}>
                <label htmlFor={fieldId}>{label}</label>
                <textarea
                  id={fieldId}
                  value={texts[field]}
                  onChange={(event) => {
                    setTexts({ ...texts, [field]: event.target.value })
                    clearFieldError(field)
                  }}
                  aria-describedby={`${fieldId}-${error ? 'error' : 'help'}`}
                  aria-invalid={Boolean(error)}
                  required
                  rows={3}
                  placeholder={placeholder}
                />
                <div className="field-meta">
                  <span id={`${fieldId}-help`}>10-500 znaków</span>
                  <span>{wishLength(texts[field])}/500</span>
                </div>
                {error && <p className="field-error" id={`${fieldId}-error`}>{error}</p>}
              </div>
            )
          })}

          <fieldset className="choice-group">
            <legend>Podpiszę się jako</legend>
            {SIGNATURE_OPTIONS.map((option) => (
              <label className="radio-card" key={option.value}>
                <input
                  type="radio"
                  required
                  name="signature"
                  value={option.value}
                  checked={signatureStyle === option.value}
                  onChange={() => setSignatureStyle(option.value)}
                />
                <span>{option.label}</span>
                <small>{signaturePreview(author, option.value)}</small>
              </label>
            ))}
          </fieldset>

          <div className="button-row">
            <button className="button button--primary" type="submit">
              <Send aria-hidden="true" size={18} />
              Dodaj do kartki
            </button>
            <button className="button button--ghost" type="button" onClick={onClose}>
              Anuluj
            </button>
          </div>
        </form>
      </section>
    )
  }

  return (
    <section className="wish-panel" aria-labelledby={`${id}-identity-title`}>
      <p className="eyebrow">Krok 1 z 2</p>
      <h2 ref={headingRef} tabIndex={-1} id={`${id}-identity-title`}>Kto podpisuje życzenia?</h2>
      <p className="supporting-copy">Wybierz autora życzeń i wpisz kod demo.</p>

      {hasErrors(errors) && (
        <div className="form-summary form-summary--error" ref={errorSummaryRef} tabIndex={-1} role="alert">
          <strong>Nie udało się potwierdzić autora.</strong>
          <span>Wybierz osobę i sprawdź kod demo.</span>
        </div>
      )}

      <form className="form-stack" onSubmit={verifyIdentity} noValidate>
        <div className="field">
          <label htmlFor={`${id}-author`}>Autor życzeń</label>
          <select
            id={`${id}-author`}
            required
            value={authorId}
            onChange={(event) => {
              setAuthorId(event.target.value)
              clearFieldError('authorId')
            }}
            aria-invalid={Boolean(errors.authorId)}
            aria-describedby={errors.authorId ? `${id}-author-error` : undefined}
          >
            <option value="">Wybierz osobę</option>
            {activePeople.map((person) => <option value={person.id} key={person.id}>{person.name} ({person.nickname})</option>)}
          </select>
          {errors.authorId && <p className="field-error" id={`${id}-author-error`}>{errors.authorId}</p>}
        </div>

        <div className="field">
          <label htmlFor={`${id}-code`}>Kod demo</label>
          <div className="input-with-icon">
            <LockKeyhole aria-hidden="true" size={18} />
            <input
              id={`${id}-code`}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              value={code}
              onChange={(event) => {
                setCode(fourDigits(event.target.value))
                clearFieldError('code')
              }}
              aria-invalid={Boolean(errors.code)}
              aria-describedby={errors.code ? `${id}-code-error` : `${id}-code-help`}
              placeholder={DEMO_MEMBER_CODE}
            />
          </div>
          <p className="field-help" id={`${id}-code-help`}>Kod dla wszystkich osób w tym publicznym demo: <strong>{DEMO_MEMBER_CODE}</strong></p>
          {errors.code && <p className="field-error" id={`${id}-code-error`}>{errors.code}</p>}
        </div>

        <div className="button-row">
          <button className="button button--primary" type="submit">
            <Check aria-hidden="true" size={18} />
            Potwierdź autora
          </button>
          <button className="button button--ghost" type="button" onClick={onClose}>
            Anuluj
          </button>
        </div>
      </form>
    </section>
  )
}
