import { describe, expect, it } from 'vitest'
import { buildSncfCsv, type FixtureRow } from '../parsing/__fixtures__/sncfCsv'
import { buildTripDataset, computeWrappedStats, createStationIndex, parseSncfCsv, projectToFranceMap, type StationData } from '../parsing'
import stationData from '../parsing/data/gares.json'
import { accentFor } from './accents'
import { buildWrappedView } from './buildWrappedView'
import { abbreviateCityName } from './cityAbbrev'
import { fmtCompact, fmtEur, fmtNum, plural } from './format'
import { FULL_FRAME, arcPath, computeFrame, evaluateMap, showsOutline } from './mapModel'
import { anticipationHeadline, anticipationNote, earthPhrase, kmHeadline } from './phrases'
import { regionOf } from './regions'
import { assignSlots, buildStar } from './star'

const index = createStationIndex(stationData as unknown as StationData)
const SEC = 'SAINT ETIENNE CHATEAUCREUX'

function viewOf(rows: FixtureRow[], year = 2026) {
  const parsed = parseSncfCsv(buildSncfCsv(rows))
  if (!parsed.ok) throw new Error(parsed.error.message)
  const ds = buildTripDataset(parsed.data.trips, index, '2026-06-30')
  const stats = computeWrappedStats(ds, { kind: 'year', year })
  return { stats, view: buildWrappedView(stats) }
}

// Same scenario as computeWrappedStats.test.ts (year 2026)
const scenario: FixtureRow[] = [
  { departure: '2026-01-10T08:00:00.000Z', orderDate: '2026-01-05', origin: SEC, destination: 'ROANNE', amount: '9,2' },
  { departure: '2026-01-12T18:30:00.000Z', orderDate: '2026-01-12', origin: 'ROANNE', destination: SEC, amount: '9,2' },
  { departure: '2026-02-14T09:00:00.000Z', orderDate: '2026-01-20', origin: SEC, destination: 'PARIS GARE DE LYON', amount: '45' },
  { departure: '2026-02-16T17:00:00.000Z', orderDate: '2026-01-20', origin: 'PARIS GARE DE LYON', destination: SEC, amount: '42' },
  { departure: '2026-03-01T10:00:00.000Z', orderDate: '2026-03-01', origin: 'SAINT ETIENNE CARNOT', destination: 'LYON PART DIEU', amount: '10' },
  { departure: '2026-03-01T20:00:00.000Z', orderDate: '2026-03-01', origin: 'LYON PERRACHE', destination: 'LYON PART DIEU', amount: '1,2' },
  { departure: '2026-04-05T12:00:00.000Z', orderDate: '2026-03-05', origin: SEC, destination: 'ANNECY', roundTrip: true, amount: '60' },
]

describe('formats', () => {
  it('formate les nombres à la française, sans espace insécable', () => {
    expect(fmtNum(31144)).toBe('31 144')
    expect(fmtNum(2438.4)).toBe('2 438')
  })
  it('garde les centimes sous 10 €', () => {
    expect(fmtEur(31)).toBe('31 €')
    expect(fmtEur(63.7)).toBe('64 €')
    expect(fmtEur(1.5)).toBe('1,50 €')
    expect(fmtEur(9)).toBe('9 €')
  })
  it('abrège les totaux de la carte à partager à partir de 6 chiffres', () => {
    expect([99_999, 100_000, 236_069, 999_499, 999_600, 2_190_928].map(fmtCompact)).toEqual(['99 999', '100k', '236k', '999k', '1M', '2,2M'])
  })
  it('accorde 0 et 1 au singulier', () => {
    expect([0, 1, 2].map((n) => plural(n, 'trajet', 'trajets'))).toEqual(['trajet', 'trajet', 'trajets'])
  })
})

