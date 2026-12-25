import { useState, type FormEvent } from 'react'
import { deletePot, type Pot } from '../lib/budget'
import { guessIcon } from '../lib/icons'
import { parseAmount, toInput } from '../lib/money'
import { useStore } from '../store'
import { AmountInput, Button, ConfirmButton, Field, Sheet } from '../ui'
import { IconPicker } from './icons'

export function PotForm({ item, onClose }: { item?: Pot; onClose: () => void }) {
  const { today, update } = useStore()
  const [name, setName] = useState(item?.name ?? '')
  const [initial, setInitial] = useState('')
  const [goal, setGoal] = useState(item?.goal ? toInput(item.goal) : '')
  const [due, setDue] = useState(item?.due ?? '')
  const [picked, setPicked] = useState(item?.icon)
  const [tried, setTried] = useState(false)
  const icon = picked ?? guessIcon(name, true)
  const read = (v: string) => (v.trim() === '' ? 0 : parseAmount(v))
  const goalCents = read(goal)
  const initialCents = read(initial)
  const goalOk = goalCents !== null && goalCents >= 0
  const initialOk = initialCents !== null && initialCents >= 0

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (!name.trim() || !goalOk || !initialOk) return
    const next: Pot = {
      id: item?.id ?? crypto.randomUUID(),
      name: name.trim(),
      icon,
      goal: goalCents || undefined,
      due: (goalCents && due) || undefined,
      moves: item?.moves ?? (initialCents ? [{ id: crypto.randomUUID(), date: today, amount: initialCents }] : []),
    }
    update((s) => ({ ...s, pots: item ? s.pots.map((p) => (p.id === item.id ? next : p)) : [...s.pots, next] }))
    onClose()
  }

  return (
    <Sheet title={item ? 'Modifier la cagnotte' : 'Nouvelle cagnotte'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5">
        {!item && <p className="text-muted">Une part de ton argent réservée à un projet. Elle reste sur tes comptes et ton total ne change pas.</p>}
        <Field label="Nom" error={tried && !name.trim() && 'Donne un nom à cette cagnotte.'}>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Vacances" maxLength={40} />
        </Field>
        {!item && (
          <Field label="Déjà de côté (facultatif)" error={!initialOk && 'Entre un montant, par exemple 200.'}>
            <AmountInput value={initial} onValue={setInitial} placeholder="0" />
          </Field>
        )}
        <Field label="Objectif (facultatif)" error={!goalOk && 'Entre un montant, par exemple 1500.'}>
          <AmountInput value={goal} onValue={setGoal} placeholder="1500" />
        </Field>
        {!!goalCents && (
          <Field label="Pour quand ? (facultatif)" hint="L'app te dira combien mettre par mois.">
            <input type="date" className="field" value={due} onChange={(e) => setDue(e.target.value)} />
          </Field>
        )}
        <IconPicker value={icon} onChange={setPicked} />
        <Button type="submit">Enregistrer</Button>
        {item && (
          <ConfirmButton
            confirm="Confirmer la suppression"
            onConfirm={() => {
              update((s) => deletePot(s, item.id))
              onClose()
            }}
          >
            Supprimer la cagnotte
          </ConfirmButton>
        )}
      </form>
    </Sheet>
  )
}
