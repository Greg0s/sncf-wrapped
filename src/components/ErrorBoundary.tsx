import { Component, type ErrorInfo, type ReactNode } from 'react'
import { TrainSticker } from './Stickers'

/**
 * Safety net: an unexpected file must never leave a blank page. "Incident voyageur": the train has left
 * the rails, with a way back home (which remounts the whole journey, so it clears the imported file from memory).
 */
export class ErrorBoundary extends Component<{ children: ReactNode; onReset: () => void }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Local console only: nothing is sent.
    console.error(error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="crash">
        <div className="crash-art" aria-hidden="true">
          {/* The track ends; the train's dashed path leaves it. */}
          <svg viewBox="0 0 300 200">
            <path d="M-600 160 H110" stroke="#F1F4F7" strokeOpacity=".34" strokeWidth="2" />
            <path d="M-600 154 H110" stroke="#F1F4F7" strokeOpacity=".2" strokeWidth="10" strokeDasharray="2 12" />
            <path d="M128 162 Q 150 170 165 192" fill="none" stroke="#E39BFD" strokeWidth="2.4" strokeDasharray="3 6" strokeLinecap="round" />
          </svg>
          <TrainSticker className="wst" width={120} />
        </div>
        <div className="crash-eyebrow">Incident voyageur</div>
        <h1>Oups, ton fichier a fait dérailler le récap</h1>
        <p>Ça vient de nous, pas de toi. Recharge la page ou réessaie avec ton export SNCF Connect.</p>
        <button
          type="button"
          onClick={() => {
            this.setState({ failed: false })
            this.props.onReset()
          }}
        >
          Revenir à l’accueil
        </button>
      </main>
    )
  }
}
