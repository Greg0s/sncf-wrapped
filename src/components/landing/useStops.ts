import { useEffect, useRef, type RefObject } from 'react'
import { DIM, INK, REST_TINT, approachingStop, arrival, clamp, itemLift, itemProgress, mixHex, panelFrame, rideEase, popProgress, smoothstep, stationY, type Stop } from './stops'

/*
 * Drives a page of stops (see stops.ts): the landing, and the wrapped itself. The page doesn't scroll: an invisible track of N full-screen,
 * scroll-snapped blocks sits under a pinned stage, and every frame the stage is redrawn from the track's
 * scroll position. Touch scrolling is native (mandatory snap, one stop per swipe). A mouse wheel, a trackpad
 * swipe, the keyboard and the "next stop" display go through `glide`, which moves exactly one stop over a
 * slow ease: the browser's own snap after a wheel notch is too quick for the bubble to read.
 *
 * Styles are written straight to the DOM, never through React state, so a frame costs no render. React
 * never sets a `style` on the elements touched here (see docs/learnings.md: it wouldn't restore it).
 */

const DESKTOP_MIN_WIDTH = 761 // keep in sync with the 760px breakpoint in landing.css
const GLIDE_MS = 980
const SETTLE_MS = 120
const MOMENTUM_GUARD_MS = 160 // a wheel event this soon after the last one still belongs to the same gesture
const WHEEL_THRESHOLD = 24 // px of accumulated delta before a gesture counts (filters trackpad jitter)

interface Layout {
  W: number
  H: number
  /** x of the line; y of the current station, of the next one, and spacing of the stacked ones. */
  x: number
  top: number
  bottom: number
  gap: number
  desktop: boolean
}

function layoutOf(root: HTMLElement): Layout {
  const W = root.clientWidth
  const H = root.clientHeight
  const desktop = W >= DESKTOP_MIN_WIDTH
  return desktop
    ? { W, H, x: 64, top: Math.round(H * 0.2), bottom: H - 140, gap: 22, desktop }
    : { W, H, x: 30, top: Math.round(H * 0.17), bottom: H - 150, gap: 16, desktop }
}

const all = <T extends Element>(root: ParentNode, selector: string) => [...root.querySelectorAll<T>(selector)]

const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))

export interface StopsControls {
  /** Glides to stop `k` (the slow, one-stop-at-a-time ease; a longer way is covered at the same pace). */
  goTo: (k: number) => void
}

/**
 * `stops` gives the names and pastels of the stops, in the order of the `[data-panel]` sections. Their
 * count is read when the page mounts: a page with other stops is a new page (remount it).
 * `onSettle(k)` runs when the visitor comes to rest on stop k; `onApproach(k)`, earlier, once stop k is
 * open enough on the way there (`approachingStop`). `paused` hands the wheel and the keyboard back to the
 * page (a dialog is open).
 */
