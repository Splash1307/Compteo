import { addDays, capitalize, dayInMonth, diffDays, endOfMonth, isDay as isValidDay, lastWorkday, monthIndex, monthName, type Day } from './dates'
import { upgradeIcon } from './icons'

export type Account = { id: string; name: string; color: number; closed?: boolean }

/** Un « point » : les soldes relevés un jour donné, après les opérations de ce jour. Un seul par mois. */
export type CheckIn = { date: Day; balances: Record<string, number> }

export type Rule = { unit: 'day' | 'week' | 'month'; every: number; lastDay?: boolean; /** Avec lastDay : le dernier jour ouvré. */ workday?: boolean }

export type Recurring = {
  id: string
  name: string
  icon: string
  /** Centimes signés : négatif = dépense, positif = rentrée. */
  amount: number
  rule: Rule
  /** Première échéance : c'est elle qui cale toutes les suivantes. */
  start: Day
  /** Bornes de validité incluses, posées lors d'une modification ou d'un arrêt. */
  from?: Day
  to?: Day
  /** Ancienne version, gardée uniquement pour que les bilans passés restent justes. */
  replaced?: boolean
}

export type OneOff = { id: string; name: string; icon: string; amount: number; date: Day }

/** Une cagnotte réserve une part du total pour un projet. Elle ne change jamais le total. */
export type Pot = { id: string; name: string; icon: string; goal?: number; due?: Day; moves: PotMove[] }
export type PotMove = { id: string; date: Day; amount: number }

export type Theme = 'auto' | 'light' | 'dark'

export type State = {
  version: 1
  accounts: Account[]
  checkIns: CheckIn[]
  recurring: Recurring[]
  oneOffs: OneOff[]
  pots: Pot[]
  theme: Theme
  /** Montant à mettre de côté chaque mois, en centimes. Absent tant qu'il n'est pas choisi. */
  savingGoal?: number
  /** Cagnotte qui reçoit l'épargne du mois, si la personne en a choisi une. */
  savingPot?: string
  /** Date de la dernière paie dont l'épargne a été versée ou passée. */
  savingDone?: Day
  /** Jour du dernier export d'une sauvegarde. */
  lastExport?: Day
  /** Vrai une fois les anciens emojis automatiques remplacés par des logos. */
  logos?: true
}

export const emptyState: State = { version: 1, accounts: [], checkIns: [], recurring: [], oneOffs: [], pots: [], theme: 'auto', logos: true }

export type Entry = { key: string; sourceId: string; name: string; icon: string; amount: number; date: Day; kind: 'recurring' | 'oneOff' }

const max = (a: Day, b?: Day) => (b && b > a ? b : a)
const min = (a: Day, b?: Day) => (b && b < a ? b : a)

/** Échéances comprises entre `from` et `to`, bornes incluses. */
export function occurrences(r: Pick<Recurring, 'rule' | 'start' | 'from' | 'to'>, from: Day, to: Day): Day[] {
  const lo = max(max(from, r.start), r.from)
  const hi = min(to, r.to)
  const out: Day[] = []
  if (lo > hi) return out
  const every = Math.max(1, r.rule.every)

  if (r.rule.unit === 'month') {
    const first = monthIndex(r.start)
    const day = r.rule.lastDay ? 31 : Number(r.start.slice(8))
    let k = Math.max(0, Math.floor((monthIndex(lo) - first) / every))
    for (; ; k++) {
      const month = first + k * every
      const d = r.rule.lastDay && r.rule.workday ? lastWorkday(month) : dayInMonth(month, day)
      if (d > hi) return out
      if (d >= lo) out.push(d)
    }
  }
  const step = every * (r.rule.unit === 'week' ? 7 : 1)
  let d = addDays(r.start, Math.ceil(diffDays(r.start, lo) / step) * step)
  for (; d <= hi; d = addDays(d, step)) out.push(d)
  return out
}

export function nextOccurrence(r: Pick<Recurring, 'rule' | 'start' | 'from' | 'to'>, ref: Day): Day | null {
  const base = max(max(ref, r.start), r.from)
  const horizon = r.rule.every * (r.rule.unit === 'month' ? 31 : r.rule.unit === 'week' ? 7 : 1) + 31
  return occurrences(r, base, addDays(base, horizon))[0] ?? null
}

/** Équivalent annuel, en centimes signés. */
export function yearly(r: Pick<Recurring, 'amount' | 'rule'>): number {
  const perYear = { day: 365.25, week: 365.25 / 7, month: 12 }[r.rule.unit]
  return (r.amount * perYear) / r.rule.every
}
export const monthly = (r: Pick<Recurring, 'amount' | 'rule'>) => yearly(r) / 12

