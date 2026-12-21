import { useEffect, useLayoutEffect, useRef, type ComponentPropsWithoutRef, type RefObject } from 'react'

interface FlowDialogProps extends ComponentPropsWithoutRef<'dialog'> {
  onDismiss: () => void
  returnFocusRef: RefObject<HTMLButtonElement | null>
}

export function FlowDialog({ onDismiss, returnFocusRef, ...props }: FlowDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const startedInside = useRef(false)

  useLayoutEffect(() => {
    const dialog = dialogRef.current!
    if (dialog.showModal) dialog.showModal()
    else dialog.open = true
    return () => dialog.close?.()
  }, [])

  // Po usunięciu okna przyciski w tle znów mogą dostać fokus.
  useEffect(() => {
    const trigger = returnFocusRef.current
    return () => trigger?.focus()
  }, [returnFocusRef])

  return (
    <dialog
      {...props}
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault()
        onDismiss()
      }}
      onPointerDown={(event) => {
        startedInside.current = event.target !== event.currentTarget
      }}
      onClick={(event) => {
        if (!startedInside.current && event.target === event.currentTarget) onDismiss()
        startedInside.current = false
      }}
    />
  )
}
