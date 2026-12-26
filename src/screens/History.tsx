import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import type { OpenSheet } from '../App'
import { entries, findTarget, periodChange, periodLabel, periods, targetName, total, type Entry, type Period } from '../lib/budget'
import { addDays, longDay, shortDay } from '../lib/dates'
import { euros, signed } from '../lib/money'
import { useStore } from '../store'
import { YearView } from './YearView'
import { amountClass, Button, Card, Empty, Icon, Row, Segmented, Title } from '../ui'

const EntryList = ({ list }: { list: Entry[] }) => (
  <ul className="divide-y divide-line">
    {list.map((e) => (
      <Row key={e.key} icon={<Icon>{e.icon}</Icon>} title={e.name} detail={shortDay(e.date)} value={<span className={amountClass(e.amount)}>{signed(e.amount)}</span>} />
    ))}
  </ul>
)

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${strong ? 'font-semibold' : ''}`}>
      <dt>{label}</dt>
      <dd className="num shrink-0 font-semibold">{value}</dd>
    </div>
  )
}

function PeriodCard({ p }: { p: Period }) {
  const change = periodChange(p)
  return (
    <Card>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold">{periodLabel(p)}</h2>
        <p className={`num text-lg font-bold ${amountClass(change)}`}>{signed(change)}</p>
      </div>
      <p className="text-sm text-muted">Du {shortDay(p.start.date)} au {shortDay(p.end.date)}</p>
      <dl className="mt-4 space-y-2">
        <Line label="Au début" value={euros(total(p.start))} />
        <Line label="Rentrées notées" value={signed(p.income)} />
        <Line label="Dépenses notées" value={signed(p.expenses)} />
        {p.untracked !== 0 && <Line label={p.untracked < 0 ? 'Dépenses du quotidien, estimées' : 'Rentrées non notées'} value={signed(p.untracked)} />}
        {p.added !== 0 && <Line label="Soldes ajoutés au suivi" value={signed(p.added)} />}
        <div className="border-t border-line pt-2"><Line strong label="À la fin" value={euros(total(p.end))} /></div>
      </dl>
      {p.entries.length > 0 && (
        <details className="group mt-2">
          <summary className="flex min-h-11 items-center justify-between font-medium text-brand">
            Voir le détail
            <ChevronDown size={20} aria-hidden className="transition-transform group-open:rotate-180" />
          </summary>
          <EntryList list={p.entries} />
        </details>
      )}
    </Card>
  )
}

export function History({ open }: { open: OpenSheet }) {
  const { state, today } = useStore()
  const [view, setView] = useState<'periods' | 'year' | 'oneOffs' | 'checkIns'>('periods')
  const last = state.checkIns.at(-1)
  const current = last ? entries(state, addDays(last.date, 1), today).reverse() : []
  const done = periods(state).reverse()
  const oneOffs = [...state.oneOffs].sort((a, b) => b.date.localeCompare(a.date))

  return (
    <>
      <Title>Historique</Title>
      <Segmented label="Afficher" value={view} options={[['periods', 'Bilans'], ['year', 'Année'], ['oneOffs', 'Ponctuels'], ['checkIns', 'Soldes']]} onChange={setView} />

      {view === 'periods' && (
        <>
          {current.length > 0 && (
            <Card>
              <h2 className="text-lg font-semibold">En cours</h2>
              <p className="mb-1 text-sm text-muted">Depuis ton point du {shortDay(last!.date)}</p>
              <EntryList list={current} />
            </Card>
          )}
          {done.map((p) => <PeriodCard key={p.end.date} p={p} />)}
          {done.length === 0 && (
            <Empty emoji="📊" title="Ton premier bilan arrive bientôt">
              Il apparaîtra après ton prochain point, au début du mois prochain.
            </Empty>
          )}
        </>
      )}

      {view === 'year' && <YearView />}

      {view === 'oneOffs' &&
        (oneOffs.length === 0 ? (
          <Empty emoji="🎁" title="Rien de ponctuel" action={<Button onClick={() => open({ kind: 'oneOff', income: true })}>Ajouter une rentrée</Button>}>
            Note ici le chèque de papy et mamie, une vente ou un gros achat.
          </Empty>
        ) : (
          <Card>
            <ul className="divide-y divide-line">
              {oneOffs.map((o) => (
                <Row key={o.id} onClick={() => open({ kind: 'oneOff', item: o })} icon={<Icon>{o.icon}</Icon>} title={o.name} detail={<>{longDay(o.date)}{o.split && <span className="block">{o.amount < 0 ? 'Payé avec' : 'Vers'} {o.split.map((t) => targetName(findTarget(state, t.to))).join(', ')}</span>}</>} value={<span className={amountClass(o.amount)}>{signed(o.amount)}</span>} />
              ))}
            </ul>
          </Card>
        ))}

      {view === 'checkIns' && (
        <>
          {[...state.checkIns].reverse().map((c) => (
            <Card key={c.date}>
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">{longDay(c.date)}</h2>
                <button type="button" aria-label={`Modifier le point du ${longDay(c.date)}`} onClick={() => open({ kind: 'checkIn', date: c.date })} className="-my-2 min-h-11 font-medium text-brand">Modifier</button>
              </div>
              <dl className="mt-3 space-y-2">
                {state.accounts.filter((a) => a.id in c.balances).map((a) => <Line key={a.id} label={a.name} value={euros(c.balances[a.id]!)} />)}
                <div className="border-t border-line pt-2"><Line strong label="Total" value={euros(total(c))} /></div>
              </dl>
            </Card>
          ))}
          <Button kind="soft" className="bg-card" onClick={() => open({ kind: 'checkIn' })}>Ajouter un point</Button>
        </>
      )}
    </>
  )
}
