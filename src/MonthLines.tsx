import type { monthlyBudget } from './lib/budget'
import { eurosRound, signed } from './lib/money'
import { amountClass } from './ui'

/** Tout ce qui entre et sort dans le mois, avant l'épargne. Les lignes vides sont masquées. */
export function MonthLines({ b }: { b: ReturnType<typeof monthlyBudget> }) {
  const lines: [string, number, boolean?][] = [
    ['Rentrées', b.income, true],
    ['Rentrées occasionnelles', b.occasionalIn],
    ['Rentrées ponctuelles', b.oneOffIn],
    ['Dépenses fixes', -b.fixed, true],
    ['Dépenses occasionnelles', -b.occasionalOut],
    ['Grosses dépenses', -b.oneOffOut],
  ]
  return lines
    .filter(([, value, always]) => always || value !== 0)
    .map(([label, value]) => (
      <div key={label} className="flex justify-between gap-3">
        <dt>{label}</dt>
        <dd className={`num shrink-0 font-semibold ${amountClass(value)}`}>{signed(value, eurosRound)}</dd>
      </div>
    ))
}
