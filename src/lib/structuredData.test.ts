import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import App from '../App'
import { canonicalOf } from './routes'
import { DATA_REQUEST_STEPS, FAQ_ITEMS, jsonLdScriptOf, structuredDataOf } from './structuredData'

const parse = (script: string) => JSON.parse(script.replace(/^<script type="application\/ld\+json">|<\/script>$/g, ''))

describe('structured data (JSON-LD)', () => {
  it('describes the landing as a free web application', () => {
    const [data] = structuredDataOf('landing')
    expect(data).toMatchObject({ '@type': 'WebApplication', url: canonicalOf('landing'), isAccessibleForFree: true, inLanguage: 'fr' })
    expect(data).toMatchObject({ offers: { price: 0, priceCurrency: 'EUR' } })
  })

  it('describes the data-request page as a HowTo whose steps are shown on the page', () => {
    const [howTo] = structuredDataOf('data') as { step: { name: string; text: string }[] }[]
    expect(howTo.step).toHaveLength(DATA_REQUEST_STEPS.length)
    const page = renderToString(createElement(App, { route: 'data' }))
    for (const s of howTo.step) {
      expect(page).toContain(s.name)
      expect(page).toContain(s.text.replace(/'/g, '&#x27;'))
    }
  })

  it('describes the data-request page FAQ whose questions and answers are shown on the page', () => {
    const [, faq] = structuredDataOf('data') as { mainEntity: { name: string; acceptedAnswer: { text: string } }[] }[]
    expect(faq.mainEntity).toHaveLength(FAQ_ITEMS.length)
    const page = renderToString(createElement(App, { route: 'data' }))
    for (const entry of faq.mainEntity) {
      expect(page).toContain(entry.name.replace(/'/g, '&#x27;'))
      expect(page).toContain(entry.acceptedAnswer.text.replace(/'/g, '&#x27;'))
    }
  })

  it('has none for the legal page', () => {
    expect(jsonLdScriptOf('legal')).toBe('')
  })

  it('emits a script tag per node that parses back to the data and cannot be closed early', () => {
    const script = jsonLdScriptOf('landing')
    expect(parse(script)).toEqual(structuredDataOf('landing')[0])
    expect(script.replace(/<script type="application\/ld\+json">|<\/script>/g, '')).not.toContain('<')

    const [howTo, faq] = jsonLdScriptOf('data').split('</script>').filter(Boolean)
    expect(parse(`${howTo}</script>`)).toEqual(structuredDataOf('data')[0])
    expect(parse(`${faq}</script>`)).toEqual(structuredDataOf('data')[1])
  })
})
