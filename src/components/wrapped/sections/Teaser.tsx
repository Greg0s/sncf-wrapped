import type { TeaserCopy } from '../../../lib/wrapped'
import { TicketSticker } from '../../Stickers'
import { WStop } from '../parts'
import { Roll } from '../Roll'

// The departure's own line (phones): it enters from below the bottom edge and leaves past the right one.
const LOOP = 'M40 330 C 55 230, 110 170, 165 185 C 228 202, 205 262, 162 248 C 112 232, 140 128, 205 108 C 250 94, 290 96, 360 52'

/** Departure: the year (or the years) in big, and a ticket for the trip. */
export function Teaser({ copy, accent, index }: { copy: TeaserCopy; accent: string; index: number }) {
  return (
    <WStop index={index} accent={accent} className="w-depart">
      <div className="pn-txt">
        <div className="pn-eyebrow" data-item="">
          {copy.eyebrow}
        </div>
        <div className="w-year" data-item="">
          {/* The year, or the number of years, rolls in digit by digit ("le cran"). */}
          <Roll final={copy.big} cycle={[copy.big]} />
          {copy.bigUnit && <small> {copy.bigUnit}</small>}
        </div>
        <h1 className="w-hero" data-item="">
          {copy.title}
        </h1>
        <p className="w-lead" data-item="">
          {copy.lead}
        </p>
      </div>
      <div className="pn-vis">
        <TicketSticker className="w-ticket" width={214} data={{ 'data-pop': '', 'data-fx': -60, 'data-fy': -70 }} {...copy.ticket} />
      </div>
      <svg className="pn-loop w-loop" data-loop="" viewBox="0 0 300 280" aria-hidden="true">
        <path d={LOOP} />
      </svg>
    </WStop>
  )
}
