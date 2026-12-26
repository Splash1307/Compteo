import { X } from 'lucide-react'
import type { State, Transfer } from '../lib/budget'
import { parseAmount } from '../lib/money'
import { useStore } from '../store'
import { AmountInput } from '../ui'

export type TransferDraft = { id: string; to: string; amount: string }

const good = (c: number | null): c is number => c !== null && c > 0

/** Null si une ligne est incomplète, sauf avec `partial` qui l'ignore. */
export function toTransfers(rows: TransferDraft[], partial: true): Transfer[]
export function toTransfers(rows: TransferDraft[]): Transfer[] | null
export function toTransfers(rows: TransferDraft[], partial = false): Transfer[] | null {
  const list = rows.flatMap((r): Transfer[] => {
    const cents = parseAmount(r.amount)
    return good(cents) ? [{ id: r.id, to: r.to || undefined, amount: cents }] : []
  })
  return partial || list.length === rows.length ? list : null
}

/** Premier livret ou cagnotte pas encore utilisé. */
export const nextTarget = (s: State, rows: TransferDraft[], exclude: string) =>
  [...s.accounts.filter((a) => !a.closed && a.id !== exclude), ...s.pots].find((t) => !rows.some((r) => r.to === t.id))?.id ?? ''

/** Livrets puis cagnottes, pour un <select>. */
export function TargetOptions({ exclude }: { exclude: string }) {
  const { state } = useStore()
  const accounts = state.accounts.filter((a) => !a.closed && a.id !== exclude)
  return (
    <>
      {accounts.length > 0 && (
        <optgroup label="Comptes et livrets">
          {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </optgroup>
      )}
      {state.pots.length > 0 && (
        <optgroup label="Cagnottes">
          {state.pots.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </optgroup>
      )}
    </>
  )
}

export function TransferRows({ rows, onChange, exclude, tried }: { rows: TransferDraft[]; onChange: (rows: TransferDraft[]) => void; exclude: string; tried: boolean }) {
  const set = (id: string, p: Partial<TransferDraft>) => onChange(rows.map((x) => (x.id === id ? { ...x, ...p } : x)))
  return (
    <ul className="space-y-2.5">
      {rows.map((r, i) => (
        <li key={r.id}>
          <div className="grid grid-cols-[1fr_7.25rem_2.25rem] items-center gap-2">
            <select aria-label={`Destination du virement ${i + 1}`} className="field truncate px-3" value={r.to} onChange={(e) => set(r.id, { to: e.target.value })}>
              <option value="">Juste de côté</option>
              <TargetOptions exclude={exclude} />
            </select>
            <AmountInput aria-label={`Montant du virement ${i + 1}`} placeholder="0" value={r.amount} onValue={(amount) => set(r.id, { amount })} />
            <button type="button" aria-label={`Retirer le virement ${i + 1}`} onClick={() => onChange(rows.filter((x) => x.id !== r.id))} className="grid h-11 place-items-center rounded-full text-muted">
              <X size={20} />
            </button>
          </div>
          {tried && !good(parseAmount(r.amount)) && <p role="alert" className="mt-1 text-sm text-danger">Entre un montant, ou retire cette ligne.</p>}
        </li>
      ))}
    </ul>
  )
}
