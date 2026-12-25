import { ArrowRight, Download, Settings2 } from 'lucide-react'
import type { OpenSheet, Tab } from '../App'
import { BalanceChart } from '../Chart'
import { useExport } from '../backup'
import { backupDue, checkInDue, dailySpending, entries, forecast, monthlyBudget, movePot, periodChange, periods, savingDue, total } from '../lib/budget'
import { addDays, monthIndex, monthName, relativeDay, shortDay } from '../lib/dates'
import { euros, eurosRound, signed } from '../lib/money'
import { useStore } from '../store'
import { amountClass, Button, Card, Icon, Row, Title } from '../ui'

export function Home({ open, go }: { open: OpenSheet; go: (t: Tab) => void }) {
  const { state, today, update } = useStore()
  const last = state.checkIns.at(-1)
  const due = checkInDue(state, today)
  const period = periods(state).at(-1)
  const change = period && periodChange(period)
  const f = forecast(state, today)
  const budget = monthlyBudget(state)
  const daily = dailySpending(state)
  const saving = savingDue(state, today)
  const doExport = useExport()
  const soon = entries(state, today, addDays(today, 30)).slice(0, 5)

  return (
    <>
      <Title
        action={
          <button type="button" aria-label="Réglages" onClick={() => open({ kind: 'settings' })} className="press grid size-11 place-items-center rounded-full bg-card">
            <Settings2 size={21} />
          </button>
        }
      >
        Compteo
      </Title>

      <section className="overflow-hidden rounded-[2rem] bg-forest text-white">
        <div className="p-6">
          <p className="text-white/75">{last ? `Total au ${shortDay(last.date)}` : 'Total'}</p>
          <p className="num mt-1 text-[clamp(2rem,11.5vw,3.25rem)] leading-tight font-bold tracking-tight">{last ? euros(total(last)) : '—'}</p>
          {change !== undefined && (
            <p className="mt-2 text-white/75">
              <span className="num font-semibold text-lime">{signed(change)}</span> depuis {monthName(monthIndex(period!.start.date))}
            </p>
          )}
        </div>
        {due && (
          <button type="button" onClick={() => open({ kind: 'checkIn' })} className="flex w-full items-center gap-3 bg-lime px-6 py-4 text-left text-forest">
            <span className="flex-1">
              <span className="block font-bold">Fais le point de {monthName(monthIndex(today))}</span>
              <span className="block text-sm">Note le solde de tes comptes, 30 secondes suffisent.</span>
            </span>
            <ArrowRight aria-hidden />
          </button>
        )}
      </section>

      {saving && (
        <Card>
          <div className="flex items-center gap-3">
            <Icon>{saving.pot.icon}</Icon>
            <p className="min-w-0 flex-1">
              <span className="block font-semibold">Mets {euros(saving.amount)} dans {saving.pot.name}</span>
              <span className="block text-[0.9375rem] text-muted">Ta paie du {shortDay(saving.date)} est tombée.</span>
            </p>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Button kind="soft" className="px-2" onClick={() => update((s) => ({ ...s, savingDone: saving.date }))}>Passer</Button>
            <Button
              className="px-2"
              onClick={() =>
                update((s) => ({ ...movePot(s, saving.pot.id, { id: crypto.randomUUID(), date: today, amount: saving.amount }), savingDone: saving.date }))
              }
            >
              Verser
            </Button>
          </div>
        </Card>
      )}

      {backupDue(state, today) && (
        <Card className="flex items-center gap-4">
          <p className="flex-1">
            <span className="block font-semibold">Pense à sauvegarder</span>
            <span className="block text-[0.9375rem] text-muted">{state.lastExport ? `Dernière fois le ${shortDay(state.lastExport)}.` : "Tes données ne sont que sur ce téléphone."}</span>
          </p>
          <button type="button" onClick={() => void doExport()} className="press flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-soft px-4 font-semibold">
            <Download size={18} aria-hidden /> Exporter
          </button>
        </Card>
      )}

      {budget.income > 0 &&
        (state.savingGoal === undefined ? (
          <Card>
            <h2 className="font-semibold">Combien peux-tu dépenser ?</h2>
            <p className="mt-1 mb-4 text-muted">Dis combien tu veux mettre de côté chaque mois, et tu sauras ce qu'il te reste pour vivre.</p>
            <button type="button" onClick={() => open({ kind: 'budget' })} className="press min-h-12 w-full rounded-2xl bg-soft font-semibold">Choisir mon épargne</button>
          </Card>
        ) : (
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">{budget.spendable >= 0 ? 'Tu peux dépenser' : 'Il te manque'}</h2>
              <button type="button" aria-label="Modifier mon épargne" onClick={() => open({ kind: 'budget' })} className="-my-2 min-h-11 font-medium text-brand">Modifier</button>
            </div>
            <p className="mt-1">
              <span className="num text-3xl font-bold tracking-tight">{eurosRound(Math.abs(budget.spendable))}</span> <span className="text-muted">par mois</span>
            </p>
            <p className="mt-1 text-[0.9375rem] text-muted">
              {budget.spendable >= 0
                ? `Soit ${eurosRound(budget.perWeek)} par semaine, en mettant ${eurosRound(state.savingGoal)} de côté.`
                : `Tes rentrées ne couvrent pas tes dépenses fixes et ${eurosRound(state.savingGoal)} d'épargne.`}
              {daily !== null && budget.spendable >= 0 && ` Ces derniers mois, tu étais à environ ${eurosRound((daily * 365.25) / 12)} par mois.`}
            </p>
          </Card>
        ))}

      {f && (f.withDaily !== null || f.known !== total(last!)) && (
        <Card>
          <h2 className="font-semibold">Fin {monthName(monthIndex(today))}, tu devrais avoir</h2>
          <p className="num mt-1 text-3xl font-bold tracking-tight">{eurosRound(f.withDaily ?? f.known)}</p>
          <p className="mt-1 text-[0.9375rem] text-muted">
            {f.withDaily === null
              ? "En comptant ce que tu as noté. Tes dépenses du quotidien s'ajouteront à l'estimation après ton prochain point."
              : `Dont environ ${eurosRound(f.known - f.withDaily)} de dépenses du quotidien, d'après tes derniers mois.`}
          </p>
        </Card>
      )}

      {soon.length > 0 && (
        <Card>
          <div className="mb-1 flex items-center justify-between">
            <h2 className="font-semibold">À venir</h2>
            <button type="button" onClick={() => go('recurring')} className="-my-2 min-h-11 font-medium text-brand">Tout voir</button>
          </div>
          <ul className="divide-y divide-line">
            {soon.map((e) => (
              <Row key={e.key} icon={<Icon>{e.icon}</Icon>} title={e.name} detail={relativeDay(e.date, today)} value={<span className={amountClass(e.amount)}>{signed(e.amount)}</span>} />
            ))}
          </ul>
        </Card>
      )}

      {state.checkIns.length > 1 && (
        <Card>
          <h2 className="mb-1 font-semibold">Évolution du total</h2>
          <BalanceChart checkIns={state.checkIns} />
        </Card>
      )}
    </>
  )
}
