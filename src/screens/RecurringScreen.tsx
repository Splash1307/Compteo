import { Plus } from 'lucide-react'
import type { OpenSheet } from '../App'
import { describeRule, findTarget, monthly, monthlyBudget, nextOccurrence, targetName, yearly, type Recurring } from '../lib/budget'
import { relativeDay } from '../lib/dates'
import { euros, eurosRound, signed } from '../lib/money'
import { useStore } from '../store'
import { amountClass, Button, Card, Empty, Icon, Row, Title } from '../ui'

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${strong ? 'border-t border-line pt-2 font-semibold' : ''}`}>
      <dt>{label}</dt>
      <dd className="num shrink-0 font-semibold">{value}</dd>
    </div>
  )
}

export function RecurringScreen({ open }: { open: OpenSheet }) {
  const { state, today } = useStore()
  const list = state.recurring.filter((r) => !r.replaced)
  const live = list.filter((r) => !r.to).sort((a, b) => Math.abs(yearly(b)) - Math.abs(yearly(a)))
  const stopped = list.filter((r) => r.to)
  const out = live.filter((r) => r.amount < 0)
  const income = live.filter((r) => r.amount > 0)
  const plan = state.plan ?? []
  const b = monthlyBudget(state)
  const perMonth = (l: Recurring[]) => l.reduce((a, r) => a + monthly(r), 0)

  const group = (title: string, items: Recurring[]) =>
    items.length > 0 && (
      <Card>
        <h2 className="mb-1 font-semibold">{title}</h2>
        <ul className="divide-y divide-line">
          {items.map((r) => {
            const next = nextOccurrence(r, today)
            const everyMonth = r.rule.unit === 'month' && r.rule.every === 1
            return (
              <Row
                key={r.id}
                onClick={() => open({ kind: 'recurring', item: r })}
                icon={<Icon>{r.icon}</Icon>}
                title={r.name}
                detail={
                  <>
                    <span className="block">{describeRule(r.rule, r.start)}</span>
                    {next ? <span className="block">Prochain : {relativeDay(next, today)}</span> : <span className="block">Arrêté</span>}
                  </>
                }
                value={<span className={amountClass(r.amount)}>{signed(r.amount)}</span>}
                sub={!everyMonth && `≈ ${euros(Math.abs(Math.round(monthly(r))))}/mois`}
              />
            )
          })}
        </ul>
      </Card>
    )

  return (
    <>
      <Title
        action={
          <button type="button" aria-label="Ajouter un récurrent" onClick={() => open({ kind: 'recurring' })} className="press grid size-11 place-items-center rounded-full bg-card">
            <Plus size={22} />
          </button>
        }
      >
        Récurrents
      </Title>
      {list.length === 0 ? (
        <Empty emoji="🔁" title="Rien de récurrent pour l'instant" action={<Button onClick={() => open({ kind: 'recurring' })}>Ajouter un récurrent</Button>}>
          Ajoute ton salaire, Spotify, la salle de sport : tu verras ce que ça fait par mois et par an.
        </Empty>
      ) : (
        <Card>
          <p className="text-muted">Tes dépenses fixes</p>
          <p className="mt-1"><span className="num text-3xl font-bold tracking-tight">{eurosRound(-perMonth(out))}</span> <span className="text-muted">par mois</span></p>
          <p className="mt-1 text-[0.9375rem] text-muted">Soit {eurosRound(-perMonth(out) * 12)} par an.</p>
          {income.length > 0 && (
            <dl className="mt-4 space-y-2 border-t border-line pt-4">
              <Line label="Rentrées" value={signed(b.income, eurosRound)} />
              <Line label="Dépenses fixes" value={signed(-b.fixed, eurosRound)} />
              <Line strong label={b.saving > 0 ? 'Après les dépenses fixes' : 'Il te reste pour le mois'} value={eurosRound(b.income - b.fixed)} />
              {b.saving > 0 && (
                <>
                  <Line label="Épargne" value={signed(-b.saving, eurosRound)} />
                  <Line strong label="Il te reste pour le mois" value={eurosRound(b.spendable)} />
                </>
              )}
            </dl>
          )}
        </Card>
      )}
      {group('Dépenses', out)}
      {plan.length > 0 && (
        <Card>
          <h2 className="mb-1 font-semibold">Épargne</h2>
          <ul className="divide-y divide-line">
            {plan.map((t) => {
              const target = findTarget(state, t.to)
              return (
                <Row
                  key={t.id}
                  onClick={() => open({ kind: 'plan' })}
                  icon={<Icon>{target?.kind === 'pot' ? target.pot.icon : target ? '🏦' : '🐷'}</Icon>}
                  title={targetName(target)}
                  detail="Chaque mois"
                  value={signed(-t.amount)}
                />
              )
            })}
          </ul>
        </Card>
      )}
      {group('Rentrées', income)}
      {group('Arrêtés', stopped)}
    </>
  )
}
