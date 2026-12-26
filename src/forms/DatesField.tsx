import { ChevronDown, Pencil, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { addDays, type Day } from '../lib/dates'
import { euros, parseAmount } from '../lib/money'
import { AmountInput, Button, Field, Segmented } from '../ui'

export type DateDraft = { id: string; date: string; amount: string }

/** Prix fixe : `price` vaut pour toutes les dates, sauf celles qui ont leur montant. Sinon chaque date a le sien. */
export type Pricing = 'fixed' | 'varied'

/** À l'ouverture : des montants tous identiques sont en fait un prix fixe. */
export function initialPricing(rows: DateDraft[], price: string): { pricing: Pricing; rows: DateDraft[] } {
  const same = rows.map((r) => (parseAmount(r.amount) === parseAmount(price) ? { ...r, amount: '' } : r))
  return same.length > 0 && same.every((r) => r.amount) ? { pricing: 'varied', rows } : { pricing: 'fixed', rows: same }
}

export function dateError(d: DateDraft, all: DateDraft[], pricing: Pricing): string | null {
  if (!d.date) return 'Choisis une date, ou retire cette ligne.'
  if (all.some((x) => x.id !== d.id && x.date === d.date)) return 'Cette date est en double.'
  const cents = parseAmount(d.amount)
  if ((pricing === 'varied' || d.amount.trim()) && (cents === null || cents <= 0)) return 'Entre le prix de cette date.'
  return null
}

type Props = { rows: DateDraft[]; onChange: (rows: DateDraft[]) => void; tried: boolean; today: Day; pricing: Pricing; onPricing: (p: Pricing) => void; price: string; onPrice: (v: string) => void }

export function DatesField({ rows, onChange, tried, today, pricing, onPricing, price, onPrice }: Props) {
  const set = (id: string, p: Partial<DateDraft>) => onChange(rows.map((r) => (r.id === id ? { ...r, ...p } : r)))
  // Classement figé à l'ouverture : une ligne ne doit pas changer de place pendant qu'on choisit sa date.
  const [pastIds] = useState(() => new Set(rows.filter((r) => r.date < today).map((r) => r.id)))
  const past = rows.filter((r) => pastIds.has(r.id))
  const coming = rows.filter((r) => !past.includes(r))
  const [editing, setEditing] = useState<string | null>(null)
  const cents = parseAmount(price)
  const priceOk = cents !== null && cents > 0
  const latest = rows.map((r) => r.date).sort().at(-1)

  const changePricing = (next: Pricing) => {
    if (next === pricing) return
    setEditing(null)
    if (next === 'varied') onChange(rows.map((r) => (r.amount ? r : { ...r, amount: price })))
    else {
      const common = price || rows.find((r) => r.amount)?.amount || ''
      onPrice(common)
      onChange(rows.map((r) => (parseAmount(r.amount) === parseAmount(common) ? { ...r, amount: '' } : r)))
    }
    onPricing(next)
  }

  const list = (items: DateDraft[]) => (
    <ul className="space-y-2.5">
      {items.map((r) => {
        const error = dateError(r, rows, pricing)
        const n = rows.indexOf(r) + 1
        return (
          <li key={r.id}>
            <div className="grid grid-cols-[1fr_7.25rem_2.25rem] items-center gap-2">
              <input type="date" aria-label={`Date ${n}`} className="field px-3" value={r.date} onChange={(e) => set(r.id, { date: e.target.value })} />
              {pricing === 'varied' || r.amount || editing === r.id ? (
                <AmountInput
                  aria-label={`Prix de la date ${n}`}
                  autoFocus={editing === r.id}
                  placeholder={pricing === 'fixed' && price ? price : '0'}
                  value={r.amount}
                  onValue={(amount) => {
                    // Reste un champ même une fois vidé, pour pouvoir retaper.
                    setEditing(r.id)
                    set(r.id, { amount })
                  }}
                  onBlur={() => setEditing(null)}
                />
              ) : (
                <button
                  type="button"
                  aria-label={`Changer le prix de la date ${n}`}
                  onClick={() => setEditing(r.id)}
                  className="flex h-13 items-center justify-end gap-2 rounded-2xl px-3 text-muted"
                >
                  <span className="num truncate">{priceOk ? euros(cents).replace(/,00/, '') : 'Prix'}</span>
                  <Pencil size={15} aria-hidden className="shrink-0" />
                </button>
              )}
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
    <div className="space-y-5">
      <Segmented label="Prix" value={pricing} options={[['fixed', 'Prix fixe'], ['varied', 'Prix différents']]} onChange={changePricing} />
      {pricing === 'fixed' && (
        <Field label="Prix à chaque date" error={tried && !priceOk && 'Entre un montant, par exemple 50 ou 12,99.'}>
          <AmountInput value={price} onValue={onPrice} placeholder="0" />
        </Field>
      )}
      <div>
      <p className="mb-1.5 text-sm font-medium text-muted">Dates</p>
      {past.length > 0 && (
        <details className="group mb-2.5" open={tried && past.some((r) => dateError(r, rows, pricing)) ? true : undefined}>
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
      {pricing === 'fixed' && <p className="mt-1.5 text-sm text-muted">Un prix change pour une date ? Appuie dessus.</p>}
      </div>
    </div>
  )
}
