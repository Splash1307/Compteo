import { ArrowRight, ChevronDown, Download, Settings2 } from 'lucide-react'
import type { OpenSheet, Tab } from '../App'
import { BalanceChart } from '../Chart'
import { useExport } from '../backup'
import { backupDue, checkInDue, dailySpending, entries, forecast, findTarget, monthlyBudget, periodChange, periods, targetName, total } from '../lib/budget'
import { addDays, monthIndex, monthName, relativeDay, shortDay } from '../lib/dates'
import { euros, eurosRound, signed } from '../lib/money'
import { useStore } from '../store'
import { PlanTodo } from './PlanTodo'
import { amountClass, Card, Icon, Row, Title } from '../ui'

export function Home({ open, go }: { open: OpenSheet; go: (t: Tab) => void }) {
  const { state, today } = useStore()
  const last = state.checkIns.at(-1)
  const due = checkInDue(state, today)
  const period = periods(state).at(-1)
  const change = period && periodChange(period)
  const f = forecast(state, today)
  const budget = monthlyBudget(state, today)
  const daily = dailySpending(state)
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

      <PlanTodo />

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
        (state.plan === undefined ? (
          <Card>
            <h2 className="font-semibold">Combien peux-tu dépenser ?</h2>
            <p className="mt-1 mb-4 text-muted">Répartis ta paie entre tes livrets, et tu sauras ce qu'il te reste pour le mois.</p>
            <button type="button" onClick={() => open({ kind: 'plan' })} className="press min-h-12 w-full rounded-2xl bg-soft font-semibold">Faire mon plan</button>
          </Card>
        ) : (
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">{budget.spendable >= 0 ? 'Il te reste pour le mois' : 'Il te manque'}</h2>
              <button type="button" aria-label="Modifier mon plan" onClick={() => open({ kind: 'plan' })} className="-my-2 min-h-11 font-medium text-brand">Modifier</button>
            </div>
            <p className="num mt-1 text-3xl font-bold tracking-tight">{eurosRound(Math.abs(budget.spendable))}</p>
            <p className="mt-1 text-[0.9375rem] text-muted">
              {budget.spendable >= 0
                ? `Soit ${eurosRound(budget.perWeek)} par semaine.`
                : 'Tes rentrées ne couvrent pas tout ce qui est prévu ce mois-ci.'}
              {daily !== null && budget.spendable >= 0 && ` Ces derniers mois, tu étais à environ ${eurosRound((daily * 365.25) / 12)} par mois.`}
            </p>
            <details className="group mt-1">
              <summary className="flex min-h-11 items-center justify-between font-medium text-brand">
                Voir le détail
                <ChevronDown size={20} aria-hidden className="transition-transform group-open:rotate-180" />
              </summary>
              <dl className="space-y-2">
                <div className="flex justify-between gap-3"><dt>Rentrées</dt><dd className="num font-semibold text-in">{signed(budget.income, eurosRound)}</dd></div>
                <div className="flex justify-between gap-3"><dt>Dépenses fixes</dt><dd className="num font-semibold">{signed(-budget.fixed, eurosRound)}</dd></div>
                {budget.occasionalIn > 0 && (
                  <div className="flex justify-between gap-3"><dt>Rentrées occasionnelles</dt><dd className="num font-semibold">{signed(budget.occasionalIn, eurosRound)}</dd></div>
                )}
                {budget.occasionalOut > 0 && (
                  <div className="flex justify-between gap-3"><dt>Dépenses occasionnelles</dt><dd className="num font-semibold">{signed(-budget.occasionalOut, eurosRound)}</dd></div>
                )}
                {state.plan.map((t) => (
                  <div key={t.id} className="flex justify-between gap-3">
                    <dt className="truncate">{t.to ? `Vers ${targetName(findTarget(state, t.to))}` : 'De côté'}</dt>
                    <dd className="num shrink-0 font-semibold">{signed(-t.amount, eurosRound)}</dd>
                  </div>
                ))}
              </dl>
            </details>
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
