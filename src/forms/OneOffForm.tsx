import { useState, type FormEvent } from 'react'
import type { OneOff } from '../lib/budget'
import { parseAmount, toInput } from '../lib/money'
import { useStore } from '../store'
import { AmountInput, Button, ConfirmButton, Field, Segmented, Sheet } from '../ui'
import { guessIcon } from '../lib/icons'
import { IconPicker } from './icons'

export function OneOffForm({ item, income: initialIncome = true, onClose }: { item?: OneOff; income?: boolean; onClose: () => void }) {
  const { today, update } = useStore()
  const [income, setIncome] = useState(item ? item.amount > 0 : initialIncome)
  const [name, setName] = useState(item?.name ?? '')
  const [amount, setAmount] = useState(item ? toInput(Math.abs(item.amount)) : '')
  const [date, setDate] = useState(item?.date ?? today)
  const [picked, setPicked] = useState(item?.icon)
  const [tried, setTried] = useState(false)
  const icon = picked ?? guessIcon(name, income)
  const cents = parseAmount(amount)
  const amountOk = cents !== null && cents > 0

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (!name.trim() || !amountOk || !date) return
    const next: OneOff = { id: item?.id ?? crypto.randomUUID(), name: name.trim(), icon, amount: income ? cents : -cents, date }
    update((s) => ({ ...s, oneOffs: item ? s.oneOffs.map((o) => (o.id === item.id ? next : o)) : [...s.oneOffs, next] }))
    onClose()
  }

  return (
    <Sheet title={item ? 'Modifier' : income ? "Rentrée d'argent" : 'Dépense ponctuelle'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <Segmented label="Type" value={income ? 'in' : 'out'} options={[['out', 'Dépense'], ['in', 'Rentrée']]} onChange={(v) => setIncome(v === 'in')} />
        <Field label="Intitulé" error={tried && !name.trim() && "Donne un intitulé."}>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder={income ? 'Chèque papy et mamie' : 'Nouveau téléphone'} maxLength={60} />
        </Field>
        <Field label="Montant" error={tried && !amountOk && 'Entre un montant, par exemple 50 ou 12,99.'}>
          <AmountInput value={amount} onValue={setAmount} placeholder="0" />
        </Field>
        <Field label="Date" error={tried && !date && 'Choisis une date.'}>
          <input type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <IconPicker value={icon} onChange={setPicked} />
        <Button type="submit">Enregistrer</Button>
        {item && (
          <ConfirmButton
            confirm="Confirmer la suppression"
            onConfirm={() => {
              update((s) => ({ ...s, oneOffs: s.oneOffs.filter((o) => o.id !== item.id) }))
              onClose()
            }}
          >
            Supprimer
          </ConfirmButton>
        )}
      </form>
    </Sheet>
  )
}
