import { describe, expect, it } from 'vitest'
import {
  addAccount, backupDue, deletePot, freeMoney, potBalance, saveOneOff, type OneOff, potMonthly, mainAccount, planDue, setPlan, togglePlanItem, type Pot, type Transfer, checkInDue, monthlyBudget, years, computePeriod, dailySpending, deleteAccount, emptyState, entries, forecast, monthly, nextOccurrence,
  occurrences, parseBackup, periodLabel, periods, saveCheckIn, updateRecurring, yearly, type Recurring, type State,
} from './budget'
import { isDay, isWorkday, shortDay } from './dates'
import { euros, parseAmount, toInput } from './money'

const rec = (p: Partial<Recurring>): Recurring => ({
  id: 'r', name: 'R', icon: '🎧', amount: -1000, rule: { unit: 'month', every: 1 }, start: '2026-01-05', ...p,
})
const state = (p: Partial<State>): State => ({ ...emptyState, accounts: [{ id: 'a', name: 'Courant', color: 0 }], ...p })

describe('échéances', () => {
  it('chaque mois, le 31 est ramené à la fin des mois courts puis revient au 31', () => {
    expect(occurrences(rec({ start: '2026-01-31' }), '2026-01-01', '2026-04-30')).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30'])
    expect(occurrences(rec({ start: '2028-01-30' }), '2028-02-01', '2028-02-29')).toEqual(['2028-02-29'])
  })
  it('dernier jour du mois, même en partant du milieu', () => {
    expect(occurrences(rec({ start: '2026-02-10', rule: { unit: 'month', every: 1, lastDay: true } }), '2026-01-01', '2026-04-29')).toEqual(['2026-02-28', '2026-03-31'])
  })
  it('dernier jour ouvré, hors week-ends et jours fériés', () => {
    const r = rec({ start: '2026-12-25', rule: { unit: 'month', every: 1, lastDay: true, workday: true } })
    expect(occurrences(r, '2026-12-01', '2027-05-31')).toEqual(['2026-12-31', '2027-01-29', '2027-02-26', '2027-03-31', '2027-04-30', '2027-05-31'])
    // 2024 : lundi de Pâques le 1er avril. 2025 : Ascension le 29 mai. 2004 : lundi de Pentecôte le 31 mai.
    expect(['2024-04-01', '2025-05-29', '2004-05-31', '2027-03-29', '2026-12-25', '2026-12-24'].map(isWorkday)).toEqual([false, false, false, false, false, true])
    expect(occurrences({ ...r, start: '2004-05-01' }, '2004-05-01', '2004-05-31')).toEqual(['2004-05-28'])
    // Le mois en cours est sauté si on commence après son dernier jour ouvré.
    expect(nextOccurrence({ ...r, start: '2027-01-30' }, '2027-01-30')).toBe('2027-02-26')
  })
  it('toutes les 4 semaines, calé sur la première date, y compris au changement d’heure', () => {
    const r = rec({ start: '2026-03-02', rule: { unit: 'week', every: 4 } })
    expect(occurrences(r, '2026-03-03', '2026-05-31')).toEqual(['2026-03-30', '2026-04-27', '2026-05-25'])
    expect(nextOccurrence(r, '2026-03-30')).toBe('2026-03-30')
  })
  it('chaque année et tous les 3 mois', () => {
    expect(nextOccurrence(rec({ start: '2024-02-29', rule: { unit: 'month', every: 12 } }), '2026-03-01')).toBe('2027-02-28')
    expect(occurrences(rec({ start: '2025-11-15', rule: { unit: 'month', every: 3 } }), '2026-01-01', '2026-06-01')).toEqual(['2026-02-15', '2026-05-15'])
  })
  it('respecte les bornes et ne génère rien avant le début', () => {
    expect(occurrences(rec({ from: '2026-02-06', to: '2026-04-05' }), '2025-01-01', '2026-12-31')).toEqual(['2026-03-05', '2026-04-05'])
    expect(nextOccurrence(rec({ to: '2026-02-01' }), '2026-02-02')).toBeNull()
  })
  it('coût moyen', () => {
    expect(yearly(rec({}))).toBe(-12000)
    expect(Math.round(monthly(rec({ amount: -3000, rule: { unit: 'week', every: 4 } })))).toBe(-3261)
  })
})

