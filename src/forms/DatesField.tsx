import { ChevronDown, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { addDays, type Day } from '../lib/dates'
import { parseAmount } from '../lib/money'
import { AmountInput, Button } from '../ui'

export type DateDraft = { id: string; date: string; amount: string }

export function dateError(d: DateDraft, all: DateDraft[]): string | null {
  if (!d.date) return 'Choisis une date, ou retire cette ligne.'
  if (all.some((x) => x.id !== d.id && x.date === d.date)) return 'Cette date est en double.'
  const cents = parseAmount(d.amount)
  if (d.amount.trim() && (cents === null || cents <= 0)) return 'Entre un montant, ou laisse vide.'
  return null
}

type Props = { rows: DateDraft[]; onChange: (rows: DateDraft[]) => void; tried: boolean; today: Day; defaultAmount: string }

export function DatesField({ rows, onChange, tried, today, defaultAmount }: Props) {
  const set = (id: string, p: Partial<DateDraft>) => onChange(rows.map((r) => (r.id === id ? { ...r, ...p } : r)))
  // Classement figé à l'ouverture : une ligne ne doit pas changer de place pendant qu'on choisit sa date.
  const [pastIds] = useState(() => new Set(rows.filter((r) => r.date < today).map((r) => r.id)))
  const past = rows.filter((r) => pastIds.has(r.id))
  const coming = rows.filter((r) => !past.includes(r))
  const latest = rows.map((r) => r.date).sort().at(-1)

  const list = (items: DateDraft[]) => (
    <ul className="space-y-2.5">
      {items.map((r) => {
        const error = dateError(r, rows)
        const n = rows.indexOf(r) + 1
        return (
          <li key={r.id}>
            <div className="grid grid-cols-[1fr_7.25rem_2.25rem] items-center gap-2">
              <input type="date" aria-label={`Date ${n}`} className="field px-3" value={r.date} onChange={(e) => set(r.id, { date: e.target.value })} />
              <AmountInput aria-label={`Montant de la date ${n}`} placeholder={defaultAmount || '0'} value={r.amount} onValue={(amount) => set(r.id, { amount })} />
              <button type="button" aria-label={`Retirer la date ${n}`} onClick={() => onChange(rows.filter((x) => x.id !== r.id))} className="grid h-11 place-items-center rounded-full text-muted">
                <X size={20} />
              </button>
            </div>
            {tried && error && <p role="alert" className="mt-1 text-sm text-danger">{error}</p>}
          </li>
        )
      })}
    </ul>
  )

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-muted">Dates</p>
      {past.length > 0 && (
        <details className="group mb-2.5" open={tried && past.some((r) => dateError(r, rows)) ? true : undefined}>
          <summary className="flex min-h-11 items-center justify-between font-medium text-brand">
            {past.length === 1 ? '1 date passée' : `${past.length} dates passées`}
            <ChevronDown size={20} aria-hidden className="transition-transform group-open:rotate-180" />
          </summary>
          {list(past)}
        </details>
      )}
      {list(coming)}
      <Button
        kind="soft"
        className="mt-2.5"
        onClick={() => onChange([...rows, { id: crypto.randomUUID(), date: latest ? addDays(latest < today ? today : latest, 7) : today, amount: '' }])}
      >
        <Plus size={20} aria-hidden /> Ajouter une date
      </Button>
      {tried && rows.length === 0 && <p role="alert" className="mt-1.5 text-sm text-danger">Ajoute au moins une date.</p>}
      <p className="mt-1.5 text-sm text-muted">Laisse le montant vide pour garder le prix habituel.</p>
    </div>
  )
}
