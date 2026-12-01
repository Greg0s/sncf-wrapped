import type { SectionMeta, TimingCopy } from '../../../lib/wrapped'
import { ClockSticker, HourglassSticker, SparkSticker } from '../../Stickers'
import { Collage, WStop, placed } from '../parts'
import { Roll } from '../Roll'

/** Timing: how long before departure the tickets were bought. */
export function Anticipation({ copy, meta, index }: { copy: TimingCopy; meta: SectionMeta; index: number }) {
  return (
    <WStop index={index} accent={meta.accent!}>
      <div className="pn-txt">
        <div className="pn-eyebrow" data-item="">
          {meta.label}
        </div>
        <Collage>
          <ClockSticker {...placed({ main: true, w: 100, right: -60, top: -106, rot: 8, fx: -80, fy: 55 })} />
          <HourglassSticker {...placed({ w: 44, right: -50, top: 36, rot: -10, fx: -70, fy: -10 })} />
          <SparkSticker {...placed({ w: 32, left: -62, top: -26, rot: 0, fx: 40, fy: 20 })} />
        </Collage>
        <div className="w-num" data-item="">
          <Roll final={copy.days} className="w-big" />
          <span className="w-unit">{copy.unit}</span>
        </div>
        <h2 className="w-h2" data-item="">
          {copy.headline}
        </h2>
        <p className="w-lead" data-item="">
          {copy.lead}
        </p>
      </div>
      <div className="pn-vis" data-item="">
        <div>
          <figure className="w-card">
            <div className="w-lead-time" aria-hidden="true">
              <i className="is-line" />
              <i className="is-max" />
              <span>{copy.max}</span>
              <i className="is-day" />
              <span className="is-day">Jour J</span>
              {copy.avgPos > 0.04 && copy.avgPos < 0.96 && (
                <>
                  <i className="is-avg" style={{ left: `${(copy.avgPos * 100).toFixed(1)}%` }} />
                  <span className="is-avg" style={{ left: `${(copy.avgPos * 100).toFixed(1)}%` }}>
                    {copy.avg}
                  </span>
                </>
              )}
            </div>
            <div className="w-lead-ends">
              <span>Achat du billet</span>
              <span>Départ</span>
            </div>
          </figure>
          <div className="w-tiles">
            {copy.tiles.map((t) => (
              <div key={t.label}>
                <span>{t.label}</span>
                <b>{t.value}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </WStop>
  )
}
