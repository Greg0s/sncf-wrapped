import { useId, type CSSProperties, type ReactNode } from 'react'

/*
 * Hand-drawn stickers (landing and wrapped): flat pastel shapes with an ink outline, and the same light
 * die-cut edge all around. The edge is an SVG filter (the silhouette blurred, then thresholded into a
 * solid white margin under the artwork), so any shape gets it without being drawn twice. Its width is
 * in the artwork's units: `Sticker` scales it to the width the sticker is shown at, so every sticker has
 * the same ~2px edge on screen. Purely decorative, hidden from assistive technology.
 */

const INK = '#0E1219'
const PAPER = '#F7F3EA'
const CYAN = '#8DE8FD'
const PINK = '#E39BFD'
const BLUE = '#7BBFFC'
const LAVENDER = '#B5B5FE'
const FONT = 'Schibsted Grotesk, sans-serif'

/** Width of the white edge on screen, in px. */
const EDGE_PX = 2.1

export interface StickerProps {
  className?: string
  style?: CSSProperties
  /** Width the sticker is mostly shown at (px): sets the thickness of its white edge. */
  width: number
  /** Extra attributes for the motion (data-item, data-pop…). */
  data?: Record<`data-${string}`, string | number>
}

function Sticker({
  viewBox: [w, h],
  width,
  className,
  style,
  data,
  children,
  after,
}: StickerProps & { viewBox: [number, number]; children: ReactNode; after?: ReactNode }) {
  const id = `cut${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  return (
    <svg className={className} style={style} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" {...data}>
      <defs>
        <filter id={id} x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation={((EDGE_PX * w) / width).toFixed(2)} result="b" />
          <feComponentTransfer in="b" result="m">
            <feFuncA type="linear" slope="30" intercept="-0.5" />
          </feComponentTransfer>
          <feFlood floodColor="#F1F4F7" />
          <feComposite in2="m" operator="in" result="w" />
          <feMerge>
            <feMergeNode in="w" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g filter={`url(#${id})`} fontFamily={FONT}>
        {children}
      </g>
      {after}
    </svg>
  )
}

const TICKET_BODY = 'M14 8 H206 a8 8 0 0 1 8 8 V42 a13 13 0 0 0 0 26 V94 a8 8 0 0 1 -8 8 H14 a8 8 0 0 1 -8 -8 V68 a13 13 0 0 0 0 -26 V16 a8 8 0 0 1 8 -8 Z'

/** A train ticket. `kind` / `title` / `sub` on the left, `count` under `countLabel` on the stub. */
export function TicketSticker({
  kind,
  title,
  sub,
  countLabel,
  count,
  ...props
}: StickerProps & { kind: string; title: string; sub: string; countLabel: string; count: string }) {
  return (
    <Sticker viewBox={[220, 110]} {...props}>
      <path d={TICKET_BODY} fill={CYAN} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M152 14 V96" stroke={INK} strokeWidth="2" strokeDasharray="4 5" strokeLinecap="round" />
      <text x="24" y="34" fill={INK} fontSize="10" fontWeight="700" letterSpacing=".08em">
        {kind}
      </text>
      <text x="24" y="62" fill={INK} fontSize={title.length > 11 ? 17 : 20} fontWeight="800" letterSpacing="-.03em">
        {title}
      </text>
      <text x="24" y="84" fill={INK} fontSize="10" fontWeight="600" opacity=".7">
        {sub}
      </text>
      {/* The stub's free width runs from the dashed cut (x 152) to the notch (x 201): centred there, sized to fit. */}
      <text x="176.5" y="36" fill={INK} fontSize="8.5" fontWeight="700" textAnchor="middle" opacity=".7">
        {countLabel}
      </text>
      <text x="176.5" y="74" fill={INK} fontSize={count.length > 4 ? 14 : count.length > 3 ? 17 : count.length > 2 ? 21 : 26} fontWeight="800" textAnchor="middle">
        {count}
      </text>
    </Sticker>
  )
}

