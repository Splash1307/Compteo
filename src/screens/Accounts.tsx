import { Plus } from 'lucide-react'
import type { OpenSheet } from '../App'
import { checkInDue, freeMoney, potBalance, total } from '../lib/budget'
import { longDay, monthIndex, monthName } from '../lib/dates'
import { euros, eurosRound, signed } from '../lib/money'
import { useStore } from '../store'
import { Button, Card, colorVar, Icon, Progress, Row, Title } from '../ui'

export function Accounts({ open }: { open: OpenSheet }) {
  const { state, today } = useStore()
  const last = state.checkIns.at(-1)
  const prev = state.checkIns.at(-2)
  const active = state.accounts.filter((a) => !a.closed)
  const closed = state.accounts.filter((a) => a.closed)
  const parts = state.accounts.map((a) => ({ a, v: last?.balances[a.id] ?? 0 })).filter((p) => p.v > 0)
  const free = freeMoney(state)
  const due = checkInDue(state, today)

  return (
    <>
      <Title
        action={
          <button type="button" aria-label="Ajouter un compte" onClick={() => open({ kind: 'account' })} className="press grid size-11 place-items-center rounded-full bg-card">
            <Plus size={22} />
          </button>
        }
      >
        Comptes
      </Title>
      <Card>
        {last && (
          <>
            <p className="text-muted">Soldes au {longDay(last.date)}</p>
            <p className="num mt-1 text-3xl font-bold tracking-tight">{euros(total(last))}</p>
            {parts.length > 1 && (
              <div aria-hidden className="mt-4 flex h-3 gap-0.5 overflow-hidden rounded-full">
                {parts.map(({ a, v }) => (
                  <span key={a.id} style={{ flexGrow: v, flexBasis: 0, background: colorVar(a.color) }} />
                ))}
              </div>
            )}
          </>
        )}
        <ul className="mt-3 divide-y divide-line">
          {active.map((a) => {
            const v = last?.balances[a.id]
            const p = prev?.balances[a.id]
            return (
              <Row
                key={a.id}
                onClick={() => open({ kind: 'account', item: a })}
                icon={<span className="size-3.5 shrink-0 rounded-full" style={{ background: colorVar(a.color) }} />}
                title={a.name}
                value={v === undefined ? 'À relever' : euros(v)}
                sub={v !== undefined && p !== undefined && v !== p && signed(v - p)}
              />
            )
          })}
        </ul>
      </Card>
      <Button kind={due ? 'primary' : 'soft'} className={due ? '' : 'bg-card'} onClick={() => open({ kind: 'checkIn', date: due ? undefined : last?.date })}>
        {due ? `Faire le point de ${monthName(monthIndex(today))}` : `Corriger le point de ${monthName(monthIndex(today))}`}
      </Button>
      {state.pots.length > 0 && (
        <Card>
          <div className="mb-1 flex items-center justify-between">
            <h2 className="font-semibold">Cagnottes</h2>
            <button type="button" aria-label="Ajouter une cagnotte" onClick={() => open({ kind: 'potForm' })} className="-my-2 min-h-11 font-medium text-brand">Ajouter</button>
          </div>
          <ul className="divide-y divide-line">
            {state.pots.map((p) => (
              <Row
                key={p.id}
                onClick={() => open({ kind: 'pot', id: p.id })}
                icon={<Icon>{p.icon}</Icon>}
                title={p.name}
                detail={p.goal && <Progress value={potBalance(p)} max={p.goal} />}
                value={euros(potBalance(p))}
                sub={p.goal && `sur ${eurosRound(p.goal)}`}
              />
            ))}
          </ul>
          <p className="mt-2 flex justify-between gap-3 border-t border-line pt-3 font-semibold">
            <span>{free >= 0 ? 'Libre, sans projet' : 'En trop dans tes cagnottes'}</span>
            <span className="num">{euros(Math.abs(free))}</span>
          </p>
          {free < 0 && <p className="mt-1 text-[0.9375rem] text-danger">Tes cagnottes dépassent ce que tu as sur tes comptes. Retire de l'argent de l'une d'elles.</p>}
        </Card>
      )}
      {closed.length > 0 && (
        <Card>
          <h2 className="mb-1 font-semibold">Clôturés</h2>
          <ul className="divide-y divide-line">
            {closed.map((a) => (
              <Row key={a.id} onClick={() => open({ kind: 'account', item: a })} icon={<span className="size-3.5 shrink-0 rounded-full opacity-50" style={{ background: colorVar(a.color) }} />} title={a.name} value={<span className="text-sm font-medium text-muted">Gérer</span>} />
            ))}
          </ul>
        </Card>
      )}
    </>
  )
}
