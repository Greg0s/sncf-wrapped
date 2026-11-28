import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { linkClick, pathOf } from "../../lib/routes";
import { Logo } from "../Logo";
import { LandingDemo } from "./LandingDemo";
import { STOPS } from "./stops";
import { useStops } from "./useStops";

/*
 * Landing: five "stops" along a train line, one full screen at a time (see stops.ts and useStops.ts for the
 * motion, src/styles/landing.css for the layout). Phones get one column; from 761px wide, text on the left
 * and a visual on the right. The terminus ends on the main action: the line runs on into "Voir mon récap".
 * Prerendered at build time: nothing here reads the DOM while rendering.
 */

const BLURRED_ANSWERS = [
  { label: "Votre ville la plus visitée", value: "Marseille" },
  { label: "Ce que le train vous a coûté", value: "2 438 €" },
  { label: "Vos kilomètres parcourus", value: "31 144 km" },
  { label: "Votre trajet fétiche", value: "Nantes → Paris" },
];

const STEPS = [
  { title: "Demandez votre historique", text: "Une demande d’accès à vos données personnelles suffit." },
  { title: "Déposez le fichier", text: "Il est lu par votre navigateur. Rien n’est téléversé." },
  { title: "Découvrez votre wrapped", text: "Une année en particulier, ou tout votre historique." },
];

// Decorative loops (phones only): each enters from below the bottom edge and leaves past the right one,
// so the line is never seen to stop.
const LOOP_A =
  "M40 330 C 55 230, 110 170, 165 185 C 228 202, 205 262, 162 248 C 112 232, 140 128, 205 108 C 250 94, 290 96, 360 52";
const LOOP_B =
  "M-20 300 C 40 250, 70 190, 140 196 C 205 202, 196 262, 150 254 C 100 244, 128 140, 196 118 C 246 102, 300 120, 360 70";

