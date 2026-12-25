/** Tous les montants sont stockés en centimes (entiers) pour éviter les erreurs d'arrondi. */
const full = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })
const round = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })

const noNegativeZero = (n: number) => (Object.is(n, -0) ? 0 : n)

export const euros = (cents: number) => full.format(noNegativeZero(cents / 100))
/** Sans centimes, pour les estimations et les axes. */
export const eurosRound = (cents: number) => round.format(noNegativeZero(Math.round(cents / 100)))
export const signed = (cents: number, f = euros) => (cents > 0 ? '+' : cents < 0 ? '−' : '') + f(Math.abs(cents))

export function parseAmount(input: string): number | null {
  let s = input.replace(/[\s€]/g, '').replace('−', '-')
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.')
  if (!/^-?(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(s)) return null
  const cents = Math.round(Number(s) * 100)
  return Math.abs(cents) > 1e12 ? null : noNegativeZero(cents)
}

export const toInput = (cents: number) =>
  (cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2)).replace('.', ',')
