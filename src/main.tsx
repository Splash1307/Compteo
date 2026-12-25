import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'
import { UpdateButton } from './UpdateButton'
import { load } from './lib/db'
import { StoreProvider } from './store'

const root = createRoot(document.getElementById('root')!)
load().then(
  (initial) =>
    root.render(
      <StrictMode>
        <StoreProvider initial={initial}>
          <App />
          <UpdateButton />
        </StoreProvider>
      </StrictMode>,
    ),
  // On n'affiche surtout pas une app vide : elle pourrait écraser les données existantes.
  () =>
    root.render(
      <main className="grid min-h-dvh place-content-center gap-4 p-8 text-center">
        <h1 className="text-xl font-bold">Impossible de lire tes données</h1>
        <p className="text-muted">Rien n'a été effacé. Ferme complètement l'app puis rouvre-la. En navigation privée, le stockage peut être bloqué.</p>
        <button type="button" className="font-semibold text-brand" onClick={() => location.reload()}>Réessayer</button>
      </main>,
    ),
)