describe('bilans', () => {
  const s = state({
    checkIns: [{ date: '2026-03-01', balances: { a: 300000 } }, { date: '2026-04-01', balances: { a: 370000 } }],
    recurring: [
      rec({ id: 's', amount: 180000, start: '2026-01-31', rule: { unit: 'month', every: 1, lastDay: true } }),
      rec({ id: 'l', amount: -40000, start: '2026-01-05' }),
    ],
  })
  it('déduit les dépenses du quotidien', () => {
    const p = periods(s)[0]!
    expect([p.income, p.expenses, p.untracked]).toEqual([180000, -40000, -70000])
    expect(periodLabel(p)).toBe('Mars 2026')
  })
  it('une opération du 1er appartient à la période qui se termine, jamais aux deux', () => {
    const t = { ...s, recurring: [rec({ start: '2026-03-01' })], checkIns: [...s.checkIns, { date: '2026-05-01', balances: { a: 0 } }] }
    expect(periods(t).map((p) => p.entries.map((e) => e.date))).toEqual([['2026-04-01'], ['2026-05-01']])
  })
  it('un livret ajouté n’est pas un gain, un livret clôturé puis viré est neutre', () => {
    const acc = [{ id: 'a', name: 'A', color: 0 }, { id: 'b', name: 'B', color: 1 }]
    const t = state({ accounts: acc })
    expect(computePeriod(t, { date: '2026-01-01', balances: { a: 100 } }, { date: '2026-02-01', balances: { a: 90, b: 500 } })).toMatchObject({ added: 500, untracked: -10 })
    const closed = state({ accounts: [acc[0]!, { ...acc[1]!, closed: true }] })
    expect(computePeriod(closed, { date: '2026-01-01', balances: { a: 100, b: 500 } }, { date: '2026-02-01', balances: { a: 600 } })).toMatchObject({ added: 0, untracked: 0 })
  })
  it('estime la fin de mois', () => {
    expect(dailySpending(s)).toBeCloseTo(70000 / 31)
    const f = forecast(s, '2026-04-10')!
    expect(f.end).toBe('2026-04-30')
    expect(f.known).toBe(370000 + 180000 - 40000)
    expect(f.withDaily).toBeCloseTo(510000 - (70000 / 31) * 29)
    expect(forecast(state({}), '2026-04-10')).toBeNull()
  })
  it('un seul point par mois, réclamé dès le mois suivant', () => {
    const t = saveCheckIn(s, { date: '2026-04-03', balances: { a: 1 } })
    expect(t.checkIns.map((c) => c.date)).toEqual(['2026-03-01', '2026-04-03'])
    expect(saveCheckIn(s, { date: '2026-02-01', balances: { a: 1 } }, '2026-03-01').checkIns.map((c) => c.date)).toEqual(['2026-02-01', '2026-04-01'])
    expect(checkInDue(s, '2026-04-30')).toBe(false)
    expect(checkInDue(s, '2026-05-01')).toBe(true)
  })
  it('ajout et suppression de livret', () => {
    const t = addAccount(s, { id: 'b', name: 'B', color: 1 }, 5000)
    expect(t.checkIns.map((c) => c.balances.b)).toEqual([undefined, 5000])
    expect(deleteAccount(t, 'a').checkIns).toEqual([{ date: '2026-04-01', balances: { b: 5000 } }])
  })
})

describe('budget, année et sauvegarde', () => {
  it('calcule ce qu’on peut dépenser, sans les récurrents arrêtés ou remplacés', () => {
    const s = state({
      plan: [{ id: 'p', to: 'a', amount: 10000 }, { id: 'q', amount: 20000 }],
      recurring: [
        rec({ id: '1', amount: 185000 }), rec({ id: '2', amount: -70900 }),
        rec({ id: '3', amount: -99999, to: '2026-01-31' }), rec({ id: '4', amount: -99999, to: '2026-01-31', replaced: true }),
      ],
    })
    const b = monthlyBudget(s, '2026-05-10')
    expect([b.income, b.fixed, b.spendable, Math.round(b.perWeek)]).toEqual([185000, 70900, 84100, 19341])
    expect(monthlyBudget(state({ plan: [{ id: 'p', amount: 5000 }] }), '2026-05-10').spendable).toBe(-5000)
  })
  it('range décembre dans la bonne année et fait les totaux', () => {
    const at = (date: string, a: number) => ({ date, balances: { a } })
    const s = state({
      checkIns: [at('2026-11-01', 1000), at('2026-12-01', 1500), at('2027-01-01', 1200), at('2027-02-02', 1300)],
      oneOffs: [{ id: 'o', name: 'x', icon: 'x', amount: 700, date: '2026-11-10' }],
    })
    const [y27, y26] = years(s)
    expect(y27).toMatchObject({ year: 2027, earned: 100, spent: 0, saved: 100, best: null })
    expect(y26).toMatchObject({ year: 2026, earned: 700, spent: 500, saved: 200 })
    expect(y26!.best!.end.date).toBe('2026-12-01')
    expect(years(state({}))).toEqual([])
  })
  it('réclame une sauvegarde après un mois', () => {
    const s = state({ checkIns: [{ date: '2026-01-01', balances: { a: 1 } }] })
    expect([backupDue(state({}), '2026-05-01'), backupDue(s, '2026-01-31'), backupDue(s, '2026-02-01')]).toEqual([false, false, true])
    expect(backupDue({ ...s, lastExport: '2026-02-01' }, '2026-02-20')).toBe(false)
  })
})

