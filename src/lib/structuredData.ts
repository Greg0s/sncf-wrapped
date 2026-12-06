import { canonicalOf, ROUTES, type Route } from './routes'

/*
 * Schema.org structured data (JSON-LD) for the public pages, so search engines and generative engines
 * don't have to guess what the site is. `scripts/prerender.tsx` inlines it into each page's <head>:
 * static JSON, nothing loaded from anywhere (CLAUDE.md constraint #1). Whatever it states must match the
 * page's visible text, which is why the data-request steps and the FAQ are shared with the pages that
 * render them.
 */

const AUTHOR = { '@type': 'Person', name: 'Greg', url: 'https://gregoiretinn.es' }

/** The three steps of the data-request page, shown on the page and described by its HowTo. */
export const DATA_REQUEST_STEPS = [
  { name: 'Envoie la demande', text: 'Tes infos, un mail tout prêt, 30 secondes.' },
  { name: 'Attends la réponse', text: 'Un mois maximum, souvent deux semaines.' },
  { name: 'Reviens l’importer', text: 'Dépose le fichier reçu ici, ton récap se fait aussitôt.' },
] as const

/** Direct-answer FAQ, shown on the data-request page and described by its FAQPage (issue #103). */
export const FAQ_ITEMS = [
  {
    q: 'Comment obtenir mon historique de trajets SNCF Connect\u00a0?',
    a: 'En demandant tes données personnelles à SNCF Connect (articles 15 et 20 du RGPD), par e-mail à dpo@connect.sncf. Cette page te prépare ce mail.',
  },
  {
    q: 'En combien de temps SNCF Connect répond-elle\u00a0?',
    a: 'Un mois maximum, c’est le délai légal. En pratique, compte plutôt deux semaines.',
  },
  {
    q: 'Que contient le fichier reçu\u00a0?',
    a: 'Un CSV listant tes trajets en train\u00a0: gares, dates, prix. Aucune donnée bancaire ni mot de passe.',
  },
  {
    q: 'Mes données sont-elles envoyées quelque part\u00a0?',
    a: 'Non. Le fichier est lu et ton récap est calculé entièrement dans ton navigateur\u00a0: rien n’est envoyé, stocké ni partagé.',
  },
  {
    q: 'Est-ce un site officiel SNCF\u00a0?',
    a: 'Non, c’est un projet personnel, sans lien avec la SNCF.',
  },
  {
    q: 'Quelles statistiques sont calculées\u00a0?',
    a: 'Des kilomètres parcourus, tes villes et gares les plus visitées, ton budget, ton trajet fétiche, et quelques autres, selon ce que ton fichier contient.',
  },
] as const

/** The page's JSON-LD nodes (one `<script>` tag each), empty for a page that has none. */
export function structuredDataOf(route: Route): Record<string, unknown>[] {
  const url = canonicalOf(route)
  switch (route) {
    case 'landing':
      return [
        {
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'SNCF Wrapped',
          url,
          description: ROUTES.landing.description,
          inLanguage: 'fr',
          applicationCategory: 'TravelApplication',
          operatingSystem: 'Web',
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' },
          author: AUTHOR,
        },
      ]
    case 'data':
      return [
        {
          '@context': 'https://schema.org',
          '@type': 'HowTo',
          name: 'Obtenir vos données de voyage',
          description: ROUTES.data.description,
          url,
          inLanguage: 'fr',
          step: DATA_REQUEST_STEPS.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.name, text: s.text })),
        },
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          url,
          inLanguage: 'fr',
          mainEntity: FAQ_ITEMS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        },
      ]
    case 'legal':
      return []
  }
}

/**
 * The page's `<script type="application/ld+json">` tags, concatenated ('' when it has none). `<` is
 * escaped so no string can close a script element early.
 */
export function jsonLdScriptOf(route: Route): string {
  return structuredDataOf(route)
    .map((data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`)
    .join('')
}
