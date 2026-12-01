import type { CSSProperties, ReactNode } from 'react'
import type { StickerProps } from '../Stickers'

/**
 * One stop of the wrapped: a full-screen section of the stops engine (landing.css `.pn`), tinted with its
 * pastel. `useStops` opens it as a bubble from its station and lands its `[data-item]` children one after
 * another; `reveal.ts` plays its numbers and bars once the visitor rests on it.
 */
export function WStop({ index, accent, className, children }: { index: number; accent: string; className?: string; children: ReactNode }) {
  return (
    <section className={`pn ${className ?? ''}`} data-panel="" style={{ '--acc': accent, zIndex: index + 1 } as CSSProperties}>
      <div className="pn-tint" data-tint="" />
      <div className="pn-ct">{children}</div>
      <div className="pn-shade" data-shade="" />
    </section>
  )
}

/**
 * Where a sticker sits. Phones show only the stop's main sticker, top right at the station's height;
 * from 761px wide every sticker of the collage is placed around the headline, from the top of the text
 * column (`right`/`left`, `top`, in px), at width `w`. `fx`/`fy`: where it pops from (towards the text).
 */
export function placed(o: {
  main?: boolean
  w: number
  right?: number
  left?: number
  top: number
  rot: number
  fx: number
  fy: number
}): Pick<StickerProps, 'className' | 'width' | 'style' | 'data'> {
  return {
    className: o.main ? 'wst is-main' : 'wst',
    width: o.main ? 88 : o.w,
    style: {
      '--dw': `${o.w}px`,
      '--dt': `${o.top}px`,
      '--dr': `${o.rot}deg`,
      '--mr': `${o.rot}deg`,
      [o.right !== undefined ? '--dx' : '--dl']: `${o.right ?? o.left ?? 0}px`,
    } as CSSProperties,
    data: { 'data-pop': '', 'data-fx': o.fx, 'data-fy': o.fy },
  }
}

/** The sticker collage of a stop, right after its eyebrow (see `placed`). */
export function Collage({ children }: { children: ReactNode }) {
  return (
    <div className="w-stk" aria-hidden="true">
      {children}
    </div>
  )
}
