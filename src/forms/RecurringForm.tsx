import { useState, type FormEvent } from 'react'
import { hasPast, monthly, nextOccurrence, occurrences, totalBetween, updateRecurring, type DatedAmount, yearly, type Recurring, type Rule } from '../lib/budget'
import { addDays, relativeDay } from '../lib/dates'
import { eurosRound, euros, parseAmount, toInput } from '../lib/money'
import { useStore } from '../store'
import { AmountInput, Button, ConfirmButton, Field, Segmented, Sheet } from '../ui'
import { guessIcon } from '../lib/icons'
import { dateError, DatesField, initialPricing } from './DatesField'
import { IconPicker } from './icons'

const presets: { id: string; label: string; rule: Rule }[] = [
  { id: 'month', label: 'Chaque mois', rule: { unit: 'month', every: 1 } },
  { id: 'end', label: 'Dernier jour du mois', rule: { unit: 'month', every: 1, lastDay: true } },
  { id: 'workEnd', label: 'Dernier jour ouvré', rule: { unit: 'month', every: 1, lastDay: true, workday: true } },
  { id: 'year', label: 'Chaque année', rule: { unit: 'month', every: 12 } },
  { id: 'dates', label: 'Dates précises', rule: { unit: 'dates', every: 1 } },
]
const sameRule = (a: Rule, b: Rule) => a.unit === b.unit && a.every === b.every && !a.lastDay === !b.lastDay && !a.workday === !b.workday