function Loop({ d }: { d: string }) {
  return (
    <svg className="pn-loop" data-loop="" viewBox="0 0 300 280" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function Panel({ index, loop, children }: { index: number; loop?: string; children: ReactNode }) {
  return (
    <section className="pn" data-panel="" style={{ "--acc": STOPS[index].accent, zIndex: index + 1 } as CSSProperties}>
      <div className="pn-tint" data-tint="" />
      {loop && <Loop d={loop} />}
      <div className="pn-ct">{children}</div>
      <div className="pn-shade" data-shade="" />
    </section>
  );
}

/** Desktop hero visual: three screens of a wrapped, fanned out. */
function CardFan() {
  return (
    <div className="fan" aria-hidden="true">
      <div className="fan-card" style={{ "--c": "#E39BFD", left: 120, top: 30, rotate: "7deg" } as CSSProperties}>
        <small>Ce que ça vous a coûté</small>
        <b>
          2 438<span>€</span>
        </b>
        <p>Dont 312 € en juillet.</p>
      </div>
      <div className="fan-card" style={{ "--c": "#B5B5FE", left: 60, top: 70, rotate: "-4deg" } as CSSProperties}>
        <small>Votre ville la plus visitée</small>
        <b className="is-word">Marseille</b>
        <p>34 arrivées.</p>
      </div>
      <div className="fan-card" style={{ "--c": "#8DE8FD", left: 0, top: 200, rotate: "-1deg" } as CSSProperties}>
        <small>Distance parcourue</small>
        <b>
          31 144<span>km</span>
        </b>
        <p>Les trois quarts du tour de la Terre.</p>
      </div>
    </div>
  );
}

/** Desktop terminus visual: where the file goes, and the server it never reaches. */
function DataFlow() {
  return (
    <svg className="flow" viewBox="0 0 460 330" role="img" aria-label="Votre fichier est lu par votre navigateur, qui affiche votre récap. Il n’est jamais envoyé à un serveur.">
      <path className="flow-line" d="M24 30 V 290" />
      <path className="flow-never" d="M24 160 H 330" />
      <circle cx="24" cy="30" r="9" />
      <circle className="is-on" cx="24" cy="160" r="9" />
      <circle cx="24" cy="290" r="9" />
      <circle className="is-off" cx="350" cy="160" r="18" />
      <path className="flow-cross" d="M343 153 l14 14 M357 153 l-14 14" />
      <text x="54" y="28">Votre fichier</text>
      <text className="is-sub" x="54" y="50">L’export de SNCF Connect</text>
      <text x="54" y="138">Votre navigateur</text>
      <text className="is-sub" x="54" y="196">Lit et calcule tout,</text>
      <text className="is-sub" x="54" y="216">sur place</text>
      <text x="54" y="288">Votre récap</text>
      <text className="is-sub" x="54" y="310">Affiché, jamais envoyé</text>
      <text className="is-off" x="350" y="208" textAnchor="middle">Un serveur</text>
      <text className="is-sub" x="350" y="228" textAnchor="middle">jamais</text>
    </svg>
  );
}

function ArrowDown() {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 5v14M6 13l6 6 6-6" />
    </svg>
  );
}

export function Landing({
  openData,
  openImport,
  openLegal,
  modal,
}: {
  openData: () => void;
  openImport: () => void;
  openLegal: () => void;
  modal: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [settled, setSettled] = useState(0);
  useStops(root, { onSettle: setSettled, paused: Boolean(modal) });

  return (
    <div className="stops" ref={root}>
      <div className="stops-track" data-stops-track="" aria-hidden="true">
        {STOPS.map((s) => (
          <div key={s.name} className="stops-stop" />
        ))}
      </div>

      <div className="stops-stage">
        <Panel index={0} loop={LOOP_A}>
          <div className="pn-txt">
            <div className="pn-eyebrow" data-item="">
              <Logo size={22} intro />
              SNCF Wrapped
            </div>
            <h1 className="pn-title is-hero" data-item="">
              Le palmarès de vos années de voyage
            </h1>
            <p className="pn-lead" data-item="">
              Retracez l’historique de vos trajets et découvrez vos habitudes de voyage comme vous ne les avez jamais vues.
            </p>
            <div data-item="">
              <button type="button" className="stops-btn" onClick={openImport} data-umami-event="start-import-hero">
                Voir mon récap
              </button>
            </div>
            <p className="pn-fine" data-item="">
              Gratuit et sans compte. Vos données restent sur votre appareil.
            </p>
          </div>
          <div className="pn-vis is-desktop" data-item="">
            <CardFan />
          </div>
        </Panel>

        <Panel index={1}>
          <div className="pn-txt">
            <div className="pn-eyebrow" data-item="">01 — Aperçu</div>
            <h2 className="pn-title" data-item="">À quoi ressemble votre wrapped</h2>
            <p className="pn-lead is-after" data-item="">
              <span className="is-desktop">Trois écrans de votre récap, ici </span>
              <span className="is-mobile">Exemple </span>avec des trajets fictifs.
            </p>
          </div>
          <div className="pn-vis" data-item="">
            <LandingDemo active={settled === 1} />
          </div>
        </Panel>

        <Panel index={2} loop={LOOP_B}>
          <div className="pn-txt">
            <div className="pn-eyebrow" data-item="">02 — Vos réponses</div>
            <h2 className="pn-title" data-item="">Votre historique connaît déjà les réponses</h2>
            <p className="pn-lead is-after" data-item="">
              Votre wrapped les dévoile une par une.
            </p>
          </div>
          <div className="pn-vis" data-item="">
            <div className="blurlist">
              {BLURRED_ANSWERS.map((row) => (
                <div key={row.label}>
                  <span>{row.label}</span>
                  <span aria-hidden="true">{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        </Panel>

        <Panel index={3} loop={LOOP_A}>
          <div className="pn-txt">
            <div className="pn-eyebrow" data-item="">03 — Mode d’emploi</div>
            <h2 className="pn-title" data-item="">En trois gestes</h2>
            <p className="pn-lead is-desktop" data-item="">
              Une demande à SNCF Connect, un fichier, et c’est parti.
            </p>
            <div className="is-after" data-item="">
              <a className="stops-link" href={pathOf("data")} onClick={linkClick(openData)}>
                Obtenir mes données
                <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
            </div>
          </div>
          <div className="pn-vis" data-item="">
            <ol className="route">
              {STEPS.map((s, i) => (
                <li key={s.title}>
                  <span className="route-n" aria-hidden="true">
                    {i + 1}
                  </span>
                  <div>
                    <b>{s.title}</b>
                    <span>{s.text}</span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Panel>

        <Panel index={4}>
          <div className="pn-txt">
            <div className="pn-eyebrow" data-item="">Terminus — Votre récap</div>
            <h2 className="pn-title" data-item="">Votre récap vous attend</h2>
            <p className="pn-lead" data-item="">
              Rien ne quitte votre appareil : le fichier est lu par votre navigateur. Pas de serveur, pas de compte, pas de traçage.
            </p>
            <div data-item="">
              <span className="stamp">100 % côté client</span>
            </div>
            {/* Not a staggered item: it appears last, when the line reaches it (useStops). */}
            <div className="pn-endcta" data-endcta="">
              <div className="pn-endcta-inner" data-endcta-inner="">
                <button type="button" className="stops-btn is-big" onClick={openImport} data-umami-event="start-import-footer">
                  Voir mon récap
                  <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </button>
                <span className="is-desktop">Déposez votre export, le récap s’affiche aussitôt.</span>
              </div>
            </div>
            <p className="pn-credits" data-item="">
              Projet non officiel, par{" "}
              <a href="https://gregoiretinn.es" target="_blank" rel="noopener noreferrer">
                Greg
              </a>
              . Contient des données SNCF Open Data (ODbL) et IGN Admin Express (Licence Ouverte / Etalab).{" "}
              <a href={pathOf("legal")} onClick={linkClick(openLegal)}>
                Mentions légales
              </a>
            </p>
          </div>
          <div className="pn-vis is-desktop" data-item="">
            <DataFlow />
          </div>
        </Panel>

        <svg className="stops-rings" aria-hidden="true">
          {STOPS.map((s) => (
            <circle key={s.name} data-ring="" r="0" stroke={s.accent} />
          ))}
        </svg>
        <div className="stops-rail-done" data-rail-done="" />
        <div className="stops-rail-todo" data-rail-todo="" />
        <svg className="stops-endline" data-endline="" aria-hidden="true">
          <path />
        </svg>
        {STOPS.map((s) => (
          <span key={s.name} className="stops-dot" data-dot="" />
        ))}
        <div className="stops-names" aria-hidden="true">
          {STOPS.map((s) => (
            <span key={s.name} data-name="">
              {s.name}
            </span>
          ))}
        </div>
        <button type="button" className="stops-display" data-display="">
          <span className="stops-display-ring" />
          <span className="stops-display-rows">
            <span className="stops-display-row" data-display-row="">
              <span>
                <small>Prochain arrêt</small>
                <b>{STOPS[1].name}</b>
              </span>
              <ArrowDown />
            </span>
            <span className="stops-display-row" data-display-row="">
              <span>
                <small />
                <b />
              </span>
              <ArrowDown />
            </span>
          </span>
        </button>
      </div>
      {modal}
    </div>
  );
}