export function useStops(
  rootRef: RefObject<HTMLElement | null>,
  {
    stops,
    onSettle,
    onApproach,
    paused,
  }: { stops: readonly Stop[]; onSettle: (stop: number) => void; onApproach?: (stop: number) => void; paused: boolean },
): RefObject<StopsControls> {
  const settleRef = useRef(onSettle)
  const approachRef = useRef(onApproach)
  const pausedRef = useRef(paused)
  const stopsRef = useRef(stops)
  const controls = useRef<StopsControls>({ goTo: () => {} })
  useEffect(() => {
    settleRef.current = onSettle
    approachRef.current = onApproach
    pausedRef.current = paused
    stopsRef.current = stops
  })
  const count = stops.length

  useEffect(() => {
    const root = rootRef.current
    const track = root?.querySelector<HTMLElement>('[data-stops-track]')
    if (!root || !track) return
    const N = count
    const stopAt = (i: number) => stopsRef.current[clamp(i, 0, N - 1)]

    const panels = all<HTMLElement>(root, '[data-panel]')
    const tints = panels.map((p) => p.querySelector<HTMLElement>('[data-tint]')!)
    const shades = panels.map((p) => p.querySelector<HTMLElement>('[data-shade]')!)
    const items = panels.map((p) => all<HTMLElement>(p, '[data-item]'))
    // Stickers: they pop out of the headline, from the offset (px) given by data-fx / data-fy.
    const pops = panels.map((p) =>
      all<HTMLElement>(p, '[data-pop]').map((el) => ({ el, fx: Number(el.dataset.fx) || 0, fy: Number(el.dataset.fy) || 0 })),
    )
    const loops = panels.map((p) => {
      const path = p.querySelector<SVGPathElement>('[data-loop] path')
      if (!path) return null
      const length = path.getTotalLength()
      path.style.strokeDasharray = String(length)
      return { path, length }
    })
    const rings = all<SVGCircleElement>(root, '[data-ring]')
    const dots = all<HTMLElement>(root, '[data-dot]')
    const names = all<HTMLElement>(root, '[data-name]')
    const rail = root.querySelector<HTMLElement>('[data-rail]')!
    const railDone = root.querySelector<HTMLElement>('[data-rail-done]')!
    const railTodo = root.querySelector<HTMLElement>('[data-rail-todo]')!
    const display = root.querySelector<HTMLButtonElement>('[data-display]')!
    const rows = all<HTMLElement>(display, '[data-display-row]')
    const endPath = root.querySelector<SVGPathElement>('[data-endline] path')!
    const endCta = root.querySelector<HTMLElement>('[data-endcta]')!
    const endCtaInner = root.querySelector<HTMLElement>('[data-endcta-inner]')!

    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let reduced = motion.matches
    let L = layoutOf(root)
    let endLength = 0
    let rowsFor = -1

    const progress = () => (L.H ? clamp(track.scrollTop / L.H, 0, N - 1) : 0)

    /** The terminus line runs from the last station down to the main button, in real pixels. */
    function buildEndLine() {
      const r = root!.getBoundingClientRect()
      const b = endCta.getBoundingClientRect()
      if (!b.height) return
      const y = b.top - r.top + b.height / 2
      const end = b.left - r.left - 6
      const bend = Math.min(46, (end - L.x) / 2)
      endPath.setAttribute('d', `M${L.x} ${L.top + 10} V ${y - bend} Q ${L.x} ${y} ${L.x + bend} ${y} H ${end}`)
      endLength = endPath.getTotalLength()
      endPath.style.strokeDasharray = String(endLength)
    }

    function label(next: number) {
      return { small: next === N - 1 ? 'Terminus' : 'Prochain arrêt', name: stopAt(next).name }
    }
    function fillRow(row: HTMLElement, next: number) {
      const l = label(next)
      row.querySelector('small')!.textContent = l.small
      row.querySelector('b')!.textContent = l.name
    }

    let lastP = 0
    let approached = 0
    function render() {
      const p = progress()
      const near = approachingStop(p, lastP)
      lastP = p
      if (near !== approached) {
        approached = near
        approachRef.current?.(near)
        // The station rings once as the stop opens (CSS animation, restarted on each arrival).
        const dot = dots[near]
        if (dot && !reduced) {
          dot.classList.remove('is-pulse')
          void dot.offsetWidth
          dot.classList.add('is-pulse')
        }
      }
      const { x, top, bottom, gap, W, H } = L
      root!.style.setProperty('--ya', `${top}px`)
      railDone.style.height = `${top}px`
      railTodo.style.top = `${top}px`
      railTodo.style.backgroundPosition = `50% 0, 50% ${reduced ? 0 : (-(p * H * 0.35) % 14).toFixed(1)}px`

      // Stations: a dot fills with its colour as it reaches the train's position, then dims as it passes.
      dots.forEach((dot, i) => {
        const t = i - p
        const on = 1 - clamp(Math.abs(t))
        const fill = t <= 0 ? 1 : on
        const y = stationY(t, top, bottom, gap)
        dot.style.transform = `translate(${x}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${(1 + on * 0.6).toFixed(3)})`
        const accent = stopAt(i).accent
        dot.style.background = mixHex(INK, accent, fill)
        dot.style.borderColor = mixHex(DIM, accent, fill)
        dot.style.opacity = String(t < 0 ? 1 - 0.45 * smoothstep(0, 1, -t) : 1)
        dot.style.boxShadow = `0 0 0 ${(5 * on).toFixed(1)}px ${accent}38`
        const name = names[i]
        if (name) {
          name.style.top = `${y.toFixed(1)}px`
          name.style.opacity = Math.abs(t) < 0.5 ? '0' : t < 0 ? (0.5 * (1 - smoothstep(0, 0.7, -t))).toFixed(3) : '0.75'
        }
      })

      const nearest = clamp(Math.round(p), 0, N - 1)
      rail.setAttribute('aria-valuenow', String(nearest))
      rail.setAttribute('aria-valuetext', stopAt(nearest).name)

      // Display: its colour and the "next stop" name follow the scroll continuously, then it leaves at the terminus.
      const j = clamp(Math.floor(p), 0, N - 1)
      const f = p - j
      if (j !== rowsFor) {
        rowsFor = j
        fillRow(rows[0], j + 1)
        fillRow(rows[1], j + 2)
        display.setAttribute('aria-label', `Arrêt suivant : ${stopAt(j + 1).name}`)
      }
      display.style.background = mixHex(stopAt(j + 1).accent, stopAt(j + 2).accent, smoothstep(0.25, 0.75, f))
      if (reduced) {
        rows[0].style.transform = rows[1].style.transform = 'none'
        rows[0].style.opacity = f < 0.5 ? '1' : '0'
        rows[1].style.opacity = f < 0.5 ? '0' : '1'
      } else {
        rows[0].style.transform = `translateY(${(-f * 100).toFixed(2)}%)`
        rows[0].style.opacity = String(1 - smoothstep(0.1, 0.55, f))
        rows[1].style.transform = `translateY(${((1 - f) * 100).toFixed(2)}%)`
        rows[1].style.opacity = String(smoothstep(0.45, 0.9, f))
      }
      const arr = arrival(p, N)
      display.style.opacity = arr.display.toFixed(3)
      display.style.transform = `translateY(${((1 - arr.display) * 24).toFixed(1)}px)`
      display.style.visibility = arr.display > 0 ? 'visible' : 'hidden'
      endPath.style.strokeDashoffset = (endLength * (1 - (reduced ? Math.round(arr.line) : arr.line))).toFixed(1)
      const button = reduced ? Math.round(arr.button) : arr.button
      endCtaInner.style.opacity = button.toFixed(3)
      endCtaInner.style.transform = button >= 1 ? 'none' : `translateX(${((1 - button) * -16).toFixed(1)}px)`
      endCta.style.visibility = button > 0 ? 'visible' : 'hidden'

      const rMax = Math.hypot(W, H)
      panels.forEach((el, i) => {
        const fr = panelFrame(i, p)
        const y = stationY(i - p, top, bottom, gap)
        rings[i]?.setAttribute('r', '0')
        el.style.setProperty('--dy', `${y.toFixed(1)}px`)
        if (!fr.visible) {
          el.style.visibility = 'hidden'
          return
        }
        el.style.visibility = 'visible'

        if (reduced) {
          // Reduced motion: sections simply cross-fade, everything already in place.
          el.style.clipPath = el.style.transform = 'none'
          el.style.opacity = String(1 - smoothstep(0, 0.9, Math.abs(i - p)))
          tints[i].style.opacity = String(REST_TINT)
          shades[i].style.opacity = '0'
          items[i].forEach((it) => {
            it.style.opacity = '1'
            it.style.transform = 'none'
          })
          pops[i].forEach(({ el: it }) => {
            it.style.opacity = '1'
            it.style.transform = 'none'
          })
          if (loops[i]) loops[i]!.path.style.strokeDashoffset = '0'
          return
        }
        el.style.opacity = '1'
        if (fr.bubble !== null) {
          const r = rMax * fr.bubble
          el.style.clipPath = `circle(${r.toFixed(1)}px at ${x}px ${y.toFixed(1)}px)`
          const ring = rings[i]
          if (ring) {
            ring.setAttribute('cx', String(x))
            ring.setAttribute('cy', y.toFixed(1))
            ring.setAttribute('r', r.toFixed(1))
            ring.setAttribute('stroke-opacity', (0.7 * (1 - smoothstep(0.3, 0.9, fr.open))).toFixed(3))
          }
        } else {
          el.style.clipPath = fr.depth > 0.0005 ? `inset(0 round ${(40 * fr.depth).toFixed(1)}px)` : 'none'
        }
        tints[i].style.opacity = fr.tint.toFixed(3)
        el.style.transform = fr.depth > 0.0005 ? `translateY(${(-3 * fr.depth).toFixed(2)}%) scale(${(1 - 0.1 * fr.depth).toFixed(3)})` : 'none'
        shades[i].style.opacity = (0.55 * fr.depth).toFixed(3)
        // Content lands one element after another while the bubble finishes filling the screen.
        items[i].forEach((it, n) => {
          const q = itemProgress(fr.open, n)
          const lift = itemLift(fr.open, n)
          it.style.opacity = q.toFixed(3)
          it.style.transform = q >= 1 && Math.abs(lift) < 0.05 ? 'none' : `translateY(${lift.toFixed(1)}px)`
        })
        pops[i].forEach(({ el: it, fx, fy }, n) => {
          const { t, scale } = popProgress(fr.open, n)
          const back = 1 - t
          it.style.opacity = Math.min(1, t * 4).toFixed(3)
          it.style.transform = t >= 1 ? 'none' : `translate(${(fx * back).toFixed(1)}px, ${(fy * back).toFixed(1)}px) scale(${scale.toFixed(3)})`
        })
        const loop = loops[i]
        if (loop) loop.path.style.strokeDashoffset = (loop.length * (1 - smoothstep(0.4, 1, fr.open))).toFixed(1)
      })
    }

    // ---- frame scheduling, settle detection ----
    let frame = 0
    let settleTimer = 0
    let settled = -1
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(() => ((frame = 0), render()))
    }
    function settle() {
      const p = progress()
      const k = Math.round(p)
      if (Math.abs(p - k) > 0.02 || k === settled) return
      settled = k
      settleRef.current(k)
    }
    const onScroll = () => {
      schedule()
      clearTimeout(settleTimer)
      settleTimer = window.setTimeout(settle, SETTLE_MS)
    }

    // ---- glide: one stop at a time, over a slow ease ----
    let glideFrame = 0
    let gliding = false
    let cooldown = 0
    function stopGlide() {
      if (!gliding) return
      cancelAnimationFrame(glideFrame)
      gliding = false
      track!.style.scrollSnapType = ''
    }
    function glide(to: number) {
      const k = clamp(Math.round(to), 0, N - 1)
      const from = track!.scrollTop
      const target = k * L.H
      if (Math.abs(target - from) < 1) return
      stopGlide()
      const start = performance.now()
      const duration = reduced ? 1 : GLIDE_MS * Math.sqrt(Math.max(1, Math.abs(target - from) / L.H))
      gliding = true
      track!.style.scrollSnapType = 'none' // the snap would fight the scripted scroll
      const step = (now: number) => {
        const q = clamp((now - start) / duration)
        track!.scrollTop = from + (target - from) * rideEase(q)
        if (q < 1) glideFrame = requestAnimationFrame(step)
        else {
          gliding = false
          track!.style.scrollSnapType = ''
          // Grant the same window onWheel then extends on every straggling event (MOMENTUM_GUARD_MS):
          // granting less here let a tail event spaced further than the grant, but still well inside
          // MOMENTUM_GUARD_MS, slip past the "now < cooldown" check and re-accumulate as a fresh gesture
          // (issue #133). A deliberate next scroll still isn't stuck waiting on it: this is one guard
          // window, not a fixed pause.
          cooldown = performance.now() + MOMENTUM_GUARD_MS
        }
      }
      glideFrame = requestAnimationFrame(step)
    }
    const current = () => Math.round(progress())

    let wheelDelta = 0
    const onWheel = (e: WheelEvent) => {
      if (pausedRef.current) return // the import dialog scrolls on its own
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return // pinch-zoom, horizontal swipe
      e.preventDefault()
      const now = performance.now()
      // While actually gliding, `gliding` alone blocks a second stop: no need to touch `cooldown` here,
      // since it was overwritten on every such event it would almost always still be fresh (close to
      // the glide's own end) once the glide finished, adding a hidden lockout on top of the real one.
      if (gliding) {
        wheelDelta = 0
        return
      }
      // After the glide: the rest of the gesture (wheel inertia, trackpad momentum) never moves a
      // second stop. Only this short post-glide window gets to extend itself on a straggling event.
      if (now < cooldown) {
        cooldown = Math.max(cooldown, now + MOMENTUM_GUARD_MS)
        wheelDelta = 0
        return
      }
      wheelDelta += e.deltaY
      if (Math.abs(wheelDelta) > WHEEL_THRESHOLD) {
        glide(current() + Math.sign(wheelDelta))
        wheelDelta = 0
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (pausedRef.current || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || isTyping(e.target)) return
      const interactive = e.target instanceof HTMLElement && e.target.closest('button, a')
      let dir = 0
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !interactive && !e.shiftKey)) dir = 1
      else if (e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && !interactive && e.shiftKey)) dir = -1
      else if (e.key === 'Home') return (e.preventDefault(), glide(0))
      else if (e.key === 'End') return (e.preventDefault(), glide(N - 1))
      if (!dir) return
      e.preventDefault()
      if (!gliding) glide(current() + dir)
    }
    const onDisplay = () => glide(current() + 1)
    controls.current.goTo = (k: number) => glide(k)

    // A passed stop's name fades out once it's a bit behind (see above): hovering its (still visible,
    // dimmed) station dot brings it back, so the summary still works to jump back once a name itself
    // isn't visible to click directly.
    const dotHovers = dots.map((dot, i) => {
      const name = names[i]
      const enter = () => name?.classList.add('is-shown')
      const leave = () => name?.classList.remove('is-shown')
      dot.addEventListener('mouseenter', enter)
      dot.addEventListener('mouseleave', leave)
      return { dot, enter, leave }
    })

    function measure() {
      const k = current()
      L = layoutOf(root!)
      track!.scrollTop = k * L.H
      buildEndLine()
      render()
    }
    const onMotion = () => {
      reduced = motion.matches
      render()
    }
    const resize = new ResizeObserver(measure)
    resize.observe(root)

    track.addEventListener('scroll', onScroll, { passive: true })
    track.addEventListener('scrollend', settle)
    root.addEventListener('wheel', onWheel, { passive: false }) // on the root: the wheel may start over a button of the stage
    track.addEventListener('pointerdown', stopGlide) // a finger on the screen takes over from a running glide
    track.addEventListener('touchstart', stopGlide, { passive: true })
    window.addEventListener('keydown', onKey)
    display.addEventListener('click', onDisplay)
    motion.addEventListener('change', onMotion)
    document.fonts?.ready
      .then(() => {
        // The webfont can shift the end CTA's position, which changes the end line's length: resync its
        // dashoffset too, or the previous frame's offset (sized for the old length) exposes a sliver of
        // stroke near the button for a frame.
        buildEndLine()
        render()
      })
      .catch(() => {})
    measure()
    root.dataset.ready = '' // the line, stations and display were hidden until positioned (landing.css)
    settle()

    return () => {
      cancelAnimationFrame(frame)
      stopGlide()
      clearTimeout(settleTimer)
      resize.disconnect()
      track.removeEventListener('scroll', onScroll)
      track.removeEventListener('scrollend', settle)
      root.removeEventListener('wheel', onWheel)
      track.removeEventListener('pointerdown', stopGlide)
      track.removeEventListener('touchstart', stopGlide)
      window.removeEventListener('keydown', onKey)
      display.removeEventListener('click', onDisplay)
      motion.removeEventListener('change', onMotion)
      dotHovers.forEach(({ dot, enter, leave }) => {
        dot.removeEventListener('mouseenter', enter)
        dot.removeEventListener('mouseleave', leave)
      })
    }
  }, [rootRef, count])

  return controls
}