/** A suitcase covered in travel stickers (landing). */
export function SuitcaseSticker(props: StickerProps) {
  return (
    <Sticker viewBox={[160, 160]} {...props}>
      <path d="M62 36 V22 a6 6 0 0 1 6 -6 H92 a6 6 0 0 1 6 6 V36" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      <circle cx="40" cy="148" r="6" fill={INK} />
      <circle cx="120" cy="148" r="6" fill={INK} />
      <rect x="12" y="34" width="136" height="110" rx="18" fill={PINK} stroke={INK} strokeWidth="3" />
      <rect x="38" y="34" width="12" height="110" fill={INK} opacity=".16" />
      <rect x="110" y="34" width="12" height="110" fill={INK} opacity=".16" />
      <g transform="rotate(-10 80 82)">
        <circle cx="80" cy="82" r="22" fill={CYAN} stroke={INK} strokeWidth="2.5" />
        <path d="M64 90 C 70 90, 72 74, 80 76 C 86 78, 84 88, 78 86 C 72 84, 78 70, 96 72" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      </g>
      <g transform="rotate(8 110 118)">
        <rect x="88" y="106" width="46" height="24" rx="4" fill="#F1F4F7" stroke={INK} strokeWidth="2" />
        <text x="111" y="122" fill={INK} fontSize="10" fontWeight="800" textAnchor="middle" letterSpacing=".04em">
          MRS
        </text>
      </g>
      <g transform="rotate(-6 36 112)">
        <rect x="18" y="100" width="38" height="22" rx="11" fill={BLUE} stroke={INK} strokeWidth="2" />
        <text x="37" y="115" fill={INK} fontSize="9" fontWeight="800" textAnchor="middle">
          LYS
        </text>
      </g>
    </Sticker>
  )
}

/** A takeaway coffee from the bar car, still steaming (landing). The steam stays outside the die-cut edge. */
export function CoffeeSticker({ className, ...props }: StickerProps) {
  const cup = 'M26 54 H94 L86 140 Q85 148 77 148 H43 Q35 148 34 140 Z'
  return (
    <Sticker
      viewBox={[120, 160]}
      className={className}
      {...props}
      after={
        <g className="sticker-steam" fill="none" stroke="#F1F4F7" strokeWidth="3" strokeLinecap="round" opacity=".7">
          <path d="M48 26 C 42 18, 54 12, 48 4" />
          <path d="M68 28 C 62 20, 74 14, 68 6" />
        </g>
      }
    >
      <path d={cup} fill={LAVENDER} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M30 82 H90 L87 116 H33 Z" fill={BLUE} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <text x="60" y="104" fill={INK} fontSize="13" fontWeight="800" textAnchor="middle" letterSpacing=".08em">
        BAR
      </text>
      <rect x="32" y="32" width="56" height="14" rx="5" fill="#DCE3EC" stroke={INK} strokeWidth="3" />
      <rect x="18" y="42" width="84" height="16" rx="6" fill="#DCE3EC" stroke={INK} strokeWidth="3" />
    </Sticker>
  )
}

/** The Earth, with a little train on its orbit (kilometres). */
export function GlobeSticker(props: StickerProps) {
  return (
    <Sticker viewBox={[120, 120]} {...props}>
      <circle cx="60" cy="60" r="40" fill={BLUE} stroke={INK} strokeWidth="3" />
      <path d="M34 44 C 42 36, 54 40, 52 50 C 50 58, 40 56, 36 64 C 32 70, 26 62, 26 56 C 26 50, 30 47, 34 44 Z" fill={CYAN} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M66 30 C 78 30, 90 40, 92 52 C 84 56, 76 50, 72 56 C 68 62, 74 72, 66 78 C 60 70, 62 60, 58 54 C 54 46, 58 34, 66 30 Z" fill={CYAN} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M4 62 A56 18 0 0 0 94 76.3" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" transform="rotate(-18 60 62)" />
      <g transform="rotate(-18 60 62)">
        <rect x="92" y="70" width="24" height="12" rx="5" fill={PINK} stroke={INK} strokeWidth="2.4" />
        <rect x="97" y="73" width="5" height="4" rx="1" fill={INK} />
        <rect x="105" y="73" width="5" height="4" rx="1" fill={INK} />
      </g>
    </Sticker>
  )
}

