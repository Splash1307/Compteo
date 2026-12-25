const guesses: [RegExp, string][] = [
  [/salaire|paie|paye|prime/i, '💼'],
  [/papi|papy|mamie|mamy|cadeau|anniv|no[eë]l|ch[eè]que/i, '🎁'],
  [/spotify|deezer|music|musique/i, '🎧'],
  [/apple|icloud|google|cloud/i, '☁️'],
  [/netflix|disney|prime vid|canal|cin[eé]|stream/i, '🎬'],
  [/sport|gym|fit|muscu|basic/i, '🏋️'],
  [/loyer|maison|appart|cr[eé]dit immo/i, '🏠'],
  [/t[eé]l|mobile|forfait|free|sfr|orange|bouygues|sosh/i, '📱'],
  [/internet|box|wifi/i, '🛜'],
  [/[eé]lec|edf|engie|gaz|eau/i, '💡'],
  [/voiture|auto|essence|carburant|parking/i, '🚗'],
  [/train|sncf|navigo|bus|m[eé]tro|transport/i, '🚆'],
  [/avion|voyage|vacance|h[oô]tel/i, '✈️'],
  [/assur|mutuelle/i, '🛡️'],
  [/jeu|game|playstation|xbox|nintendo|steam/i, '🎮'],
  [/course|resto|repas/i, '🍽️'],
]
export const guessIcon = (name: string, income: boolean) => guesses.find(([r]) => r.test(name))?.[1] ?? (income ? '💰' : '🧾')

const names: Record<string, string> = {
  '🧾': 'Facture', '💰': 'Argent', '💼': 'Travail', '🎁': 'Cadeau', '🎧': 'Musique', '☁️': 'Cloud', '🎬': 'Vidéo', '🏋️': 'Sport',
  '🏠': 'Logement', '📱': 'Téléphone', '🛜': 'Internet', '💡': 'Énergie', '🚗': 'Voiture', '🚆': 'Transports', '✈️': 'Voyage',
  '🛡️': 'Assurance', '🎮': 'Jeux', '🍽️': 'Repas', '🛍️': 'Achats', '🏥': 'Santé', '🐾': 'Animaux', '📚': 'Études', '🏦': 'Banque', '❤️': 'Don',
}

export function IconPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-muted">Icône</p>
      <div role="group" aria-label="Icône" className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none]">
        {Object.entries(names).map(([e, label]) => (
          <button
            key={e}
            type="button"
            aria-label={label}
            aria-pressed={value === e}
            onClick={() => onChange(e)}
            className={`grid size-12 shrink-0 place-items-center rounded-2xl bg-soft text-xl ${value === e ? 'outline-2 outline-brand' : ''}`}
          >
            {e}
          </button>
        ))}
      </div>
    </div>
  )
}
