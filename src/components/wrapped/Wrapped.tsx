import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import type { SectionMeta, WrappedView } from '../../lib/wrapped'
import type { ImportPeriod } from '../landing/ImportModal'
import { StopsLine } from '../landing/StopsLine'
import { useStops } from '../landing/useStops'
import { PeriodSheet } from './PeriodSheet'
import { playPanel, resetPanel } from './reveal'
import { Anticipation } from './sections/Anticipation'
import { Budget } from './sections/Budget'
import { Cities } from './sections/Cities'
import { Kilometers } from './sections/Kilometers'
import { Recap } from './sections/Recap'
import { Routes } from './sections/Routes'
import { RoutesMap, type MapHandle } from './sections/RoutesMap'
import { Teaser } from './sections/Teaser'

// Beat before the map starts drawing, so it doesn't fire the instant the visitor lands on it.
const MAP_PLAY_DELAY_MS = 400

/**
 * Wrapped: the screens are stops along a train line, like the landing (useStops, landing.css), with the
 * period's accent on the travelled line. Screens with no data are absent from `view.sections`. A stop's
 * numbers and bars play (reveal.ts) as it opens; the map plays only once the visitor rests on its stop.
 */
export function Wrapped({ view, accent, onBack, periods }: { view: WrappedView; accent: string; onBack: () => void; periods: ImportPeriod[] }) {
  const root = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapHandle>(null)
  const mapTimer = useRef(0)
  const [settled, setSettled] = useState(0)
  const [picker, setPicker] = useState(false)
  const stops = useMemo(() => view.sections.map((s) => ({ name: s.name, accent: s.accent ?? accent })), [view.sections, accent])
  const last = stops.length - 1

  // A stop's numbers and bars start as soon as it is open enough on the way there (onApproach), and the
  // others reset once the visitor rests (onSettle): a stop only replays after it has been left.
  const played = useRef(new Set<number>())
  const play = (k: number) => {
    if (played.current.has(k)) return
    const panel = root.current?.querySelectorAll<HTMLElement>('[data-panel]')[k]
    if (!panel) return
    played.current.add(k)
    playPanel(panel)
  }
  const onSettle = (k: number) => {
    setSettled(k)
    root.current?.querySelectorAll<HTMLElement>('[data-panel]').forEach((panel, i) => {
      if (i === k || !played.current.has(i)) return
      played.current.delete(i)
      resetPanel(panel)
    })
    play(k)
    clearTimeout(mapTimer.current)
    if (view.sections[k]?.id === 'map') mapTimer.current = window.setTimeout(() => mapRef.current?.play(), MAP_PLAY_DELAY_MS)
    else mapRef.current?.stop()
  }
  // Forget what played when the engine is torn down (StrictMode remount, new period): it settles again.
  useEffect(() => {
    const done = played.current
    return () => done.clear()
  }, [])
  const controls = useStops(root, { stops, onSettle, onApproach: play, paused: picker })
  const closePicker = useCallback(() => setPicker(false), [])

  const section = (s: SectionMeta, i: number) => {
    switch (s.id) {
      case 'teaser':
        return <Teaser key={s.id} copy={view.teaser} accent={accent} index={i} />
      case 'km':
        return <Kilometers key={s.id} d={view.d} copy={view.km} star={view.star} meta={s} index={i} />
      case 'budget':
        return <Budget key={s.id} d={view.d} copy={view.budget} meta={s} index={i} />
      case 'cities':
        return <Cities key={s.id} copy={view.cities} meta={s} index={i} />
      case 'routes':
        return <Routes key={s.id} copy={view.routes} meta={s} index={i} />
      case 'anticipation':
        return view.timing ? <Anticipation key={s.id} copy={view.timing} meta={s} index={i} /> : null
      case 'map':
        return view.map ? <RoutesMap key={s.id} model={view.map} copy={view.mapCopy} mapRef={mapRef} meta={s} index={i} /> : null
      case 'recap':
        return <Recap key={s.id} view={view} meta={s} index={i} />
    }
  }

  return (
    <div
      className="stops wrapped"
      ref={root}
      style={{ '--ac': accent, '--rail': accent } as CSSProperties}
      data-terminus={settled === last ? '' : undefined}
    >
      <div className="stops-track" data-stops-track="" aria-hidden="true">
        {stops.map((s) => (
          <div key={s.name} className="stops-stop" />
        ))}
      </div>
      <div className="stops-stage">
        {view.sections.map(section)}
        <StopsLine stops={stops} />
        <div className="w-top">
          {periods.length > 1 && (
            <button type="button" className="is-terminus" onClick={() => setPicker(true)} aria-label="Autres périodes" tabIndex={settled === last ? 0 : -1}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
                <path d="M3.5 10h17M8.5 3v4M15.5 3v4" />
              </svg>
              <span>Autres périodes</span>
            </button>
          )}
          <button
            type="button"
            className="is-terminus"
            onClick={() => controls.current?.goTo(0)}
            aria-label="Revoir depuis le début"
            tabIndex={settled === last ? 0 : -1}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
              <path d="M3.2 4.6v4.6h4.6" />
            </svg>
            <span>Revoir depuis le début</span>
          </button>
          <button type="button" onClick={onBack} aria-label="Quitter le récap">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
            <span>Quitter</span>
          </button>
        </div>
      </div>
      {picker && <PeriodSheet periods={periods} onClose={closePicker} />}
    </div>
  )
}
