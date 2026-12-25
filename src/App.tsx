import { CalendarClock, House, Plus, ReceiptText, Wallet } from 'lucide-react'
import { useState } from 'react'
import { AccountForm } from './forms/AccountForm'
import { BudgetForm } from './forms/BudgetForm'
import { AddMenu } from './forms/AddMenu'
import { CheckInForm } from './forms/CheckInForm'
import { OneOffForm } from './forms/OneOffForm'
import { PotForm } from './forms/PotForm'
import { PotSheet } from './forms/PotSheet'
import { RecurringForm } from './forms/RecurringForm'
import { Settings } from './forms/Settings'
import type { Account, OneOff, Pot, Recurring } from './lib/budget'
import { Accounts } from './screens/Accounts'
import { History } from './screens/History'
import { Home } from './screens/Home'
import { Onboarding } from './screens/Onboarding'
import { RecurringScreen } from './screens/RecurringScreen'
import { useStore } from './store'

export type SheetState =
  | { kind: 'add' }
  | { kind: 'settings' }
  | { kind: 'budget' }
  | { kind: 'pot'; id: string }
  | { kind: 'potForm'; item?: Pot }
  | { kind: 'checkIn'; date?: string }
  | { kind: 'account'; item?: Account }
  | { kind: 'recurring'; item?: Recurring }
  | { kind: 'oneOff'; item?: OneOff; income?: boolean }
export type OpenSheet = (s: SheetState) => void

const tabs = [
  { id: 'home', label: 'Accueil', icon: House },
  { id: 'accounts', label: 'Comptes', icon: Wallet },
  { id: 'recurring', label: 'Récurrents', icon: CalendarClock },
  { id: 'history', label: 'Historique', icon: ReceiptText },
] as const
export type Tab = (typeof tabs)[number]['id']

export function App() {
  const { state } = useStore()
  const [tab, setTab] = useState<Tab>('home')
  const [sheet, setSheet] = useState<SheetState | null>(null)
  const close = () => setSheet(null)
  const go = (t: Tab) => {
    setTab(t)
    window.scrollTo(0, 0)
  }

  if (state.accounts.length === 0)
    return (
      <>
        <Onboarding open={setSheet} />
        {sheet?.kind === 'settings' && <Settings onClose={close} />}
      </>
    )

  const tabButton = ({ id, label, icon: I }: (typeof tabs)[number]) => (
    <button
      key={id}
      type="button"
      aria-current={tab === id ? 'page' : undefined}
      onClick={() => go(id)}
      className={`flex min-h-13 flex-1 flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-medium ${tab === id ? 'text-brand' : 'text-muted'}`}
    >
      <I size={23} strokeWidth={tab === id ? 2.4 : 1.9} aria-hidden />
      {label}
    </button>
  )

  return (
    <>
      <main
        key={tab}
        className="screen mx-auto max-w-lg space-y-4 px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-[calc(env(safe-area-inset-bottom)+6.5rem)]"
      >
        {tab === 'home' && <Home open={setSheet} go={go} />}
        {tab === 'accounts' && <Accounts open={setSheet} />}
        {tab === 'recurring' && <RecurringScreen open={setSheet} />}
        {tab === 'history' && <History open={setSheet} />}
      </main>

      <nav aria-label="Navigation" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card pb-[max(env(safe-area-inset-bottom),0.25rem)]">
        <div className="mx-auto flex max-w-lg items-center px-1 pt-1.5">
          {tabs.slice(0, 2).map(tabButton)}
          <button
            type="button"
            aria-label="Ajouter"
            onClick={() => setSheet({ kind: 'add' })}
            className="press mx-1 grid size-13 shrink-0 place-items-center rounded-[1.25rem] bg-brand text-brand-ink"
          >
            <Plus size={26} strokeWidth={2.4} />
          </button>
          {tabs.slice(2).map(tabButton)}
        </div>
      </nav>

      {sheet?.kind === 'add' && <AddMenu open={setSheet} onClose={close} />}
      {sheet?.kind === 'settings' && <Settings onClose={close} />}
      {sheet?.kind === 'budget' && <BudgetForm onClose={close} />}
      {sheet?.kind === 'pot' && <PotSheet id={sheet.id} open={setSheet} onClose={close} />}
      {sheet?.kind === 'potForm' && <PotForm item={sheet.item} onClose={close} />}
      {sheet?.kind === 'checkIn' && <CheckInForm originalDate={sheet.date} onClose={close} />}
      {sheet?.kind === 'account' && <AccountForm item={sheet.item} onClose={close} />}
      {sheet?.kind === 'recurring' && <RecurringForm item={sheet.item} onClose={close} />}
      {sheet?.kind === 'oneOff' && <OneOffForm item={sheet.item} income={sheet.income} onClose={close} />}
    </>
  )
}
