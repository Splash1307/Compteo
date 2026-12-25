import { RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

/** Bouton affiché en bas dès qu'une nouvelle version est prête. */
export function UpdateButton() {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>()
  const [busy, setBusy] = useState(false)
  const {
    needRefresh: [ready],
    updateServiceWorker,
  } = useRegisterSW({ onRegisteredSW: (_url, r) => setRegistration(r) })

  // iOS garde l'app en mémoire : on cherche une mise à jour à chaque retour, et toutes les heures.
  useEffect(() => {
    if (!registration) return
    const check = () => {
      if (document.visibilityState === 'visible') registration.update().catch(() => { /* hors ligne */ })
    }
    document.addEventListener('visibilitychange', check)
    const timer = setInterval(check, 3_600_000)
    return () => {
      document.removeEventListener('visibilitychange', check)
      clearInterval(timer)
    }
  }, [registration])

  if (!ready) return null
  return (
    <div role="status" className="screen fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] z-30 mx-auto max-w-md">
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          setBusy(true)
          void updateServiceWorker(true)
        }}
        className="press flex min-h-14 w-full items-center gap-3 rounded-2xl bg-lime px-5 text-left font-semibold text-forest shadow-lg"
      >
        <span className="flex-1">{busy ? 'Mise à jour…' : 'Nouvelle version disponible'}</span>
        {!busy && <span className="flex items-center gap-2"><RefreshCw size={18} aria-hidden /> Mettre à jour</span>}
      </button>
    </div>
  )
}
