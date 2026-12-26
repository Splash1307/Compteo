import { useState, type FormEvent } from 'react'
import type { OpenSheet } from '../App'
import { freeMoney, movePot, potBalance, potMonthly } from '../lib/budget'
import { longDay } from '../lib/dates'
import { euros, eurosRound, parseAmount, signed } from '../lib/money'
import { useStore } from '../store'
import { AmountInput, amountClass, Button, Field, Progress, Segmented, Sheet } from '../ui'

export function PotSheet({ id, open, onClose }: { id: string; open: OpenSheet; onClose: () => void }) {
  const { state, today, update } = useStore()
  const [way, setWay] = useState<'in' | 'out'>('in')
  const [amount, setAmount] = useState('')
  const [tried, setTried] = useState(false)
  const pot = state.pots.find((p) => p.id === id)
  if (!pot) return null

  const balance = potBalance(pot, today)
  const perMonth = potMonthly(pot, today)
  const cents = parseAmount(amount)
  const amountOk = cents !== null && cents > 0
  const tooMuch = way === 'out' && amountOk && cents > balance
  const over = way === 'in' && amountOk && cents > freeMoney(state, today)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (!amountOk || tooMuch) return
    update((s) => movePot(s, id, { id: crypto.randomUUID(), date: today, amount: way === 'in' ? cents : -cents }))
    onClose()
  }

  return (
    <Sheet title={pot.name} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <div>
          <p>
            <span className="num text-3xl font-bold tracking-tight">{euros(balance)}</span>
            {pot.goal && <span className="text-muted"> sur {eurosRound(pot.goal)}</span>}
          </p>
          {pot.goal && <Progress value={balance} max={pot.goal} />}
          {pot.goal && (balance >= pot.goal ? (
            <p className="mt-2 font-medium">Objectif atteint 🎉</p>
          ) : (
            <p className="mt-2 text-muted">
              Il manque {euros(pot.goal - balance)}.
              {perMonth !== null && ` Mets ${eurosRound(perMonth)} par mois pour y être le ${longDay(pot.due!)}.`}
            </p>
          ))}
        </div>
        <Segmented label="Mouvement" value={way} options={[['in', 'Ajouter'], ['out', 'Retirer']]} onChange={setWay} />
        <Field
          label="Montant"
          error={tooMuch ? `Il n'y a que ${euros(balance)} dans cette cagnotte.` : tried && !amountOk && 'Entre un montant, par exemple 50.'}
          hint={over && "C'est plus que ce qu'il te reste hors cagnottes. Tu peux quand même l'ajouter."}
        >
          <AmountInput value={amount} onValue={setAmount} placeholder="0" />
        </Field>
        <Button type="submit">{way === 'in' ? 'Ajouter à la cagnotte' : 'Retirer de la cagnotte'}</Button>
        <Button kind="soft" onClick={() => open({ kind: 'potForm', item: pot })}>Modifier la cagnotte</Button>
        {pot.moves.length > 0 && (
          <section>
            <h3 className="mb-1 font-semibold">Mouvements</h3>
            <ul className="divide-y divide-line">
              {[...pot.moves].reverse().map((m) => (
                <li key={m.id} className="flex min-h-11 items-center justify-between gap-3">
                  <span>{longDay(m.date)}</span>
                  <span className={`num font-semibold ${amountClass(m.amount)}`}>{signed(m.amount)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </form>
    </Sheet>
  )
}
