import { useState, type FormEvent } from 'react'
import { monthlyBudget } from '../lib/budget'
import { eurosRound, parseAmount, signed, toInput } from '../lib/money'
import { useStore } from '../store'
import { AmountInput, Button, Field, Sheet } from '../ui'

export function BudgetForm({ onClose }: { onClose: () => void }) {
  const { state, update } = useStore()
  const [value, setValue] = useState(state.savingGoal === undefined ? '' : toInput(state.savingGoal))
  const [tried, setTried] = useState(false)
  const cents = parseAmount(value)
  const ok = cents !== null && cents >= 0
  const b = monthlyBudget({ ...state, savingGoal: ok ? cents : 0 })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (!ok) return
    update((s) => ({ ...s, savingGoal: cents }))
    onClose()
  }

  return (
    <Sheet title="Mon épargne" onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <Field label="À mettre de côté chaque mois" error={tried && !ok && 'Entre un montant, même 0.'}>
          <AmountInput value={value} onValue={setValue} placeholder="0" />
        </Field>
        <dl className="space-y-2 rounded-2xl bg-soft p-4">
          <div className="flex justify-between gap-3"><dt>Rentrées</dt><dd className="num font-semibold">{signed(b.income, eurosRound)}</dd></div>
          <div className="flex justify-between gap-3"><dt>Dépenses fixes</dt><dd className="num font-semibold">{signed(-b.fixed, eurosRound)}</dd></div>
          <div className="flex justify-between gap-3"><dt>Épargne</dt><dd className="num font-semibold">{signed(ok ? -cents : 0, eurosRound)}</dd></div>
          <div className="flex justify-between gap-3 border-t border-line pt-2 font-semibold"><dt>Pour vivre, par mois</dt><dd className="num">{eurosRound(b.spendable)}</dd></div>
          {b.spendable > 0 && <div className="flex justify-between gap-3"><dt>Par semaine</dt><dd className="num font-semibold">{eurosRound(b.perWeek)}</dd></div>}
        </dl>
        {b.income === 0 && <p className="text-[0.9375rem]">Ajoute aussi ton salaire avec + puis Récurrent : ce qu'il te reste pour vivre s'affichera sur l'accueil.</p>}
        <p className="text-sm text-muted">Calculé avec tes récurrents. Les dépenses annuelles sont étalées sur 12 mois, et les ponctuels ne comptent pas.</p>
        <Button type="submit">Enregistrer</Button>
      </form>
    </Sheet>
  )
}
