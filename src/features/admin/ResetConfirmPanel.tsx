import { RotateCcw } from 'lucide-react'

interface ResetConfirmPanelProps {
  onConfirm: () => void
  onCancel: () => void
}

export function ResetConfirmPanel({ onConfirm, onCancel }: ResetConfirmPanelProps) {
  return (
    <section
      className="admin-inline-panel admin-inline-panel--warning"
      aria-labelledby="reset-demo-title"
    >
      <div>
        <h2 data-editor-heading id="reset-demo-title" tabIndex={-1}>
          Przywrócić dane początkowe?
        </h2>
        <p>
          Znikną dodane profile, zdjęcia i wszystkie zmiany z tej sesji.
          Wróci początkowy zestaw demo. Tego nie da się{'\u00a0'}cofnąć.
        </p>
      </div>
      <div className="admin-inline-panel__actions">
        <button
          type="button"
          className="button button--danger"
          onClick={onConfirm}
        >
          <RotateCcw aria-hidden="true" />
          Tak, przywróć zestaw
        </button>
        <button
          type="button"
          className="button button--ghost"
          onClick={onCancel}
        >
          Anuluj
        </button>
      </div>
    </section>
  )
}
