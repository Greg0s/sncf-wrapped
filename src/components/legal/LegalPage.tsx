import type { ReactNode } from 'react'
import { BackLink, PageFoot, PageIntro } from '../Page'

/*
 * Legal notice + privacy policy in one page, reachable from a footer link. Content only: no state, no
 * network calls (kept out of scope of privacy.test.ts's file scan since it holds no logic).
 */

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  )
}

export function LegalPage({ backHome }: { backHome: () => void }) {
  return (
    <main className="page is-legal">
      <BackLink backHome={backHome} />
      <PageIntro eyebrow="Infos légales" title="Mentions légales" />
      <div className="page-body legal">
        <Section title="Éditeur du site">
          <p>
            Ce site est un projet personnel, à titre non professionnel, édité par une personne physique («&nbsp;Greg&nbsp;»). Conformément à l’article 6-III
            de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l’économie numérique, l’éditeur, personne physique n’agissant pas à titre
            professionnel, n’est pas tenu de rendre publiques les informations d’identification prévues par cet article, sous réserve de les avoir
            communiquées à son hébergeur. Contact : <a href="https://github.com/Greg0s/sncf-wrapped/issues">issues du dépôt GitHub</a>.
          </p>
        </Section>

        <Section title="Hébergement">
          <p>Le site est hébergé par GitHub, Inc., via le service GitHub Pages (88 Colin P Kelly Jr Street, San Francisco, CA 94107, États-Unis).</p>
        </Section>

        <Section title="Tes données">
          <p>Ce site ne collecte, ne stocke et ne transmet aucune donnée personnelle liée à tes trajets.</p>
          <ul>
            <li>
              Le fichier que tu déposes est lu et traité entièrement par ton navigateur : aucun envoi vers un serveur, aucun stockage, aucun partage
              avec un tiers.
            </li>
            <li>Aucun compte utilisateur, aucune police ou script tiers chargé depuis un serveur externe autre que ceux décrits ci-dessous.</li>
            <li>
              La page « Récupère tes données de voyage » ne fait que préremplir, sur ton appareil, un e-mail vers le délégué à la protection des
              données de SNCF Connect : les informations saisies (nom, prénom, e-mail) ne sont jamais transmises à ce site.
            </li>
          </ul>
          <p>
            <strong>Mesure d’audience.</strong> Ce site utilise{' '}
            <a href="https://www.goatcounter.com" target="_blank" rel="noopener noreferrer">
              GoatCounter
            </a>{' '}
            et{' '}
            <a href="https://umami.is" target="_blank" rel="noopener noreferrer">
              Umami
            </a>
            , deux outils de mesure d’audience sans cookie et sans profilage, chargés uniquement sur le site en production (jamais en
            développement). Ils comptent le nombre de visites et de pages vues de façon anonyme et agrégée, ainsi que quelques clics sur des
            boutons de l’interface (par exemple « voir mon récap », « télécharger », « partager ») afin de savoir quelles fonctionnalités sont
            utilisées. Ce comptage ne contient ni donnée personnelle ni information tirée de ton fichier. Ils ne déposent aucun cookie, ne
            nécessitent pas de consentement au sens de la réglementation applicable et n’ont jamais accès au fichier que tu déposes ni aux
            statistiques calculées à partir de celui-ci, qui ne quittent pas ton navigateur.
          </p>
          <p>
            <strong>Journalisation technique par l’hébergeur.</strong> Comme tout hébergeur web, GitHub Pages peut journaliser techniquement
            certaines informations liées aux requêtes (par exemple l’adresse IP) au niveau de son infrastructure, dans le cadre strict de la
            délivrance des pages du site. Ce traitement est réalisé par GitHub, indépendamment de l’éditeur de ce site, qui n’y a pas accès et
            n’exerce aucun contrôle dessus.
          </p>
          <p>
            <strong>Tes droits.</strong> Aucune donnée personnelle identifiable n’étant collectée ni conservée par ce site, il n’y a rien à
            rectifier, supprimer ou exporter auprès de son éditeur. Pour les données que la SNCF détient sur toi, vois la page « Récupère tes
            données de voyage ».
          </p>
        </Section>

        <Section title="Propriété intellectuelle">
          <p>
            « SNCF Wrapped » est un projet non officiel, sans lien avec la SNCF ni avec Spotify. « SNCF » et « SNCF Connect » sont des marques
            déposées appartenant à leurs titulaires respectifs.
          </p>
          <p>
            Le code source est consultable sur le <a href="https://github.com/Greg0s/sncf-wrapped">dépôt GitHub du projet</a>. Les données de
            référence des gares et villes proviennent de SNCF Open Data (licence ODbL) et de l’IGN Admin Express (Licence Ouverte / Etalab).
          </p>
        </Section>

        <Section title="Responsabilité">
          <p>
            Les statistiques affichées (kilomètres, budget, classements…) sont calculées à partir du fichier que tu déposes et comportent des
            approximations : les distances sont estimées à vol d’oiseau puis majorées d’un facteur correcteur, et aucune durée de trajet n’est
            disponible dans le fichier source. L’éditeur ne garantit pas l’exactitude de ces résultats.
          </p>
        </Section>

        <Section title="Droit applicable">
          <p>Les présentes mentions sont soumises au droit français.</p>
        </Section>
      </div>
      <PageFoot />
    </main>
  )
}
