import { REVEAL_SPEED as SP, prefersReducedMotion } from './animation'

/*
 * What plays as a stop of the wrapped opens (Wrapped.tsx, from useStops' onApproach): its numbers roll
 * in and its bars grow. Stops the visitor has left are reset once they rest elsewhere, so coming back
 * replays them. Elements are identified by data-* attributes:
 *   data-roll + data-final                   number that counts up from zero to its final value
 *   data-roll-suspense = "true"              on data-roll, the slower, held-longer variant
 *   data-roll-cycle = "2023,2025,2026"       on data-roll, roll in with "le cran" — only the digits that
 *                                             differ slide — instead of a plain count-up (departure: the
 *                                             year); with several values it keeps looping through them
 *   data-bar = percentage                    bar that grows (its width; its height with data-bar-axis="y")
 * Styles are set by hand on the DOM: they don't appear in the JSX, so React doesn't overwrite them.
 */

const rolling = new WeakMap<HTMLElement, number>()

/** Formats `n` with fr-FR thousands grouping (regular spaces), matching `fmtNum`'s output. */
function groupThousands(n: number): string {
  return n.toLocaleString('fr-FR').replace(/[  ]/g, ' ')
}

// Fast at first, slowing into the final value: the zeros are gone at once, and the last digits tick into place.
const easeOutQuart = (t: number) => 1 - (1 - t) ** 4

/** Counts up from 0 to the number in `final` (its digits, ignoring separators) over `duration` ms. */
function countUpTo(el: HTMLElement, final: string, duration: number, onDone?: () => void) {
  cancelAnimationFrame(rolling.get(el) ?? 0)
  const target = Number(final.replace(/\D/g, '')) || 0
  const t0 = performance.now()
  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / duration)
    el.textContent = p < 1 ? groupThousands(Math.round(target * easeOutQuart(p))) : final
    if (p < 1 && el.isConnected) rolling.set(el, requestAnimationFrame(step))
    else onDone?.()
  }
  rolling.set(el, requestAnimationFrame(step))
}

/** The digits count up from zero to the final value. */
function roll(el: HTMLElement) {
  countUpTo(el, el.dataset.final || el.textContent || '', 900 / SP)
}

const SUSPENSE_DURATION = 1300 / SP

/** Suspense variant of `roll`: same count-up, held a little longer so the number grows into view. */
function rollSuspense(el: HTMLElement) {
  countUpTo(el, el.dataset.final || el.textContent || '', SUSPENSE_DURATION)
}

// "Le cran" (mockup 3A): only the digits that actually change move, each sliding down from above into
// its slot with a light bounce. Digits are animated right to left, each one a beat behind the last, so a
// multi-digit change (e.g. a decade rollover) reads as a small cascade instead of every digit snapping at
// once. Non-changing digits are left untouched.
const CYCLE_ROLL_MS = 620 / SP // duration of a single digit's slide
const CYCLE_STAGGER_MS = 110 / SP // extra delay per further (more significant) digit changing alongside it
const CYCLE_HOLD_MS = 260 / SP // pause after a year has settled before rolling to the next
const cycleTimers = new WeakMap<HTMLElement, number>()
const cycleGen = new WeakMap<HTMLElement, number>()
const cycleSlots = new WeakMap<HTMLElement, HTMLElement[]>()

/** Stops a running `rollCycle` on `el`, if any (used both to switch year and on screen exit). */
function stopCycle(el: HTMLElement) {
  cycleGen.set(el, (cycleGen.get(el) ?? 0) + 1)
  cancelAnimationFrame(rolling.get(el) ?? 0)
  clearTimeout(cycleTimers.get(el))
  el.getAnimations({ subtree: true }).forEach((a) => a.cancel())
  if (cycleSlots.has(el)) {
    cycleSlots.delete(el)
    el.style.display = ''
    el.style.height = ''
  }
}

function cycleDigit(ch: string): HTMLSpanElement {
  const span = document.createElement('span')
  span.textContent = ch
  span.style.cssText = 'display:block;height:1em;line-height:1;'
  return span
}

/** Builds one slot per character of `value`, each clipping its own vertical strip of digits. */
function buildCycleSlots(el: HTMLElement, value: string): HTMLElement[] {
  el.textContent = ''
  el.style.display = 'flex'
  el.style.height = '1em'
  const slots = [...value].map((ch) => {
    // clip-path (not overflow:hidden) so only the top/bottom are clipped: the big, tightly tracked
    // digits of the teaser bleed slightly into their neighbour's box, and overflow:hidden would cut
    // that bleed off at the slot's own edges.
    const slot = document.createElement('span')
    slot.style.cssText = 'display:block;position:relative;height:1em;clip-path:inset(0 -30% 0 -30%);'
    const strip = document.createElement('span')
    strip.style.display = 'block'
    strip.appendChild(cycleDigit(ch))
    slot.appendChild(strip)
    el.appendChild(slot)
    return slot
  })
  cycleSlots.set(el, slots)
  return slots
}

