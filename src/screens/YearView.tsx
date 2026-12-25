import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { periodChange, periodLabel, years } from '../lib/budget'
import { euros, eurosRound, signed } from '../lib/money'
import { useStore } from '../store'
import { Card, Empty } from '../ui'

export function YearView() {
  const { state } = useStore()
  const list = years(state)
  const [index, setIndex] = useState(0)
  const y = list[Math.min(index, list.length - 1)]
  if (!y)
    return (
      <Empty emoji="🗓️" title="Pas encore de bilan annuel">
        Il se remplira tout seul, à partir de ton deuxième point.
      </Empty>
    )

  const changes = y.periods.map(periodChange)
  const max = Math.max(...changes.map(Math.abs), 1)
  const hasLoss = changes.some((c) => c < 0)
  const zero = hasLoss ? 50 : 0
  const arrow = (label: string, to: number, I: typeof ChevronLeft) => (
    <button type="button" aria-label={label} disabled={to < 0 || to >= list.length} onClick={() => setIndex(to)} className="grid size-11 place-items-center rounded-full bg-soft disabled:opacity-30">
      <I size={20} />
    </button>
  )

  return (
    <>
      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{y.year}</h2>
          {list.length > 1 && (
            <div className="flex gap-2">
              {arrow('Année précédente', index + 1, ChevronLeft)}
              {arrow('Année suivante', index - 1, ChevronRight)}
            </div>
          )}
        </div>
        <p className="mt-2 text-muted">{y.saved >= 0 ? 'Tu as mis de côté' : 'Tu as puisé dans tes comptes'}</p>
        <p className="num mt-1 text-3xl font-bold tracking-tight">{euros(Math.abs(y.saved))}</p>
        <dl className="mt-4 space-y-2 border-t border-line pt-4">
          <div className="flex justify-between gap-3"><dt>Gagné</dt><dd className="num font-semibold">{euros(y.earned)}</dd></div>
          <div className="flex justify-between gap-3"><dt>Dépensé</dt><dd className="num font-semibold">{euros(y.spent)}</dd></div>
          {y.best && (
            <div className="flex justify-between gap-3">
              <dt>Meilleur mois</dt>
              <dd className="text-right font-semibold">{periodLabel(y.best).replace(` ${y.year}`, '')}, <span className="num">{signed(periodChange(y.best), eurosRound)}</span></dd>
            </div>
          )}
        </dl>
      </Card>
      <Card>
        <h2 className="mb-3 font-semibold">Mis de côté, mois par mois</h2>
        <ul className="space-y-3">
          {y.periods.map((p, i) => {
            const c = changes[i]!
            const width = (Math.abs(c) / max) * (hasLoss ? 50 : 100)
            return (
              <li key={p.end.date}>
                <p className="flex justify-between gap-3 text-[0.9375rem]">
                  <span>{periodLabel(p).replace(` ${y.year}`, '')}</span>
                  <span className="num font-semibold">{signed(c)}</span>
                </p>
                <div aria-hidden className="relative mt-1 h-2.5">
                  <span
                    className={`absolute inset-y-0 ${c < 0 ? 'rounded-l bg-danger' : 'rounded-r bg-brand'}`}
                    style={{ left: `${c < 0 ? zero - width : zero}%`, width: `${width}%` }}
                  />
                  {hasLoss && <span className="absolute -inset-y-0.5 left-1/2 w-px bg-muted" />}
                </div>
              </li>
            )
          })}
        </ul>
      </Card>
    </>
  )
}