export function describeRule({ unit, every, lastDay, workday }: Rule, start: Day): string {
  const day = Number(start.slice(8))
  if (unit === 'month') {
    const when = lastDay ? (workday ? 'le dernier jour ouvré' : 'le dernier jour') : `le ${day === 1 ? '1er' : day}`
    if (every === 1) return lastDay ? `${capitalize(when)} du mois` : `Chaque mois, ${when}`
    if (every === 12) {
      const month = monthName(monthIndex(start))
      return lastDay ? `Chaque année, fin ${month}` : `Chaque année, ${when} ${month}`
    }
    return `Tous les ${every} mois, ${when}`
  }
  if (unit === 'week') return every === 1 ? 'Chaque semaine' : `Toutes les ${every} semaines`
  return every === 1 ? 'Chaque jour' : `Tous les ${every} jours`
}

/** Tous les mouvements connus (récurrents et ponctuels) entre deux dates incluses, triés par date. */
export function entries(s: State, from: Day, to: Day): Entry[] {
  const out: Entry[] = []
  for (const r of s.recurring)
    for (const date of occurrences(r, from, to))
      out.push({ key: `${r.id}@${date}`, sourceId: r.id, name: r.name, icon: r.icon, amount: r.amount, date, kind: 'recurring' })
  for (const o of s.oneOffs)
    if (o.date >= from && o.date <= to)
      out.push({ key: o.id, sourceId: o.id, name: o.name, icon: o.icon, amount: o.amount, date: o.date, kind: 'oneOff' })
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.amount - b.amount)
}

export const total = (c: CheckIn) => Object.values(c.balances).reduce((a, b) => a + b, 0)
const sum = (list: { amount: number }[]) => list.reduce((a, b) => a + b.amount, 0)

/** Ce qui reste pour vivre chaque mois une fois les dépenses fixes et l'épargne retirées. */
export function monthlyBudget(s: State) {
  const live = s.recurring.filter((r) => !r.to && !r.replaced).map(monthly)
  const income = live.filter((v) => v > 0).reduce((a, b) => a + b, 0)
  const fixed = 0 - live.filter((v) => v < 0).reduce((a, b) => a + b, 0)
  const spendable = income - fixed - (s.savingGoal ?? 0)
  return { income, fixed, spendable, perWeek: (spendable * 12 * 7) / 365.25 }
}

export const potBalance = (p: Pot) => p.moves.reduce((a, m) => a + m.amount, 0)

/** Ce qui n'est réservé par aucune cagnotte, d'après le dernier point. */
export function freeMoney(s: State): number {
  const last = s.checkIns.at(-1)
  return (last ? total(last) : 0) - s.pots.reduce((a, p) => a + potBalance(p), 0)
}

/** Versement mensuel, arrondi à l'euro supérieur, pour atteindre l'objectif à temps, ou null s'il n'y a rien à calculer. */
export function potMonthly(p: Pot, ref: Day): number | null {
  if (!p.goal || !p.due || p.due < ref) return null
  const left = p.goal - potBalance(p)
  return left > 0 ? Math.ceil(left / Math.max(1, monthIndex(p.due) - monthIndex(ref)) / 100) * 100 : null
}

export function movePot(s: State, id: string, move: PotMove): State {
  return { ...s, pots: s.pots.map((p) => (p.id === id ? { ...p, moves: [...p.moves, move] } : p)) }
}

export function deletePot(s: State, id: string): State {
  return { ...s, pots: s.pots.filter((p) => p.id !== id), savingPot: s.savingPot === id ? undefined : s.savingPot }
}

/** Choisit l'épargne du mois ; les paies déjà passées ne sont pas réclamées après coup. */
export function setSaving(s: State, amount: number, pot: string | undefined, ref: Day): State {
  return { ...s, savingGoal: amount, savingPot: pot, savingDone: pot && !s.savingPot ? addDays(ref, -1) : s.savingDone }
}

/** L'épargne à ranger quand la dernière paie est tombée, ou null. */
export function savingDue(s: State, ref: Day): { pot: Pot; amount: number; date: Day } | null {
  const pot = s.pots.find((p) => p.id === s.savingPot)
  if (!pot || !s.savingGoal) return null
  const incomes = entries(s, addDays(ref, -31), ref).filter((e) => e.kind === 'recurring' && e.amount > 0)
  // La paie est la plus grosse rentrée ; la marge laisse passer une augmentation.
  const pay = Math.max(0, ...incomes.map((e) => e.amount)) / 2
  const date = incomes.filter((e) => e.amount >= pay).at(-1)?.date
  if (!date || (s.savingDone && date <= s.savingDone)) return null
  const amount = pot.goal ? Math.min(s.savingGoal, pot.goal - potBalance(pot)) : s.savingGoal
  return amount > 0 ? { pot, amount, date } : null
}

