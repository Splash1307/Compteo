import type { OpenSheet, SheetState } from '../App'
import { Icon, Sheet } from '../ui'

const items: { icon: string; title: string; detail: string; to: SheetState }[] = [
  { icon: '🎁', title: "Rentrée d'argent", detail: 'Un chèque, un cadeau, une vente', to: { kind: 'oneOff', income: true } },
  { icon: '🛍️', title: 'Grosse dépense', detail: 'Un achat ponctuel à noter', to: { kind: 'oneOff', income: false } },
  { icon: '🔁', title: 'Récurrent', detail: 'Abonnement, loyer, salaire', to: { kind: 'recurring' } },
  { icon: '🐷', title: 'Épargner', detail: 'Le montant à mettre de côté chaque mois', to: { kind: 'budget' } },
  { icon: '🏖️', title: 'Cagnotte', detail: 'Vacances, voiture, cadeaux…', to: { kind: 'potForm' } },
  { icon: '🏦', title: 'Compte ou livret', detail: 'Ajouté à ton portefeuille', to: { kind: 'account' } },
]

export function AddMenu({ open, onClose }: { open: OpenSheet; onClose: () => void }) {
  return (
    <Sheet title="Ajouter" onClose={onClose}>
      <ul className="divide-y divide-line">
        {items.map((i) => (
          <li key={i.title}>
            <button type="button" onClick={() => open(i.to)} className="press flex min-h-17 w-full items-center gap-3 text-left">
              <Icon>{i.icon}</Icon>
              <span>
                <span className="block font-semibold">{i.title}</span>
                <span className="block text-sm text-muted">{i.detail}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}
