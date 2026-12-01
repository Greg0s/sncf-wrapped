import type { SectionMeta, WrappedView } from '../../../lib/wrapped'
import { HeartSticker, ReturnSticker, TrainSticker } from '../../Stickers'
import { Collage, WStop, placed } from '../parts'

/** Favourite routes: the one taken most, then the next ones. */
export function Routes({ copy, meta, index }: { copy: WrappedView['routes']; meta: SectionMeta; index: number }) {
  return (
    <WStop index={index} accent={meta.accent!}>
      <div className="pn-txt">
        <div className="pn-eyebrow" data-item="">
          {meta.label}
        </div>
        <Collage>
          <TrainSticker {...placed({ main: true, w: 92, right: -60, top: -100, rot: -8, fx: -80, fy: 55 })} />
          <HeartSticker {...placed({ w: 52, right: -66, top: 150, rot: 10, fx: -80, fy: -10 })} />
          <ReturnSticker {...placed({ w: 70, left: -102, top: -34, rot: -10, fx: 50, fy: 20 })} />
        </Collage>
        <h2 className="w-h2 is-big" data-item="">
          {copy.headline}
        </h2>
        <p className="w-lead" data-item="">
          {copy.lead}
        </p>
      </div>
      <div className="pn-vis" data-item="">
        <div>
          <ol className="w-routes">
            {copy.rows.map((r, i) => (
              <li key={r.label}>
                <b>{r.label}</b>
                <span>{r.count}</span>
                {i === 0 && (
                  <span className="w-rail" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                )}
              </li>
            ))}
          </ol>
          <p className="w-note">Allers et retours comptés ensemble.</p>
        </div>
      </div>
    </WStop>
  )
}
