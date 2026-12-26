import { Check } from 'lucide-react'
import { mainAccount, planDue, targetName, togglePlanItem } from '../lib/budget'
import { shortDay } from '../lib/dates'
import { euros } from '../lib/money'
import { useStore } from '../store'
import { Button, Card } from '../ui'

/** Les virements à faire une fois la paie tombée. */
export function PlanTodo() {
  const { state, today, update } = useStore()
  const due = planDue(state, today)
  if (!due) return null
  const from = mainAccount(state)
  const all = due.items.every((i) => i.done)
  return (
    <Card>
      <h2 className="font-semibold">Ta paie est tombée, fais tes virements</h2>
      <p className="text-[0.9375rem] text-muted">
        Paie du {shortDay(due.date)}{from && `, depuis ${from.name}`}. Fais-les dans ton appli bancaire, puis coche-les ici.
      </p>
      <ul className="mt-2 divide-y divide-line">
        {due.items.map((i) => (
          <li key={i.id}>
            <button
              type="button"
              role="checkbox"
              aria-checked={i.done}
              onClick={() => update((s) => togglePlanItem(s, due.date, i, today))}
              className="press flex min-h-13 w-full items-center gap-3 text-left"
            >
              <span className={`grid size-7 shrink-0 place-items-center rounded-full ${i.done ? 'bg-brand text-brand-ink' : 'border-2 border-muted'}`}>
                {i.done && <Check size={17} strokeWidth={3} aria-hidden />}
              </span>
              <span className={`min-w-0 flex-1 truncate ${i.done ? 'text-muted' : 'font-medium'}`}>{targetName(i.target)}</span>
              <span className={`num font-semibold ${i.done ? 'text-muted' : ''}`}>{euros(i.amount)}</span>
            </button>
          </li>
        ))}
      </ul>
      <Button kind={all ? 'primary' : 'soft'} className="mt-3" onClick={() => update((s) => ({ ...s, planDone: due.date, planChecked: undefined }))}>
        {all ? 'Terminé' : 'Passer le reste ce mois-ci'}
      </Button>
    </Card>
  )
}
