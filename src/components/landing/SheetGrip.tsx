import { useEffect, useRef, type RefObject } from 'react'

/** Past this distance (px), or flicked faster than FLICK (px/ms), letting go dismisses the sheet. */
const DISMISS_PX = 90
const FLICK = 0.5
/** Below this distance a press counts as a tap on the handle, which closes the sheet too. */
const TAP_PX = 6

/**
 * The handle on top of a bottom sheet (phones only, hidden on desktop by CSS). The sheet follows a finger
 * dragging the handle or the sheet's header down, the veil fades with it, and letting go either sends it
 * away (far or fast enough) or snaps it back. Tapping the handle closes the sheet.
 */
export function SheetGrip({ sheet, onClose }: { sheet: RefObject<HTMLElement | null>; onClose: () => void }) {
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })

  useEffect(() => {
    const el = sheet.current
    if (!el) return
    const veil = el.parentElement
    let start: { y: number; t: number; id: number; grip: boolean } | null = null
    let dy = 0
    let lastY = 0
    let lastT = 0
    let speed = 0

    const move = (y: number) => {
      dy = Math.max(0, y - start!.y)
      el.style.transform = `translateY(${dy}px)`
      if (veil) veil.style.opacity = String(1 - Math.min(0.6, dy / (el.offsetHeight || 1)))
    }
    const down = (e: PointerEvent) => {
      const target = e.target as HTMLElement
      const grip = !!target.closest('[data-grip]')
      if (!grip && (!target.closest('.sheet-head') || target.closest('button'))) return
      if ((e.pointerType === 'mouse' && e.button !== 0) || !matchMedia('(max-width: 760px)').matches) return
      start = { y: e.clientY, t: e.timeStamp, id: e.pointerId, grip }
      dy = 0
      lastY = e.clientY
      lastT = e.timeStamp
      speed = 0
      el.style.animation = 'none' // the entrance animation would otherwise own `transform`
      el.style.transition = 'none'
      el.setPointerCapture(e.pointerId)
    }
    const drag = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return
      const dt = e.timeStamp - lastT
      if (dt > 0) speed = (e.clientY - lastY) / dt
      lastY = e.clientY
      lastT = e.timeStamp
      move(e.clientY)
    }
    const up = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return
      const { grip } = start
      start = null
      const away = dy > DISMISS_PX || speed > FLICK || (grip && dy < TAP_PX && e.type === 'pointerup')
      el.style.transition = 'transform .28s cubic-bezier(.16, .84, .26, 1)'
      if (veil) {
        veil.style.transition = 'opacity .28s ease'
        veil.style.opacity = away ? '0' : ''
      }
      if (away) {
        el.style.transform = 'translateY(100%)'
        window.setTimeout(() => closeRef.current(), 220)
      } else {
        el.style.transform = ''
      }
    }

    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', drag)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', drag)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
    }
  }, [sheet])

  return <div className="sheet-grip" data-grip="" aria-hidden="true" />
}
