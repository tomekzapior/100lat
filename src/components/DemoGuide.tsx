import {
  useEffect,
  useId,
  useRef,
  useState,
  type RefObject,
} from 'react'
import {
  CheckCircle2,
  Gift,
  KeyRound,
  RotateCcw,
  Settings2,
  X,
} from 'lucide-react'
import { useDemoData } from '../data/demoDataStore'
import { DEMO_ADMIN_CODE, DEMO_MEMBER_CODE } from '../lib/demoCredentials'
import { FlowDialog } from './FlowDialog'

interface DemoGuideProps {
  onClose: () => void
  returnFocusRef: RefObject<HTMLButtonElement | null>
}

export function DemoGuide({ onClose, returnFocusRef }: DemoGuideProps) {
  const titleId = useId()
  const descriptionId = useId()
  const [step, setStep] = useState<'guide' | 'confirm' | 'done'>('guide')
  const { resetDemo, persistFailed } = useDemoData()
  const statusRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    if (step === 'done') statusRef.current?.focus()
  }, [step])

  function confirmReset() {
    resetDemo()
    setStep('done')
  }

  return (
    <FlowDialog
      aria-describedby={descriptionId}
      aria-labelledby={titleId}
      className="demo-guide"
      onDismiss={onClose}
      returnFocusRef={returnFocusRef}
    >
      <div className="demo-guide__paper">
        <header className="demo-guide__header">
          <div className="demo-guide__heading-group">
            <h2 id={titleId}>Jak przetestować aplikację</h2>
          </div>
          <button
            aria-label="Zamknij instrukcję"
            className="button button--ghost demo-guide__close"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" size={22} strokeWidth={2} />
          </button>
        </header>

        <p className="demo-guide__intro" id={descriptionId}>
          Osoby i wpisy są fikcyjne. Możesz wypróbować każdą funkcję, a potem
          przywrócić dane początkowe.
        </p>

        <ol className="demo-guide__scenarios">
          <li className="demo-guide__scenario">
            <span aria-hidden="true" className="demo-guide__scenario-icon">
              <Gift size={20} strokeWidth={2} />
            </span>
            <div>
              <h3>Dodaj życzenia</h3>
              <p>
                Otwórz profil, wybierz autora i użyj kodu pracownika{' '}
                <code>{DEMO_MEMBER_CODE}</code>.
              </p>
            </div>
          </li>
          <li className="demo-guide__scenario">
            <span aria-hidden="true" className="demo-guide__scenario-icon">
              <KeyRound size={20} strokeWidth={2} />
            </span>
            <div>
              <h3>Odczytaj kartkę</h3>
              <p>
                Na profilu solenizanta wybierz odczyt życzeń i potwierdź kodem{' '}
                <code>{DEMO_MEMBER_CODE}</code>.
              </p>
            </div>
          </li>
          <li className="demo-guide__scenario">
            <span aria-hidden="true" className="demo-guide__scenario-icon">
              <Settings2 size={20} strokeWidth={2} />
            </span>
            <div>
              <h3>Otwórz panel admina</h3>
              <p>
                Przejdź do sekcji Admin. Kod administratora to{' '}
                <code>{DEMO_ADMIN_CODE}</code>.
              </p>
            </div>
          </li>
        </ol>

        <footer className="demo-guide__footer">
          {step === 'confirm' ? (
            <div
              className="demo-guide__reset-confirm"
              role="group"
              aria-label="Potwierdzenie resetu danych demo"
            >
              <p>Usunąć zmiany z tej sesji i przywrócić dane początkowe?</p>
              <div className="button-row">
                <button
                  className="button button--danger"
                  onClick={confirmReset}
                  type="button"
                >
                  Tak, przywróć
                </button>
                <button
                  className="button button--ghost"
                  autoFocus
                  onClick={() => setStep('guide')}
                  type="button"
                >
                  Anuluj
                </button>
              </div>
            </div>
          ) : (
            <button
              className="button button--secondary demo-guide__reset"
              autoFocus
              onClick={() => setStep('confirm')}
              type="button"
            >
              <RotateCcw aria-hidden="true" size={18} strokeWidth={2} />
              Przywróć dane demo
            </button>
          )}
          {step === 'done' ? (
            <p className="demo-guide__reset-status" role="status" tabIndex={-1} ref={statusRef}>
              <CheckCircle2 aria-hidden="true" size={18} strokeWidth={2} />
              {persistFailed
                ? 'Dane przywrócono tylko do odświeżenia strony.'
                : 'Przywrócono dane początkowe.'}
            </p>
          ) : null}
        </footer>
      </div>
    </FlowDialog>
  )
}
