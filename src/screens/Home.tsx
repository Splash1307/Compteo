import { ArrowRight, Settings2 } from 'lucide-react'
import type { OpenSheet, Tab } from '../App'
import { BalanceChart } from '../Chart'
import { checkInDue, entries, forecast, periods, total } from '../lib/budget'
import { addDays, monthIndex, monthName, relativeDay, shortDay } from '../lib/dates'
import { euros, eurosRound, signed } from '../lib/money'
import { useStore } from '../store'
import { amountClass, Card, Icon, Row, Title } from '../ui'

export function Home({ open, go }: { open: OpenSheet; go: (t: Tab) => void }) {
  const { state, today } = useStore()
  const last = state.checkIns.at(-1)
  const due = checkInDue(state, today)
  const period = periods(state).at(-1)
  const change = period && total(period.end) - total(period.start) - period.added
  const f = forecast(state, today)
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

      <Card>
        <div className="mb-1 flex items-center justify-between">
          <h2 className="font-semibold">À venir</h2>
          <button type="button" onClick={() => go('recurring')} className="-my-2 min-h-11 font-medium text-brand">Tout voir</button>
        </div>
        {soon.length > 0 ? (
          <ul className="divide-y divide-line">
            {soon.map((e) => (
              <Row key={e.key} icon={<Icon>{e.icon}</Icon>} title={e.name} detail={relativeDay(e.date, today)} value={<span className={amountClass(e.amount)}>{signed(e.amount)}</span>} />
            ))}
          </ul>
        ) : (
          <>
            <p className="mb-4 text-muted">Ajoute ton salaire et tes abonnements pour voir ce qui arrive dans les 30 prochains jours.</p>
            <button type="button" onClick={() => open({ kind: 'recurring' })} className="press min-h-12 w-full rounded-2xl bg-soft font-semibold">Ajouter un récurrent</button>
          </>
        )}
      </Card>

      {state.checkIns.length > 1 && (
        <Card>
          <h2 className="mb-1 font-semibold">Évolution du total</h2>
          <BalanceChart checkIns={state.checkIns} />
        </Card>
      )}
    </>
  )
}
