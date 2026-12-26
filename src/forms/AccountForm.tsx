import { useState, type FormEvent } from 'react'
import { addAccount, deleteAccount, untarget, type Account } from '../lib/budget'
import { shortDay } from '../lib/dates'
import { parseAmount } from '../lib/money'
import { useStore } from '../store'
import { AmountInput, Button, colorVar, ConfirmButton, Field, Sheet } from '../ui'

export const colorNames = ['Bleu', 'Orange', 'Turquoise', 'Jaune', 'Rose', 'Vert', 'Violet', 'Rouge']
export const freeColor = (accounts: Account[]) => {
  const i = colorNames.findIndex((_, c) => !accounts.some((a) => a.color === c))
  return i < 0 ? accounts.length % 8 : i
}

export function AccountForm({ item, onClose }: { item?: Account; onClose: () => void }) {
  const { state, update } = useStore()
  const last = state.checkIns.at(-1)
  const [name, setName] = useState(item?.name ?? '')
  const [balance, setBalance] = useState('0')
  const [color, setColor] = useState(item?.color ?? freeColor(state.accounts))
  const [tried, setTried] = useState(false)
  const cents = parseAmount(balance)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (!name.trim() || cents === null) return
    const next: Account = { ...item, id: item?.id ?? crypto.randomUUID(), name: name.trim(), color }
    update((s) => (item ? { ...s, accounts: s.accounts.map((a) => (a.id === item.id ? next : a)) } : addAccount(s, next, cents)))
    onClose()
  }

  return (
    <Sheet title={item ? 'Modifier le compte' : 'Nouveau compte'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <Field label="Nom" error={tried && !name.trim() && 'Donne un nom à ce compte.'}>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Livret A" maxLength={40} />
        </Field>
        {!item && last && (
          <Field
            label={`Solde au ${shortDay(last.date)}, ton dernier point`}
            hint="Si tu viens de l'ouvrir, laisse 0 : l'argent que tu y mets sera compté au prochain point."
            error={cents === null && 'Entre un montant, par exemple 1500 ou 12,99.'}
          >
            <AmountInput allowNegative value={balance} onValue={setBalance} />
          </Field>
        )}
        <div>
          <p className="mb-1.5 text-sm font-medium text-muted">Couleur</p>
          <div role="group" aria-label="Couleur" className="flex justify-between">
            {colorNames.map((label, i) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                aria-pressed={color === i}
                onClick={() => setColor(i)}
                className="grid h-11 w-9 place-items-center"
              >
                <span className={`size-7 rounded-full ${color === i ? 'outline-2 outline-offset-2 outline-ink' : ''}`} style={{ background: colorVar(i) }} />
              </button>
            ))}
          </div>
        </div>
        <Button type="submit">Enregistrer</Button>
        {item && (
          <>
            <div>
              <Button
                kind="soft"
                onClick={() => {
                  update((s) => {
                    const next = { ...s, accounts: s.accounts.map((a) => (a.id === item.id ? { ...a, closed: a.closed ? undefined : true as const } : a)) }
                    return item.closed ? next : untarget(next, item.id)
                  })
                  onClose()
                }}
              >
                {item.closed ? 'Rouvrir ce compte' : 'Clôturer ce compte'}
              </Button>
              {!item.closed && <p className="mt-1.5 text-sm text-muted">Il ne sera plus demandé chaque mois, mais son historique reste.</p>}
            </div>
            <ConfirmButton
              confirm="Effacer aussi tous ses soldes ?"
              onConfirm={() => {
                update((s) => deleteAccount(s, item.id))
                onClose()
              }}
            >
              Supprimer
            </ConfirmButton>
          </>
        )}
      </form>
    </Sheet>
  )
}
