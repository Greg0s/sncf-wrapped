import type { ReactNode } from 'react'
import { linkClick, pathOf } from '../lib/routes'

/** "Retour" to the landing, top left of a page. */
export function BackLink({ backHome }: { backHome: () => void }) {
  return (
    <a href={pathOf('landing')} onClick={linkClick(backHome)} className="page-back">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M15 18l-6-6 6-6" />
      </svg>
      Retour
    </a>
  )
}

/**
 * Top of a page (data request, legal): its station on the rail at the eyebrow, the title, an optional
 * lead and sticker. The rail is drawn from the eyebrow (pages.css), so it always meets it.
 */
export function PageIntro({ eyebrow, title, lead, sticker }: { eyebrow: string; title: string; lead?: ReactNode; sticker?: ReactNode }) {
  return (
    <header className="page-intro">
      {sticker}
      <div className="page-eyebrow">
        <i aria-hidden="true" />
        {eyebrow}
      </div>
      <h1>{title}</h1>
      {lead && <p>{lead}</p>}
    </header>
  )
}

/** "Projet non officiel, par Greg", and whatever else a page adds (e.g. the legal link). */
export function PageFoot({ children }: { children?: ReactNode }) {
  return (
    <footer className="page-foot">
      <span>
        Projet non officiel, par{' '}
        <a href="https://gregoiretinn.es" target="_blank" rel="noopener noreferrer">
          Greg
        </a>
      </span>
      {children}
    </footer>
  )
}
