import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { fmtNum } from '../../lib/wrapped/format'
import { clamp, easeInOutCubic, smoothstep } from './stops'

/*
 * The landing's live example: three wrapped screens with fictional trips, played like a story (progress
 * segments, the line drawing itself, numbers counting up, bars growing). It replaces the promo clip: no
 * media to load, always in step with the real design. It runs on its own clock, only while `active` (the
 * visitor is settled on its stop), and starts over from the first screen whenever it is left.
 * Under prefers-reduced-motion it shows each screen in its final state, and its button steps through them.
 */

const SCREEN_MS = 3600
const easeOut = (t: number) => 1 - (1 - t) ** 3

// One line per screen, entering at the top edge and leaving at the bottom (viewBox 300 × 350, same ratio as the frame).
const LINES = [
  'M 250 -12 C 262 70, 62 78, 72 150 C 160 214, 16 236, 150 198 C 248 172, 220 292, 174 364',
  'M 46 -12 C 32 84, 262 92, 228 164 C 128 232, 290 244, 160 212 C 62 188, 98 300, 140 364',
  'M 160 -12 C 272 58, 252 124, 162 142 C 64 162, 86 232, 174 222 C 262 212, 238 322, 104 364',
]

const MONTHS = [0.38, 0.3, 0.46, 0.52, 0.4, 0.64, 1, 0.72, 0.34, 0.44, 0.28, 0.58]
const CITIES: [string, number, number][] = [
  ['Marseille', 34, 1],
  ['Lyon', 21, 0.62],
  ['Bordeaux', 12, 0.35],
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
    const segs = [...el.querySelectorAll<HTMLElement>('[data-seg]')]
    const path = el.querySelector<SVGPathElement>('[data-demo-line]')!
    let current = 0
    let elapsed = 0
    let length = 0

    function show(i: number) {
      current = i
      screens.forEach((s, j) => s.classList.toggle('is-on', j === i))
      path.setAttribute('d', LINES[i])
      length = path.getTotalLength()
      path.style.strokeDasharray = String(length)
    }
    function paint(q: number) {
      segs.forEach((s, j) => (s.style.transform = `scaleX(${j < current ? 1 : j === current ? q.toFixed(4) : 0})`))
      path.style.strokeDashoffset = (length * (1 - easeInOutCubic(clamp(q / 0.6)))).toFixed(1)
      path.style.opacity = String(1 - smoothstep(0.9, 1, q))
      const s = screens[current]
      s.querySelectorAll<HTMLElement>('[data-to]').forEach((n) => {
        n.textContent = fmtNum(Number(n.dataset.to) * easeOut(clamp((q - 0.06) / 0.38)))
      })
      s.querySelectorAll<HTMLElement>('[data-letter]').forEach((l, k) => {
        const o = smoothstep(0.06 + k * 0.025, 0.16 + k * 0.025, q)
        l.style.opacity = o.toFixed(3)
        l.style.transform = `translateY(${((1 - o) * 40).toFixed(1)}%)`
      })
      s.querySelectorAll<HTMLElement>('[data-w]').forEach((b, k) => {
        b.style.transform = `scaleX(${(Number(b.dataset.w) * easeOut(clamp((q - 0.24 - k * 0.06) / 0.32))).toFixed(4)})`
      })
      s.querySelectorAll<HTMLElement>('[data-h]').forEach((b, k) => {
        b.style.transform = `scaleY(${(Number(b.dataset.h) * easeOut(clamp((q - 0.18 - k * 0.018) / 0.3))).toFixed(4)})`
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
    paint(0)
    stepRef.current = () => {}
    if (!active) return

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
    <div className={`demo${paused ? ' is-paused' : ''}`} ref={root}>
      <p className="sr-only">Exemple de wrapped, avec des trajets fictifs : 31 144 km parcourus, 2 438 € dépensés, Marseille en ville la plus visitée.</p>
      <div className="demo-segs" aria-hidden="true">
        {LINES.map((_, i) => (
          <i key={i}>
            <b data-seg="" />
          </i>
        ))}
      </div>
      <svg className="demo-line" viewBox="0 0 300 350" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path data-demo-line="" />
      </svg>
      <div className="demo-screen is-on" data-screen="" aria-hidden="true">
        <div className="demo-label">01 — Distance parcourue</div>
        <div className="demo-card" style={{ '--c': '#8DE8FD' } as CSSProperties}>
          <div className="demo-rail">
            <div className="demo-train">
              <i />
              <i />
              <i />
            </div>
          </div>
          <div className="demo-num">
            <span data-to="31144">31 144</span>
            <small>km</small>
          </div>
          <p>Les trois quarts du tour de la Terre.</p>
          <span className="demo-chip">84 trajets</span>
        </div>
      </div>
      <div className="demo-screen" data-screen="" aria-hidden="true">
        <div className="demo-label">02 — Ce que ça vous a coûté</div>
        <div className="demo-card" style={{ '--c': '#E39BFD' } as CSSProperties}>
          <div className="demo-num">
            <span data-to="2438">2 438</span>
            <small>€</small>
          </div>
          <p>Dont 312 € en juillet, votre mois le plus chargé.</p>
          <div className="demo-months">
            {MONTHS.map((h, i) => (
              <i key={i} data-h={h} className={h === 1 ? 'is-peak' : undefined} />
            ))}
          </div>
          <div className="demo-axis">
            {'JFMAMJJASOND'.split('').map((m, i) => (
              <span key={i}>{m}</span>
            ))}
          </div>
        </div>
      </div>
      <div className="demo-screen" data-screen="" aria-hidden="true">
        <div className="demo-label">03 — Vos destinations</div>
        <div className="demo-card" style={{ '--c': '#B5B5FE' } as CSSProperties}>
          <span className="demo-kicker">Votre ville la plus visitée</span>
          <div className="demo-num">
            {'Marseille'.split('').map((c, i) => (
              <span key={i} data-letter="" className="demo-letter">
                {c}
              </span>
            ))}
          </div>
          <div className="demo-rank">
            {CITIES.map(([name, count, w]) => (
              <div key={name}>
                <span>{name}</span>
                <i data-w={w} />
                <em>{count}</em>
              </div>
            ))}
          </div>
        </div>
      </div>
      <button type="button" className="demo-ctl" aria-label={label} onClick={() => (reduced ? stepRef.current() : setPaused((v) => !v))}>
        <PauseIcon kind={kind} />
      </button>
    </div>
  )
}
