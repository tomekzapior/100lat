import { AlertTriangle, Info } from 'lucide-react'

interface ToastProps {
  message: string
  tone: 'error' | 'info'
}

export function Toast({ message, tone }: ToastProps) {
  const Icon = tone === 'error' ? AlertTriangle : Info

  return (
    <div
      aria-atomic="true"
      className={'toast toast--' + tone}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <Icon aria-hidden="true" className="toast__icon" size={20} strokeWidth={2} />
      <p className="toast__message">{message}</p>
    </div>
  )
}