describe('cagnottes', () => {
  const pot = (p: Partial<Pot> = {}): Pot => ({ id: 'v', name: 'Vacances', icon: '✈️', moves: [{ id: 'm', date: '2026-01-02', amount: 30000 }], ...p })
  const s = state({
    checkIns: [{ date: '2026-01-01', balances: { a: 300000 } }],
    pots: [pot({ goal: 150000, due: '2026-07-01' })],
    recurring: [
      rec({ id: 's', amount: 185000, start: '2025-10-31', rule: { unit: 'month', every: 1, lastDay: true } }),
      rec({ id: 'x', amount: 2000, start: '2025-10-05' }),
    ],
  })
  it('réserve sans toucher au total et calcule le versement utile', () => {
    expect(freeMoney(s, '2027-01-01')).toBe(270000)
    expect(potMonthly(s.pots[0]!, '2026-01-10')).toBe(20000)
    expect(potMonthly(pot({ goal: 150000, due: '2026-01-31' }), '2026-01-10')).toBe(120000)
    expect([potMonthly(pot({ goal: 30000, due: '2026-07-01' }), '2026-01-10'), potMonthly(pot({ goal: 90000 }), '2026-01-10')]).toEqual([null, null])
  })
  const plan: Transfer[] = [{ id: 'l', to: 'b', amount: 10000 }, { id: 'c', to: 'v', amount: 20000 }, { id: 'n', amount: 500 }]
  const withB = { ...s, accounts: [...s.accounts, { id: 'b', name: 'Livret A', color: 1 }] }
  it('liste les virements à chaque paie, jamais pour le passé', () => {
    const t = setPlan(withB, plan, 'a', '2026-01-10')
    expect(planDue(t, '2026-01-30')).toBeNull()
    const due = planDue(t, '2026-02-06')!
    expect(due.date).toBe('2026-01-31')
    expect(due.items.map((i) => [i.id, i.amount, i.done])).toEqual([['l', 10000, false], ['c', 20000, false]])
    // Modifier le plan ensuite ne fait pas oublier la paie en cours.
    expect(planDue(setPlan(t, plan, 'a', '2026-02-06'), '2026-02-06')!.items).toHaveLength(2)
    const done = { ...t, planDone: '2026-01-31' }
    expect(planDue(done, '2026-02-27')).toBeNull()
    expect(planDue(done, '2026-02-28')!.date).toBe('2026-02-28')
  })
  it('cocher remplit la cagnotte, décocher la remet comme avant', () => {
    const t = setPlan(withB, plan, 'a', '2026-01-10')
    const due = planDue(t, '2026-01-31')!
    const on = due.items.reduce((x, i) => togglePlanItem(x, due.date, i, '2026-01-31'), t)
    expect(planDue(on, '2026-01-31')!.items.every((i) => i.done)).toBe(true)
    expect(on.pots[0]!.moves.map((m) => m.amount)).toEqual([30000, 20000])
    expect(on.checkIns).toEqual(t.checkIns)
    const off = togglePlanItem(on, due.date, planDue(on, '2026-01-31')!.items[1]!, '2026-01-31')
    expect(off.pots).toEqual(t.pots)
    // Les coches d'une paie ne valent pas pour la suivante.
    expect(planDue(on, '2026-02-28')!.items.some((i) => i.done)).toBe(false)
  })
  it('ne dépasse pas l’objectif, même une fois coché', () => {
    const t = setPlan({ ...withB, pots: [pot({ goal: 45000 })] }, plan, 'a', '2026-01-10')
    const item = planDue(t, '2026-01-31')!.items[1]!
    expect(item.amount).toBe(15000)
    expect(planDue(togglePlanItem(t, '2026-01-31', item, '2026-01-31'), '2026-01-31')!.items[1]).toMatchObject({ amount: 15000, done: true })
  })
  it('garde le montant prévu si la destination disparaît', () => {
    const t = setPlan(withB, plan, 'a', '2026-01-10')
    expect(deletePot(t, 'v').plan![1]).toEqual({ id: 'c', to: undefined, amount: 20000 })
    expect(deleteAccount(t, 'b').plan![0]).toEqual({ id: 'l', to: undefined, amount: 10000 })
  })
  it('devine le compte courant', () => {
    const acc = [{ id: 'l', name: 'Livret A', color: 0 }, { id: 'c', name: 'Compte courant', color: 1 }]
    expect(mainAccount(state({ accounts: acc }))!.id).toBe('c')
    expect(mainAccount(state({ accounts: acc, mainAccount: 'l' }))!.id).toBe('l')
  })
  it('reprend l’ancienne épargne et les anciennes sauvegardes', () => {
    const { pots: _, ...old } = s
    expect(parseBackup(old)).toMatchObject({ pots: [], plan: undefined })
    expect(parseBackup({ ...s, savingGoal: 30000, savingPot: 'v', savingDone: '2026-01-09' })).toMatchObject({ plan: [{ to: 'v', amount: 30000 }], planDone: '2026-01-09' })
    expect(parseBackup({ ...s, savingGoal: 30000 }).plan).toEqual([{ id: 'epargne', to: undefined, amount: 30000 }])
    expect(parseBackup({ ...s, savingGoal: 0 }).plan).toEqual([])
    expect(parseBackup({ ...s, plan: [{ id: 'x', to: 'inconnu', amount: 5 }] }).plan![0]!.to).toBeUndefined()
  })
})

