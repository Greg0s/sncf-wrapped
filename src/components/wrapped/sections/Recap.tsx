import { toBlob, toPng } from 'html-to-image'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { SectionMeta, WrappedView } from '../../../lib/wrapped'
import { WStop } from '../parts'
import { FORMATS, ShareCard } from '../ShareCard'

// Deployed site, echoed in a shared link/text — never derived from window.location (a preview or
// local build must still point users at the real site).
const SITE_URL = 'https://sncfwrapped.mintymoon.app/'

// A horizontal swipe shorter than this is a tap or a scroll attempt, not a format change.
const SWIPE_THRESHOLD_PX = 40
// Duration of the slide between formats, in ms.
const FORMAT_SLIDE_MS = 420
const SLIDE_EASE = 'cubic-bezier(.16,.84,.26,1)'
// Space between the format toggle and the top of the card (matches .w-toggle-row's margin).
const TOGGLE_GAP_PX = 16

// The preview keeps one size whatever the format (the tallest and widest one's), so nothing around it
// moves when the format changes; the formats slide side by side in that slot.
const MAX_H = Math.max(...FORMATS.map((f) => f.h))
const MAX_W = Math.max(...FORMATS.map((f) => f.w))

// Readable filename from the displayed period ("Édition 2024" -> "edition-2024").
function slugify(text: string): string {
  const slug = text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'export'
}

/**
 * Terminus: the shareable card, its format, and the way out (download, share). The line runs on into the
 * download button (useStops' terminus line, `data-endcta`), which appears last.
 */
