/*
 * Hand-drawn stickers for the landing stops: flat pastel shapes, an ink outline, and a light die-cut edge
 * so they read on the dark background (each silhouette is first drawn with a thick light stroke, then the
 * artwork on top). Purely decorative, hidden from assistive technology. Layout in landing.css (`.sticker`).
 */

const INK = '#0E1219'
const PAPER = '#F1F4F7'

/** "Aller simple, destination : ton récap", stamped. */
export function TicketSticker() {
  const body = 'M14 8 H206 a8 8 0 0 1 8 8 V42 a13 13 0 0 0 0 26 V94 a8 8 0 0 1 -8 8 H14 a8 8 0 0 1 -8 -8 V68 a13 13 0 0 0 0 -26 V16 a8 8 0 0 1 8 -8 Z'
  return (
    <svg className="sticker sticker-ticket" viewBox="0 0 220 110" aria-hidden="true" data-item="">
      <path d={body} fill={PAPER} stroke={PAPER} strokeWidth="10" strokeLinejoin="round" />
      <path d={body} fill="#8DE8FD" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M158 14 V96" stroke={INK} strokeWidth="2" strokeDasharray="4 5" strokeLinecap="round" />
      <text x="24" y="34" fill={INK} fontSize="10" fontWeight="700" letterSpacing=".08em">ALLER SIMPLE</text>
      <text x="24" y="62" fill={INK} fontSize="22" fontWeight="800" letterSpacing="-.03em">TON RÉCAP</text>
      <text x="24" y="84" fill={INK} fontSize="10" fontWeight="600" opacity=".7">Voiture 12 · Place 47</text>
      <text x="186" y="40" fill={INK} fontSize="9" fontWeight="700" textAnchor="middle" opacity=".7">VOIE</text>
      <text x="186" y="74" fill={INK} fontSize="30" fontWeight="800" textAnchor="middle">B</text>
      <g transform="rotate(-14 128 30)" opacity=".9">
        <circle cx="128" cy="30" r="21" fill="none" stroke="#C45FE8" strokeWidth="2.5" />
        <circle cx="128" cy="30" r="16.5" fill="none" stroke="#C45FE8" strokeWidth="1.2" />
        <text x="128" y="32.5" fill="#C45FE8" fontSize="6.4" fontWeight="800" textAnchor="middle" letterSpacing=".04em">COMPOSTÉ</text>
      </g>
    </svg>
  )
}

/** A suitcase covered in travel stickers. */
export function SuitcaseSticker() {
  return (
    <svg className="sticker sticker-suitcase" viewBox="0 0 160 160" aria-hidden="true" data-item="">
      <g fill={PAPER} stroke={PAPER} strokeWidth="10" strokeLinejoin="round">
        <rect x="56" y="10" width="48" height="34" rx="12" />
        <rect x="12" y="34" width="136" height="110" rx="18" />
        <circle cx="40" cy="148" r="6" />
        <circle cx="120" cy="148" r="6" />
      </g>
      <path d="M62 36 V22 a6 6 0 0 1 6 -6 H92 a6 6 0 0 1 6 6 V36" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      <circle cx="40" cy="148" r="6" fill={INK} />
      <circle cx="120" cy="148" r="6" fill={INK} />
      <rect x="12" y="34" width="136" height="110" rx="18" fill="#E39BFD" stroke={INK} strokeWidth="3" />
      <rect x="38" y="34" width="12" height="110" fill={INK} opacity=".16" />
      <rect x="110" y="34" width="12" height="110" fill={INK} opacity=".16" />
      <g transform="rotate(-10 80 82)">
        <circle cx="80" cy="82" r="22" fill="#8DE8FD" stroke={INK} strokeWidth="2.5" />
        <path d="M64 90 C 70 90, 72 74, 80 76 C 86 78, 84 88, 78 86 C 72 84, 78 70, 96 72" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      </g>
      <g transform="rotate(8 110 118)">
        <rect x="88" y="106" width="46" height="24" rx="4" fill={PAPER} stroke={INK} strokeWidth="2" />
        <text x="111" y="122" fill={INK} fontSize="10" fontWeight="800" textAnchor="middle" letterSpacing=".04em">MRS</text>
      </g>
      <g transform="rotate(-6 36 112)">
        <rect x="18" y="100" width="38" height="22" rx="11" fill="#7BBFFC" stroke={INK} strokeWidth="2" />
        <text x="37" y="115" fill={INK} fontSize="9" fontWeight="800" textAnchor="middle">LYS</text>
      </g>
    </svg>
  )
}

/** A takeaway coffee from the bar car, still steaming. */
export function CoffeeSticker() {
  const cup = 'M26 54 H94 L86 140 Q85 148 77 148 H43 Q35 148 34 140 Z'
  return (
    <svg className="sticker sticker-coffee" viewBox="0 0 120 160" aria-hidden="true" data-item="">
      <g className="sticker-steam" fill="none" stroke={PAPER} strokeWidth="3" strokeLinecap="round" opacity=".7">
        <path d="M48 26 C 42 18, 54 12, 48 4" />
        <path d="M68 28 C 62 20, 74 14, 68 6" />
      </g>
      <g fill={PAPER} stroke={PAPER} strokeWidth="10" strokeLinejoin="round">
        <rect x="32" y="32" width="56" height="14" rx="5" />
        <rect x="18" y="42" width="84" height="16" rx="6" />
        <path d={cup} />
      </g>
      <path d={cup} fill="#B5B5FE" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M30 82 H90 L87 116 H33 Z" fill="#7BBFFC" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <text x="60" y="104" fill={INK} fontSize="13" fontWeight="800" textAnchor="middle" letterSpacing=".08em">BAR</text>
      <rect x="32" y="32" width="56" height="14" rx="5" fill="#DCE3EC" stroke={INK} strokeWidth="3" />
      <rect x="18" y="42" width="84" height="16" rx="6" fill="#DCE3EC" stroke={INK} strokeWidth="3" />
    </svg>
  )
}