/** Slides every digit that differs between `prev` and `next` into place. Returns how many digits moved. */
function stepRoll(slots: HTMLElement[], prev: string, next: string): number {
  const changed: number[] = []
  for (let i = prev.length - 1; i >= 0; i--) if (prev[i] !== next[i]) changed.push(i)
  changed.forEach((charIndex, k) => {
    const slot = slots[charIndex]
    slot.getAnimations({ subtree: true }).forEach((a) => a.cancel())
    const strip = document.createElement('span')
    strip.style.cssText = 'display:block;position:relative;will-change:transform;'
    const nextEl = cycleDigit(next[charIndex])
    const prevEl = cycleDigit(prev[charIndex])
    // The outgoing digit is taken out of flow so only the incoming one sizes the slot, from the first
    // frame to the last. Otherwise the slot briefly shrink-wraps around whichever glyph is wider while
    // both are present, then snaps to the narrower one the instant the slide ends — the digits visibly
    // drifting closer together right after they'd already settled.
    prevEl.style.cssText += 'position:absolute;top:1em;left:0;'
    strip.appendChild(nextEl)
    strip.appendChild(prevEl)
    slot.textContent = ''
    slot.appendChild(strip)
    const anim = strip.animate([{ transform: 'translateY(-1em)' }, { transform: 'translateY(0)' }], {
      duration: CYCLE_ROLL_MS,
      delay: k * CYCLE_STAGGER_MS,
      easing: 'cubic-bezier(.3,1.35,.45,1)',
      fill: 'both',
    })
    anim.onfinish = () => {
      slot.textContent = ''
      slot.appendChild(cycleDigit(next[charIndex]))
    }
  })
  return changed.length
}

/**
 * Rolls in `data-roll-cycle`'s values with "le cran". A single value (teaser: a period spanning one
 * year) plays the reveal once and settles; several (teaser: the years covered) keep looping through them.
 */
function rollCycle(el: HTMLElement) {
  const years = (el.dataset.rollCycle || '').split(',').filter(Boolean)
  if (years.length === 0) return roll(el)
  stopCycle(el)
  const gen = (cycleGen.get(el) ?? 0) + 1
  cycleGen.set(el, gen)
  let current = years[0].replace(/\d/g, '0')
  const slots = buildCycleSlots(el, current)
  let index = 0
  const step = () => {
    if (cycleGen.get(el) !== gen || !el.isConnected) return
    const next = years[index]
    el.dataset.final = next
    const changed = stepRoll(slots, current, next)
    current = next
    index = (index + 1) % years.length
    if (years.length < 2) return
    const stepDuration = CYCLE_ROLL_MS + CYCLE_STAGGER_MS * Math.max(0, changed - 1) + CYCLE_HOLD_MS
    cycleTimers.set(el, window.setTimeout(step, stepDuration))
  }
  step()
}


const BAR_EASE = 'cubic-bezier(.16,.84,.26,1)'

function setBar(bar: HTMLElement, on: boolean, i: number) {
  const prop = bar.dataset.barAxis === 'y' ? 'height' : 'width'
  bar.style.transition = on && !prefersReducedMotion() ? `${prop} ${0.9 / SP}s ${BAR_EASE} ${(0.07 * i) / SP}s` : 'none'
  bar.style[prop] = on ? `${bar.dataset.bar}%` : '0%'
}

/** Plays a stop's reveals: numbers roll, bars grow. */
export function playPanel(panel: HTMLElement): void {
  panel.querySelectorAll<HTMLElement>('[data-bar]').forEach((bar, i) => setBar(bar, true, i))
  panel.querySelectorAll<HTMLElement>('[data-roll]').forEach((node) => {
    if (prefersReducedMotion()) {
      stopCycle(node)
      node.textContent = node.dataset.final || ''
    } else if (node.dataset.rollCycle) rollCycle(node)
    else (node.dataset.rollSuspense === 'true' ? rollSuspense : roll)(node)
  })
}

/** Puts a stop back to its initial state (zeroed numbers, empty bars), ready to play again. */
export function resetPanel(panel: HTMLElement): void {
  panel.querySelectorAll<HTMLElement>('[data-bar]').forEach((bar, i) => setBar(bar, false, i))
  panel.querySelectorAll<HTMLElement>('[data-roll]').forEach((node) => {
    stopCycle(node)
    cancelAnimationFrame(rolling.get(node) ?? 0)
    node.textContent = (node.dataset.final || '').replace(/\d/g, '0')
  })
}