const BACKUP_DAYS = 31
/** Vrai si les données ont plus d'un mois sans avoir été sauvegardées. */
export function backupDue(s: State, ref: Day): boolean {
  const since = s.lastExport ?? s.checkIns[0]?.date
  return since !== undefined && diffDays(since, ref) >= BACKUP_DAYS
}

export type Period = {
  start: CheckIn
  end: CheckIn
  days: number
  entries: Entry[]
  income: number
  expenses: number
  /** Argent des livrets apparus entre les deux points : ce n'est ni un gain ni une dépense. */
  added: number
  /** Ce que les soldes ont fait en plus ou en moins de ce qui était prévu. Négatif = dépenses non notées. */
  untracked: number
}

export function computePeriod(s: State, start: CheckIn, end: CheckIn): Period {
  const list = entries(s, addDays(start.date, 1), end.date)
  let added = 0
  for (const [id, v] of Object.entries(end.balances)) if (!(id in start.balances)) added += v
  // Un livret absent du point suivant sans avoir été clôturé n'a simplement pas été relevé.
  for (const [id, v] of Object.entries(start.balances))
    if (!(id in end.balances) && !s.accounts.find((a) => a.id === id)?.closed) added -= v
  const income = sum(list.filter((e) => e.amount > 0))
  const expenses = sum(list.filter((e) => e.amount < 0))
  return {
    start,
    end,
    days: diffDays(start.date, end.date),
    entries: list,
    income,
    expenses,
    added,
    untracked: total(end) - total(start) - added - income - expenses,
  }
}

export const periods = (s: State): Period[] => s.checkIns.slice(1).map((c, i) => computePeriod(s, s.checkIns[i]!, c))

/** Dernier mois couvert par la période : le point du 1er février clôt janvier. */
export const periodMonth = (p: Pick<Period, 'start' | 'end'>) => Math.max(monthIndex(p.start.date), monthIndex(p.end.date) - 1)

/** Variation réelle du total, hors livrets ajoutés au suivi. */
export const periodChange = (p: Period) => total(p.end) - total(p.start) - p.added

export type Year = { year: number; periods: Period[]; earned: number; spent: number; saved: number; best: Period | null }

/** Bilans regroupés par année, la plus récente en premier. */
export function years(s: State): Year[] {
  const all = periods(s)
  const list = [...new Set(all.map((p) => Math.floor(periodMonth(p) / 12)))].sort((a, b) => b - a)
  return list.map((year) => {
    const ps = all.filter((p) => Math.floor(periodMonth(p) / 12) === year)
    const earned = ps.reduce((a, p) => a + p.income + Math.max(0, p.untracked), 0)
    const spent = 0 - ps.reduce((a, p) => a + p.expenses + Math.min(0, p.untracked), 0)
    const top = ps.reduce((a, p) => (periodChange(p) > periodChange(a) ? p : a))
    return { year, periods: ps, earned, spent, saved: earned - spent, best: ps.length > 1 && periodChange(top) > 0 ? top : null }
  })
}

export function periodLabel(p: Pick<Period, 'start' | 'end'>): string {
  const a = monthIndex(p.start.date)
  const b = periodMonth(p)
  const year = Math.floor(b / 12)
  return capitalize(a === b ? `${monthName(a)} ${year}` : `${monthName(a)} – ${monthName(b)} ${year}`)
}

/** Dépense quotidienne moyenne non notée (centimes positifs) sur les 3 derniers bilans, ou null si trop peu de recul. */
export function dailySpending(s: State): number | null {
  const last = periods(s).slice(-3)
  const days = last.reduce((a, p) => a + p.days, 0)
  if (days < 14) return null
  return Math.max(0, -last.reduce((a, p) => a + p.untracked, 0) / days)
}

export function forecast(s: State, ref: Day) {
  const last = s.checkIns.at(-1)
  if (!last) return null
  const end = endOfMonth(ref)
  const known = total(last) + sum(entries(s, addDays(last.date, 1), end))
  const daily = dailySpending(s)
  return { end, known, withDaily: daily === null ? null : known - daily * Math.max(0, diffDays(last.date, end)) }
}

export function checkInDue(s: State, ref: Day): boolean {
  const last = s.checkIns.at(-1)
  return !last || monthIndex(last.date) < monthIndex(ref)
}

/** Enregistre un point ; remplace celui du même mois, et l'original si on en a changé la date. */
export function saveCheckIn(s: State, c: CheckIn, originalDate?: Day): State {
  const kept = s.checkIns.filter((x) => x.date !== originalDate && monthIndex(x.date) !== monthIndex(c.date))
  return { ...s, checkIns: [...kept, c].sort((a, b) => a.date.localeCompare(b.date)) }
}

export function addAccount(s: State, a: Account, balance: number): State {
  const last = s.checkIns.at(-1)
  const checkIns = last
    ? [...s.checkIns.slice(0, -1), { ...last, balances: { ...last.balances, [a.id]: balance } }]
    : s.checkIns
  return { ...s, accounts: [...s.accounts, a], checkIns }
}

