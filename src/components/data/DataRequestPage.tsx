import { useRef, useState, type CSSProperties } from 'react'
import { linkClick, pathOf } from '../../lib/routes'
import { DATA_REQUEST_STEPS, FAQ_ITEMS } from '../../lib/structuredData'
import { BackLink, PageFoot, PageIntro } from '../Page'
import { EnvelopeSticker } from '../Stickers'

/*
 * "Récupère tes données de voyage": helps draft the GDPR request to SNCF Connect. First name, last name
 * and email are only used to pre-fill the message on the device; nothing is sent to this site (the button
 * opens the user's mail client via a mailto link).
 */

const STEP_COLORS = ['#8DE8FD', '#7BBFFC', '#B5B5FE']

function Check() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7" />
    </svg>
  )
}

const MAIL_TO = 'dpo@connect.sncf'
const MAIL_SUBJECT = "Demande d'accès à mes données personnelles (art. 15 et 20 du RGPD)"

function buildMailBody(firstName: string, lastName: string, email: string): string {
  return [
    'Madame, Monsieur le Délégué à la Protection des Données,',
    '',
    "Conformément aux articles 15 et 20 du Règlement Général sur la Protection des Données (RGPD), je vous sollicite afin d'exercer mon droit d'accès concernant l'ensemble des données personnelles me concernant, détenues par SNCF Connect.",
    '',
    'Voici les informations associées à mon compte :',
    `Nom : ${lastName.trim() || 'xxx'}`,
    `Prénom : ${firstName.trim() || 'xxx'}`,
    `Adresse e-mail du compte : ${email.trim() || 'xxx'}`,
    '',
    "Je souhaite recevoir l'intégralité de ces informations sous un format structuré, couramment utilisé et lisible par machine (type JSON ou CSV).",
    '',
    "Je vous remercie de bien vouloir me transmettre ces données dans le délai d'un mois prévu par l'article 12.3 du RGPD.",
    '',
    "Dans l'attente de votre retour, je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.",
  ].join('\n')
}

