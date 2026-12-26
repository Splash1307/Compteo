import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { findTarget, mainAccount, monthlyBudget, monthShare, potBalance, saveOneOff, targetName, type OneOff } from '../lib/budget'
import { monthIndex, monthName } from '../lib/dates'
import { euros, eurosRound, parseAmount, signed, toInput } from '../lib/money'
import { useStore } from '../store'
import { AmountInput, Button, ConfirmButton, Field, Segmented, Sheet } from '../ui'
import { guessIcon } from '../lib/icons'
import { IconPicker } from './icons'
import { nextTarget, TargetOptions, toTransfers, TransferRows, type TransferDraft } from './TransferRows'

/** Épargne dont le livret ou la cagnotte n'existe plus. */
const GONE = 'gone'

export function OneOffForm({ item, income: initialIncome = true, onClose }: { item?: OneOff; income?: boolean; onClose: () => void }) {
  const { state, today, update } = useStore()
  const [income, setIncome] = useState(item ? item.amount > 0 : initialIncome)
  const [name, setName] = useState(item?.name ?? '')
  const [amount, setAmount] = useState(item ? toInput(Math.abs(item.amount)) : '')
  const [date, setDate] = useState(item?.date ?? today)
  const [picked, setPicked] = useState(item?.icon)
  const [tried, setTried] = useState(false)
  const [source, setSource] = useState(item && item.amount < 0 && item.split?.[0] ? (item.split[0].to ?? GONE) : '')
  const [rows, setRows] = useState<TransferDraft[]>(() => (item && item.amount > 0 ? (item.split ?? []).map((t) => ({ id: t.id, to: t.to ?? '', amount: toInput(t.amount) })) : []))
  const icon = picked ?? guessIcon(name, income)
  const cents = parseAmount(amount)
  const amountOk = cents !== null && cents > 0

  const main = mainAccount(state)?.id ?? ''
  const sharable = state.pots.length > 0 || state.accounts.some((a) => !a.closed && a.id !== main)
  const aside = toTransfers(rows, true).reduce((a, t) => a + t.amount, 0)
  const tooMuch = income && amountOk ? Math.max(0, aside - cents) : 0
  const build = (split: OneOff['split']): OneOff | null =>
    amountOk && date
      ? { id: item?.id ?? 'draft', name: name.trim(), icon, amount: income ? cents : -cents, date, split: split?.length ? split : undefined }
      : null
  const splitNow = income ? toTransfers(rows, true) : source && amountOk ? [{ id: 'source', to: source === GONE ? undefined : source, amount: cents }] : undefined
  const draft = build(splitNow)
  const target = findTarget(state, source)
  // Ce que contient la cagnotte sans compter cette dépense si on la modifie.
  const inPot = target?.kind === 'pot' && date ? potBalance(item ? saveOneOff(state, item.id, null).pots.find((p) => p.id === source)! : target.pot, date) : null

  const month = date ? monthIndex(date) : null
  const before = date ? monthlyBudget(saveOneOff(state, item?.id ?? 'draft', null), date) : null
  const after = before && draft && !tooMuch ? before.spendable + monthShare(draft) : null
  const monthText = month === null ? '' : `${monthName(month)}${Math.floor(month / 12) === Math.floor(monthIndex(today) / 12) ? '' : ` ${Math.floor(month / 12)}`}`

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (!name.trim() || !draft || tooMuch || (income && !toTransfers(rows))) return
    const next = { ...draft, id: item?.id ?? crypto.randomUUID() }
    update((s) => saveOneOff(s, next.id, next))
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
        {!income && (sharable || source) && (
          <Field
            label="Payé avec"
            hint={
              inPot !== null && amountOk && cents > inPot
                ? `Il n'y aura que ${euros(inPot)} dans cette cagnotte.`
                : target?.kind === 'pot'
                  ? "L'argent sortira de la cagnotte."
                  : source && "Pense à faire le virement dans ton appli bancaire."
            }
          >
            <select className="field" value={source} onChange={(e) => setSource(e.target.value)}>
              <option value="">L'argent du mois</option>
              <TargetOptions exclude={main} />
              {source === GONE && <option value={GONE}>Mon épargne</option>}
            </select>
          </Field>
        )}
        {income && (sharable || rows.length > 0) && (
          <div>
            <p className="mb-1.5 text-sm font-medium text-muted">À mettre de côté</p>
            <TransferRows rows={rows} onChange={setRows} exclude={main} tried={tried} />
            <Button
              kind="soft"
              className={rows.length > 0 ? 'mt-2.5' : ''}
              onClick={() => setRows([...rows, { id: crypto.randomUUID(), to: nextTarget(state, rows, main), amount: amountOk && cents > aside ? toInput(cents - aside) : '' }])}
            >
              <Plus size={20} aria-hidden /> {rows.length > 0 ? 'Ajouter un livret ou une cagnotte' : 'Répartir cet argent'}
            </Button>
            {tooMuch > 0 ? (
              <p role="alert" className="mt-1.5 text-sm text-danger">Tu répartis {euros(tooMuch)} de trop.</p>
            ) : (
              <p className="mt-1.5 text-sm text-muted">{rows.length > 0 ? 'Vers un livret, fais aussi le virement dans ton appli bancaire. ' : ''}Ce que tu ne répartis pas s'ajoute à ton mois.</p>
            )}
          </div>
        )}
        {before && before.income > 0 && month! >= monthIndex(today) && (
          <dl className="space-y-2 rounded-2xl bg-soft p-4" aria-live="polite">
            <div className="flex justify-between gap-3">
              <dt>{before.spendable >= 0 ? 'Il te reste' : 'Il te manque'} en {monthText}</dt>
              <dd className="num shrink-0 font-semibold">{eurosRound(Math.abs(before.spendable))}</dd>
            </div>
            {after !== null && (
              <>
                <div className="flex justify-between gap-3">
                  <dt>{income ? 'Cette rentrée' : target ? `Payé avec ${targetName(target)}` : 'Cette dépense'}</dt>
                  <dd className="num shrink-0 font-semibold">{signed(monthShare(draft!), eurosRound)}</dd>
                </div>
                <div className={`flex justify-between gap-3 border-t border-muted/30 pt-2 font-semibold ${after < 0 ? 'text-danger' : ''}`}>
                  <dt>{after >= 0 ? 'Il te restera' : 'Il te manquera'}</dt>
                  <dd className="num shrink-0 text-lg">{eurosRound(Math.abs(after))}</dd>
                </div>
              </>
            )}
          </dl>
        )}
        <IconPicker value={icon} onChange={setPicked} />
        <Button type="submit">Enregistrer</Button>
        {item && (
          <ConfirmButton
            confirm="Confirmer la suppression"
            onConfirm={() => {
              update((s) => saveOneOff(s, item.id, null))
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
