import { Plus, Share, SquarePlus, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { OpenSheet } from '../App'
import { parseAmount } from '../lib/money'
import { useStore } from '../store'
import { AmountInput, Button, Card, colorVar } from '../ui'

const isStandalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
const isIPhone = () => /iPhone|iPad|iPod/.test(navigator.userAgent)

type Draft = { id: string; name: string; balance: string }
const blank = (name = ''): Draft => ({ id: crypto.randomUUID(), name, balance: '' })

export function Onboarding({ open }: { open: OpenSheet }) {
  const { today, update } = useStore()
  const [install, setInstall] = useState(() => isIPhone() && !isStandalone())
  const [rows, setRows] = useState(() => [blank('Compte courant'), blank('Livret A')])
  const [tried, setTried] = useState(false)
  const set = (id: string, p: Partial<Draft>) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)))
  const ok = rows.every((r) => r.name.trim() && parseAmount(r.balance) !== null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (!ok) return
    update((s) => ({
      ...s,
      accounts: rows.map((r, i) => ({ id: r.id, name: r.name.trim(), color: i % 8 })),
      checkIns: [{ date: today, balances: Object.fromEntries(rows.map((r) => [r.id, parseAmount(r.balance)!])) }],
    }))
    window.scrollTo(0, 0)
  }

  return (
    <main className="screen mx-auto max-w-lg space-y-6 px-4 pt-[calc(env(safe-area-inset-top)+2.5rem)] pb-[calc(env(safe-area-inset-bottom)+2rem)]">
      <header className="px-1">
        <img src="./icon.svg" alt="" className="size-16 rounded-[1.1rem]" />
        <h1 className="mt-5 text-3xl font-bold tracking-tight">{install ? "Installe d'abord l'app" : 'Où est ton argent ?'}</h1>
        <p className="mt-2 text-[1.0625rem] text-muted">
          {install
            ? "Les données saisies ici, dans le navigateur, ne suivraient pas dans l'app de l'écran d'accueil."
            : "Note tes comptes et ce qu'il y a dessus aujourd'hui. Ensuite, une mise à jour par mois suffit."}
        </p>
      </header>

      {install ? (
        <>
          <Card>
            <ol className="space-y-5">
              <li className="flex items-center gap-4"><Share className="shrink-0 text-brand" aria-hidden /> <span>Dans Safari, appuie sur <strong>Partager</strong> (parfois rangé derrière le bouton « ··· »).</span></li>
              <li className="flex items-center gap-4"><SquarePlus className="shrink-0 text-brand" aria-hidden /> <span>Choisis <strong>Sur l'écran d'accueil</strong>, puis <strong>Ajouter</strong>.</span></li>
              <li className="flex items-center gap-4"><img src="./icon.svg" alt="" className="size-6 shrink-0 rounded-md" /> <span>Ouvre <strong>Compteo</strong> depuis ton écran d'accueil.</span></li>
            </ol>
          </Card>
          <Button kind="soft" onClick={() => setInstall(false)}>Continuer dans le navigateur</Button>
        </>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          {rows.map((r, i) => {
            const badName = tried && !r.name.trim()
            const badAmount = tried && parseAmount(r.balance) === null
            return (
              <Card key={r.id} className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="size-3 shrink-0 rounded-full" style={{ background: colorVar(i) }} />
                  <input className="field" aria-label={`Nom du compte ${i + 1}`} placeholder="Nom du compte" maxLength={40} value={r.name} onChange={(e) => set(r.id, { name: e.target.value })} />
                  {rows.length > 1 && (
                    <button type="button" aria-label={`Retirer ${r.name || 'ce compte'}`} onClick={() => setRows((x) => x.filter((y) => y.id !== r.id))} className="grid size-11 shrink-0 place-items-center rounded-full text-muted">
                      <X size={20} />
                    </button>
                  )}
                </div>
                <AmountInput allowNegative aria-label={`Solde de ${r.name || 'ce compte'}`} placeholder="Solde" value={r.balance} onValue={(balance) => set(r.id, { balance })} />
                {(badName || badAmount) && <p role="alert" className="text-sm text-danger">{badName ? 'Donne un nom à ce compte.' : 'Entre un solde, même 0.'}</p>}
              </Card>
            )
          })}
          <Button kind="soft" onClick={() => setRows((r) => [...r, blank()])}><Plus size={20} aria-hidden /> Ajouter un compte</Button>
          <Button type="submit">C'est parti</Button>
          <button type="button" onClick={() => open({ kind: 'settings' })} className="min-h-11 w-full font-medium text-brand">J'ai déjà une sauvegarde</button>
        </form>
      )}
    </main>
  )
}
