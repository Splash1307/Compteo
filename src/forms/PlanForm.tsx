import { Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { mainAccount, monthlyBudget, setPlan } from '../lib/budget'
import { eurosRound, signed, toInput } from '../lib/money'
import { MonthLines } from '../MonthLines'
import { useStore } from '../store'
import { Button, Field, Sheet } from '../ui'
import { nextTarget, toTransfers, TransferRows, type TransferDraft } from './TransferRows'

export function PlanForm({ onClose }: { onClose: () => void }) {
  const { state, today, update } = useStore()
  const accounts = state.accounts.filter((a) => !a.closed)
  const [main, setMain] = useState(mainAccount(state)?.id ?? '')
  const blank = (rows: TransferDraft[]): TransferDraft => ({ id: crypto.randomUUID(), to: nextTarget(state, rows, main), amount: '' })
  const [rows, setRows] = useState<TransferDraft[]>(() => state.plan?.map((t) => ({ id: t.id, to: t.to ?? '', amount: toInput(t.amount) })) ?? [blank([])])
  const [tried, setTried] = useState(false)
  const plan = toTransfers(rows)
  const b = monthlyBudget({ ...state, plan: toTransfers(rows, true) }, today)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (!plan) return
    update((s) => setPlan(s, plan, main || undefined, today))
    onClose()
  }

  return (
    <Sheet title="Mon plan du mois" onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <p className="text-muted">Ce plan se répète chaque mois. Tu peux le changer quand tu veux.</p>
        {accounts.length > 1 && (
          <Field label="Mon compte courant" hint="Ta paie y arrive, et tout part de là.">
            <select
              className="field"
              value={main}
              onChange={(e) => {
                setMain(e.target.value)
                setRows((r) => r.map((x) => (x.to === e.target.value ? { ...x, to: '' } : x)))
              }}
            >
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
        )}

        <div>
          <p className="mb-1.5 text-sm font-medium text-muted">Mes virements chaque mois</p>
          <TransferRows rows={rows} onChange={setRows} exclude={main} tried={tried} />
          <Button kind="soft" className="mt-2.5" onClick={() => setRows((r) => [...r, blank(r)])}>
            <Plus size={20} aria-hidden /> Ajouter un virement
          </Button>
        </div>

        <dl className="space-y-2 rounded-2xl bg-soft p-4">
          <MonthLines b={b} />
          <div className="flex justify-between gap-3">
            <dt>Virements{b.saving > 0 && b.income > 0 && ` (${Math.round((b.saving / b.income) * 100)} %)`}</dt>
            <dd className="num font-semibold">{signed(-b.saving, eurosRound)}</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-muted/30 pt-2 font-semibold">
            <dt>{b.spendable >= 0 ? 'Il te reste pour le mois' : 'Il te manque'}</dt>
            <dd className={`num text-lg ${b.spendable < 0 ? 'text-danger' : ''}`}>{eurosRound(Math.abs(b.spendable))}</dd>
          </div>
          {b.spendable > 0 && <div className="flex justify-between gap-3"><dt>Par semaine</dt><dd className="num font-semibold">{eurosRound(b.perWeek)}</dd></div>}
        </dl>
        {b.income === 0 && <p className="text-[0.9375rem]">Ajoute aussi ton salaire avec + puis Récurrent : ce qu'il te reste s'affichera sur l'accueil.</p>}
        <p className="text-sm text-muted">Les dépenses annuelles sont étalées sur 12 mois. Les grosses dépenses et les rentrées ponctuelles comptent seulement le mois où elles tombent.</p>
        <Button type="submit">Enregistrer</Button>
      </form>
    </Sheet>
  )
}
