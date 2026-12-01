import { useEffect, useId, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { prefersReducedMotion } from '../animation'
import { CORSICA_OUTLINE, FRANCE_OUTLINE, evaluateMap, showsOutline, type MapModel, type SectionMeta, type WrappedView } from '../../../lib/wrapped'
import { CalendarSticker, PinSticker, TrackSticker } from '../../Stickers'
import { Collage, WStop, placed } from '../parts'

/** Animation control by the parent screen: play when the section becomes visible, reset when it leaves. */
export interface MapHandle {
  play: () => void
  stop: () => void
}

/** Lines of the year: the routes drawn on the map of France, month after month, once the visitor rests here. */
export function RoutesMap({
  index,
  meta,
  copy,
  model,
  mapRef,
}: {
  index: number
  meta: SectionMeta
  copy: WrappedView['mapCopy']
  model: MapModel
  mapRef?: Ref<MapHandle>
}) {
  const [p, setP] = useState(0)
  const raf = useRef(0)
  const months = model.months.length

  // Leaving the stop only pauses: `play()` restarts from the top, so coming back replays it.
  const stop = () => {
    cancelAnimationFrame(raf.current)
  }
  const play = () => {
    cancelAnimationFrame(raf.current)
    // Reduced motion: show the finished map (every route drawn) instead of playing it month by month.
    if (prefersReducedMotion()) {
      setP(months)
      return
    }
    // Each month plays for its own duration (see `monthDurationsMs`): boundaries[i] is the elapsed
    // time (ms) at which month i ends, so a given elapsed time falls in exactly one month's span.
    const durations = model.monthDurationsMs
    const boundaries = durations.reduce<number[]>((acc, d) => [...acc, acc[acc.length - 1] + d], [0])
    const total = boundaries[boundaries.length - 1]
    const t0 = performance.now()
    const step = (now: number) => {
      // rAF can provide a timestamp earlier than t0 on the first frame: we clamp elapsed to [0, total].
      const elapsed = Math.min(total, Math.max(0, now - t0))
      let i = 0
      while (i < durations.length - 1 && elapsed >= boundaries[i + 1]) i++
      const frac = durations[i] > 0 ? (elapsed - boundaries[i]) / durations[i] : 1
      setP(Math.min(months, i + frac))
      if (elapsed < total) raf.current = requestAnimationFrame(step)
    }
    setP(0)
    raf.current = requestAnimationFrame(step)
  }
  useImperativeHandle(mapRef, () => ({ play, stop }))
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const state = evaluateMap(model, p)
  const { frame } = model
  const hub = model.cities.find((c) => c.isHub)
  const { arcs, dots, labels } = state

  return (
    <WStop index={index} accent={meta.accent!}>
      <div className="pn-txt">
        <div className="pn-eyebrow" data-item="">
          {meta.label}
        </div>
        <Collage>
          <CalendarSticker label={copy.calendar} {...placed({ main: true, w: 96, right: -54, top: -106, rot: 8, fx: -80, fy: 55 })} />
          <TrackSticker {...placed({ w: 84, right: -60, top: 210, rot: -6, fx: -80, fy: -10 })} />
          <PinSticker {...placed({ w: 30, left: -60, top: -28, rot: -14, fx: 40, fy: 20 })} />
        </Collage>
        <h2 className="w-h2 is-big" data-item="">
          {copy.headline}
        </h2>
        {copy.lead && (
          <p className="w-lead" data-item="">
            {copy.lead}
          </p>
        )}
      </div>
      <div className="pn-vis" data-item="">
        <div>
          <div className="w-map">
            <svg viewBox={`${frame.x} ${frame.y} ${frame.size} ${frame.size}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={`Tes lignes : ${model.cities.map((c) => c.name).join(', ')}`}>
              {/* A route reaching a foreign city fades out where it leaves France, instead of stopping mid-air. */}
              <defs>
                {arcs.map(
                  (a, i) =>
                    a.fade && (
                      <linearGradient key={i} id={`${uid}-fade-${i}`} gradientUnits="userSpaceOnUse" x1={a.fade.x1} y1={a.fade.y1} x2={a.fade.x2} y2={a.fade.y2}>
                        <stop offset="0" style={{ stopColor: 'var(--acc)' }} stopOpacity={1} />
                        <stop offset="1" style={{ stopColor: 'var(--acc)' }} stopOpacity={0} />
                      </linearGradient>
                    ),
                )}
              </defs>
              {(model.regionOutline ? [model.regionOutline] : showsOutline(frame) ? [FRANCE_OUTLINE, CORSICA_OUTLINE] : []).map((points) => (
                <polyline key={points} points={points} fill="rgba(241,244,247,.06)" stroke="rgba(241,244,247,.28)" strokeWidth={1.4 * frame.k} strokeLinejoin="round" />
              ))}
              {arcs.map((a, i) => (
                <path
                  key={i}
                  d={a.d}
                  fill="none"
                  style={{ stroke: a.fade ? `url(#${uid}-fade-${i})` : 'var(--acc)' }}
                  strokeWidth={a.w}
                  strokeLinecap="round"
                  opacity={a.o}
                  pathLength="100"
                  strokeDasharray="100"
                  strokeDashoffset={a.off}
                />
              ))}
              {dots.map((c, i) => (
                <circle key={i} cx={c.x} cy={c.y} r={c.r} fill="#F1F4F7" opacity={c.o} />
              ))}
              {hub && (
                <circle
                  cx={hub.x}
                  cy={hub.y}
                  r={9 * frame.k}
                  fill="none"
                  style={{ stroke: 'var(--acc)', transformBox: 'fill-box', transformOrigin: 'center', animation: 'ping 2.8s ease-out infinite' }}
                  strokeWidth={frame.k}
                />
              )}
              {labels.map((t, i) => (
                <text key={i} x={t.x} y={t.y} textAnchor={t.anchor} fill="#F1F4F7" opacity={t.o} fontFamily="Schibsted Grotesk, sans-serif" fontSize={t.fontSize} fontWeight="700">
                  {t.name}
                </text>
              ))}
            </svg>
          </div>
          <div className="w-player">
            <button type="button" className="w-replay" onClick={play} aria-label="Rejouer la carte">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
                <path d="M3.2 4.6v4.6h4.6" />
              </svg>
            </button>
            <div className="w-player-info">
              <div className="w-ticks" aria-hidden="true">
                {state.ticks.map((t, i) => (
                  <i key={i} className={t === 'todo' ? undefined : `is-${t}`} />
                ))}
              </div>
              <span aria-live="off">
                <b>{state.phase}</b> · {state.km} km
              </span>
            </div>
          </div>
        </div>
      </div>
    </WStop>
  )
}
