/** Dates « civiles » au format AAAA-MM-JJ, sans heure ni fuseau. */
export type Day = string

const pad = (n: number) => String(n).padStart(2, '0')
const toUtc = (d: Day) => new Date(`${d}T00:00:00Z`)
const fromUtc = (d: Date): Day => d.toISOString().slice(0, 10)

export function isDay(v: unknown): v is Day {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const d = toUtc(v)
  return !Number.isNaN(d.getTime()) && fromUtc(d) === v
}

export function today(): Day {
  const n = new Date()
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`
}

export function addDays(d: Day, n: number): Day {
  const u = toUtc(d)
  u.setUTCDate(u.getUTCDate() + n)
  return fromUtc(u)
}

export const diffDays = (a: Day, b: Day) => Math.round((toUtc(b).getTime() - toUtc(a).getTime()) / 86_400_000)

/** Index de mois absolu, pratique pour comparer ou soustraire des mois. */
export const monthIndex = (d: Day) => Number(d.slice(0, 4)) * 12 + Number(d.slice(5, 7)) - 1

/** Le jour `day` du mois `index`, ramené au dernier jour si le mois est trop court. */
export function dayInMonth(index: number, day: number): Day {
  const y = Math.floor(index / 12)
  const m = index % 12
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
  return `${y}-${pad(m + 1)}-${pad(Math.min(day, last))}`
}

/** Dimanche de Pâques (algorithme grégorien de Meeus). */
function easter(y: number): Day {
  const a = y % 19
  const b = Math.floor(y / 100)
  const c = y % 100
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return `${y}-${pad(Math.floor(n / 31))}-${pad((n % 31) + 1)}`
}

const FIXED_HOLIDAYS = ['01-01', '05-01', '05-08', '07-14', '08-15', '11-01', '11-11', '12-25']
/** Du lundi au vendredi, hors jours fériés français. */
export function isWorkday(d: Day): boolean {
  const weekday = toUtc(d).getUTCDay()
  if (weekday === 0 || weekday === 6 || FIXED_HOLIDAYS.includes(d.slice(5))) return false
  // Lundi de Pâques, Ascension, lundi de Pentecôte.
  return ![1, 39, 50].includes(diffDays(easter(Number(d.slice(0, 4))), d))
}

export function lastWorkday(index: number): Day {
  let d = dayInMonth(index, 31)
  while (!isWorkday(d)) d = addDays(d, -1)
  return d
}

export const endOfMonth = (d: Day) => dayInMonth(monthIndex(d), 31)

const fmt = (o: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('fr-FR', { ...o, timeZone: 'UTC' })
  return (d: Day) => f.format(toUtc(d)).replace(/\b1 /, '1er ')
}
export const shortDay = fmt({ day: 'numeric', month: 'short' })
export const longDay = fmt({ day: 'numeric', month: 'long', year: 'numeric' })
export const weekDay = fmt({ weekday: 'short', day: 'numeric', month: 'short' })

const monthFmt = new Intl.DateTimeFormat('fr-FR', { month: 'long', timeZone: 'UTC' })
export const monthName = (index: number) => monthFmt.format(toUtc(dayInMonth(index, 1)))
export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function relativeDay(d: Day, ref: Day): string {
  const n = diffDays(ref, d)
  if (n === 0) return "aujourd'hui"
  if (n === 1) return 'demain'
  if (n > 1 && n < 15) return `dans ${n} jours`
  return weekDay(d)
}
