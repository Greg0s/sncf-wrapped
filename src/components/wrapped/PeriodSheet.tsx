import { useEffect, useRef } from 'react'
import { PeriodList, type ImportPeriod } from '../landing/ImportModal'
import { SheetGrip } from '../landing/SheetGrip'

/** "Changer de période": the periods of the same import, as stations on a short line. */
export function PeriodSheet({ periods, onClose }: { periods: ImportPeriod[]; onClose: () => void }) {
  const sheet = useRef<HTMLDivElement>(null)
  useEffect(() => {
    sheet.current?.querySelector<HTMLElement>('[aria-pressed="true"], button')?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="sheet-veil" onClick={onClose}>
      <div className="sheet" ref={sheet} role="dialog" aria-modal="true" aria-labelledby="period-title" onClick={(e) => e.stopPropagation()}>
        <SheetGrip sheet={sheet} onClose={onClose} />
        <div className="sheet-head">
          <h2 id="period-title">Changer de période</h2>
          <button type="button" className="sheet-close" onClick={onClose} aria-label="Fermer">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <p className="sheet-sub">Tu changes de période, le récap repart du début.</p>
        <PeriodList
          periods={periods}
          label="Période"
          onPick={(p) => {
            if (!p.on) p.pick()
            onClose()
          }}
        />
      </div>
    </div>
  )
}