describe('abbreviateCityName', () => {
  it('raccourcit les préfixes courants comme sur les panneaux de signalisation', () => {
    expect(abbreviateCityName('Saint-Étienne')).toBe('St-Étienne')
    expect(abbreviateCityName('Sainte-Foy-lès-Lyon')).toBe('Ste-Foy-lès-Lyon')
    expect(abbreviateCityName('Saints-Geosmes')).toBe('Sts-Geosmes')
    expect(abbreviateCityName('Saintes-Maries-de-la-Mer')).toBe('Stes-Maries-de-la-Mer')
    expect(abbreviateCityName('Mont-de-Marsan')).toBe('Mt-de-Marsan')
    expect(abbreviateCityName("Saint-Germain-au-Mont-d'Or")).toBe("St-Germain-au-Mt-d'Or")
  })
  it('laisse intact un nom qui n’est pas un préfixe suivi d’un tiret', () => {
    expect(abbreviateCityName('Saintes')).toBe('Saintes') // the town, not "Saint" + suffix
    expect(abbreviateCityName('Croix Sainte')).toBe('Croix Sainte')
    expect(abbreviateCityName('Longpré-les-Corps-Saints')).toBe('Longpré-les-Corps-Saints')
    expect(abbreviateCityName('Roanne')).toBe('Roanne')
  })
})

describe('earthPhrase', () => {
  it.each([
    [0.01, 'Un premier pas vers le tour de la Terre'],
    [0.17, 'Environ 17 % du tour de la Terre'],
    [0.31, 'Environ un tiers du tour de la Terre'],
    [0.53, 'Environ la moitié du tour de la Terre'],
    [0.78, 'Les trois quarts du tour de la Terre'],
    [1.0, 'Un tour de la Terre'],
    [1.7, 'Presque deux tours de la Terre'],
    [3.24, '3,2 tours de la Terre'],
  ])('%s tour(s) → %s', (laps, expected) => {
    expect(earthPhrase(laps)).toBe(expected)
  })
})

describe('anticipationNote', () => {
  const base = { tripsConsidered: 10, averageDays: 12.4, minDays: 0, maxDays: 40, bookingWeekday: null }
  it('cite le nombre d’achats le jour même quand il est minoritaire', () => {
    expect(anticipationNote({ ...base, sameDayCount: 3 })).toBe('C’est ton délai moyen entre l’achat et le départ. Et 3 fois, le jour même. On ne juge pas.')
    expect(anticipationNote({ ...base, sameDayCount: 1 })).toContain('Et une fois, le jour même.')
  })
  it('dit « plus d’un billet sur deux » quand ils sont majoritaires', () => {
    expect(anticipationNote({ ...base, sameDayCount: 6 })).toContain('plus d’un billet sur deux')
  })
  it('sans achat le jour même, cite l’achat le plus tardif', () => {
    expect(anticipationNote({ ...base, sameDayCount: 0, minDays: 2 })).toContain('Au plus tard, 2 jours avant.')
  })
  it('titre selon le délai moyen', () => {
    expect([1, 12, 30, 90].map((averageDays) => anticipationHeadline({ ...base, sameDayCount: 0, averageDays }))).toEqual([
      'Toujours à la dernière minute.',
      'Ni trop tôt, ni trop tard.',
      'Organisé, mais pas trop.',
      'Tu prévois tout. Vraiment tout.',
    ])
  })
})

describe('accentFor', () => {
  it('donne cyan à la période la plus récente et la 4e couleur à « toutes les années »', () => {
    expect(accentFor({ kind: 'year', year: 2026 }, 0)).toBe('#8DE8FD')
    expect(accentFor({ kind: 'year', year: 2025 }, 1)).toBe('#E39BFD')
    expect(accentFor({ kind: 'year', year: 2022 }, 4)).toBe('#E39BFD')
    expect(accentFor({ kind: 'all' }, 3)).toBe('#B5B5FE')
  })
})

