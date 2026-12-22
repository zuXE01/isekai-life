import { useLayoutEffect, useRef, type ReactNode } from 'react'

/** Browser modality keeps background actions inert, including keyboard shortcuts. */
export default function Modal({children, close, label, cardKind, sheet = false}: {
  children: ReactNode
  close?: () => void
  label: string
  cardKind?: string
  sheet?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = ref.current!
    const opener = document.activeElement
    if (node.showModal) node.showModal()
    else node.setAttribute('open', '')
    return () => {
      node.close?.()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({preventScroll:true})
    }
  }, [])
  return <dialog ref={ref} data-card-kind={cardKind}
    onKeyDown={event => {
      if (event.key !== 'Tab') return
      const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
        'button:enabled:not([tabindex="-1"]), summary, a[href], input:enabled, select:enabled, textarea:enabled, [tabindex="0"]:not(:disabled)'
      )).filter(el => el.getClientRects().length)
      const first = controls[0]
      const last = controls.at(-1)
      if (!first || !last) { event.preventDefault(); return }
      if (event.shiftKey && (event.target === first || event.target === event.currentTarget)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && event.target === last) {
        event.preventDefault()
        first.focus()
      }
    }} aria-labelledby={label} aria-modal="true"
    className={'overlay game-modal' + (sheet ? ' sheet-overlay' : '')}
    onCancel={event => { event.preventDefault(); close?.() }}
    onClick={event => { if (event.target === event.currentTarget) close?.() }}>
    {children}
  </dialog>
}
