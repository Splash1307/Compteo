import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { State } from './lib/budget'
import { today, type Day } from './lib/dates'
import { save } from './lib/db'

type Store = { state: State; today: Day; update: (fn: (s: State) => State) => void }
const Ctx = createContext<Store | null>(null)

export function StoreProvider({ initial, children }: { initial: State; children: ReactNode }) {
  const [state, setState] = useState(initial)
  const [day, setDay] = useState(today)
  const [failed, setFailed] = useState(false)
  const saved = useRef(initial)
  const queue = useRef(Promise.resolve())

  useEffect(() => {
    if (saved.current === state) return
    saved.current = state
    // Écritures en file : la dernière version gagne toujours.
    queue.current = queue.current.then(() => save(state)).then(
      () => setFailed(false),
      () => setFailed(true),
    )
    void navigator.storage?.persist?.().catch(() => {})
  }, [state])

  // L'app reste souvent ouverte en arrière-plan : on recale la date au retour.
  useEffect(() => {
    const refresh = () => setDay(today())
    document.addEventListener('visibilitychange', refresh)
    const timer = setInterval(refresh, 60_000)
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      clearInterval(timer)
    }
  }, [])

  useEffect(() => {
    const dark = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const t = state.theme === 'auto' ? (dark.matches ? 'dark' : 'light') : state.theme
      document.documentElement.dataset.theme = t
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'dark' ? '#0a110e' : '#f1f4f2')
    }
    apply()
    try {
      localStorage.setItem('compteo-theme', state.theme)
    } catch { /* simple confort au démarrage */ }
    dark.addEventListener('change', apply)
    return () => dark.removeEventListener('change', apply)
  }, [state.theme])

  return (
    <Ctx.Provider value={{ state, today: day, update: setState }}>
      {failed && (
        <p role="alert" className="fixed inset-x-4 top-[calc(env(safe-area-inset-top)+0.5rem)] z-50 rounded-2xl bg-danger p-4 text-sm font-medium text-bg">
          Tes dernières modifications n'ont pas pu être enregistrées. Exporte une sauvegarde depuis les réglages.
        </p>
      )}
      {children}
    </Ctx.Provider>
  )
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider manquant')
  return s
}