export function deleteAccount(s: State, id: string): State {
  return {
    ...s,
    accounts: s.accounts.filter((a) => a.id !== id),
    checkIns: s.checkIns
      .map((c) => ({ ...c, balances: Object.fromEntries(Object.entries(c.balances).filter(([k]) => k !== id)) }))
      .filter((c) => Object.keys(c.balances).length > 0),
  }
}

export const hasPast = (r: Recurring, ref: Day) => occurrences(r, r.start, addDays(ref, -1)).length > 0

/**
 * Modifie un récurrent. Sans `rewritePast`, l'ancienne version reste valable jusqu'à hier
 * pour qu'une hausse de prix ne change pas les bilans déjà passés.
 */
export function updateRecurring(s: State, next: Recurring, ref: Day, rewritePast: boolean, newId: string): State {
  const old = s.recurring.find((r) => r.id === next.id)
  if (!old) return s
  if (rewritePast || !hasPast(old, ref)) return { ...s, recurring: s.recurring.map((r) => (r.id === old.id ? next : r)) }
  return {
    ...s,
    recurring: s.recurring.flatMap((r) =>
      r.id === old.id
        ? [
            { ...old, to: min(addDays(ref, -1), old.to), replaced: true },
            { ...next, id: newId, from: ref, to: undefined, replaced: undefined },
          ]
        : [r],
    ),
  }
}

/** Vérifie une sauvegarde importée ; lève une erreur si elle est inutilisable. */
export function parseBackup(raw: unknown): State {
  const fail = (): never => {
    throw new Error('Sauvegarde invalide')
  }
  const obj = (v: unknown): Record<string, unknown> =>
    v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : fail()
  const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : fail())
  const str = (v: unknown): string => (typeof v === 'string' ? v : fail())
  const int = (v: unknown): number => (Number.isSafeInteger(v) ? (v as number) : fail())
  const day = (v: unknown): Day => (isValidDay(v) ? v : fail())
  const optDay = (v: unknown) => (v === undefined ? undefined : day(v))

  const o = obj(raw)
  if (o.version !== 1) fail()
  const accounts = arr(o.accounts).map((v): Account => {
    const a = obj(v)
    return { id: str(a.id), name: str(a.name), color: Math.abs(int(a.color)) % 8, closed: a.closed === true || undefined }
  })
  const ids = new Set(accounts.map((a) => a.id))
  const base: State = { ...emptyState, accounts }
  const withLogo = o.logos === true ? <T,>(x: T) => x : upgradeIcon
  // Absent des sauvegardes d'avant les cagnottes.
  const pots = (o.pots === undefined ? [] : arr(o.pots)).map((v): Pot => {
    const p = obj(v)
    const moves = arr(p.moves).map((m): PotMove => {
      const x = obj(m)
      return { id: str(x.id), date: day(x.date), amount: int(x.amount) }
    })
    return { id: str(p.id), name: str(p.name), icon: str(p.icon), goal: p.goal === undefined ? undefined : int(p.goal), due: optDay(p.due), moves }
  })
  return {
    ...arr(o.checkIns)
      .map((v): CheckIn => {
        const c = obj(v)
        const balances = Object.entries(obj(c.balances)).map(([k, n]) => [ids.has(k) ? k : fail(), int(n)] as const)
        return { date: day(c.date), balances: Object.fromEntries(balances) }
      })
      .reduce((s, c) => saveCheckIn(s, c), base),
    recurring: arr(o.recurring).map((v): Recurring => {
      const r = obj(v)
      const rule = obj(r.rule)
      const unit = rule.unit
      const every = int(rule.every)
      if ((unit !== 'day' && unit !== 'week' && unit !== 'month') || every < 1 || every > 999) return fail()
      return withLogo({
        id: str(r.id),
        name: str(r.name),
        icon: str(r.icon),
        amount: int(r.amount),
        rule: { unit, every, lastDay: rule.lastDay === true || undefined, workday: rule.workday === true || undefined },
        start: day(r.start),
        from: optDay(r.from),
        to: optDay(r.to),
        replaced: r.replaced === true || undefined,
      })
    }),
    oneOffs: arr(o.oneOffs).map((v): OneOff => {
      const x = obj(v)
      return withLogo({ id: str(x.id), name: str(x.name), icon: str(x.icon), amount: int(x.amount), date: day(x.date) })
    }),
    theme: o.theme === 'light' || o.theme === 'dark' ? o.theme : 'auto',
    savingGoal: o.savingGoal === undefined ? undefined : Math.max(0, int(o.savingGoal)),
    lastExport: optDay(o.lastExport),
    pots,
    savingPot: pots.find((p) => p.id === o.savingPot)?.id,
    savingDone: optDay(o.savingDone),
  }
}
