import { CARD_TOP, MONTHS_FR, WEEKDAYS_FR, type WrappedStats } from '../parsing'
import { abbreviateCityName } from './cityAbbrev'
import { fmtCompact, fmtEur, fmtNum, plural } from './format'
import { buildFranceMapModel, buildMapModel, type FranceMapModel, type MapModel } from './mapModel'
import {
  anticipationHeadline,
  anticipationNote,
  eurHeadline,
  kmHeadline,
  longestPhrase,
  monthName,
  priciestPhrase,
  seasonPhrase,
  yearSpan,
} from './phrases'
import { buildStar, type StarSpoke } from './star'

/*
 * Wrapped display model: turns the statistics (raw numbers) into what the screens show (text, ranking
 * rows, which screens to display). Every screen is a "stop" on a train line, with a name (the line's
 * labels and the "next stop" display) and its own pastel.
 *
 * Adaptation to volume (CLAUDE.md, constraint #3): a screen with no data is dropped (and the others are
 * renumbered), a ranking never shows more rows than there are distinct items, and headings switch to
 * singular or change wording when there's only one item or a tie at the top.
 */

export type SectionId = 'teaser' | 'km' | 'budget' | 'cities' | 'routes' | 'anticipation' | 'map' | 'recap'

export interface SectionMeta {
  id: SectionId
  /** Name of the stop: "Tes kilomètres". */
  name: string
  /** Eyebrow over the screen: "01 — Tes kilomètres". */
  label: string
  /** The screen's pastel; null for the departure, which takes the period's accent. */
  accent: string | null
}

/** Pastels of the screens (the period's accent drives the departure, the travelled line and the card). */
export const SECTION_ACCENTS: Record<SectionId, string | null> = {
  teaser: null,
  km: '#7BBFFC',
  budget: '#E39BFD',
  cities: '#B5B5FE',
  routes: '#8DE8FD',
  anticipation: '#7BBFFC',
  map: '#E39BFD',
  recap: '#B5B5FE',
}

export interface DisplayData {
  period: string
  big: string
  bigA: string
  bigB: string
  /** Years covered, in order. */
  years: string[]
  km: string
  /** Totals as the shareable card shows them: "236k" from 100 000 on (`fmtCompact`). */
  cardKm: string
  cardEur: string
  trips: string
  tripsLabel: string
  eur: string
}

export interface TeaserCopy {
  eyebrow: string
  /** The big number: the year, or the number of years ("4" + " ans"). */
  big: string
  bigUnit: string | null
  /** Roll the year in, digit by digit, rather than counting up. */
  bigIsYear: boolean
  title: string
  lead: string
  ticket: { kind: string; title: string; sub: string; countLabel: string; count: string }
}

export interface KmCopy {
  headline: string
  lead: string | null
  chips: string[]
  caption: string
}

export interface Bar {
  label: string
  /** Height, as a share of the tallest bar (0 → 100). */
  pct: number
  peak: boolean
}

export interface BudgetCopy {
  headline: string
  lead: string | null
  /** Spend per month (one year) or per year (all years); null when there's nothing to compare. */
  bars: Bar[] | null
  barsCaption: { strong: string; rest: string } | null
  /** Cheapest ticket, when it says something (several tickets, not all the same price). */
  min: string | null
}

export interface CityRow {
  rank: string
  name: string
  count: string
  pct: number
}

export interface RouteRow {
  /** "Lyon ↔ Paris" */
  label: string
  /** "16×" */
  count: string
}

export interface TimingCopy {
  /** Average advance, in days ("15"), and its unit ("jours"). */
  days: string
  unit: string
  headline: string
  lead: string
  /** Longest advance ("29 j"), average ("15 j") and where the average sits on the line (0 = record, 1 = day of departure). */
  max: string
  avg: string
  avgPos: number
  tiles: { label: string; value: string }[]
}

export interface CardRow {
  n: string
  name: string
}

export interface WrappedView {
  d: DisplayData
  sections: SectionMeta[]
  teaser: TeaserCopy
  km: KmCopy
  budget: BudgetCopy
  cities: { headline: string; lead: string; rows: CityRow[]; single: boolean; top: string }
  routes: { headline: string; lead: string; rows: RouteRow[] }
  timing: TimingCopy | null
  mapCopy: { headline: string; lead: string | null; calendar: string }
  recap: { headline: string; lead: string }
  star: { hubName: string; spokes: StarSpoke[] }
  map: MapModel | null
  franceMap: FranceMapModel
  cardCities: CardRow[]
  cardRoutes: CardRow[]
}

