import type { Stop } from './stops'

/*
 * The line of a page of stops (landing, wrapped): the travelled rail and the one still to go, a station
 * per stop with its name (desktop), the opening rings, the terminus line and the "next stop" display.
 * Everything here is positioned and coloured by useStops, frame by frame; this only lays out the nodes.
 */

function ArrowDown() {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 5v14M6 13l6 6 6-6" />
    </svg>
  )
}

export function StopsLine({ stops }: { stops: readonly Stop[] }) {
  return (
    <>
      <svg className="stops-rings" aria-hidden="true">
        {stops.map((s, i) => (
          <circle key={i} data-ring="" r="0" stroke={s.accent} />
        ))}
      </svg>
      <div className="stops-rail-done" data-rail-done="" />
      <div className="stops-rail-todo" data-rail-todo="" />
      <svg className="stops-endline" data-endline="" aria-hidden="true">
        <path />
      </svg>
      {stops.map((_, i) => (
        <span key={i} className="stops-dot" data-dot="" />
      ))}
      <div className="stops-names" aria-hidden="true">
        {stops.map((s, i) => (
          <span key={i} data-name="">
            {s.name}
          </span>
        ))}
      </div>
      <button type="button" className="stops-display" data-display="">
        <span className="stops-display-ring" />
        <span className="stops-display-rows">
          <span className="stops-display-row" data-display-row="">
            <span>
              <small>{stops.length > 2 ? 'Prochain arrêt' : 'Terminus'}</small>
              <b>{stops[1]?.name}</b>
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
    </>
  )
}
