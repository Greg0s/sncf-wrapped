import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { fmtNum } from '../../lib/wrapped/format'
import { CoinsSticker, GlobeSticker, PostcardSticker } from '../Stickers'
import { clamp, easeInOutCubic, popProgress, smoothstep } from './stops'

/*
 * The landing's live example: three stops of the wrapped with fictional trips, in miniature and drawn
 * like the real thing (the line on the left, the stop opening as a bubble from its station, the words
 * landing one after another, the number counting up, the sticker popping out). It runs on its own clock,
 * only while `active` (the visitor is settled on its stop), and starts over whenever it is left.
 * Under prefers-reduced-motion it shows each stop in its final state, and its button steps through them.
 */

const SCREEN_MS = 3800
const easeOut = (t: number) => 1 - (1 - t) ** 3

const MONTHS = [0.38, 0.3, 0.46, 0.52, 0.4, 0.64, 1, 0.72, 0.34, 0.44, 0.28, 0.58]
const CITIES: [string, string, number][] = [
  ['Marseille', '34 fois', 1],
  ['Lyon', '21 fois', 0.62],
  ['Bordeaux', '12 fois', 0.35],
]

interface Screen {
  label: string
  color: string
  next: string
  sticker: ReactNode
  body: ReactNode
}

const SCREENS: Screen[] = [
  {
    label: '01 — Tes kilomètres',
    color: '#7BBFFC',
    next: 'Ce que ça t’a coûté',
    sticker: <GlobeSticker className="dm-stk" width={58} />,
    body: (
      <>
        <div className="dm-num" data-dm-item="">
          <b data-to="31144">31 144</b>
          <small>km</small>
        </div>
        <p className="dm-h" data-dm-item="">
          Les trois quarts du tour de la Terre. Assis.
        </p>
        <div className="dm-chips" data-dm-item="">
          <span>84 trajets</span>
          <span>371 km en moyenne</span>
        </div>
      </>
    ),
  },
  {
    label: '02 — Ce que ça t’a coûté',
    color: '#E39BFD',
    next: 'Tes destinations',
    sticker: <CoinsSticker className="dm-stk" width={58} />,
    body: (
      <>
        <div className="dm-num" data-dm-item="">
          <b data-to="2438">2 438</b>
          <small>€</small>
        </div>
        <p className="dm-h" data-dm-item="">
          Soit 29 € le trajet.
        </p>
        <div className="dm-card" data-dm-item="">
          <div className="dm-bars">
            {MONTHS.map((h, i) => (
              <i key={i} data-h={h} className={h === 1 ? 'is-peak' : undefined} />
            ))}
          </div>
          <span>
            <b>Juillet, 312 €.</b> Ton mois le plus cher.
          </span>
        </div>
      </>
    ),
  },
  {
    label: '03 — Tes destinations',
    color: '#B5B5FE',
    next: 'Tes trajets fétiches',
    sticker: <PostcardSticker className="dm-stk" width={66} city="Marseille" />,
    body: (
      <>
        <p className="dm-h is-big" data-dm-item="">
          Marseille, encore et toujours.
        </p>
        <ol className="dm-rank" data-dm-item="">
          {CITIES.map(([name, count, w], i) => (
            <li key={name}>
              <em>{String(i + 1).padStart(2, '0')}</em>
              <span>
                <b>{name}</b>
                <i data-w={w} />
              </span>
              <small>{count}</small>
            </li>
          ))}
        </ol>
      </>
    ),
  },
]

function PauseIcon({ kind }: { kind: 'pause' | 'play' | 'next' }) {
  if (kind === 'pause')
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="6" y="5" width="4" height="14" rx="1" />
        <rect x="14" y="5" width="4" height="14" rx="1" />
      </svg>
    )
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 7 5.5z" />
      {kind === 'next' && <rect x="19" y="5" width="2.5" height="14" rx="1" />}
    </svg>
  )
}