const rank = (i: number) => String(i + 1).padStart(2, '0')

const MONTH_ABBR = ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.']
const monthAbbr = (date: string) => MONTH_ABBR[Number(date.slice(5, 7)) - 1]

function teaserCopy(s: WrappedStats): TeaserCopy {
  const n = s.tripCount
  const first = s.years[0]
  const last = s.years[s.years.length - 1]
  const span = yearSpan(s)
  const trips = `${fmtNum(n)} ${plural(n, 'trajet', 'trajets')}`
  const ticket = { kind: 'ALLER-RETOUR', countLabel: plural(n, 'TRAJET', 'TRAJETS'), count: fmtNum(n) }
  if (s.period.kind === 'all' && span > 1) {
    return {
      eyebrow: `SNCF Wrapped · De ${first} à ${last}`,
      big: String(span),
      bigUnit: 'ans',
      bigIsYear: false,
      title: 'Tes années sur les rails',
      lead: `${trips}, de ${first} à ${last}. Ça en fait, des quais. On rembobine ?`,
      ticket: { ...ticket, title: `TES ${span} ANS`, sub: `${first} → ${last}` },
    }
  }
  const year = s.period.kind === 'year' ? s.period.year : first
  const from = s.from ?? `${year}-01-01`
  const to = s.to ?? `${year}-12-31`
  return {
    eyebrow: `SNCF Wrapped · Édition ${year}`,
    big: String(year),
    bigUnit: null,
    bigIsYear: true,
    title: 'Ton année sur les rails',
    lead:
      n >= 10
        ? `${trips}, pas mal de quais, quelques retards. On rembobine ?`
        : n > 1
          ? `${trips}. Pas tant que ça, mais chacun compte. On rembobine ?`
          : 'Un seul trajet, mais il compte. On rembobine ?',
    ticket: {
      ...ticket,
      title: 'TON ANNÉE',
      sub: monthAbbr(from) === monthAbbr(to) ? `${monthAbbr(from)} ${year}` : `${monthAbbr(from)} → ${monthAbbr(to)} ${year}`,
    },
  }
}

function budgetCopy(s: WrappedStats): BudgetCopy {
  const { spend } = s
  const all = s.period.kind === 'all'
  // One bar per month for a year, per year over several years.
  const buckets = all
    ? s.years.map((y) => ({
        // Beyond 6 years, "’19" keeps the axis readable.
        label: s.years.length > 6 ? `’${String(y).slice(2)}` : String(y),
        name: String(y),
        eur: s.timeline.filter((b) => b.month.startsWith(`${y}-`)).reduce((sum, b) => sum + b.spendEur, 0),
      }))
    : s.timeline.map((b) => ({ label: MONTHS_FR[Number(b.month.slice(5, 7)) - 1].charAt(0).toUpperCase(), name: monthName(b.month, false), eur: b.spendEur }))
  const top = Math.max(0, ...buckets.map((b) => b.eur))
  const peak = buckets.findIndex((b) => b.eur === top)
  const comparable = top > 0 && buckets.filter((b) => b.eur > 0).length > 1
  const priciest = spend.priciest
  const cheapest = spend.cheapest
  return {
    headline: eurHeadline(s),
    lead: priciest ? priciestPhrase(priciest, s.bookingCount === 1) : null,
    bars: comparable ? buckets.map((b, i) => ({ label: b.label, pct: Math.max(4, Math.round((b.eur / top) * 100)), peak: i === peak })) : null,
    barsCaption: comparable
      ? { strong: `${buckets[peak].name}, ${fmtEur(top)}.`, rest: all ? ' Ton année la plus chère.' : ' Ton mois le plus cher.' }
      : null,
    min: cheapest && priciest && s.bookingCount > 1 && cheapest.priceEur !== priciest.priceEur ? fmtEur(cheapest.priceEur) : null,
  }
}

