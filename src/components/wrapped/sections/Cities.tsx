import type { SectionMeta, WrappedView } from '../../../lib/wrapped'
import { PinSticker, PostcardSticker, SparkSticker } from '../../Stickers'
import { Collage, WStop, placed } from '../parts'

/**
 * Destinations: the most visited cities, as a ranking. With a single destination there's nothing to
 * rank: its postcard becomes the visual instead (and no sticker sits in the corner).
 */
export function Cities({ copy, meta, index }: { copy: WrappedView['cities']; meta: SectionMeta; index: number }) {
  return (
    <WStop index={index} accent={meta.accent!}>
      <div className="pn-txt">
        <div className="pn-eyebrow" data-item="">
          {meta.label}
        </div>
        {!copy.single && (
          <Collage>
            <PostcardSticker city={copy.top} {...placed({ main: true, w: 120, right: -26, top: -74, rot: 8, fx: -80, fy: 55 })} />
            <PinSticker {...placed({ w: 40, right: 26, top: 96, rot: 12, fx: -60, fy: -10 })} />
            <SparkSticker {...placed({ w: 32, left: -70, top: 56, rot: 0, fx: 40, fy: 10 })} />
          </Collage>
        )}
        <h2 className="w-h2 is-big" data-item="">
          {copy.headline}
        </h2>
        <p className="w-lead" data-item="">
          {copy.lead}
        </p>
      </div>
      <div className="pn-vis" data-item="">
        {copy.single ? (
          <PostcardSticker city={copy.top} className="w-postcard" width={250} data={{ 'data-pop': '', 'data-fx': -40, 'data-fy': -60 }} />
        ) : (
          <ol className="w-rank">
            {copy.rows.map((v) => (
              <li key={v.rank}>
                <span>{v.rank}</span>
                <b>{v.name}</b>
                <span>{v.count}</span>
                <i data-bar={v.pct} />
              </li>
            ))}
          </ol>
        )}
      </div>
    </WStop>
  )
}