/** A stack of coins and a euro (budget). */
export function CoinsSticker(props: StickerProps) {
  return (
    <Sticker viewBox={[130, 120]} {...props}>
      <ellipse cx="45" cy="98" rx="31" ry="9" fill={BLUE} stroke={INK} strokeWidth="2.6" />
      <rect x="14" y="86" width="62" height="12" fill={BLUE} />
      <ellipse cx="45" cy="86" rx="31" ry="9" fill={CYAN} stroke={INK} strokeWidth="2.6" />
      <path d="M14 86 V98 M76 86 V98" stroke={INK} strokeWidth="2.6" />
      <ellipse cx="45" cy="76" rx="31" ry="9" fill={BLUE} stroke={INK} strokeWidth="2.6" />
      <rect x="14" y="66" width="62" height="10" fill={BLUE} />
      <ellipse cx="45" cy="66" rx="31" ry="9" fill={CYAN} stroke={INK} strokeWidth="2.6" />
      <path d="M14 66 V76 M76 66 V76" stroke={INK} strokeWidth="2.6" />
      <circle cx="88" cy="50" r="30" fill={CYAN} stroke={INK} strokeWidth="3" />
      <circle cx="88" cy="50" r="22" fill="none" stroke={INK} strokeWidth="1.6" strokeDasharray="3 4" />
      <text x="88" y="61" fill={INK} fontSize="30" fontWeight="800" textAnchor="middle">
        €
      </text>
    </Sticker>
  )
}

/** "Bons baisers de <city>": a postcard with a sun-over-hills stamp (destinations). */
export function PostcardSticker({ city, ...props }: StickerProps & { city: string }) {
  const line = `de ${city}`
  // "de Paris" fills the left half at 17; longer names shrink to stay clear of the stamp.
  const size = Math.max(9, Math.min(17, (17 * 8) / line.length))
  return (
    <Sticker viewBox={[170, 116]} {...props}>
      <rect x="6" y="6" width="158" height="104" rx="6" fill={PAPER} stroke={INK} strokeWidth="3" />
      <path d="M100 18 V98" stroke={INK} strokeWidth="1.6" opacity=".5" />
      <text x="18" y="38" fill={INK} fontSize="11" fontWeight="700" fontStyle="italic">
        Bons baisers
      </text>
      <text x="18" y="56" fill={INK} fontSize={size.toFixed(1)} fontWeight="800" letterSpacing="-.02em">
        {line}
      </text>
      <path d="M18 74 H88 M18 86 H76" stroke={INK} strokeWidth="1.6" strokeLinecap="round" opacity=".35" />
      <rect x="118" y="18" width="34" height="40" rx="2" fill={LAVENDER} stroke={INK} strokeWidth="2" strokeDasharray="3 2.4" />
      <circle cx="135" cy="31" r="6" fill={PAPER} stroke={INK} strokeWidth="1.6" />
      <path d="M121 52 Q128 40 136 47 Q143 39 149 52" fill={CYAN} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M110 74 H154 M110 86 H146" stroke={INK} strokeWidth="1.6" strokeLinecap="round" opacity=".35" />
    </Sticker>
  )
}

/** A train, seen from the front (favourite routes; also the error screen). */
export function TrainSticker(props: StickerProps) {
  return (
    <Sticker viewBox={[120, 136]} {...props}>
      <path d="M20 112 V52 Q20 14 60 14 Q100 14 100 52 V112 Z" fill={LAVENDER} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M32 54 Q33 30 60 30 Q87 30 88 54 V64 H32 Z" fill={CYAN} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M44 38 Q52 34 60 34" fill="none" stroke="#F1F4F7" strokeWidth="3" strokeLinecap="round" />
      <rect x="20" y="74" width="80" height="8" fill={PINK} stroke={INK} strokeWidth="2.2" />
      <circle cx="38" cy="94" r="7" fill={PAPER} stroke={INK} strokeWidth="2.4" />
      <circle cx="82" cy="94" r="7" fill={PAPER} stroke={INK} strokeWidth="2.4" />
      <rect x="28" y="104" width="64" height="12" rx="3" fill={INK} />
      <rect x="10" y="118" width="100" height="10" rx="4" fill={BLUE} stroke={INK} strokeWidth="2.4" />
    </Sticker>
  )
}

const CLOCK_TICKS = Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI) / 6
  const [r0, r1] = i % 3 === 0 ? [29, 36] : [32, 36]
  const p = (r: number) => `${(60 + r * Math.sin(a)).toFixed(1)} ${(74 - r * Math.cos(a)).toFixed(1)}`
  return { d: `M${p(r0)} L${p(r1)}`, major: i % 3 === 0 }
})

