/** Integer in French format: "31 144" (plain space, as in the mockup). */
export const fmtNum = (n: number): string => Math.round(n).toLocaleString('fr-FR').replace(/[  ]/g, ' ')

/**
 * Short form for the shareable card's totals, where room is tight: full up to 99 999, then "236k", then
 * "2,2M". From 6 digits on, a full number would overflow its column on the story format.
 */
export function fmtCompact(n: number): string {
  if (Math.round(n) < 100_000) return fmtNum(n)
  const k = Math.round(n / 1000)
  if (k < 1000) return `${k}k`
  return `${String(Math.round(n / 100_000) / 10).replace('.', ',')}M`
}

/**
 * Amount shown on screens: whole euros from 10 € up ("850 €"), cents below that ("1,50 €"),
 * so a 1.50 € ticket doesn't get rounded to "2 €".
 */
export const fmtEur = (n: number): string => (n >= 10 || Number.isInteger(n) ? `${fmtNum(n)} €` : `${n.toFixed(2).replace('.', ',')} €`)

/** In French, 0 and 1 both take the singular. */
export const plural = (n: number, one: string, many: string): string => (n > 1 ? many : one)

export const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)
