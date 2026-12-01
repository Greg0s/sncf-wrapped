import { describe, expect, it } from 'vitest'
import { STOPS, approachingStop, arrival, cubicBezier, itemLift, itemProgress, rideEase, mixHex, panelFrame, popProgress, stationY } from './stops'

const N = STOPS.length

describe('stationY', () => {
  it('is continuous where its pieces meet', () => {
    for (const t of [0, 1]) expect(stationY(t - 1e-9, 120, 600, 16)).toBeCloseTo(stationY(t + 1e-9, 120, 600, 16), 4)
  })
  it('puts the current station at the top and the next one at the bottom', () => {
    expect(stationY(0, 120, 600, 16)).toBe(120)
    expect(stationY(1, 120, 600, 16)).toBe(600)
  })
})

describe('panelFrame', () => {
  it('shows only the current section when settled on a stop', () => {
    for (let k = 0; k < N; k++) {
      const visible = STOPS.map((_, i) => panelFrame(i, k).visible)
      expect(visible.filter(Boolean)).toHaveLength(1)
      expect(visible[k]).toBe(true)
      const f = panelFrame(k, k)
      expect(f).toMatchObject({ open: 1, depth: 0, bubble: null })
    }
  })
  it('opens the next section and pushes back the current one in step with the scroll', () => {
    const next = panelFrame(2, 1.5)
    const current = panelFrame(1, 1.5)
    expect(next.open).toBeCloseTo(0.5)
    expect(next.bubble).toBeGreaterThan(0)
    expect(current.depth).toBeCloseTo(0.5)
  })
  it('grows the bubble monotonically and fades its flat colour as it opens', () => {
    let [radius, tint] = [-1, 2]
    for (let p = 0; p <= 1; p += 0.05) {
      const f = panelFrame(1, p)
      expect(f.bubble!).toBeGreaterThanOrEqual(radius)
      expect(f.tint).toBeLessThanOrEqual(tint)
      ;[radius, tint] = [f.bubble!, f.tint]
    }
  })
})

describe('itemProgress', () => {
  it('lands every element by the time the section is open', () => {
    for (let n = 0; n < 8; n++) expect(itemProgress(1, n)).toBe(1)
    expect(itemProgress(0.4, 0)).toBe(0)
  })
})

describe('arrival', () => {
  it('keeps the display before the terminus and the button at it', () => {
    expect(arrival(N - 2, N)).toEqual({ display: 1, line: 0, button: 0 })
    expect(arrival(N - 1, N)).toEqual({ display: 0, line: 1, button: 1 })
  })
  it('never shows the display and the button together', () => {
    for (let p = N - 2; p <= N - 1; p += 0.01) {
      const a = arrival(p, N)
      expect(a.display * a.button).toBe(0)
    }
  })
})

describe('mixHex', () => {
  it('returns each end colour at 0 and 1', () => {
    expect(mixHex('#000000', '#FFFFFF', 0)).toBe('rgb(0, 0, 0)')
    expect(mixHex('#000000', '#FFFFFF', 1)).toBe('rgb(255, 255, 255)')
    expect(mixHex('#000000', '#FFFFFF', 0.5)).toBe('rgb(128, 128, 128)')
  })
})

describe('popProgress', () => {
  it('starts small at the headline and lands at full size', () => {
    const start = popProgress(0.5, 0)
    expect(start.t).toBe(0)
    expect(start.scale).toBeCloseTo(0.2)
    const end = popProgress(1, 2)
    expect(end.t).toBe(1)
    expect(end.scale).toBeCloseTo(1)
  })
  it('overshoots a little on the way', () => {
    const peak = Math.max(...Array.from({ length: 101 }, (_, i) => popProgress(i / 100, 0).scale))
    expect(peak).toBeGreaterThan(1.02)
    expect(peak).toBeLessThan(1.15)
  })
})

describe('approachingStop', () => {
  it('reaches the stop ahead once it is open enough, before the ride ends', () => {
    expect(approachingStop(0.3, 0.2)).toBe(0) // the next stop has barely started opening
    expect(approachingStop(0.45, 0.4)).toBe(1)
    expect(approachingStop(2.5, 2.4)).toBe(3)
  })
  it('works the same way going back', () => {
    expect(approachingStop(2.7, 2.8)).toBe(3)
    expect(approachingStop(2.55, 2.6)).toBe(2)
  })
  it('at rest, is the nearest stop', () => {
    expect(approachingStop(2, 2)).toBe(2)
    expect(approachingStop(1.4, 1.4)).toBe(1)
  })
})

describe('rideEase', () => {
  it('runs from 0 to 1 without going back', () => {
    expect(rideEase(0)).toBe(0)
    expect(rideEase(1)).toBe(1)
    let prev = 0
    for (let i = 1; i <= 100; i++) {
      const v = rideEase(i / 100)
      expect(v).toBeGreaterThanOrEqual(prev - 1e-9)
      prev = v
    }
  })
  it('is mostly there past the middle, so the landing is long and soft', () => {
    expect(rideEase(0.5)).toBeGreaterThan(0.6)
  })
  it('matches the CSS ease curve', () => {
    expect(cubicBezier(0.25, 0.1, 0.25, 1)(0.5)).toBeCloseTo(0.8024, 3)
  })
})

describe('itemLift', () => {
  it('starts low, overshoots a little, and settles at 0', () => {
    expect(itemLift(0, 0)).toBeCloseTo(22)
    expect(itemLift(1, 0)).toBe(0)
    const mins = Array.from({ length: 50 }, (_, i) => itemLift(0.5 + i * 0.01, 0))
    expect(Math.min(...mins)).toBeLessThan(0)
    expect(Math.min(...mins)).toBeGreaterThan(-4)
  })
})