/** A stopwatch (timing). */
export function ClockSticker(props: StickerProps) {
  return (
    <Sticker viewBox={[120, 124]} {...props}>
      <path d="M58 4 H62 V26 H58 Z" fill={INK} />
      <rect x="40" y="2" width="40" height="9" rx="4" fill={BLUE} stroke={INK} strokeWidth="2.6" />
      <rect x="55" y="10" width="10" height="18" fill={BLUE} stroke={INK} strokeWidth="2.6" />
      <circle cx="60" cy="74" r="47" fill={BLUE} stroke={INK} strokeWidth="3" />
      <circle cx="60" cy="74" r="39" fill={PAPER} stroke={INK} strokeWidth="2.4" />
      <g stroke={INK} strokeWidth="2.2" strokeLinecap="round">
        {CLOCK_TICKS.map((t) => (
          <path key={t.d} d={t.d} strokeWidth={t.major ? 3.4 : undefined} />
        ))}
      </g>
      <path d="M60 74 L44 63" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M60 74 L85 60" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
      <path d="M66 63.6 L45 99.8" stroke={PINK} strokeWidth="2" strokeLinecap="round" />
      <circle cx="47.5" cy="95.5" r="4.2" fill={PINK} stroke={INK} strokeWidth="1.4" />
      <circle cx="60" cy="74" r="3.6" fill={INK} />
    </Sticker>
  )
}

/** A wall calendar, `label` (a month, or a year) on top (lines of the year). */
export function CalendarSticker({ label, ...props }: StickerProps & { label: string }) {
  return (
    <Sticker viewBox={[110, 120]} {...props}>
      <rect x="10" y="16" width="90" height="96" rx="10" fill={PAPER} stroke={INK} strokeWidth="3" />
      <path d="M10 46 V26 a10 10 0 0 1 10 -10 H90 a10 10 0 0 1 10 10 V46 Z" fill={PINK} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <rect x="30" y="6" width="8" height="20" rx="4" fill={BLUE} stroke={INK} strokeWidth="2.4" />
      <rect x="72" y="6" width="8" height="20" rx="4" fill={BLUE} stroke={INK} strokeWidth="2.4" />
      <text x="55" y="40" fill={INK} fontSize={label.length > 5 ? 10.5 : 13} fontWeight="800" textAnchor="middle" letterSpacing=".1em">
        {label}
      </text>
      <g fill={INK} opacity=".28">
        <rect x="24" y="56" width="12" height="10" rx="2" />
        <rect x="42" y="56" width="12" height="10" rx="2" />
        <rect x="60" y="56" width="12" height="10" rx="2" />
        <rect x="78" y="56" width="10" height="10" rx="2" />
        <rect x="24" y="74" width="12" height="10" rx="2" />
        <rect x="60" y="74" width="12" height="10" rx="2" />
        <rect x="78" y="74" width="10" height="10" rx="2" />
        <rect x="24" y="92" width="12" height="10" rx="2" />
        <rect x="42" y="92" width="12" height="10" rx="2" />
        <rect x="78" y="92" width="10" height="10" rx="2" />
      </g>
      <rect x="41" y="73" width="14" height="12" rx="2.5" fill={PINK} stroke={INK} strokeWidth="2" />
      <rect x="59" y="91" width="14" height="12" rx="2.5" fill={PINK} stroke={INK} strokeWidth="2" />
    </Sticker>
  )
}

/** An envelope with a note sticking out (the data-request page). */
export function EnvelopeSticker(props: StickerProps) {
  return (
    <Sticker viewBox={[140, 118]} {...props}>
      {/* Shifted down: the tilted note's corner (and its white edge) would otherwise poke out of the top. */}
      <g transform="translate(0 8)">
        <rect x="8" y="22" width="124" height="84" rx="8" fill={LAVENDER} stroke={INK} strokeWidth="3" />
        <path d="M10 28 L70 70 L130 28" fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M10 102 L54 62 M130 102 L86 62" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        <rect x="92" y="4" width="34" height="40" rx="3" fill={CYAN} stroke={INK} strokeWidth="2.4" transform="rotate(10 109 24)" />
        <path d="M100 20 H118 M100 28 H114" stroke={INK} strokeWidth="2" strokeLinecap="round" transform="rotate(10 109 24)" />
      </g>
    </Sticker>
  )
}

/* ---------- small companions (desktop collage) ---------- */

export function PinSticker(props: StickerProps) {
  return (
    <Sticker viewBox={[60, 76]} {...props}>
      <path d="M30 4 C15 4 5 15 5 30 C5 47 30 72 30 72 C30 72 55 47 55 30 C55 15 45 4 30 4 Z" fill={PINK} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="30" cy="29" r="10" fill={PAPER} stroke={INK} strokeWidth="2.6" />
    </Sticker>
  )
}