export function DataRequestPage({ backHome, openLegal }: { backHome: () => void; openLegal: () => void }) {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [mailOpen, setMailOpen] = useState(false)
  const [sent, setSent] = useState(false)
  const [touched, setTouched] = useState(false)
  const [copied, setCopied] = useState('')
  const timer = useRef(0)

  const mailBody = buildMailBody(firstName, lastName, email)
  const okMail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  const [errFirst, errLast, errEmail] = [touched && !firstName.trim(), touched && !lastName.trim(), touched && !okMail]

  const copy = (text: string, key: string) => {
    const done = () => {
      setCopied(key)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(''), 1800)
    }
    void navigator.clipboard.writeText(text).then(done, done)
  }

  const sendMail = () => {
    if (!firstName.trim() || !lastName.trim() || !okMail) {
      setTouched(true)
      return
    }
    window.location.href = `mailto:${MAIL_TO}?subject=${encodeURIComponent(MAIL_SUBJECT)}&body=${encodeURIComponent(mailBody)}`
    setSent(true)
    setTouched(false)
  }

  const field = (label: string, value: string, set: (v: string) => void, placeholder: string, error: string | false, hint?: string, type = 'text') => (
    <label>
      {label}
      <input type={type} value={value} onChange={(e) => set(e.target.value)} placeholder={placeholder} aria-invalid={Boolean(error)} />
      {error ? <small className="is-error">{error}</small> : hint && <small>{hint}</small>}
    </label>
  )

  return (
    <main className="page is-data">
      <BackLink backHome={backHome} />
      <PageIntro
        eyebrow="Avant le départ"
        title="Récupère tes données de voyage"
        lead="SNCF Connect te les doit, c’est le RGPD. On t’a écrit le mail, tu n’as plus qu’à l’envoyer."
        sticker={<EnvelopeSticker className="page-stk" width={120} />}
      />
      <div className="page-body">
        <ol className="steps">
          {DATA_REQUEST_STEPS.map((step, i) => (
            <li key={step.name} style={{ '--c': STEP_COLORS[i] } as CSSProperties}>
              <i aria-hidden="true">{i === 0 && sent ? <Check /> : i + 1}</i>
              <h2>{step.name}</h2>
              <p>{step.text}</p>
              {i === 0 && !sent && (
                <form
                  className="form"
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault()
                    sendMail()
                  }}
                >
                  <p>Ça sert juste à remplir le mail, sur ton appareil. Rien n’arrive jusqu’ici.</p>
                  {field('Prénom', firstName, setFirstName, 'Camille', errFirst && 'Il faut ton prénom pour retrouver ton compte.')}
                  {field('Nom', lastName, setLastName, 'Durand', errLast && 'Il faut ton nom pour retrouver ton compte.')}
                  {field(
                    'E-mail de ton compte SNCF Connect',
                    email,
                    setEmail,
                    'camille.durand@email.fr',
                    errEmail && 'Mets l’adresse de ton compte, c’est elle qui prouve qu’il est à toi.',
                    'C’est lui qui prouve que le compte est à toi.',
                    'email',
                  )}
                  <button type="submit" className="form-cta" data-umami-event="data-request-send">
                    Ouvrir le mail tout prêt
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </button>
                  <button type="button" className="form-toggle" aria-expanded={mailOpen} onClick={() => setMailOpen(!mailOpen)}>
                    {mailOpen ? 'Masquer le texte' : 'Tu préfères copier le texte toi-même\u00a0?'}
                  </button>
                  {mailOpen && (
                    <div className="mail">
                      <div className="mail-copy">
                        <button type="button" onClick={() => copy(MAIL_TO, 'to')}>
                          {copied === 'to' ? 'Adresse copiée ✓' : 'Copier l’adresse'}
                        </button>
                        <button type="button" onClick={() => copy(MAIL_SUBJECT, 'subject')}>
                          {copied === 'subject' ? 'Objet copié ✓' : 'Copier l’objet'}
                        </button>
                        <button type="button" className="is-main" onClick={() => copy(mailBody, 'body')}>
                          {copied === 'body' ? 'Message copié ✓' : 'Copier le message'}
                        </button>
                      </div>
                      <div className="mail-text">
                        <dl>
                          <dt>À</dt>
                          <dd>{MAIL_TO}</dd>
                          <dt>Objet</dt>
                          <dd>{MAIL_SUBJECT}</dd>
                        </dl>
                        <p>{mailBody}</p>
                      </div>
                      {mailBody.includes('xxx') && <small>Les «&nbsp;xxx&nbsp;» se remplissent au fur et à mesure que tu complètes les champs.</small>}
                    </div>
                  )}
                </form>
              )}
              {i === 0 && sent && (
                <div className="form">
                  <div className="form-done">
                    <i aria-hidden="true">
                      <Check />
                    </i>
                    <span>
                      <b>Ta demande est prête à partir</b>
                      <span>Ton appli mail s’est ouverte avec le message pré-rempli. Relis-le, puis envoie-le.</span>
                    </span>
                  </div>
                  <button type="button" className="form-toggle" onClick={() => setSent(false)}>
                    Recommencer
                  </button>
                </div>
              )}
            </li>
          ))}
        </ol>
      </div>
      <p className="page-note">Le mail part de ta boîte, à {MAIL_TO}. Ce site n’en voit rien.</p>
      <section className="faq">
        <h2>Questions fréquentes</h2>
        {FAQ_ITEMS.map((item) => (
          <div key={item.q}>
            <h3>{item.q}</h3>
            <p>{item.a}</p>
          </div>
        ))}
      </section>
      <PageFoot>
        <a href={pathOf('legal')} onClick={linkClick(openLegal)}>
          Mentions légales
        </a>
      </PageFoot>
    </main>
  )
}
