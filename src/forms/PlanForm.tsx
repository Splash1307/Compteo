import { Plus, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { mainAccount, monthlyBudget, setPlan, type Transfer } from '../lib/budget'
import { eurosRound, parseAmount, signed, toInput } from '../lib/money'
import { useStore } from '../store'
import { AmountInput, Button, Field, Sheet } from '../ui'

type Draft = { id: string; to: string; amount: string }

export function PlanForm({ onClose }: { onClose: () => void }) {
  const { state, today, update } = useStore()
  const accounts = state.accounts.filter((a) => !a.closed)
  const [main, setMain] = useState(mainAccount(state)?.id ?? '')
  const nextTarget = (rows: Draft[], from: string) =>
    [...accounts.filter((a) => a.id !== from), ...state.pots].find((t) => !rows.some((r) => r.to === t.id))?.id ?? ''
  const blank = (rows: Draft[]): Draft => ({ id: crypto.randomUUID(), to: nextTarget(rows, main), amount: '' })
  const [rows, setRows] = useState<Draft[]>(() => state.plan?.map((t) => ({ id: t.id, to: t.to ?? '', amount: toInput(t.amount) })) ?? [blank([])])
  const [tried, setTried] = useState(false)
  const set = (id: string, p: Partial<Draft>) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)))

  const parsed = rows.map((r) => ({ r, cents: parseAmount(r.amount) }))
  const good = (c: number | null): c is number => c !== null && c > 0
  const plan = parsed.flatMap(({ r, cents }): Transfer[] => (good(cents) ? [{ id: r.id, to: r.to || undefined, amount: cents }] : []))
  const b = monthlyBudget({ ...state, plan }, today)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (plan.length !== rows.length) return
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
          <ul className="space-y-2.5">
            {parsed.map(({ r, cents }, i) => (
              <li key={r.id}>
                <div className="grid grid-cols-[1fr_7.25rem_2.25rem] items-center gap-2">
                  <select aria-label={`Destination du virement ${i + 1}`} className="field truncate px-3" value={r.to} onChange={(e) => set(r.id, { to: e.target.value })}>
                    <option value="">Juste de côté</option>
                    {accounts.some((a) => a.id !== main) && (
                      <optgroup label="Comptes et livrets">
                        {accounts.filter((a) => a.id !== main).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                      </optgroup>
                    )}
                    {state.pots.length > 0 && (
                      <optgroup label="Cagnottes">
                        {state.pots.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </optgroup>
                    )}
                  </select>
                  <AmountInput aria-label={`Montant du virement ${i + 1}`} placeholder="0" value={r.amount} onValue={(amount) => set(r.id, { amount })} />
                  <button type="button" aria-label={`Retirer le virement ${i + 1}`} onClick={() => setRows((x) => x.filter((y) => y.id !== r.id))} className="grid h-11 place-items-center rounded-full text-muted">
                    <X size={20} />
                  </button>
                </div>
                {tried && !good(cents) && <p role="alert" className="mt-1 text-sm text-danger">Entre un montant, ou retire cette ligne.</p>}
              </li>
            ))}
          </ul>
          <Button kind="soft" className="mt-2.5" onClick={() => setRows((r) => [...r, blank(r)])}>
            <Plus size={20} aria-hidden /> Ajouter un virement
          </Button>
        </div>

        <dl className="space-y-2 rounded-2xl bg-soft p-4">
          <div className="flex justify-between gap-3"><dt>Rentrées</dt><dd className="num font-semibold">{signed(b.income, eurosRound)}</dd></div>
          <div className="flex justify-between gap-3"><dt>Dépenses fixes</dt><dd className="num font-semibold">{signed(-b.fixed, eurosRound)}</dd></div>
          {b.occasionalIn > 0 && (
            <div className="flex justify-between gap-3"><dt>Rentrées occasionnelles</dt><dd className="num font-semibold">{signed(b.occasionalIn, eurosRound)}</dd></div>
          )}
          {b.occasionalOut > 0 && (
            <div className="flex justify-between gap-3"><dt>Dépenses occasionnelles</dt><dd className="num font-semibold">{signed(-b.occasionalOut, eurosRound)}</dd></div>
          )}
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
        <p className="text-sm text-muted">Calculé avec tes récurrents. Les dépenses annuelles sont étalées sur 12 mois, et les ponctuels ne comptent pas.</p>
        <Button type="submit">Enregistrer</Button>
      </form>
    </Sheet>
  )
}