describe('dates précises', () => {
  const hotel = rec({
    id: 'h', name: 'Hôtel', amount: -25000, start: '2027-01-11', rule: { unit: 'dates', every: 1 },
    dates: [{ date: '2027-03-01', amount: -30000 }, { date: '2027-01-11' }, { date: '2027-04-12' }],
  })
  const s = state({ recurring: [hotel, rec({ id: 'p', amount: 100000, start: '2026-01-28' })] })
  it('liste les échéances avec leur prix', () => {
    expect(entries(s, '2027-01-01', '2027-04-30').filter((e) => e.sourceId === 'h').map((e) => [e.date, e.amount])).toEqual([
      ['2027-01-11', -25000], ['2027-03-01', -30000], ['2027-04-12', -25000],
    ])
    expect([nextOccurrence(hotel, '2027-01-12'), nextOccurrence(hotel, '2027-04-13')]).toEqual(['2027-03-01', null])
  })
  it('compte seulement le mois concerné', () => {
    expect(['2027-01-20', '2027-02-20', '2027-03-20'].map((d) => monthlyBudget(s, d).spendable)).toEqual([75000, 100000, 70000])
    const back = rec({ id: 'b', amount: 20000, rule: { unit: 'dates', every: 1 }, dates: [{ date: '2027-01-25' }] })
    expect(monthlyBudget({ ...s, recurring: [...s.recurring, back] }, '2027-01-20')).toMatchObject({ occasionalIn: 20000, occasionalOut: 25000, spendable: 95000 })
  })
  it('un nouveau prix ne change pas les séjours passés', () => {
    const t = updateRecurring(s, { ...hotel, amount: -28000 }, '2027-02-01', false, 'x')
    expect(entries(t, '2027-01-01', '2027-04-30').filter((e) => e.sourceId === 'h').map((e) => e.amount)).toEqual([-25000, -30000, -28000])
    expect(entries(updateRecurring(s, { ...hotel, amount: -28000 }, '2027-02-01', true, 'x'), '2027-01-01', '2027-01-31')[0]!.amount).toBe(-28000)
  })
  it('se sauvegarde', () => {
    expect(parseBackup(JSON.parse(JSON.stringify(s)))).toEqual(s)
  })
})

