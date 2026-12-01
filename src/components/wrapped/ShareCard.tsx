import type { CSSProperties, Ref } from 'react'
import { css } from '../../lib/css'
import type { WrappedView } from '../../lib/wrapped'
import { Logo } from '../Logo'
import { FranceMap } from './FranceMap'

/*
 * The shareable card, in its three formats. Laid out at its preview size (`w` × `h`) and exported at
 * 1080 px wide by Recap (html-to-image): every style here is inline or plain, so the export matches.
 * Its top band takes the period's accent; each heading takes the pastel of the screen it sums up.
 */

export const FORMATS = [
  { key: 'story', label: 'Story', dims: '1080 × 1920', w: 320, h: 569, iconW: 8, iconH: 14, exportW: 1080, exportH: 1920 },
  { key: 'wide', label: '4:5', dims: '1080 × 1350', w: 400, h: 500, iconW: 11, iconH: 13.75, exportW: 1080, exportH: 1350 },
  { key: 'square', label: 'Carré', dims: '1080 × 1080', w: 400, h: 400, iconW: 11, iconH: 11, exportW: 1080, exportH: 1080 },
] as const

export type Format = (typeof FORMATS)[number]

const HEADS = { cities: '#B5B5FE', routes: '#8DE8FD', km: '#7BBFFC', budget: '#E39BFD' }

function Heading({ color, children, gap = 10 }: { color: string; children: string; gap?: number }) {
  return (
    <div
      style={css(
        `display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; white-space: nowrap; margin-bottom: ${gap}px; color: ${color};`,
      )}
    >
      <span style={css(`width: 6px; height: 6px; border-radius: 50%; background: ${color}; flex: 0 0 auto;`)} />
      {children}
    </div>
  )
}

function Rows({ rows, gap }: { rows: WrappedView['cardCities']; gap: number }) {
  return (
    <div style={css(`display: flex; flex-direction: column; gap: ${gap}px;`)}>
      {rows.map((r) => (
        <div key={r.n} style={css(`display: flex; align-items: baseline; gap: 6px;`)}>
          <span style={css(`flex: 0 0 auto; width: 22px; font-size: 12px; font-weight: 700; color: #6C768A;`)}>{r.n}</span>
          <span
            style={css(
              `flex: 1 1 auto; min-width: 0; font-size: 16px; font-weight: 700; letter-spacing: -.02em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;`,
            )}
          >
            {r.name}
          </span>
        </div>
      ))}
    </div>
  )
}

function Ghost({ text, size, at }: { text: string; size: number; at: string }) {
  return (
    <div style={css(`position: absolute; ${at}; font-size: ${size}px; font-weight: 800; letter-spacing: -.07em; line-height: .78; color: rgba(14,18,25,.13);`)}>
      {text}
    </div>
  )
}

function Footer({ period }: { period: string }) {
  return (
    <div
      style={css(
        `flex: 0 0 auto; margin-top: auto; padding: 12px 20px 14px; border-top: 1px solid rgba(241,244,247,.12); display: flex; align-items: center; justify-content: space-between; gap: 10px;`,
      )}
    >
      <div style={css(`display: flex; align-items: center; gap: 9px; min-width: 0;`)}>
        <Logo size={24} />
        <div style={css(`min-width: 0;`)}>
          <div style={css(`font-size: 14px; font-weight: 800; letter-spacing: -.025em; line-height: 1.1; white-space: nowrap;`)}>SNCF Wrapped</div>
          <div style={css(`font-size: 10px; color: #8A93A6; line-height: 1.2;`)}>{period}</div>
        </div>
      </div>
      <span style={css(`flex: 0 0 auto; font-size: 9px; font-weight: 600; color: #8A93A6; white-space: nowrap;`)}>sncfwrapped.mintymoon.app</span>
    </div>
  )
}