function citiesCopy(s: WrappedStats): WrappedView['cities'] {
  const items = s.destinations.items
  const scope = s.period.kind === 'all' ? `en ${yearSpan(s)} ans` : 'cette année'
  const top = items[0]
  const rows = items.map((v, i) => ({ rank: rank(i), name: v.city.name, count: `${v.visits} fois`, pct: v.pct }))
  if (!top) return { headline: '', lead: '', rows, single: false, top: '' }
  const v = top.visits
  if (items.length === 1) {
    return {
      headline: `${top.city.name}, et rien d’autre.`,
      lead: v > 1 ? `${v} visites, toujours au même endroit. On appelle ça de la fidélité.` : 'Une visite, un seul endroit. Simple, efficace.',
      rows,
      single: true,
      top: top.city.name,
    }
  }
  if (items[1].visits === v) {
    const tied = items.filter((c) => c.visits === v).length
    return {
      headline: tied === 2 ? `${top.city.name} et ${items[1].city.name}, à égalité.` : `${top.city.name}, ${items[1].city.name}… ${tied} villes à égalité.`,
      lead: v > 1 ? `${v} visites chacune ${scope}. Impossible de choisir.` : 'Une visite chacune. Tu aimes la variété.',
      rows,
      single: false,
      top: top.city.name,
    }
  }
  return {
    headline: `${top.city.name}, encore et toujours.`,
    lead:
      v >= 5
        ? `${v} visites ${scope}. À ce stade, t’as sûrement une brosse à dents là-bas.`
        : `${v} visites ${scope}. Tu commences à connaître le chemin.`,
    rows,
    single: false,
    top: top.city.name,
  }
}

function routesCopy(s: WrappedStats): WrappedView['routes'] {
  const items = s.routes.items
  const scope = s.period.kind === 'all' ? `en ${yearSpan(s)} ans` : 'cette année'
  const rows = items.map((r) => ({ label: r.label, count: `${r.trips}×` }))
  const top = items[0]
  if (!top) return { headline: '', lead: '', rows }
  const n = top.trips
  const tied = items.length > 1 && items[1].trips === n
  const headline = items.length === 1 ? `${top.label}, et c’est tout.` : tied ? 'Pas de favori, que des habitués.' : `${top.label}, ton grand classique.`
  const lead =
    n >= 8
      ? `${n} fois ${scope}. À ce rythme, le contrôleur te dit bonjour.`
      : n >= 3
        ? `${n} fois ${scope}. Tu connais le paysage par cœur.`
        : n === 2
          ? `Deux fois ${scope}. Le début d’une habitude ?`
          : 'Une fois, mais elle compte.'
  return { headline, lead, rows }
}

function timingCopy(s: WrappedStats): TimingCopy | null {
  const a = s.anticipation
  if (!a) return null
  const days = Math.round(a.averageDays)
  const short = (d: number) => (d === 0 ? 'Jour J' : `${d} j`)
  return {
    days: String(days),
    unit: plural(days, 'jour', 'jours'),
    headline: anticipationHeadline(a),
    lead: anticipationNote(a),
    max: short(a.maxDays),
    avg: short(days),
    avgPos: a.maxDays > 0 ? Math.min(1, Math.max(0, 1 - days / a.maxDays)) : 1,
    tiles: [
      { label: 'Ton record d’avance', value: a.maxDays > 0 ? `${a.maxDays} ${plural(a.maxDays, 'jour', 'jours')}` : 'Le jour même' },
      a.bookingWeekday
        ? { label: 'Ton jour préféré', value: WEEKDAYS_FR[a.bookingWeekday.weekday] }
        : { label: 'Le plus tardif', value: `${a.minDays} ${plural(a.minDays, 'jour', 'jours')}` },
    ],
  }
}

function mapCopy(s: WrappedStats): WrappedView['mapCopy'] {
  const headline = 'Ta France, version rails.'
  if (s.period.kind === 'all' && yearSpan(s) > 1) {
    const perYear = s.years.map((y) => ({ y, km: s.timeline.filter((b) => b.month.startsWith(`${y}-`)).reduce((sum, b) => sum + b.km, 0) }))
    const best = perYear.reduce((a, b) => (b.km > a.km ? b : a), perYear[0])
    return {
      headline,
      lead: best && best.km > 0 ? `Ton année la plus chargée : ${best.y}, ${fmtNum(best.km)} km. Tu n’as pas beaucoup défait ta valise.` : null,
      calendar: String(best?.y ?? s.years[0] ?? ''),
    }
  }
  const busiest = s.timeline.reduce<(typeof s.timeline)[number] | null>((a, b) => (b.km > (a?.km ?? 0) ? b : a), null)
  return {
    headline,
    lead: busiest ? `Ton mois le plus chargé : ${MONTHS_FR[Number(busiest.month.slice(5, 7)) - 1]}, ${fmtNum(busiest.km)} km. ${seasonPhrase(busiest.month)}` : null,
    calendar: busiest ? MONTHS_FR[Number(busiest.month.slice(5, 7)) - 1].toUpperCase() : String(s.years[0] ?? ''),
  }
}