export function SparkSticker(props: StickerProps) {
  return (
    <Sticker viewBox={[60, 60]} {...props}>
      <path d="M30 3 Q33.5 26.5 57 30 Q33.5 33.5 30 57 Q26.5 33.5 3 30 Q26.5 26.5 30 3 Z" fill={CYAN} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    </Sticker>
  )
}

export function SmallSuitcaseSticker(props: StickerProps) {
  return (
    <Sticker viewBox={[80, 80]} {...props}>
      <path d="M28 16 V9 Q28 4 33 4 H47 Q52 4 52 9 V16" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
      <rect x="6" y="16" width="68" height="52" rx="9" fill={PINK} stroke={INK} strokeWidth="3" />
      <rect x="20" y="16" width="8" height="52" fill={PAPER} stroke={INK} strokeWidth="2.2" />
      <rect x="52" y="16" width="8" height="52" fill={PAPER} stroke={INK} strokeWidth="2.2" />
      <circle cx="18" cy="72" r="5" fill={INK} />
      <circle cx="62" cy="72" r="5" fill={INK} />
    </Sticker>
  )
}

export function BanknoteSticker(props: StickerProps) {
  return (
    <Sticker viewBox={[100, 64]} {...props}>
      <rect x="4" y="6" width="92" height="52" rx="7" fill={CYAN} stroke={INK} strokeWidth="3" />
      <rect x="12" y="13" width="76" height="38" rx="4" fill="none" stroke={INK} strokeWidth="1.6" strokeDasharray="3 3" />
      <circle cx="50" cy="32" r="14" fill={PAPER} stroke={INK} strokeWidth="2.4" />
      <text x="50" y="39" textAnchor="middle" fill={INK} fontSize="20" fontWeight="800">
        €
      </text>
      <circle cx="22" cy="32" r="3.5" fill={INK} />
      <circle cx="78" cy="32" r="3.5" fill={INK} />
    </Sticker>
  )
}

export function HeartSticker(props: StickerProps) {
  return (
    <Sticker viewBox={[70, 64]} {...props}>
      <path d="M35 58 C12 42 4 30 4 20 C4 10 12 4 21 4 C28 4 33 8 35 13 C37 8 42 4 49 4 C58 4 66 10 66 20 C66 30 58 42 35 58 Z" fill={PINK} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M16 18 Q18 12 24 11" fill="none" stroke={PAPER} strokeWidth="3" strokeLinecap="round" />
    </Sticker>
  )
}

export function ReturnSticker(props: StickerProps) {
  return (
    <Sticker viewBox={[96, 52]} {...props}>
      <rect x="4" y="4" width="88" height="44" rx="22" fill={LAVENDER} stroke={INK} strokeWidth="3" />
      <path d="M28 19 H66 M59 12 L66 19 L59 26 M68 33 H30 M37 26 L30 33 L37 40" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </Sticker>
  )
}

export function HourglassSticker(props: StickerProps) {
  return (
    <Sticker viewBox={[60, 80]} {...props}>
      <path d="M13 12 H47 Q47 30 32 40 Q47 50 47 68 H13 Q13 50 28 40 Q13 30 13 12 Z" fill={PAPER} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M20 22 H40 Q37 30 30 35 Q23 30 20 22 Z" fill={PINK} />
      <path d="M19 66 Q30 50 41 66 Z" fill={PINK} />
      <rect x="6" y="4" width="48" height="9" rx="4" fill={BLUE} stroke={INK} strokeWidth="2.6" />
      <rect x="6" y="67" width="48" height="9" rx="4" fill={BLUE} stroke={INK} strokeWidth="2.6" />
    </Sticker>
  )
}

export function TrackSticker(props: StickerProps) {
  return (
    <Sticker viewBox={[104, 72]} {...props}>
      <g transform="rotate(-16 52 36)">
        <g fill={PAPER} stroke={INK} strokeWidth="2.4">
          <rect x="12" y="12" width="13" height="48" rx="3" />
          <rect x="36" y="12" width="13" height="48" rx="3" />
          <rect x="60" y="12" width="13" height="48" rx="3" />
          <rect x="84" y="12" width="13" height="48" rx="3" />
        </g>
        <rect x="2" y="21" width="104" height="7" rx="3.5" fill={BLUE} stroke={INK} strokeWidth="2.4" />
        <rect x="2" y="44" width="104" height="7" rx="3.5" fill={BLUE} stroke={INK} strokeWidth="2.4" />
      </g>
    </Sticker>
  )
}
