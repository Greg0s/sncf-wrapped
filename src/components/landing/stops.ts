/*
 * The landing's "stops": one section at a time, each opening as a bubble from its station on the line drawn
 * down the left edge. Every visual is a pure function of the scroll progress `p` (0 at the first stop, 1 at
 * the second…), so the transitions follow the finger or the wheel in both directions and nothing pops on its
 * own. This file holds that math, free of the DOM; `useStops.ts` applies it.
 */

export const clamp = (v: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, v))
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t

/** Hermite smoothstep of `x` between `a` and `b`, clamped to [0, 1]. */
export function smoothstep(a: number, b: number, x: number): number {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

export const easeInOutCubic = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/** CSS-style `cubic-bezier(x1, y1, x2, y2)` timing function, solved for x by Newton then bisection. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): (x: number) => number {
  const at = (a: number, b: number, t: number) => 3 * a * (1 - t) ** 2 * t + 3 * b * (1 - t) * t * t + t ** 3
  const slope = (a: number, b: number, t: number) => 3 * a * (1 - t) ** 2 + 6 * (b - a) * (1 - t) * t + 3 * (1 - b) * t * t
  return (x: number) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let t = x
    for (let i = 0; i < 6; i++) {
      const d = slope(x1, x2, t)
      if (Math.abs(d) < 1e-6) break
      t -= (at(x1, x2, t) - x) / d
    }
    if (t < 0 || t > 1 || Math.abs(at(x1, x2, t) - x) > 1e-4) {
      let [lo, hi] = [0, 1]
      for (let i = 0; i < 30; i++) {
        t = (lo + hi) / 2
        if (at(x1, x2, t) < x) lo = t
        else hi = t
      }
    }
    return at(y1, y2, t)
  }
}

/**
 * The ride between two stops: it pulls away briskly and spends most of its time gliding into the
 * station, so the next stop is already on screen early and the landing feels soft.
 */
export const rideEase = cubicBezier(0.6, 0, 0.12, 1)

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

/** Linear mix of two `#RRGGBB` colours, as `rgb(r, g, b)`. */
export function mixHex(a: string, b: string, t: number): string {
  const [x, y] = [channels(a), channels(b)]
  return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], clamp(t)))).join(', ')})`
}

export const INK = '#0E1219'
export const DIM = '#6C768A'

/** A stop: `name` is what the "next stop" display and the desktop line labels show, `accent` its pastel. */
export interface Stop {
  name: string
  accent: string
}

/** The landing's stops, in order. */
export const STOPS: readonly Stop[] = [
  { name: 'Départ', accent: '#8DE8FD' },
  { name: 'Spoiler', accent: '#B5B5FE' },
  { name: 'Tes réponses', accent: '#E39BFD' },
  { name: 'Mode d’emploi', accent: '#7BBFFC' },
  { name: 'Ton récap', accent: '#8DE8FD' },
]

/** Share of the station's pastel that stays in a section's background once it has fully opened. */
export const REST_TINT = 0.06

/**
 * Vertical position of a station on screen, for `t` = its index minus the scroll progress. The current
 * station (t = 0) sits at `top`; the next one waits at `bottom` and travels up as the visitor scrolls;
 * passed stations stack just above `top`, upcoming ones just below `bottom`.
 */
export function stationY(t: number, top: number, bottom: number, gap: number): number {
  if (t <= 0) return top + gap * t
  if (t <= 1) return lerp(top, bottom, easeInOutCubic(t))
  return bottom + gap * 1.8 * (t - 1)
}

export interface PanelFrame {
  /** False when the section is entirely off screen (more than one stop away). */
  visible: boolean
  /** How far the section has opened: 0 = still a station dot, 1 = fills the screen. */
  open: number
  /** How far it has receded behind the next one: 0 = in front, 1 = gone. */
  depth: number
  /** Radius of the opening bubble, as a share of the screen's diagonal; null once fully open. */
  bubble: number | null
  /** Opacity of the flat station-coloured layer over the section. */
  tint: number
}

/** State of section `i` at scroll progress `p`. */
export function panelFrame(i: number, p: number): PanelFrame {
  const t = i - p
  const visible = Math.abs(t) < 0.9999
  const open = t > 0 ? 1 - t : 1
  const depth = t < 0 ? -t : 0
  return {
    visible,
    open,
    depth,
    bubble: t > 0 ? 1.02 * open ** 1.25 : null,
    // The bubble starts in the station's colour and dilutes into the section's glow as it grows.
    tint: lerp(REST_TINT, 1, 1 - smoothstep(0.2, 0.78, open)),
  }
}

/** Entrance of the n-th content element of a section that has opened by `open`: they land one after another. */
export function itemProgress(open: number, n: number): number {
  const start = 0.5 + n * 0.08
  return smoothstep(start, Math.min(1, start + 0.32), open)
}

/** How far (px) the n-th element still sits below its place: it rises, overshoots a hair, then settles. */
export function itemLift(open: number, n: number, rise = 22): number {
  const start = 0.5 + n * 0.08
  const q = clamp((open - start) / (Math.min(1, start + 0.36) - start))
  return q >= 1 ? 0 : rise * (1 - easeOutBack(q))
}

/** Ease-out that overshoots its target by ~10 % before settling (the sticker "pop"). */
export const easeOutBack = (t: number): number => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2

/**
 * Entrance of the n-th sticker of a section that has opened by `open`: once the text has landed, it pops
 * out of the headline. `t` (0 → 1) is its travel from the headline, `scale` its size, with a small overshoot.
 */
export function popProgress(open: number, n: number): { t: number; scale: number } {
  // A collage holds at most 3 stickers (n = 0..2): the last one still lands by the time the section is open.
  const start = 0.66 + Math.min(n, 2) * 0.04
  const q = clamp((open - start) / 0.26)
  return { t: 1 - (1 - q) ** 3, scale: 0.2 + 0.8 * easeOutBack(q) }
}

/** How far a stop must be open before it counts as reached (its numbers start: Wrapped). */
export const APPROACH_OPEN = 0.4

/**
 * The stop the visitor is arriving at, from the scroll position `p` and the one before it: the stop ahead
 * once it is `APPROACH_OPEN` open, so what it shows can start before the ride ends. Moving back, the stop
 * behind counts once the one above it has closed as much. At rest, the nearest stop.
 */
export function approachingStop(p: number, prev: number): number {
  if (p > prev + 1e-4) {
    const ahead = Math.ceil(p - 1e-6)
    return ahead - p <= 1 - APPROACH_OPEN ? ahead : ahead - 1
  }
  if (p < prev - 1e-4) {
    const behind = Math.floor(p + 1e-6)
    return p - behind <= 1 - APPROACH_OPEN ? behind : behind + 1
  }
  return Math.round(p)
}

/**
 * Arrival at the terminus, from 0 (settled on the stop before it) to 1 (settled on it). The "next stop"
 * display leaves first, then the line runs on to the main button, which appears last.
 */
export function arrival(p: number, count: number): { display: number; line: number; button: number } {
  const a = clamp(p - (count - 2))
  return { display: 1 - smoothstep(0.15, 0.55, a), line: smoothstep(0.45, 1, a), button: smoothstep(0.78, 1, a) }
}
