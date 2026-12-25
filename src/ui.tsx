import { X } from 'lucide-react'
import { findBrand, isBrandId, isImage, type Brand } from './lib/icons'
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'

export const colorVar = (i: number) => `var(--c${i % 8})`

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-3xl bg-card p-5 ${className}`}>{children}</section>
}

export function Title({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <header className="flex min-h-11 items-center justify-between gap-3">
      <h1 className="text-[1.75rem] font-bold tracking-tight">{children}</h1>
      {action}
    </header>
  )
}

const kinds = {
  primary: 'bg-brand text-brand-ink',
  soft: 'bg-soft text-ink',
  danger: 'bg-soft text-danger',
}
export function Button({ kind = 'primary', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: keyof typeof kinds }) {
  return (
    <button
      type="button"
      {...p}
      className={`press flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl px-5 text-[1.0625rem] font-semibold disabled:opacity-40 ${kinds[kind]} ${className}`}
    />
  )
}

/** Demande une seconde pression avant une action irréversible. */
export function ConfirmButton({ children, confirm, onConfirm }: { children: ReactNode; confirm: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false)
  return (
    <Button kind="danger" onClick={() => (armed ? onConfirm() : setArmed(true))} onBlur={() => setArmed(false)}>
      {armed ? confirm : children}
    </Button>
  )
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    // Évite que le clavier surgisse dès l'ouverture.
    heading.current?.focus({ preventScroll: true })
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
        <header className="sticky top-0 z-10 -mx-5 flex items-center justify-between gap-3 bg-card px-5 pt-5 pb-3">
          <h2 ref={heading} id={id} tabIndex={-1} className="text-xl font-bold tracking-tight">
            {title}
          </h2>
          <button type="button" aria-label="Fermer" onClick={onClose} className="press grid size-11 shrink-0 place-items-center rounded-full bg-soft">
            <X size={20} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

export function Field({ label, hint, error, children }: { label: string; hint?: ReactNode; error?: string | false; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-muted">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="mt-1.5 block text-sm text-danger">{error}</span>
      ) : (
        hint && <span className="mt-1.5 block text-sm text-muted">{hint}</span>
      )}
    </label>
  )
}

type AmountProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  value: string
  onValue: (v: string) => void
  /** Ajoute un bouton +/− : le clavier numérique d'iOS n'a pas de signe moins. */
  allowNegative?: boolean
}
export function AmountInput({ value, onValue, allowNegative, className = '', ...p }: AmountProps) {
  const negative = value.startsWith('-')
  return (
    <span className="relative block">
      <input
        {...p}
        inputMode="decimal"
        autoComplete="off"
        value={allowNegative && negative ? value.slice(1) : value}
        onChange={(e) => onValue((allowNegative && negative ? '-' : '') + e.target.value.replace(allowNegative && negative ? '-' : '', ''))}
        onFocus={(e) => e.target.select()}
        className={`num field pr-10 text-right font-semibold ${allowNegative ? 'pl-13' : ''} ${className}`}
      />
      {/* Après le champ : un <label> parent doit viser le champ, pas ce bouton. */}
      {allowNegative && (
        <button
          type="button"
          aria-label="Solde négatif"
          aria-pressed={negative}
          onClick={(e) => {
            e.preventDefault()
            onValue(negative ? value.slice(1) : `-${value}`)
          }}
          className={`absolute inset-y-1 left-1 w-11 rounded-xl text-lg font-semibold ${negative ? 'bg-danger text-card' : 'text-muted'}`}
        >
          {negative ? '−' : '±'}
        </button>
      )}
      <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-muted">€</span>
    </span>
  )
}

export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-2xl bg-soft p-1">
      {options.map(([v, text]) => (
        <button
          key={v}
          type="button"
          aria-pressed={v === value}
          onClick={() => onChange(v)}
          className={`min-h-11 flex-1 rounded-xl px-1 text-[clamp(0.8125rem,3.8vw,0.9375rem)] font-medium transition-colors ${v === value ? 'bg-card text-ink shadow-sm' : 'text-muted'}`}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

export function BrandLogo({ brand }: { brand: Brand }) {
  return (
    // Le liseré garde visibles les logos noirs en sombre et blancs en clair.
    <span className="grid size-full place-items-center rounded-2xl inset-ring inset-ring-[rgb(128_140_134/0.35)]" style={{ background: brand.bg }}>
      <svg viewBox="0 0 24 24" className="size-[54%]" fill={brand.fg} aria-hidden>
        <path d={brand.path} />
      </svg>
    </span>
  )
}

export const ImageLogo = ({ src }: { src: string }) => (
  <span className="relative block size-full overflow-hidden rounded-2xl">
    <img src={src} alt="" className="size-full object-cover" />
    <span className="absolute inset-0 rounded-2xl inset-ring inset-ring-[rgb(128_140_134/0.35)]" />
  </span>
)

export function Icon({ children }: { children: string }) {
  const brand = findBrand(children)
  return (
    <span aria-hidden className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-2xl bg-soft text-xl">
      {brand ? <BrandLogo brand={brand} /> : isImage(children) ? <ImageLogo src={children} /> : isBrandId(children) ? '🧾' : children}
    </span>
  )
}

/** Ligne de liste : icône, libellé et détail à gauche, montant à droite. */
export function Row({ icon, title, detail, value, sub, onClick, label }: { icon: ReactNode; title: string; detail?: ReactNode; value: ReactNode; sub?: ReactNode; onClick?: () => void; label?: string }) {
  const body = (
    <>
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{title}</span>
        {detail && <span className="block text-sm text-muted">{detail}</span>}
      </span>
      <span className="shrink-0 text-right">
        <span className="num block font-semibold">{value}</span>
        {sub && <span className="num block text-sm text-muted">{sub}</span>}
      </span>
    </>
  )
  const cls = 'flex min-h-15 w-full items-center gap-3 py-2 text-left'
  return <li>{onClick ? <button type="button" aria-label={label} onClick={onClick} className={`press ${cls}`}>{body}</button> : <div className={cls}>{body}</div>}</li>
}

export function Progress({ value, max }: { value: number; max: number }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100))
  return (
    <span className="mt-1.5 mb-1 block h-2 overflow-hidden rounded-full bg-soft" role="img" aria-label={`${Math.floor(pct)} % de l'objectif`}>
      <span className="block h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
    </span>
  )
}

export function Empty({ emoji, title, children, action }: { emoji: string; title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <Card className="py-8 text-center">
      <p aria-hidden className="text-4xl">{emoji}</p>
      <h2 className="mt-3 text-lg font-semibold">{title}</h2>
      <p className="mx-auto mt-1 mb-5 max-w-xs text-muted">{children}</p>
      {action}
    </Card>
  )
}

export const amountClass = (n: number) => (n > 0 ? 'text-in' : '')