export function buildWrappedView(s: WrappedStats): WrappedView {
  const all = s.period.kind === 'all'
  const { distance, spend, anticipation: a, destinations, routes } = s

  const hasKm = distance.coveredTrips > 0
  const hasBudget = spend.avgPerTripEur !== null
  const map = buildMapModel(s)

  const stops: [SectionId, string, boolean][] = [
    ['km', 'Tes kilomètres', hasKm],
    ['budget', 'Ce que ça t’a coûté', hasBudget],
    ['cities', destinations.mode === 'single' ? 'Ta destination' : 'Tes destinations', destinations.mode !== 'empty'],
    ['routes', routes.mode === 'single' ? 'Ton trajet fétiche' : 'Tes trajets fétiches', routes.mode !== 'empty'],
    ['anticipation', 'Ton timing', a !== null],
    ['map', all ? 'Tes lignes de la période' : 'Tes lignes de l’année', map !== null],
  ]
  const teaser = teaserCopy(s)
  const sections: SectionMeta[] = [{ id: 'teaser', name: 'Départ', label: teaser.eyebrow, accent: SECTION_ACCENTS.teaser }]
  stops
    .filter(([, , visible]) => visible)
    .forEach(([id, name], i) => sections.push({ id, name, label: `${rank(i)} — ${name}`, accent: SECTION_ACCENTS[id] }))
  sections.push({ id: 'recap', name: 'Ta carte à partager', label: 'Terminus — Ta carte à partager', accent: SECTION_ACCENTS.recap })

  const partialKm = distance.uncoveredTrips > 0
  const d: DisplayData = {
    period: s.display.period,
    big: s.display.big,
    bigA: s.display.bigStart,
    bigB: s.display.bigEnd,
    years: s.years.map(String),
    km: fmtNum(distance.estimatedKm),
    cardKm: fmtCompact(distance.estimatedKm),
    trips: fmtNum(s.tripCount),
    tripsLabel: plural(s.tripCount, 'trajet', 'trajets'),
    eur: fmtNum(spend.totalEur),
    cardEur: fmtCompact(spend.totalEur),
  }

  return {
    d,
    sections,
    teaser,
    km: {
      headline: kmHeadline(distance.earthLaps),
      lead: distance.longest ? longestPhrase(distance.longest) : null,
      chips: [`${d.trips} ${d.tripsLabel}`, ...(distance.kmPerTrip !== null && s.tripCount > 1 ? [`${fmtNum(distance.kmPerTrip)} km en moyenne`] : [])],
      caption:
        'À vol d’oiseau entre les gares, +20 %.' + (partialKm ? ` Connues pour ${distance.coveredTrips} trajets sur ${s.tripCount}.` : ''),
    },
    budget: budgetCopy(s),
    cities: citiesCopy(s),
    routes: routesCopy(s),
    timing: timingCopy(s),
    mapCopy: mapCopy(s),
    recap: {
      headline: 'À toi de la montrer.',
      lead: `${all && yearSpan(s) > 1 ? 'Tes années' : 'Ton année'} en une image. Pour ta story, le groupe des potes ou ta mère.`,
    },
    star: { hubName: s.hub?.name ?? '', spokes: buildStar(s.hub, destinations.items.map((v) => v.city)) },
    map,
    franceMap: buildFranceMapModel(s),
    cardCities: destinations.items.slice(0, CARD_TOP).map((v, i) => ({ n: `${i + 1}`, name: abbreviateCityName(v.city.name) })),
    cardRoutes: routes.items
      .slice(0, CARD_TOP)
      .map((r, i) => ({ n: `${i + 1}`, name: `${abbreviateCityName(r.cityA.name)} ↔ ${abbreviateCityName(r.cityB.name)}` })),
  }
}