export function Recap({ view, meta, index }: { view: WrappedView; meta: SectionMeta; index: number }) {
  const { d } = view
  const [format, setFormat] = useState<(typeof FORMATS)[number]['key']>(FORMATS[0].key)
  const [box, setBox] = useState({ w: 0, h: 0 })
  const [downloading, setDownloading] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [shareFallback, setShareFallback] = useState<'idle' | 'copied' | 'failed'>('idle')
  const cardRef = useRef<HTMLDivElement>(null)
  const slotRef = useRef<HTMLDivElement>(null)

  const fmt = FORMATS.find((f) => f.key === format) ?? FORMATS[0]
  const formatIndex = FORMATS.findIndex((f) => f.key === fmt.key)

  // The preview fills the room left in its slot.
  useEffect(() => {
    const slot = slotRef.current
    if (!slot) return
    // The toggle sits in the slot, right on top of the card: the card gets what is left under it.
    const measure = () => {
      const row = slot.querySelector<HTMLElement>('.w-toggle-row')
      setBox({ w: slot.clientWidth, h: slot.clientHeight - (row ? row.offsetHeight + TOGGLE_GAP_PX : 0) })
    }
    const resize = new ResizeObserver(measure)
    resize.observe(slot)
    measure()
    return () => resize.disconnect()
  }, [])

  // Swipe left/right over the card to change format: the card and the toggle's thumb follow the finger.
  // The stage lets touches through to the stops' track (so a vertical swipe still moves between stops):
  // the swipe is read there, when it starts on the card. The first move decides the direction; once it is
  // horizontal, the track's vertical scroll is held off for the rest of the gesture.
  const geo = useRef({ index: 0, width: 0 })
  useEffect(() => {
    const slot = slotRef.current
    const track = slot?.closest('.stops')?.querySelector<HTMLElement>('[data-stops-track]')
    if (!slot || !track) return
    let start: { x: number; y: number; t: number } | null = null
    let axis: 'x' | 'y' | null = null
    let dx = 0
    const strip = () => slot.querySelector<HTMLElement>('[data-strip]')
    const toggle = () => slot.parentElement?.querySelector<HTMLElement>('[data-toggle]')
    const place = (offset: number, animate: boolean) => {
      const { index, width } = geo.current
      const el = strip()
      if (el) {
        el.style.transition = animate ? `transform ${FORMAT_SLIDE_MS}ms ${SLIDE_EASE}` : 'none'
        el.style.transform = `translateX(${(-index * width + offset).toFixed(1)}px)`
      }
      toggle()?.style.setProperty('--pos', String(width ? index - offset / width : index))
    }
    const onMove = (e: TouchEvent) => {
      const t = e.touches[0]
      if (!start || !t) return
      const mx = t.clientX - start.x
      const my = t.clientY - start.y
      if (!axis) {
        // Decided on the first move, while it can still be cancelled: once the browser starts scrolling,
        // the gesture is no longer ours to hold.
        if (mx === 0 && my === 0) return
        axis = Math.abs(mx) > Math.abs(my) ? 'x' : 'y'
        if (axis === 'x') slot.classList.add('is-dragging')
      }
      if (axis !== 'x') return
      e.preventDefault()
      const { index } = geo.current
      const edge = (mx > 0 && index === 0) || (mx < 0 && index === FORMATS.length - 1)
      dx = edge ? mx * 0.3 : mx
      place(dx, false)
    }
    const onEnd = (e: TouchEvent) => {
      track.removeEventListener('touchmove', onMove)
      track.removeEventListener('touchend', onEnd)
      track.removeEventListener('touchcancel', onEnd)
      const began = start
      start = null
      slot.classList.remove('is-dragging')
      if (axis !== 'x' || !began) return
      const { index, width } = geo.current
      const speed = Math.abs(dx) / Math.max(1, e.timeStamp - began.t)
      const go = Math.abs(dx) > Math.min(SWIPE_THRESHOLD_PX * 2, width * 0.25) || (Math.abs(dx) > SWIPE_THRESHOLD_PX / 2 && speed > 0.4)
      const next = go ? Math.min(FORMATS.length - 1, Math.max(0, index + (dx < 0 ? 1 : -1))) : index
      geo.current.index = next
      place(0, true)
      if (next !== index) setFormat(FORMATS[next].key)
    }
    const onStart = (e: TouchEvent) => {
      const t = e.touches[0]
      const r = slot.getBoundingClientRect()
      const inside = t && t.clientX >= r.left && t.clientX <= r.right && t.clientY >= r.top && t.clientY <= r.bottom
      if (!inside || e.touches.length > 1 || slot.closest<HTMLElement>('[data-panel]')?.style.visibility !== 'visible') return
      start = { x: t.clientX, y: t.clientY, t: e.timeStamp }
      axis = null
      dx = 0
      track.addEventListener('touchmove', onMove, { passive: false })
      track.addEventListener('touchend', onEnd)
      track.addEventListener('touchcancel', onEnd)
    }
    track.addEventListener('touchstart', onStart, { passive: true })
    return () => {
      track.removeEventListener('touchstart', onStart)
      track.removeEventListener('touchmove', onMove)
      track.removeEventListener('touchend', onEnd)
      track.removeEventListener('touchcancel', onEnd)
    }
  }, [])

  useEffect(() => {
    if (shareFallback === 'idle') return
    const t = window.setTimeout(() => setShareFallback('idle'), 2500)
    return () => window.clearTimeout(t)
  }, [shareFallback])

  const fit = box.w && box.h ? Math.max(0.3, Math.min(1.25, box.w / MAX_W, box.h / MAX_H)) : 0
  const stageW = Math.round(MAX_W * fit)
  const stageH = Math.round(MAX_H * fit)
  useEffect(() => {
    geo.current = { index: formatIndex, width: stageW }
  })

  const render = (exporter: typeof toPng | typeof toBlob) =>
    exporter(cardRef.current!, {
      canvasWidth: fmt.exportW,
      canvasHeight: fmt.exportH,
      pixelRatio: 1, // otherwise the canvas size would depend on the device's pixel ratio
      backgroundColor: '#0E1219',
      style: { transform: 'none', borderRadius: '0' }, // native size, square corners (unlike the on-screen preview)
    })

  const handleDownload = async () => {
    if (!cardRef.current || downloading) return
    setDownloading(true)
    try {
      // The font is self-hosted but may not be ready if the screen just appeared.
      await document.fonts.ready
      const dataUrl = (await render(toPng)) as string
      const link = document.createElement('a')
      link.href = dataUrl
      link.download = `sncf-wrapped-${slugify(d.period)}-${slugify(fmt.label)}.png`
      link.click()
    } catch (error) {
      console.error('Failed to generate the shareable card', error)
    } finally {
      setDownloading(false)
    }
  }

  const shareText = `Voici mon bilan sur les rails ${d.period} ! 🚄 À ton tour sur ${SITE_URL}`

  // Native share sheet (image + text + link) on phones that support it; falls back to copying the
  // text and link when the platform can't share files or has no Web Share API at all (most desktops).
  const handleShare = async () => {
    if (!cardRef.current || sharing) return
    setSharing(true)
    setShareFallback('idle')
    try {
      await document.fonts.ready
      const blob = (await render(toBlob)) as Blob | null
      const file = blob && new File([blob], `sncf-wrapped-${slugify(d.period)}.png`, { type: 'image/png' })
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: 'SNCF Wrapped', text: shareText, files: [file] })
      } else if (navigator.share) {
        await navigator.share({ title: 'SNCF Wrapped', text: shareText })
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText)
        setShareFallback('copied')
      }
    } catch (error) {
      if ((error as Error)?.name !== 'AbortError') {
        console.error('Failed to share the card', error)
        setShareFallback('failed')
      }
    } finally {
      setSharing(false)
    }
  }

  // Progress and the share fallback's result show up in place of the export size.
  const status = downloading
    ? 'Génération…'
    : sharing
      ? 'Préparation…'
      : shareFallback === 'copied'
        ? 'Lien copié !'
        : shareFallback === 'failed'
          ? 'Échec, réessaie'
          : `PNG · ${fmt.dims}`

  return (
    <WStop index={index} accent={meta.accent!} className="w-recap">
      <div className="pn-txt">
        <div className="pn-eyebrow" data-item="">
          {meta.label}
        </div>
        <h2 className="w-h2 is-big" data-item="">
          {view.recap.headline}
        </h2>
        <p className="w-lead" data-item="">
          {view.recap.lead}
        </p>
        <div className="w-share is-after">
          {/* Not a staggered item: it appears last, when the line reaches it (useStops). */}
          <div className="pn-endcta" data-endcta="">
            <div className="pn-endcta-inner w-share-row" data-endcta-inner="">
              <span className="w-dl-wrap">
                <button type="button" className="w-dl" onClick={() => void handleDownload()} disabled={downloading} data-umami-event="recap-download">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 3v12M7 11l5 5 5-5M4 20h16" />
                  </svg>
                  Télécharger
                </button>
                {/* Centred under the button, out of the flow so the terminus line still meets the button's middle. */}
                <span className="w-status" aria-live="polite">
                  {status}
                </span>
              </span>
              <button
                type="button"
                className="w-icon"
                onClick={() => void handleShare()}
                disabled={sharing}
                title="Partager"
                aria-label="Partager"
                data-umami-event="recap-share"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="pn-vis" data-item="">
        <div className="w-slot" ref={slotRef}>
          <div className="w-toggle-row">
            <div className="w-toggle" role="radiogroup" aria-label="Format de la carte" data-toggle="" style={{ '--pos': formatIndex } as CSSProperties}>
              <span className="w-toggle-thumb" aria-hidden="true" />
              {FORMATS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  role="radio"
                  aria-checked={f.key === fmt.key}
                  title={`${f.label} · ${f.dims}`}
                  onClick={() => setFormat(f.key)}
                >
                  <i style={{ width: f.iconW, height: f.iconH }} />
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          {fit > 0 && (
            <div style={{ width: stageW, height: stageH, position: 'relative' }}>
              {/* The active card's shadow, outside the clipped viewport below so it's never cut. */}
              <div
                aria-hidden="true"
                data-shadow=""
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: 0,
                  width: fmt.w * fit,
                  height: fmt.h * fit,
                  transform: 'translateX(-50%)',
                  borderRadius: 24 * fit,
                  boxShadow: `0 ${28 * fit}px ${64 * fit}px rgba(0,0,0,.55), 0 ${6 * fit}px ${16 * fit}px rgba(0,0,0,.4)`,
                  transition: `width ${FORMAT_SLIDE_MS}ms ${SLIDE_EASE}, height ${FORMAT_SLIDE_MS}ms ${SLIDE_EASE}, opacity .2s ease`,
                }}
              />
              <div style={{ width: '100%', height: '100%', overflow: 'hidden', position: 'relative' }}>
                <div
                  data-strip=""
                  style={{
                    display: 'flex',
                    width: stageW * FORMATS.length,
                    height: '100%',
                    transform: `translateX(-${formatIndex * stageW}px)`,
                    transition: `transform ${FORMAT_SLIDE_MS}ms ${SLIDE_EASE}`,
                  }}
                >
                  {FORMATS.map((f) => (
                    <div
                      key={f.key}
                      data-fmt=""
                      aria-hidden={f.key !== fmt.key || undefined}
                      style={{
                        flex: `0 0 ${stageW}px`,
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'center',
                        opacity: f.key === fmt.key ? 1 : 0,
                        transition: `opacity ${FORMAT_SLIDE_MS}ms ease`,
                      }}
                    >
                      <div style={{ width: f.w * fit, height: f.h * fit }}>
                        <ShareCard
                          view={view}
                          format={f}
                          cardRef={f.key === fmt.key ? cardRef : undefined}
                          style={{ transform: `scale(${fit})`, transformOrigin: 'top left' }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </WStop>
  )
}