describe('buildWrappedView — scénario complet', () => {
  const { stats, view } = viewOf(scenario)

  it('affiche les 8 arrêts, numérotés dans l’ordre, chacun avec sa couleur', () => {
    expect(view.sections.map((s) => s.id)).toEqual(['teaser', 'km', 'budget', 'cities', 'routes', 'anticipation', 'map', 'recap'])
    expect(view.sections.map((s) => s.label)).toEqual([
      'SNCF Wrapped · Édition 2026',
      '01 — Tes kilomètres',
      '02 — Ce que ça t’a coûté',
      '03 — Tes destinations',
      '04 — Tes trajets fétiches',
      '05 — Ton timing',
      '06 — Tes lignes de l’année',
      'Terminus — Ta carte à partager',
    ])
    expect(view.sections[0]).toMatchObject({ name: 'Départ', accent: null }) // the departure takes the period's accent
    expect(view.sections.slice(1).every((s) => /^#[0-9A-F]{6}$/.test(s.accent ?? ''))).toBe(true)
  })

  it('n’affiche jamais d’heures à bord', () => {
    expect(JSON.stringify(view)).not.toMatch(/h à bord|heures? de train|hours/i)
    expect(Object.keys(view.d)).not.toContain('hours')
  })

  it('remplit le teaser et la carte à partager avec la période', () => {
    expect(view.d).toMatchObject({ period: 'Édition 2026', big: '2026', bigA: '2026', bigB: '2026', years: ['2026'] })
  })

  it('remplit le départ', () => {
    expect(view.teaser).toMatchObject({ big: '2026', bigUnit: null, bigIsYear: true, title: 'Ton année sur les rails' })
    expect(view.teaser.ticket).toMatchObject({ kind: 'ALLER-RETOUR', title: 'TON ANNÉE', count: '8', sub: 'Janv. → Avr. 2026' })
  })

  it('rédige les écrans Kilomètres et Budget à partir des chiffres', () => {
    expect(view.d.km).toBe(fmtNum(stats.distance.estimatedKm))
    expect(view.km.headline).toBe(kmHeadline(stats.distance.earthLaps))
    expect(view.km.lead).toBe('Ton plus long trajet : Saint-Étienne → Paris, 490 km. Un samedi matin, en plus.')
    expect(view.km.chips).toEqual(['8 trajets', '195 km en moyenne'])
    expect(view.km.caption).toMatch(/vol d’oiseau/)
    expect(view.d.trips).toBe('8')
    expect(view.d.tripsLabel).toBe('trajets')
    expect(view.d.eur).toBe('177')
    expect(view.budget.headline).toBe('Soit 22 € le trajet.')
    expect(view.budget.lead).toBe('Ton billet le plus cher : 60 € pour un aller-retour Saint-Étienne ↔ Annecy. Aïe.')
    expect(view.budget.bars).toHaveLength(12) // one per month
    expect(view.budget.bars!.filter((b) => b.peak).map((b) => b.label)).toEqual(['F'])
    expect(view.budget.barsCaption).toEqual({ strong: 'Février, 87 €.', rest: ' Ton mois le plus cher.' })
    expect(view.budget.min).toBe('1,20 €')
  })

  it('remplit l’écran Timing', () => {
    expect(view.timing).toMatchObject({ days: '13', unit: 'jours', headline: 'Ni trop tôt, ni trop tard.', max: '31 j', avg: '13 j' })
    expect(view.timing!.lead).toBe('C’est ton délai moyen entre l’achat et le départ. Et 3 fois, le jour même. On ne juge pas.')
    expect(view.timing!.avgPos).toBeGreaterThan(0)
    expect(view.timing!.avgPos).toBeLessThan(1)
    expect(view.timing!.tiles).toEqual([
      { label: 'Ton record d’avance', value: '31 jours' },
      { label: 'Ton jour préféré', value: 'lundi' },
    ])
  })

  it('classe villes et trajets sans jamais dépasser ce qui existe', () => {
    expect(view.cities.rows).toEqual([
      { rank: '01', name: 'Annecy', count: '1 fois', pct: 100 },
      { rank: '02', name: 'Lyon', count: '1 fois', pct: 100 },
      { rank: '03', name: 'Paris', count: '1 fois', pct: 100 },
      { rank: '04', name: 'Roanne', count: '1 fois', pct: 100 },
    ])
    expect(view.cities.headline).toBe('Annecy, Lyon… 4 villes à égalité.')
    expect(view.routes.rows).toHaveLength(4)
    expect(view.routes.rows[0]).toEqual({ label: 'Saint-Étienne ↔ Paris', count: '2×' })
    expect(view.routes.rows[3]).toEqual({ label: 'Saint-Étienne ↔ Lyon', count: '1×' })
  })

  it('titre l’écran Trajets selon qu’un trajet domine ou non', () => {
    expect(view.routes.headline).toBe('Pas de favori, que des habitués.') // tie at the top
    const dominant = viewOf([...scenario, { departure: '2026-02-20T09:00:00.000Z', origin: SEC, destination: 'ROANNE' }, { departure: '2026-02-21T09:00:00.000Z', origin: SEC, destination: 'ROANNE' }])
    expect(dominant.view.routes.headline).toBe('Saint-Étienne ↔ Roanne, ton grand classique.')
  })

  it('prépare la carte à partager : 3 lignes au plus, itinéraires en noms de villes', () => {
    expect(view.cardCities).toHaveLength(3)
    expect(view.cardCities[0]).toEqual({ n: '1', name: 'Annecy' })
    expect(view.cardRoutes.map((r) => r.name)).toEqual(['St-Étienne ↔ Paris', 'St-Étienne ↔ Annecy', 'St-Étienne ↔ Roanne'])
  })
})

describe('buildWrappedView — plusieurs années', () => {
  it('liste les années couvertes pour le teaser (période « toutes années »)', () => {
    const parsed = parseSncfCsv(buildSncfCsv([...scenario, { departure: '2025-12-20T10:00:00.000Z', orderDate: '2025-12-19', origin: SEC, destination: 'ROANNE', amount: '9,2' }]))
    if (!parsed.ok) throw new Error(parsed.error.message)
    const ds = buildTripDataset(parsed.data.trips, index, '2026-06-30')
    const view = buildWrappedView(computeWrappedStats(ds, { kind: 'all' }))
    expect(view.d).toMatchObject({ big: '2 ans', bigA: '2025', bigB: '2026', years: ['2025', '2026'] })
    expect(view.teaser).toMatchObject({ eyebrow: 'SNCF Wrapped · De 2025 à 2026', big: '2', bigUnit: 'ans', bigIsYear: false, title: 'Tes années sur les rails' })
    expect(view.sections.find((s) => s.id === 'map')!.name).toBe('Tes lignes de la période')
    expect(view.budget.bars!.map((b) => b.label)).toEqual(['2025', '2026']) // one bar per year
  })
})

describe('buildWrappedView — adaptation aux petits volumes', () => {
  it('une seule destination : titres au singulier, un seul rang', () => {
    const { view } = viewOf([
      { departure: '2026-02-01T10:00:00.000Z', origin: SEC, destination: 'ROANNE', amount: '9' },
      { departure: '2026-02-02T10:00:00.000Z', origin: SEC, destination: 'ROANNE', amount: '9' },
    ])
    expect(view.cities.rows).toHaveLength(1)
    expect(view.cities.rows[0]).toMatchObject({ name: 'Roanne', count: '2 fois' }) // the home city is excluded from return trips
    expect(view.cities).toMatchObject({ single: true, top: 'Roanne', headline: 'Roanne, et rien d’autre.' })
    expect(view.routes.headline).toBe('Saint-Étienne ↔ Roanne, et c’est tout.')
    expect(view.sections.find((s) => s.id === 'cities')!.name).toBe('Ta destination')
    expect(view.sections.find((s) => s.id === 'routes')!.name).toBe('Ton trajet fétiche')
    expect(view.cardCities).toHaveLength(1)
  })

  it('retire l’écran Anticipation sans dates de commande cohérentes, et renumérote', () => {
    const { view } = viewOf([{ departure: '2026-02-01T10:00:00.000Z', orderDate: '2026-03-01', origin: SEC, destination: 'ROANNE', amount: '9' }])
    expect(view.sections.map((s) => s.id)).not.toContain('anticipation')
    expect(view.timing).toBeNull()
    expect(view.sections.map((s) => s.label)).toEqual([
      'SNCF Wrapped · Édition 2026',
      '01 — Tes kilomètres',
      '02 — Ce que ça t’a coûté',
      '03 — Ta destination',
      '04 — Ton trajet fétiche',
      '05 — Tes lignes de l’année',
      'Terminus — Ta carte à partager',
    ])
  })

  it('retire Kilomètres et la carte quand aucune gare n’a de coordonnées (libellés inconnus)', () => {
    const { view } = viewOf([{ departure: '2026-02-01T10:00:00.000Z', origin: 'LYON PART DIEU', destination: 'TOKYO SHINJUKU', amount: '30' }])
    expect(view.sections.map((s) => s.id)).toEqual(['teaser', 'budget', 'cities', 'routes', 'anticipation', 'recap'])
    expect(view.map).toBeNull()
    expect(view.cities.rows[0].name).toBe('Tokyo Shinjuku')
  })

  it('retire Budget quand aucun montant n’est lisible', () => {
    const { view } = viewOf([{ departure: '2026-02-01T10:00:00.000Z', origin: SEC, destination: 'ROANNE', amount: '' }])
    expect(view.sections.map((s) => s.id)).not.toContain('budget')
    expect(view.budget.min).toBeNull()
  })

  it('un trajet unique reste affichable', () => {
    const { view } = viewOf([{ departure: '2026-02-01T10:00:00.000Z', origin: 'PARIS GARE DE LYON', destination: 'LYON PART DIEU', amount: '55' }])
    expect(view.d.tripsLabel).toBe('trajet')
    expect(view.budget).toMatchObject({ headline: 'Soit 55 € le trajet.', lead: 'Un seul billet : 55 € pour un Paris → Lyon. Aïe.', bars: null, min: null })
    expect(view.sections.map((s) => s.id)).toContain('map')
  })
})

describe('étoile de l’écran Kilomètres', () => {
  it('range les villes selon leur direction réelle, pas selon leur rang', () => {
    // northwest (~ -107°), south (~ 85°), west (~ -162°), northeast (~ -54°): the mockup's 4 spokes
    expect(assignSlots([-105, 85])).toEqual([0, 1])
    expect(assignSlots([85, -105])).toEqual([1, 0])
    expect(assignSlots([-160, -50, 90, -100])).toEqual([2, 3, 1, 0])
  })

  it('donne les rayons restants aux villes sans coordonnées', () => {
    const slots = assignSlots([null, -105])
    expect(slots[1]).toBe(0)
    expect(slots[0]).not.toBe(0)
    expect(new Set(slots).size).toBe(2)
  })

  it('place Roanne au nord de Saint-Étienne et Montpellier au sud', () => {
    const { stats } = viewOf([
      { departure: '2026-02-01T10:00:00.000Z', origin: SEC, destination: 'ROANNE' },
      { departure: '2026-02-02T10:00:00.000Z', origin: SEC, destination: 'MONTPELLIER SAINT ROCH' },
    ])
    const spokes = buildStar(stats.hub, stats.destinations.items.map((v) => v.city))
    const byName = Object.fromEntries(spokes.map((s) => [s.name, s.slot.end.y]))
    expect(byName['Roanne']).toBeLessThan(140) // above the star's center
    expect(byName['Montpellier']).toBeGreaterThan(140) // below
  })

  it('n’affiche pas plus de 4 rayons', () => {
    const { view } = viewOf(['ROANNE', 'LYON PART DIEU', 'PARIS GARE DE LYON', 'ANNECY', 'MONTPELLIER SAINT ROCH', 'RENNES'].map((dest, i) => ({ departure: `2026-02-0${i + 1}T10:00:00.000Z`, origin: SEC, destination: dest })))
    expect(view.star.spokes).toHaveLength(4)
    expect(view.star.hubName).toBe('Saint-Étienne')
  })
})

describe('carte des trajets', () => {
  const { stats, view } = viewOf(scenario)
  const model = view.map!

  it('dessine les itinéraires réels depuis la ville de base', () => {
    expect(model.routes.map((r) => r.name)).toEqual(['St-Étienne ↔ Paris', 'St-Étienne ↔ Annecy', 'St-Étienne ↔ Roanne', 'St-Étienne ↔ Lyon'])
    expect(model.cities).toHaveLength(5)
    expect(model.cities.filter((c) => c.isHub).map((c) => c.name)).toEqual(['St-Étienne'])
    expect(model.months).toHaveLength(12)
    expect(model.doneLabel).toBe("Sur toute l'année, 4 lignes")
  })

  it('ne trace encore rien au départ : seuls la ville de base et la destination de janvier sont posées', () => {
    const s = evaluateMap(model, 0)
    expect(s.arcs.every((a) => a.off === 100)).toBe(true) // dashes fully offset: no line visible
    expect(s.dots.filter((d) => d.o === 1)).toHaveLength(2) // Saint-Étienne + Roanne (2 trips in January)
    expect(s.km).toBe('0')
    expect(s.phase).toBe('Janvier')
    expect(s.recentTrips).toEqual([]) // no trip has happened yet
  })

  it('trace les lignes mois après mois, et finit sur le total exact', () => {
    const mid = evaluateMap(model, 1.5) // mid-February: Saint-Étienne ↔ Paris is being drawn
    const paris = model.routes.findIndex((r) => r.name.endsWith('Paris'))
    expect(mid.arcs[paris].o).toBe(1)
    expect(mid.arcs[paris].off).toBe(50)
    expect(mid.phase).toBe('Février')
    // only the 2 lines that occurred by mid-February so far (fewer than 5: adapts, doesn't overclaim), most recent
    // first; each is an aller-retour merged into one line since both legs fall in the same month
    expect(mid.recentTrips).toEqual([
      { label: 'St-Étienne ↔ Paris', date: '14 février – 16 février' },
      { label: 'St-Étienne ↔ Roanne', date: '10 janvier – 12 janvier' },
    ])
    const end = evaluateMap(model, 12)
    expect(end.km).toBe(fmtNum(stats.distance.estimatedKm))
    expect(end.phase).toBe("Sur toute l'année, 4 lignes")
    expect(end.arcs.every((a) => a.off === 0)).toBe(true)
    expect(end.recentTrips).toEqual([
      { label: 'St-Étienne ↔ Annecy', date: '5 avril' }, // same-day round trip: a single date, not a range
      { label: 'St-Étienne → Lyon', date: '1 mars' },
      { label: 'St-Étienne ↔ Paris', date: '14 février – 16 février' },
      { label: 'St-Étienne ↔ Roanne', date: '10 janvier – 12 janvier' },
    ])
    expect(end.ticks.every((t) => t === 'done')).toBe(true)
  })

  it('reste valide pour une progression hors bornes (horodatage rAF antérieur au départ)', () => {
    const start = evaluateMap(model, 0)
    expect(evaluateMap(model, -0.004)).toEqual(start)
    expect(evaluateMap(model, Number.NaN)).toEqual(start)
    expect(evaluateMap(model, 99)).toEqual(evaluateMap(model, 12))
  })

  it('la ligne la plus fréquente finit à l’épaisseur maximale', () => {
    const end = evaluateMap(model, 12)
    expect(Math.max(...end.arcs.map((a) => Number(a.w)))).toBeCloseTo(4.6, 5)
  })

  it('deux lignes apparaissant le même mois se tracent à la même vitesse, pas en la même durée', () => {
    // Lyon (short hop) and Paris (long haul) both appear for the first time in January: the short
    // line must finish drawing well before the long one, instead of both stretching across the month.
    const { view: v } = viewOf([
      { departure: '2026-01-05T08:00:00.000Z', origin: SEC, destination: 'LYON PART DIEU', amount: '10' },
      { departure: '2026-01-20T08:00:00.000Z', origin: SEC, destination: 'PARIS GARE DE LYON', amount: '50' },
    ])
    const m = v.map!
    const lyon = m.routes.findIndex((r) => r.name.includes('Lyon'))
    const paris = m.routes.findIndex((r) => r.name.includes('Paris'))
    expect(m.routes[paris].length).toBeGreaterThan(m.routes[lyon].length)
    const mid = evaluateMap(m, 0.5)
    expect(mid.arcs[lyon].off).toBe(0) // shorter line: already fully drawn at the same speed
    expect(mid.arcs[paris].off).toBeGreaterThan(0)
    expect(mid.arcs[paris].off).toBeLessThan(100)
  })

  it('les libellés ne se chevauchent pas (ou sont masqués)', () => {
    const shown = model.cities.filter((c) => !c.label.hidden)
    expect(shown.length).toBeGreaterThanOrEqual(3)
  })

  it('dessine tous les itinéraires géolocalisés, même au-delà du top 5 affiché sur l’écran de classement', () => {
    const cities = ['ROANNE', 'LYON PART DIEU', 'PARIS GARE DE LYON', 'ANNECY', 'MONTPELLIER SAINT ROCH', 'BORDEAUX SAINT JEAN']
    const many = viewOf(cities.map((dest, i) => ({ departure: `2026-02-0${i + 1}T10:00:00.000Z`, origin: SEC, destination: dest })))
    expect(many.view.routes.rows).toHaveLength(5) // ranking screen stays capped
    expect(many.view.map!.routes).toHaveLength(6) // the map draws every geolocated route
  })

  it('coupe et estompe le trait vers une ville étrangère au lieu de le tronquer net', () => {
    const { view } = viewOf([{ departure: '2026-02-01T10:00:00.000Z', origin: 'LYON PART DIEU', destination: 'GENEVE', amount: '30' }])
    const route = view.map!.routes[0]
    expect(route.fade).not.toBeNull() // the line reaching Genève fades instead of stopping mid-air
    const geneve = view.map!.cities.find((c) => c.name.includes('Gen'))!
    const place = index.resolve('GENEVE')!
    const genevePos = projectToFranceMap(place.cityLat, place.cityLon)
    // the city itself sits at its real (off-outline) position, not at the fade's end
    expect(geneve.x).toBeCloseTo(genevePos.x, 1)
    expect(geneve.y).toBeCloseTo(genevePos.y, 1)
    // the drawn path is cut short of Genève's actual position (Lyon ↔ Genève is a short hop, so only
    // the very end of the line falls outside France — but it's still genuinely cut, not drawn in full)
    const lyon = index.resolve('LYON PART DIEU')!
    const lyonPos = projectToFranceMap(lyon.cityLat, lyon.cityLon)
    const fullChord = Math.hypot(genevePos.x - lyonPos.x, genevePos.y - lyonPos.y)
    expect(route.length).toBeLessThan(fullChord)
    const [, endX, endY] = route.d.match(/(-?[\d.]+) (-?[\d.]+)$/)!.map(Number)
    expect(Math.hypot(endX - geneve.x, endY - geneve.y)).toBeGreaterThan(0)
    // the shareable mini-map fades the same way, and skips the (unlabelled) foreign dot
    const arc = view.franceMap.arcs[0]
    expect(arc.fade).not.toBeNull()
    expect(arc.dots).toHaveLength(0) // Lyon is the hub (no dot), Genève is foreign (no dot either)
  })
})

describe('cadrage de la carte', () => {
  it('garde la France entière quand les points sont éloignés', () => {
    expect(computeFrame([{ x: 208, y: 106 }, { x: 264, y: 242 }])).toEqual(FULL_FRAME)
  })
  it('ne trace la silhouette de la France que si le zoom reste modéré', () => {
    expect(showsOutline(FULL_FRAME)).toBe(true)
    expect(showsOutline(computeFrame([{ x: 255, y: 218 }, { x: 264, y: 242 }]))).toBe(false) // region: ~×3.4
    expect(showsOutline(computeFrame([{ x: 250, y: 200 }, { x: 320, y: 262 }]))).toBe(true) // a few départements
  })
  it('zoome quand tous les points sont regroupés, en gardant l’épaisseur des traits', () => {
    const f = computeFrame([{ x: 255, y: 218 }, { x: 264, y: 242 }, { x: 261, y: 244 }])
    expect(f.size).toBeLessThan(FULL_FRAME.size)
    expect(f.k).toBeCloseTo(f.size / FULL_FRAME.size, 6)
    expect(f.x).toBeGreaterThanOrEqual(10)
    expect(f.x + f.size).toBeLessThanOrEqual(415)
  })
  it("ne montre pas de contour de région à l'échelle nationale (Saint-Étienne → Paris)", () => {
    const { view } = viewOf(scenario)
    expect(view.map!.regionOutline).toBeNull()
    expect(view.franceMap.regionOutline).toBeNull()
  })

  it('montre le contour de la région quand tous les trajets y restent', () => {
    const regional = scenario.filter((r) => !r.origin.includes('PARIS') && !r.destination.includes('PARIS'))
    const { view } = viewOf(regional)
    const lyon = index.resolve('LYON PART DIEU')!
    const expected = regionOf(lyon.cityLat, lyon.cityLon)!.outline
    expect(view.map!.regionOutline).toBe(expected)
    expect(view.franceMap.regionOutline).toBe(expected)
  })

  it('trace des arcs quadratiques comme la maquette (Lyon → Paris)', () => {
    expect(arcPath({ x: 276.3, y: 229.4 }, { x: 207.9, y: 105.7 }, 0)).toBe('M276.3 229.4 Q224.8 177.1 207.9 105.7')
    expect(arcPath({ x: 276.3, y: 229.4 }, { x: 100.4, y: 171.3 }, 2)).toBe('M276.3 229.4 Q196.5 175.7 100.4 171.3')
  })

  it('centre le cadre régional sur le contour, même pour une région en bord de projection (Corse)', () => {
    // Corsica's projected position sits right at the corner of the map's coordinate space, so a frame
    // whose center gets clamped back inside that space (to stay within the full-France canvas) ends up
    // off-center on the region it's supposed to be showing — the bug this test guards against.
    const corsican: FixtureRow[] = [
      { departure: '2026-01-10T08:00:00.000Z', origin: 'AJACCIO', destination: 'BASTIA', amount: '25' },
      { departure: '2026-01-12T18:00:00.000Z', origin: 'BASTIA', destination: 'AJACCIO', amount: '25' },
    ]
    const { view } = viewOf(corsican)
    const bastia = index.resolve('BASTIA')!
    const region = regionOf(bastia.cityLat, bastia.cityLon)!
    expect(region.name).toBe('Corse')
    expect(view.map!.regionOutline).toBe(region.outline)
    const xs = region.points.map((p) => p.x)
    const ys = region.points.map((p) => p.y)
    const expectedCx = (Math.min(...xs) + Math.max(...xs)) / 2
    const expectedCy = (Math.min(...ys) + Math.max(...ys)) / 2
    const frame = view.map!.frame
    expect(frame.x + frame.size / 2).toBeCloseTo(expectedCx, 1)
    expect(frame.y + frame.size / 2).toBeCloseTo(expectedCy, 1)
  })

  it('garde la Corse en médaillon (contour statique, non centré) quand des trajets restent en métropole', () => {
    const mixed: FixtureRow[] = [
      ...scenario,
      { departure: '2026-05-10T08:00:00.000Z', origin: 'AJACCIO', destination: 'BASTIA', amount: '25' },
    ]
    const { view } = viewOf(mixed)
    expect(view.map!.regionOutline).toBeNull()
    expect(view.map!.frame).toEqual(FULL_FRAME)
  })
})