export function RecurringForm({ item, onClose }: { item?: Recurring; onClose: () => void }) {
  const { today, update } = useStore()
  const [income, setIncome] = useState(item ? item.amount > 0 : false)
  const [name, setName] = useState(item?.name ?? '')
  const [amount, setAmount] = useState(item ? toInput(Math.abs(item.amount)) : '')
  const [preset, setPreset] = useState(item ? (presets.find((p) => sameRule(p.rule, item.rule))?.id ?? 'custom') : 'month')
  const [every, setEvery] = useState(String(item?.rule.every ?? 4))
  const [unit, setUnit] = useState<'day' | 'week' | 'month'>(item && item.rule.unit !== 'dates' ? item.rule.unit : 'week')
  const [start, setStart] = useState(item?.start ?? today)
  const [firstDates] = useState(() =>
    initialPricing(
      item?.dates
        ? [...item.dates].sort((a, b) => a.date.localeCompare(b.date)).map((d) => ({ id: crypto.randomUUID(), date: d.date, amount: d.amount === undefined ? '' : toInput(Math.abs(d.amount)) }))
        : [{ id: crypto.randomUUID(), date: today, amount: '' }],
      amount,
    ),
  )
  const [dates, setDates] = useState(firstDates.rows)
  const [pricing, setPricing] = useState(firstDates.pricing)
  const [picked, setPicked] = useState(item?.icon)
  const [rewrite, setRewrite] = useState<'now' | 'all'>('now')
  const [tried, setTried] = useState(false)

  const icon = picked ?? guessIcon(name, income)
  const n = Number(every)
  const everyOk = preset !== 'custom' || (Number.isInteger(n) && n >= 1 && n <= 365)
  const found = presets.find((p) => p.id === preset)
  const keepEnd = unit === 'month' && item?.rule.unit === 'month' ? item.rule : undefined
  const rule: Rule = found?.rule ?? { unit, every: n, lastDay: keepEnd?.lastDay, workday: keepEnd?.workday }
  const isDates = rule.unit === 'dates'
  // Toutes les dates ont un prix : inutile d'en réclamer un de plus.
  const varied = isDates && (pricing === 'varied' || (!amount.trim() && dates.length > 0 && dates.every((d) => d.amount.trim())))
  const cents = parseAmount(varied ? (dates[0]?.amount ?? '') : amount)
  const amountOk = cents !== null && cents > 0
  const valid = name.trim() && amountOk && everyOk && (isDates ? dates.length > 0 && !dates.some((d) => dateError(d, dates, varied ? 'varied' : 'fixed')) : start)
  const sign = income ? 1 : -1
  const parsedDates: DatedAmount[] = dates.map((d) => ({ date: d.date, amount: d.amount.trim() ? sign * parseAmount(d.amount)! : undefined }))

  const draft: Recurring | null = valid
    ? { ...item, id: item?.id ?? crypto.randomUUID(), name: name.trim(), icon, amount: income ? cents : -cents, rule,
        start: isDates ? parsedDates.map((d) => d.date).sort()[0]! : start,
        dates: isDates ? parsedDates : undefined }
    : null
  const next = draft && nextOccurrence({ ...draft, to: undefined }, today)
  const coming = draft && isDates ? occurrences(draft, today, '9999-12-31') : []
  const changesPast =
    item && draft && hasPast(item, today) && ((!varied && draft.amount !== item.amount) || !sameRule(draft.rule, item.rule) || (!isDates && draft.start !== item.start))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (!draft) return
    update((s) =>
      item ? updateRecurring(s, draft, today, !changesPast || rewrite === 'all', crypto.randomUUID()) : { ...s, recurring: [...s.recurring, draft] },
    )
    onClose()
  }

  return (
    <Sheet title={item ? 'Modifier le récurrent' : 'Nouveau récurrent'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <Segmented label="Type" value={income ? 'in' : 'out'} options={[['out', 'Dépense'], ['in', 'Rentrée']]} onChange={(v) => setIncome(v === 'in')} />
        <Field label="Intitulé" error={tried && !name.trim() && 'Donne un intitulé.'}>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder={income ? 'Salaire' : 'Spotify'} maxLength={60} />
        </Field>
        {!isDates && <Field label="Montant à chaque fois" error={tried && !amountOk && 'Entre un montant, par exemple 50 ou 12,99.'}>
          <AmountInput value={amount} onValue={setAmount} placeholder="0" />
        </Field>}

        <div>
          <p className="mb-1.5 text-sm font-medium text-muted">Rythme</p>
          <div role="group" aria-label="Rythme" className="flex flex-wrap gap-2">
            {[...presets, { id: 'custom', label: 'Personnalisé' }].map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={preset === p.id}
                onClick={() => setPreset(p.id)}
                className={`press min-h-11 rounded-full px-4 text-[0.9375rem] font-medium ${preset === p.id ? 'bg-brand text-brand-ink' : 'bg-soft'}`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
        {preset === 'custom' && (
          <div className="grid grid-cols-[6rem_1fr] gap-3">
            <Field label="Tous les" error={!everyOk && 'De 1 à 365'}>
              <input className="num field text-center" inputMode="numeric" value={every} onChange={(e) => setEvery(e.target.value.replace(/\D/g, ''))} />
            </Field>
            <Field label="Unité">
              <select className="field" value={unit} onChange={(e) => setUnit(e.target.value as typeof unit)}>
                <option value="day">jours</option>
                <option value="week">semaines</option>
                <option value="month">mois</option>
              </select>
            </Field>
          </div>
        )}
        {isDates ? <DatesField rows={dates} onChange={setDates} tried={tried} today={today} pricing={pricing} onPricing={setPricing} price={amount} onPrice={setAmount} /> : <Field
          label={rule.lastDay ? 'À partir du' : 'Première échéance'}
          hint={rule.workday ? 'Compté le dernier jour du lundi au vendredi, hors jours fériés.' : rule.lastDay ? 'Compté le tout dernier jour, même un week-end.' : 'La prochaine suffit. Les suivantes sont calculées à partir de cette date.'}
          error={tried && !start && 'Choisis une date.'}
        >
          <input type="date" className="field" value={start} onChange={(e) => setStart(e.target.value)} />
        </Field>}
        <IconPicker value={icon} onChange={setPicked} />

        {draft && (
          <p className="rounded-2xl bg-soft p-4 text-[0.9375rem]">
            {next && <>Prochaine échéance : <strong className="font-semibold">{relativeDay(next, today)}</strong><br /></>}
            {isDates ? <>{coming.length} date{coming.length > 1 && 's'} à venir, <strong className="num font-semibold">{euros(Math.abs(totalBetween(draft, today, '9999-12-31')))}</strong> en tout. Chaque montant compte le mois où il tombe.</> : <>
            Environ <strong className="num font-semibold">{euros(Math.round(Math.abs(monthly(draft))))}</strong> par mois, soit{' '}
            <strong className="num font-semibold">{eurosRound(Math.abs(yearly(draft)))}</strong> par an.</>}
          </p>
        )}
        {changesPast && (
          <div>
            <p className="mb-1.5 text-sm font-medium text-muted">Appliquer la modification</p>
            <Segmented label="Appliquer la modification" value={rewrite} options={[['now', "Dès aujourd'hui"], ['all', 'Depuis le début']]} onChange={setRewrite} />
          </div>
        )}

        <Button type="submit">Enregistrer</Button>
        {item && !item.to && (
          <Button
            kind="soft"
            onClick={() => {
              update((s) => ({ ...s, recurring: s.recurring.map((r) => (r.id === item.id ? { ...r, to: addDays(today, -1) } : r)) }))
              onClose()
            }}
          >
            Arrêter et garder l'historique
          </Button>
        )}
        {item && (
          <ConfirmButton
            confirm="Effacer aussi des bilans passés ?"
            onConfirm={() => {
              update((s) => ({ ...s, recurring: s.recurring.filter((r) => r.id !== item.id) }))
              onClose()
            }}
          >
            Supprimer
          </ConfirmButton>
        )}
      </form>
    </Sheet>
  )
}
