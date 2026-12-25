import type { State } from './lib/budget'
import { useStore } from './store'

async function send(state: State, today: string) {
  const file = new File([JSON.stringify(state, null, 2)], `compteo-${today}.json`, { type: 'application/json' })
  // Dans une app de l'écran d'accueil, la feuille de partage iOS est la voie fiable vers « Fichiers ».
  if (navigator.maxTouchPoints > 0 && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] })
    return
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** Exporte les données et retient la date, sauf si la personne annule. */
export function useExport() {
  const { state, today, update } = useStore()
  return async (): Promise<'done' | 'cancelled' | 'failed'> => {
    try {
      await send({ ...state, lastExport: today }, today)
      update((s) => ({ ...s, lastExport: today }))
      return 'done'
    } catch (e) {
      return e instanceof DOMException && e.name === 'AbortError' ? 'cancelled' : 'failed'
    }
  }
}
