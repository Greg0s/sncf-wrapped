import { MONTHS_FR, WEEKDAYS_FR, type Anticipation, type DistanceHighlight, type TripHighlight, type WrappedStats } from '../parsing'
import { cap, fmtEur, fmtNum, plural } from './format'

/** "Les trois quarts du tour de la Terre": the comparison follows the order of magnitude, regardless of volume. */
export function earthPhrase(laps: number): string {
  if (laps < 0.03) return 'Un premier pas vers le tour de la Terre'
  if (laps < 0.2) return `Environ ${Math.round(laps * 100)} % du tour de la Terre`
  if (laps < 0.29) return 'Environ un quart du tour de la Terre'
  if (laps < 0.42) return 'Environ un tiers du tour de la Terre'
  if (laps < 0.58) return 'Environ la moitié du tour de la Terre'
  if (laps < 0.68) return 'Plus de la moitié du tour de la Terre'
  if (laps < 0.85) return 'Les trois quarts du tour de la Terre'
  if (laps < 1) return 'Presque un tour de la Terre'
  if (laps < 1.15) return 'Un tour de la Terre'
  if (laps < 1.55) return "Plus d'un tour de la Terre"
  if (laps < 1.85) return 'Presque deux tours de la Terre'
  if (laps < 2.15) return 'Deux tours de la Terre'
  return `${laps.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} tours de la Terre`
}

/** Kilometres headline: "Un tiers du tour de la Terre. Assis." */
export function kmHeadline(laps: number): string {
  return `${cap(earthPhrase(laps).replace(/^Environ /, ''))}. Assis.`
}

/** "Lyon → Nantes", or "Lyon ↔ Nantes (aller-retour)", or "un trajet dans Lyon" for a same-city trip. */
function tripName(t: Pick<TripHighlight, 'from' | 'to' | 'roundTrip'>): string {
  if (t.from === t.to) return `un trajet dans ${t.from}`
  return t.roundTrip ? `un aller-retour ${t.from} ↔ ${t.to}` : `${t.from} → ${t.to}`
}

/** "Ton plus long trajet : Lyon → Nantes, 619 km. Un lundi après-midi, en plus." */
export function longestPhrase(longest: DistanceHighlight): string {
  return `Ton plus long trajet : ${tripName(longest)}, ${fmtNum(longest.km)} km. ${cap(whenPhrase(longest))}, en plus.`
}

const DAY_PART: Record<NonNullable<TripHighlight['partOfDay']>, string> = {
  night: 'de nuit',
  morning: 'matin',
  afternoon: 'après-midi',
  evening: 'soir',
}

/** "un vendredi soir" */
export function whenPhrase(t: Pick<TripHighlight, 'weekday' | 'partOfDay'>): string {
  const part = t.partOfDay ? ` ${DAY_PART[t.partOfDay]}` : ''
  return `un ${WEEKDAYS_FR[t.weekday]}${part}`
}

/** Number of years covered by an "all years" period (2023 → 2026: 4). */
export function yearSpan(s: WrappedStats): number {
  return s.years.length ? s.years[s.years.length - 1] - s.years[0] + 1 : 1
}

/** Budget headline: "Soit 50 € le trajet." ("…, sur 4 ans." over several years). */
export function eurHeadline(s: WrappedStats): string {
  const avg = s.spend.avgPerTripEur ?? 0
  const span = yearSpan(s)
  return s.period.kind === 'all' && span > 1 ? `Soit ${fmtEur(avg)} le trajet, sur ${span} ans.` : `Soit ${fmtEur(avg)} le trajet.`
}

/** "Ton billet le plus cher : 81 € pour un Lyon → Nantes. Aïe." (the "Aïe" only when it hurts). */
export function priciestPhrase(t: TripHighlight, only = false): string {
  const what = tripName(t)
  const lead = only ? 'Un seul billet' : 'Ton billet le plus cher'
  return `${lead} : ${fmtEur(t.priceEur)} pour ${what.startsWith('un ') ? what : `un ${what}`}.${t.priceEur >= 50 ? ' Aïe.' : ''}`
}

/** Month "Juillet"; with the year ("Juin 2026") when the period spans several years. */
export function monthName(month: string, withYear: boolean): string {
  const name = cap(MONTHS_FR[Number(month.slice(5, 7)) - 1])
  return withYear ? `${name} ${month.slice(0, 4)}` : name
}

/** "3 mars"; with the year ("3 mars 2025") when the period spans several years. */
export function dayMonthLabel(date: string, withYear: boolean): string {
  const day = Number(date.slice(8, 10))
  const name = MONTHS_FR[Number(date.slice(5, 7)) - 1]
  return withYear ? `${day} ${name} ${date.slice(0, 4)}` : `${day} ${name}`
}

/** Timing headline, from the average number of days between purchase and departure. */
export function anticipationHeadline(a: Anticipation): string {
  const days = Math.round(a.averageDays)
  if (days <= 2) return 'Toujours à la dernière minute.'
  if (days <= 20) return 'Ni trop tôt, ni trop tard.'
  if (days <= 45) return 'Organisé, mais pas trop.'
  return 'Tu prévois tout. Vraiment tout.'
}

export function anticipationNote(a: Anticipation): string {
  const lead = "C’est ton délai moyen entre l’achat et le départ."
  if (a.sameDayCount === 0) return `${lead} Au plus tard, ${a.minDays} ${plural(a.minDays, 'jour', 'jours')} avant.`
  if (a.sameDayCount / a.tripsConsidered >= 0.5) return `${lead} Et plus d’un billet sur deux acheté le jour même. Le frisson.`
  if (a.sameDayCount === 1) return `${lead} Et une fois, le jour même. Ça arrive aux meilleurs.`
  return `${lead} Et ${a.sameDayCount} fois, le jour même. On ne juge pas.`
}

const SEASONS = [
  'L’hiver ne t’arrête pas.',
  'Le printemps te donne des fourmis dans les jambes.',
  'L’été, tu ne tiens pas en place.',
  'La rentrée, très peu pour toi.',
]

/** "Le printemps te donne des fourmis dans les jambes.", for a month "2026-03". */
export function seasonPhrase(month: string): string {
  const m = Number(month.slice(5, 7))
  return SEASONS[Math.floor((m % 12) / 3)]
}