export function ShareCard({ view, format, cardRef, style }: { view: WrappedView; format: Format; cardRef?: Ref<HTMLDivElement>; style?: CSSProperties }) {
  const { d, franceMap, cardCities, cardRoutes } = view
  const story = format.key === 'story'
  const square = format.key === 'square'
  const band = { story: 262, wide: 208, square: 156 }[format.key]
  const ghost = { story: 126, wide: 104, square: 96 }[format.key]
  const map = { story: [208, 1.45], wide: [168, 1.4], square: [132, 1.5] }[format.key]
  const cols = story ? `grid-template-columns: 106px 160px; justify-content: center; gap: 12px;` : `grid-template-columns: 1fr 1.18fr; gap: 20px;`
  const bigNum = story ? 29 : 34
  return (
    <div
      ref={cardRef}
      style={{
        ...css(`width: ${format.w}px; height: ${format.h}px; background: #0E1219; color: #F1F4F7; border-radius: 24px; overflow: hidden; display: flex; flex-direction: column;`),
        ...style,
      }}
    >
      <div
        style={css(
          `position: relative; flex: 0 0 auto; height: ${band}px; overflow: hidden; display: flex; align-items: center; justify-content: ${square ? 'space-between' : 'center'}; gap: 18px; padding: 0 ${square ? 22 : 0}px;`,
        )}
      >
        <div style={css(`position: absolute; inset: 0; background: var(--ac);`)} />
        <Ghost text={d.bigA} size={ghost} at={`left: -10px; top: ${square ? -10 : story ? -16 : -12}px`} />
        <Ghost text={d.bigB} size={ghost} at={`right: -12px; bottom: ${square ? -18 : story ? -26 : -20}px`} />
        <div style={css(`position: relative; flex: 0 0 auto; width: ${map[0]}px; height: ${map[0]}px; display: flex; align-items: center; justify-content: center; overflow: hidden;`)}>
          <FranceMap lineColor="#FFFFFF" scale={map[1]} model={franceMap} style={css('width: 100%; height: 100%;')} />
        </div>
        {square && (
          <div style={css(`position: relative; display: flex; flex-direction: column; align-items: flex-end; gap: 18px; text-align: right; color: #0E1219;`)}>
            {[
              ['Kilomètres', d.cardKm],
              ['Budget', `${d.cardEur} €`],
            ].map(([label, value]) => (
              <div key={label} style={css(`display: flex; flex-direction: column; gap: 3px;`)}>
                <div style={css(`font-size: 11px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; opacity: .65;`)}>{label}</div>
                <div style={css(`font-size: 34px; font-weight: 800; letter-spacing: -.045em; line-height: .9;`)}>{value}</div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div
        style={css(
          `flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; justify-content: ${square ? 'center' : 'space-evenly'}; gap: ${story ? 26 : 22}px; padding: ${story ? '24px 20px' : square ? '16px 22px' : '20px 22px'};`,
        )}
      >
        <div style={css(`display: grid; ${cols} align-items: start;`)}>
          <div style={css(`min-width: 0;`)}>
            <Heading color={HEADS.cities}>Top villes</Heading>
            <Rows rows={cardCities} gap={story ? 9 : 7} />
          </div>
          <div style={css(`min-width: 0;`)}>
            <Heading color={HEADS.routes}>Top trajets</Heading>
            <Rows rows={cardRoutes} gap={story ? 9 : 7} />
          </div>
        </div>
        {!square && (
          <div style={css(`display: grid; ${cols}`)}>
            <div style={css(`min-width: 0;`)}>
              <Heading color={HEADS.km} gap={5}>
                Kilomètres
              </Heading>
              <div style={css(`font-size: ${bigNum}px; font-weight: 800; letter-spacing: -.045em; line-height: .9; white-space: nowrap;`)}>{d.cardKm}</div>
            </div>
            <div style={css(`min-width: 0;`)}>
              <Heading color={HEADS.budget} gap={5}>
                Budget
              </Heading>
              <div style={css(`font-size: ${bigNum}px; font-weight: 800; letter-spacing: -.045em; line-height: .9; white-space: nowrap;`)}>{d.cardEur} €</div>
            </div>
          </div>
        )}
      </div>
      <Footer period={d.period} />
    </div>
  )
}
