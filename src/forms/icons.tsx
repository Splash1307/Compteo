import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { brands } from '../lib/icons'
import { BrandLogo } from '../ui'

const names: Record<string, string> = {
  '🧾': 'Facture', '💰': 'Argent', '💼': 'Travail', '🎁': 'Cadeau', '🎧': 'Musique', '☁️': 'Cloud', '🎬': 'Vidéo', '🏋️': 'Sport',
  '🏠': 'Logement', '📱': 'Téléphone', '🛜': 'Internet', '💡': 'Énergie', '🚗': 'Voiture', '🚆': 'Transports', '✈️': 'Voyage',
  '🛡️': 'Assurance', '🎮': 'Jeux', '🍽️': 'Repas', '🛍️': 'Achats', '🏥': 'Santé', '🐾': 'Animaux', '📚': 'Études', '🏦': 'Banque', '❤️': 'Don',
}

const emojis = Object.entries(names).map(([id, label]) => ({ id, label, view: id as ReactNode }))
const logos = [...brands]
  .sort((a, b) => a.label.localeCompare(b.label))
  .map((b) => ({ id: b.id, label: b.label, view: <BrandLogo brand={b} /> }))

function Strip({ title, items, value, onChange }: { title: string; items: { id: string; label: string; view: ReactNode }[]; value: string; onChange: (v: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  // Garde visible l'icône choisie, par exemple quand elle est devinée d'après le nom.
  useLayoutEffect(() => {
    const el = box.current!
    const on = el.querySelector<HTMLElement>('[aria-pressed=true]')
    if (!on) return
    const a = el.getBoundingClientRect()
    const b = on.getBoundingClientRect()
    if (b.left < a.left || b.right > a.right) el.scrollLeft += b.left - a.left - (a.width - b.width) / 2
  }, [value])
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-muted">{title}</p>
      <div ref={box} role="group" aria-label={title} className="-mx-5 flex gap-2.5 overflow-x-auto px-5 py-1 [scrollbar-width:none]">
        {items.map((i) => (
          <button
            key={i.id}
            type="button"
            aria-label={i.label}
            aria-pressed={value === i.id}
            onClick={() => onChange(i.id)}
            className={`grid size-12 shrink-0 place-items-center overflow-hidden rounded-2xl bg-soft text-xl ${value === i.id ? 'outline-3 outline-brand' : ''}`}
          >
            {i.view}
          </button>
        ))}
      </div>
    </div>
  )
}

export function IconPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <>
      <Strip title="Icône" items={emojis} value={value} onChange={onChange} />
      <Strip title="Ou un logo" items={logos} value={value} onChange={onChange} />
    </>
  )
}
