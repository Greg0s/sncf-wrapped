import { STAR_HUB, type DisplayData, type KmCopy, type SectionMeta, type WrappedView } from '../../../lib/wrapped'
import { GlobeSticker, PinSticker, SmallSuitcaseSticker } from '../../Stickers'
import { Collage, WStop, placed } from '../parts'
import { Roll } from '../Roll'

// The star's slots are laid out for a tall frame (star.ts); here it's drawn wide, around the same hub.
const W = 300
const H = 200
const X = (x: number) => W / 2 + (x - STAR_HUB.x) * 1.45
const Y = (y: number) => H / 2 + 6 + (y - STAR_HUB.y) * 0.92

/** Kilometres: the distance, how far around the Earth that is, and a star of the home city's trips. */
export function Kilometers({ d, copy, star, meta, index }: { d: DisplayData; copy: KmCopy; star: WrappedView['star']; meta: SectionMeta; index: number }) {
  const hasStar = star.hubName !== '' && star.spokes.length > 0
  return (
    <WStop index={index} accent={meta.accent!}>
      <div className="pn-txt">
        <div className="pn-eyebrow" data-item="">
          {meta.label}
        </div>
        <Collage>
          <GlobeSticker {...placed({ main: true, w: 104, right: -68, top: -136, rot: 10, fx: -80, fy: 55 })} />
          <SmallSuitcaseSticker {...placed({ w: 60, right: -50, top: 176, rot: -10, fx: -80, fy: -10 })} />
          <PinSticker {...placed({ w: 30, left: -60, top: -28, rot: -14, fx: 40, fy: 20 })} />
        </Collage>
        <div className="w-num" data-item="">
          <Roll final={d.km} suspense className="w-big" />
          <span className="w-unit">km</span>
        </div>
        <h2 className="w-h2" data-item="">
          {copy.headline}
        </h2>
        {copy.lead && (
          <p className="w-lead" data-item="">
            {copy.lead}
          </p>
        )}
        <div className="w-chips" data-item="">
          {copy.chips.map((c) => (
            <span key={c}>{c}</span>
          ))}
        </div>
        {!hasStar && (
          <p className="w-note" data-item="">
            {copy.caption}
          </p>
        )}
      </div>
      {hasStar && (
        <div className="pn-vis" data-item="">
          <figure className="w-card">
            <svg className="w-star" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Tes trajets depuis ${star.hubName} : ${star.spokes.map((s) => s.name).join(', ')}`}>
              {star.spokes.map((s) => (
                <path
                  key={s.draw}
                  d={`M${X(STAR_HUB.x)} ${Y(STAR_HUB.y)} L${X(s.slot.end.x)} ${Y(s.slot.end.y)}`}
                  stroke="var(--acc)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  opacity=".75"
                />
              ))}
              {star.spokes.map((s) => (
                <circle key={s.draw} cx={X(s.slot.end.x)} cy={Y(s.slot.end.y)} r="5" fill="#F1F4F7" />
              ))}
              <circle cx={X(STAR_HUB.x)} cy={Y(STAR_HUB.y)} r="9" fill="#111622" stroke="#F1F4F7" strokeWidth="3" />
              {star.spokes.map((s) => (
                <text key={s.draw} x={X(s.slot.label.x)} y={Y(s.slot.label.y)} textAnchor={s.slot.label.anchor}>
                  {s.name}
                </text>
              ))}
              <text className="is-hub" x={X(STAR_HUB.x) + 16} y={Y(STAR_HUB.y) + 4}>
                {star.hubName}
              </text>
            </svg>
            <figcaption>{copy.caption}</figcaption>
          </figure>
        </div>
      )}
    </WStop>
  )
}
