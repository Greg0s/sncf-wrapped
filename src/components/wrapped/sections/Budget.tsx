import type { BudgetCopy, DisplayData, SectionMeta } from '../../../lib/wrapped'
import { BanknoteSticker, CoinsSticker, SparkSticker } from '../../Stickers'
import { Collage, WStop, placed } from '../parts'
import { Roll } from '../Roll'

/** Budget: the total, the price of a trip, and where the money went (months, or years). */
export function Budget({ d, copy, meta, index }: { d: DisplayData; copy: BudgetCopy; meta: SectionMeta; index: number }) {
  return (
    <WStop index={index} accent={meta.accent!}>
      <div className="pn-txt">
        <div className="pn-eyebrow" data-item="">
          {meta.label}
        </div>
        <Collage>
          <CoinsSticker {...placed({ main: true, w: 104, right: -58, top: -104, rot: -8, fx: -80, fy: 55 })} />
          <BanknoteSticker {...placed({ w: 76, right: -56, top: 170, rot: 9, fx: -80, fy: -10 })} />
          <SparkSticker {...placed({ w: 32, left: -62, top: -26, rot: 0, fx: 40, fy: 20 })} />
        </Collage>
        <div className="w-num" data-item="">
          <Roll final={d.eur} suspense className="w-big" />
          <span className="w-unit">€</span>
        </div>
        <h2 className="w-h2" data-item="">
          {copy.headline}
        </h2>
        {copy.lead && (
          <p className="w-lead" data-item="">
            {copy.lead}
          </p>
        )}
      </div>
      {(copy.bars || copy.min) && (
        <div className="pn-vis" data-item="">
          <div>
            {copy.bars && copy.barsCaption && (
              <figure className="w-card">
                <div className="w-bars" aria-hidden="true">
                  {copy.bars.map((b, i) => (
                    <i key={i} className={b.peak ? 'is-peak' : undefined} data-bar={b.pct} data-bar-axis="y" />
                  ))}
                </div>
                <div className="w-bars-axis" aria-hidden="true">
                  {copy.bars.map((b, i) => (
                    <span key={i} className={b.peak ? 'is-peak' : undefined}>
                      {b.label}
                    </span>
                  ))}
                </div>
                <figcaption className="w-caption">
                  <b>{copy.barsCaption.strong}</b>
                  {copy.barsCaption.rest}
                </figcaption>
              </figure>
            )}
            {copy.min && (
              <div className="w-tile">
                <span>Ton billet le moins cher</span>
                <b>{copy.min}</b>
              </div>
            )}
          </div>
        </div>
      )}
    </WStop>
  )
}
