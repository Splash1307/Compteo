import { useLayoutEffect, useRef, useState } from 'react'
import { total, type CheckIn } from './lib/budget'
import { diffDays, longDay, shortDay } from './lib/dates'
import { euros, eurosRound } from './lib/money'

/** Graduations rondes (1, 2, 2,5 ou 5 × 10ⁿ) couvrant les valeurs. */
function ticks(lo: number, hi: number): number[] {
  const span = Math.max(hi - lo, Math.abs(hi) * 0.1, 10_000)
  const raw = span / 3
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((x) => x >= raw)!
  const out: number[] = []
  for (let v = Math.floor(lo / step) * step; ; v += step) {
    out.push(v)
    if (v >= hi) return out.length > 1 ? out : [...out, v + step]
  }
}

const H = 190
const TOP = 14
const BOTTOM = 26

export function BalanceChart({ checkIns }: { checkIns: CheckIn[] }) {
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(0)
  const [active, setActive] = useState<number | null>(null)
  useLayoutEffect(() => {
    const el = box.current!
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    setW(el.clientWidth)
    return () => ro.disconnect()
  }, [])

  const values = checkIns.map(total)
  const t = ticks(Math.min(...values), Math.max(...values))
  const lo = t[0]!
  const hi = t.at(-1)!
  const left = Math.max(...t.map((v) => eurosRound(v).length)) * 6.6 + 10
  const right = w - 8
  const first = checkIns[0]!.date
  const span = Math.max(1, diffDays(first, checkIns.at(-1)!.date))
  const x = (i: number) => left + 6 + (diffDays(first, checkIns[i]!.date) / span) * (right - left - 6)
  const y = (v: number) => H - BOTTOM - ((v - lo) / (hi - lo)) * (H - BOTTOM - TOP)
  const line = values.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join('')
  const lastI = values.length - 1
  const shown = Math.min(active ?? lastI, lastI)

  const pick = (clientX: number) => {
    const px = clientX - box.current!.getBoundingClientRect().left
    let best = 0
    for (let i = 1; i <= lastI; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i
    setActive(best)
  }

  return (
    <div>
      <p aria-live="polite" className="mb-2 flex items-baseline gap-2">
        <span className="num font-semibold">{euros(values[shown]!)}</span>
        <span className="text-sm text-muted">{longDay(checkIns[shown]!.date)}</span>
      </p>
      <div
        ref={box}
        role="group"
        tabIndex={0}
        aria-label="Courbe du total. Utilise les flèches pour lire chaque point."
        className="touch-pan-y rounded-xl select-none"
        style={{ height: H }}
        onPointerDown={(e) => pick(e.clientX)}
        onPointerMove={(e) => pick(e.clientX)}
        onPointerLeave={() => setActive(null)}
        onPointerCancel={() => setActive(null)}
        onBlur={() => setActive(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setActive(Math.max(0, shown - 1))
          else if (e.key === 'ArrowRight') setActive(Math.min(lastI, shown + 1))
          else return
          e.preventDefault()
        }}
      >
        {w > 0 && (
          <svg width={w} height={H} aria-hidden className="num block">
            {t.map((v) => (
              <g key={v}>
                <line x1={left} x2={w} y1={y(v)} y2={y(v)} stroke="var(--line)" />
                <text x={left - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="var(--muted)">{eurosRound(v)}</text>
              </g>
            ))}
            <path d={`${line}L${x(lastI)},${H - BOTTOM}L${x(0)},${H - BOTTOM}Z`} fill="var(--brand)" opacity="0.1" />
            {active !== null && <line x1={x(shown)} x2={x(shown)} y1={TOP} y2={H - BOTTOM} stroke="var(--muted)" />}
            <path d={line} fill="none" stroke="var(--brand)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            <circle cx={x(shown)} cy={y(values[shown]!)} r="5" fill="var(--brand)" stroke="var(--card)" strokeWidth="2" />
            <text x={x(0)} y={H - 6} fontSize="12" fill="var(--muted)">{shortDay(first)}</text>
            <text x={w} y={H - 6} textAnchor="end" fontSize="12" fill="var(--muted)">{shortDay(checkIns[lastI]!.date)}</text>
          </svg>
        )}
      </div>
    </div>
  )
}