export function LandingDemo({ active }: { active: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(false)
  const pausedRef = useRef(paused)
  useEffect(() => {
    pausedRef.current = paused
  })
  // Leaving the stop starts the story over, and lifts a pause the visitor may have left on.
  const [wasActive, setWasActive] = useState(active)
  if (active !== wasActive) {
    setWasActive(active)
    if (!active) setPaused(false)
  }
  const stepRef = useRef<() => void>(() => {})

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(motion.matches)
    sync()
    motion.addEventListener('change', sync)
    return () => motion.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    const el = root.current
    if (!el) return
    const screens = [...el.querySelectorAll<HTMLElement>('[data-screen]')]
    const dots = [...el.querySelectorAll<HTMLElement>('[data-dm-dot]')]
    let current = 0
    let elapsed = 0

    function show(i: number) {
      current = i
      const under = (i + screens.length - 1) % screens.length
      screens.forEach((s, j) => {
        s.style.visibility = j === i || j === under ? '' : 'hidden' // never 'visible': it would escape the hidden stop around it
        s.style.zIndex = j === i ? '2' : '1'
      })
      // Stations passed sit above the current one, the ones ahead wait near the bottom.
      dots.forEach((d, j) => {
        d.classList.toggle('is-done', j < i)
        d.classList.toggle('is-here', j === i)
        d.style.transform = ''
        d.style.top = j < i ? `${4.4 - (i - j) * 1.8}em` : j === i ? '4.4em' : `calc(100% - ${(screens.length - j) * 2.6 + 0.6}em)`
      })
      el!.style.setProperty('--c', SCREENS[i].color)
    }

    /** The current stop at `q` (0 → 1 of its time on screen). */
    function paint(q: number) {
      const s = screens[current]
      const open = reduced ? 1 : easeInOutCubic(clamp(q / 0.24))
      s.style.clipPath = open >= 1 ? 'none' : `circle(${(open * 150).toFixed(1)}% at 22px 44px)`
      s.querySelector<HTMLElement>('[data-dm-tint]')!.style.opacity = (1 - smoothstep(0.25, 0.85, open)).toFixed(3)
      dots.forEach((d, j) => j === current && (d.style.transform = `scale(${(1 + 0.5 * open).toFixed(3)})`))
      const t = reduced ? 1 : q
      s.querySelectorAll<HTMLElement>('[data-dm-item]').forEach((it, k) => {
        const o = smoothstep(0.12 + k * 0.05, 0.3 + k * 0.05, t)
        it.style.opacity = o.toFixed(3)
        it.style.transform = o >= 1 ? 'none' : `translateY(${((1 - o) * 14).toFixed(1)}px)`
      })
      const pop = popProgress(0.66 + clamp((t - 0.26) / 0.2) * 0.34, 0)
      const stk = s.querySelector<SVGElement>('.dm-stk')!
      stk.style.opacity = Math.min(1, pop.t * 4).toFixed(3)
      stk.style.transform = pop.t >= 1 ? 'none' : `translate(${(-30 * (1 - pop.t)).toFixed(1)}px, ${(20 * (1 - pop.t)).toFixed(1)}px) scale(${pop.scale.toFixed(3)})`
      s.querySelectorAll<HTMLElement>('[data-to]').forEach((n) => {
        n.textContent = fmtNum(Number(n.dataset.to) * easeOut(clamp((t - 0.14) / 0.34)))
      })
      s.querySelectorAll<HTMLElement>('[data-w]').forEach((b, k) => {
        b.style.transform = `scaleX(${(Number(b.dataset.w) * easeOut(clamp((t - 0.3 - k * 0.06) / 0.3))).toFixed(4)})`
      })
      s.querySelectorAll<HTMLElement>('[data-h]').forEach((b, k) => {
        b.style.transform = `scaleY(${(Number(b.dataset.h) * easeOut(clamp((t - 0.3 - k * 0.018) / 0.3))).toFixed(4)})`
      })
    }

    show(0)
    if (reduced) {
      paint(1)
      stepRef.current = () => {
        show((current + 1) % screens.length)
        paint(1)
      }
      return
    }
    // Before it plays, the first stop is already open, so the frame never sits empty.
    paint(0.6)
    stepRef.current = () => {}
    if (!active) return

    elapsed = SCREEN_MS * 0.24 // the first stop is already open: start with its words landing
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.max(0, now - last) // a rAF timestamp can precede the one taken when scheduling
      last = now
      if (!pausedRef.current) elapsed += dt
      if (elapsed >= SCREEN_MS) {
        elapsed = 0
        show((current + 1) % screens.length)
      }
      paint(elapsed / SCREEN_MS)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [active, reduced])

  const kind = reduced ? 'next' : paused ? 'play' : 'pause'
  const label = reduced ? 'Écran suivant de l’exemple' : paused ? 'Relancer l’exemple' : 'Mettre l’exemple en pause'

  return (
    <div className={`demo${paused ? ' is-paused' : ''}`} ref={root} style={{ '--c': SCREENS[0].color } as CSSProperties}>
      <p className="sr-only">Exemple fictif : 31 144 km, 2 438 €, Marseille en tête des villes.</p>
      {SCREENS.map((sc, i) => (
        <div key={sc.label} className="dm-screen" data-screen="" aria-hidden="true" style={{ '--sc': sc.color } as CSSProperties}>
          <div className="dm-tint" data-dm-tint="" />
          {sc.sticker}
          <div className="dm-txt">
            <div className="dm-eyebrow" data-dm-item="">
              {sc.label}
            </div>
            {sc.body}
          </div>
          <div className="dm-next" style={{ '--nc': SCREENS[(i + 1) % SCREENS.length].color } as CSSProperties}>
            <i />
            <span>
              <small>Prochain arrêt</small>
              <b>{sc.next}</b>
            </span>
          </div>
        </div>
      ))}
      {/* The line, over every stop: travelled down to the current station, ticks below. */}
      <div className="dm-line" aria-hidden="true">
        {SCREENS.map((sc) => (
          <i key={sc.label} data-dm-dot="" style={{ '--dc': sc.color } as CSSProperties} />
        ))}
      </div>
      <button type="button" className="demo-ctl" aria-label={label} onClick={() => (reduced ? stepRef.current() : setPaused((v) => !v))}>
        <PauseIcon kind={kind} />
      </button>
    </div>
  )
}
