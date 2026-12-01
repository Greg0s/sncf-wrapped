import { useEffect, useId, useRef, useState, type ChangeEvent, type CSSProperties, type DragEvent, type KeyboardEvent } from 'react'
import { SheetGrip } from './SheetGrip'

export interface ImportPeriod {
  label: string
  sub: string
  /** Accent color of the period (its station on the line). */
  ac: string
  /** The period the recap shows (or will show). */
  on: boolean
  pick: () => void
}

export type ImportStatus =
  | { status: 'idle' }
  | { status: 'reading'; fileName: string }
  | { status: 'error'; message: string }
  | { status: 'loaded'; fileName: string; summary: string }

interface ImportModalProps {
  state: ImportStatus
  periods: ImportPeriod[]
  /** Chosen file (picker or drag-and-drop): it is read locally, never sent. */
  onFile: (file: File) => void
  onClose: () => void
  onReset: () => void
  onGo: () => void
  /** No file yet: user picks the "how do I get my data" path instead. */
  onNoData: () => void
}

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

/** The periods of an import, as stations on a short line (import sheet and "Changer de période"). */
export function PeriodList({ periods, onPick, label }: { periods: ImportPeriod[]; onPick?: (p: ImportPeriod) => void; label: string }) {
  return (
    <div className="periods" role="group" aria-label={label}>
      {periods.map((p) => (
        <button
          key={p.label}
          type="button"
          className="period"
          aria-pressed={p.on}
          style={{ '--c': p.ac } as CSSProperties}
          onClick={() => (onPick ? onPick(p) : p.pick())}
        >
          <i aria-hidden="true" />
          <span>
            <b>{p.label}</b>
            <small>{p.sub}</small>
          </span>
        </button>
      ))}
    </div>
  )
}

/**
 * "Importe ton historique": a bottom sheet on phones, a dialog on desktop. Drop or pick the CSV, watch it
 * being read, then choose which period to replay.
 */
export function ImportModal({ state, periods, onFile: pick, onClose: close, onReset: reset, onGo: go, onNoData: noData }: ImportModalProps) {
  const inputId = useId()
  const titleId = useId()
  const input = useRef<HTMLInputElement>(null)
  const sheet = useRef<HTMLElement>(null)
  const [dragging, setDragging] = useState(false)

  // Escape closes; the latest `close` is read through a ref so the listener (and the initial focus) is set once.
  const closeRef = useRef(close)
  useEffect(() => {
    closeRef.current = close
  })
  useEffect(() => {
    sheet.current?.querySelector<HTMLElement>('.drop-btn, .sheet-close')?.focus()
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && closeRef.current()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const onDragOver = (e: DragEvent) => {
    e.preventDefault()
    setDragging(true)
  }
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) pick(file)
  }
  // The "Choisir un fichier" button is a label: make it usable from the keyboard (Enter / Space).
  const onLabelKey = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    input.current?.click()
  }
  const onInput = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) pick(file)
    e.target.value = '' // allows re-selecting the same file
  }
  const chooser = (text: string) => (
    <label htmlFor={inputId} className="drop-btn" tabIndex={0} role="button" onKeyDown={onLabelKey}>
      {text}
    </label>
  )

  return (
    <div className="sheet-veil" onClick={close}>
      <section className="sheet is-import" ref={sheet} role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={(e) => e.stopPropagation()}>
        <SheetGrip sheet={sheet} onClose={close} />
        <div className="sheet-head">
          <h2 id={titleId}>Importe ton historique</h2>
          <button type="button" className="sheet-close" onClick={close} aria-label="Fermer">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <input ref={input} id={inputId} type="file" accept=".csv,text/csv" onChange={onInput} hidden />

        {state.status === 'loaded' ? (
          <>
            <div className="file-row">
              <i aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M5 12.5l4.5 4.5L19 7" />
                </svg>
              </i>
              <span>
                <b>{state.fileName}</b>
                <small>{state.summary}</small>
              </span>
              <button type="button" onClick={reset}>
                Changer
              </button>
            </div>
            <div className="sheet-label">Quel voyage on rembobine&nbsp;?</div>
            <PeriodList periods={periods} label="Période" />
            <button type="button" className="sheet-cta" onClick={go} data-umami-event="import-submit">
              Voir mon récap <Arrow />
            </button>
          </>
        ) : (
          <>
            <div
              className={`drop${dragging ? ' is-over' : ''}${state.status === 'error' ? ' is-error' : ''}`}
              onDragOver={onDragOver}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
            >
              {state.status === 'reading' ? (
                <>
                  <b aria-live="polite">Lecture de {state.fileName}…</b>
                  <span>On compte tes trajets.</span>
                  <div className="drop-progress" aria-hidden="true">
                    <i />
                  </div>
                </>
              ) : state.status === 'error' ? (
                <>
                  <b>Ce fichier ne nous dit rien</b>
                  <span role="alert">{state.message}</span>
                  {chooser('Choisir un autre fichier')}
                </>
              ) : (
                <>
                  <b>Dépose ton fichier ici</b>
                  <span>CSV, 20 Mo max</span>
                  {chooser('Choisir un fichier')}
                </>
              )}
            </div>
            <p className="sheet-note">Ton fichier est lu par ton navigateur. Il n’est ni envoyé, ni stocké.</p>
            <button type="button" className="sheet-link" onClick={noData}>
              <span>
                <b>Pas encore de fichier&nbsp;?</b>
                <small>On t’explique comment l’obtenir</small>
              </span>
              <Arrow />
            </button>
          </>
        )}
      </section>
    </div>
  )
}
