import { useState, type FormEvent } from 'react'
import { computePeriod, saveCheckIn, total, type CheckIn } from '../lib/budget'
import { monthIndex, monthName } from '../lib/dates'
import { euros, eurosRound, parseAmount, signed, toInput } from '../lib/money'
import { useStore } from '../store'
import { AmountInput, Button, colorVar, ConfirmButton, Field, Sheet } from '../ui'

export function CheckInForm({ originalDate, onClose }: { originalDate?: string; onClose: () => void }) {
  const { state, today, update } = useStore()
  const original = state.checkIns.find((c) => c.date === originalDate)
  const source = original ?? state.checkIns.at(-1)
  const accounts = state.accounts.filter((a) => !a.closed || (original && a.id in original.balances))
  const [date, setDate] = useState(originalDate ?? today)
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(accounts.map((a) => [a.id, source && a.id in source.balances ? toInput(source.balances[a.id]!) : ''])),
  )
  const [tried, setTried] = useState(false)

  const parsed = accounts.map((a) => ({ a, raw: values[a.id]!.trim(), cents: parseAmount(values[a.id]!) }))
  // Dans un ancien point, un livret qui n'existait pas encore peut rester vide.
  const optional = (id: string) => !!original && !(id in original.balances)
  const bad = (p: (typeof parsed)[number]) => p.cents === null && !(p.raw === '' && optional(p.a.id))
  const dateOk = date !== '' && date <= today
  const ok = dateOk && !parsed.some(bad)

  const draft: CheckIn = { date, balances: Object.fromEntries(parsed.filter((p) => p.cents !== null).map((p) => [p.a.id, p.cents!])) }
  const others = state.checkIns.filter((c) => c.date !== originalDate)
  const replaced = dateOk ? others.find((c) => monthIndex(c.date) === monthIndex(date)) : undefined
  const previous = dateOk ? others.filter((c) => monthIndex(c.date) < monthIndex(date)).at(-1) : undefined
  const period = ok && previous ? computePeriod(state, previous, draft) : null

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (!ok) return
    update((s) => saveCheckIn(s, draft, originalDate))
    onClose()
  }

  return (
    <Sheet title={original ? 'Modifier le point' : dateOk ? `Le point de ${monthName(monthIndex(date))}` : 'Le point du mois'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <p className="text-muted">Regarde ton appli bancaire et recopie le solde de chaque compte.</p>
        <ul className="space-y-3">
          {parsed.map((p) => (
            <li key={p.a.id}>
              <label className="grid grid-cols-[1fr_11rem] items-center gap-3">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="size-3 shrink-0 rounded-full" style={{ background: colorVar(p.a.color) }} />
                  <span className="truncate font-medium">{p.a.name}</span>
                </span>
                <AmountInput
                  allowNegative
                  aria-label={p.a.name}
                  value={values[p.a.id]!}
                  onValue={(v) => setValues((s) => ({ ...s, [p.a.id]: v }))}
                  placeholder={optional(p.a.id) ? '—' : '0'}
                  aria-invalid={tried && bad(p)}
                />
              </label>
              {tried && bad(p) && <p role="alert" className="mt-1 text-right text-sm text-danger">Entre un solde, même 0.</p>}
            </li>
          ))}
        </ul>
        <Field label="Date des soldes" error={!dateOk && "Choisis une date, au plus tard aujourd'hui."}
          hint={replaced ? `Remplace le point de ${monthName(monthIndex(replaced.date))} déjà enregistré.` : undefined}>
          <input type="date" className="field" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <div className="rounded-2xl bg-soft p-4">
          <p className="flex items-baseline justify-between gap-3">
            <span className="font-medium">Total</span>
            <span className="num text-xl font-bold">{euros(total(draft))}</span>
          </p>
          {period && (
            <p className="mt-1 text-[0.9375rem] text-muted">
              {signed(total(draft) - total(previous!))} depuis {monthName(monthIndex(previous!.date))}.{' '}
              {period.untracked <= 0
                ? `Dépenses du quotidien estimées : ${eurosRound(-period.untracked)}.`
                : `${eurosRound(period.untracked)} de rentrées non notées.`}
            </p>
          )}
        </div>
        <Button type="submit">Enregistrer</Button>
        {original && state.checkIns.length > 1 && (
          <ConfirmButton
            confirm="Confirmer la suppression"
            onConfirm={() => {
              update((s) => ({ ...s, checkIns: s.checkIns.filter((c) => c.date !== originalDate) }))
              onClose()
            }}
          >
            Supprimer ce point
          </ConfirmButton>
        )}
      </form>
    </Sheet>
  )
}