describe('ponctuels dans le budget du mois', () => {
  const one = (p: Partial<OneOff>): OneOff => ({ id: 'o', name: 'x', icon: 'x', amount: -15000, date: '2027-03-10', ...p })
  const s = state({
    recurring: [rec({ id: 'p', amount: 100000, start: '2026-01-28' })],
    pots: [{ id: 'v', name: 'Ski', icon: '⛷️', moves: [{ id: 'm', date: '2027-01-01', amount: 50000 }] }],
  })
  const left = (x: State, d: string) => monthlyBudget(x, d).spendable
  it('une grosse dépense compte seulement son mois', () => {
    const t = saveOneOff(s, 'o', one({}))
    expect([left(t, '2027-02-10'), left(t, '2027-03-01'), left(t, '2027-04-01')]).toEqual([100000, 85000, 100000])
  })
  it("payée avec une cagnotte, elle épargne le mois et vide la cagnotte le jour venu", () => {
    const t = saveOneOff(s, 'o', one({ split: [{ id: 't', to: 'v', amount: 15000 }] }))
    expect(left(t, '2027-03-01')).toBe(100000)
    expect([potBalance(t.pots[0]!, '2027-03-09'), potBalance(t.pots[0]!, '2027-03-10')]).toEqual([50000, 35000])
    expect(parseBackup(JSON.parse(JSON.stringify(t)))).toEqual(t)
    expect(saveOneOff(t, 'o', null)).toEqual(s)
  })
  it('une rentrée se répartit, le reste va dans le mois', () => {
    const gift = one({ amount: 20000, split: [{ id: 't', to: 'v', amount: 12000 }, { id: 'u', amount: 3000 }] })
    const t = saveOneOff(saveOneOff(s, 'o', gift), 'o', gift)
    expect(left(t, '2027-03-01')).toBe(105000)
    expect(t.pots[0]!.moves).toHaveLength(2)
    expect(potBalance(t.pots[0]!, '2027-03-10')).toBe(62000)
    expect(left(deletePot(t, 'v'), '2027-03-01')).toBe(105000)
  })
})

describe('modifier un récurrent', () => {
  const s = state({ recurring: [rec({})] })
  it('garde l’ancien prix pour le passé', () => {
    const t = updateRecurring(s, rec({ amount: -1200 }), '2026-03-05', false, 'r2')
    expect(entries(t, '2026-01-01', '2026-04-30').map((e) => [e.date, e.amount])).toEqual([
      ['2026-01-05', -1000], ['2026-02-05', -1000], ['2026-03-05', -1200], ['2026-04-05', -1200],
    ])
  })
  it('ou réécrit tout sur demande', () => {
    expect(updateRecurring(s, rec({ amount: -1200 }), '2026-03-05', true, 'r2').recurring).toEqual([rec({ amount: -1200 })])
  })
})

describe('montants et sauvegardes', () => {
  it('lit les montants à la française', () => {
    expect(['1 234,56', '1.234,5', '12.99', '-20', '0', '1\u202f000 €'].map(parseAmount)).toEqual([123456, 123450, 1299, -2000, 0, 100000])
    expect(['', 'abc', '1,234', '--2', '-'].map(parseAmount)).toEqual([null, null, null, null, null])
    expect([toInput(1299), toInput(-2000), toInput(1050)]).toEqual(['12,99', '-20', '10,50'])
    expect(euros(-0)).toBe(euros(0))
  })
  it('dates', () => {
    expect([isDay('2026-02-29'), isDay('2028-02-29')]).toEqual([false, true])
    expect([shortDay('2026-01-01'), shortDay('2026-01-21')]).toEqual(['1er janv.', '21 janv.'])
  })
  it('aller-retour, et refus des fichiers abîmés', () => {
    const s = state({ checkIns: [{ date: '2026-03-01', balances: { a: 1 } }], recurring: [rec({})], oneOffs: [{ id: 'o', name: 'Papy', icon: '🎁', amount: 5000, date: '2026-03-02' }] })
    expect(parseBackup(JSON.parse(JSON.stringify(s)))).toEqual(s)
    const more: State = { ...s, plan: [{ id: 'p', to: 'a', amount: 30000 }], mainAccount: 'a', planDone: '2026-03-01', planChecked: { date: '2026-03-31', ids: ['p'] }, lastExport: '2026-03-02' }
    expect(parseBackup(JSON.parse(JSON.stringify(more)))).toEqual(more)
    for (const bad of [null, {}, { ...s, version: 2 }, { ...s, recurring: [{ ...rec({}), rule: { unit: 'month', every: 0 } }] }, { ...s, checkIns: [{ date: 'x', balances: {} }] }])
      expect(() => parseBackup(bad)).toThrow()
  })
})
