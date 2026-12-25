import { Download, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { emptyState, parseBackup, type State } from '../lib/budget'
import { useStore } from '../store'
import { Button, ConfirmButton, Segmented, Sheet } from '../ui'

async function exportBackup(state: State, today: string) {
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

export function Settings({ onClose }: { onClose: () => void }) {
  const { state, today, update } = useStore()
  const input = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState<State | null>(null)
  const hasData = state.accounts.length > 0

  const read = async (file?: File) => {
    if (!file) return
    setMessage('')
    try {
      const next = parseBackup(JSON.parse(await file.text()))
      if (next.accounts.length === 0) throw new Error('vide')
      if (hasData) setPending(next)
      else {
        update(() => next)
        onClose()
      }
    } catch {
      setPending(null)
      setMessage("Ce fichier n'est pas une sauvegarde Compteo utilisable. Rien n'a changé.")
    }
  }

  return (
    <Sheet title="Réglages" onClose={onClose}>
      <div className="space-y-6">
        <section>
          <h3 className="mb-2 font-semibold">Apparence</h3>
          <Segmented label="Apparence" value={state.theme} options={[['auto', 'Auto'], ['light', 'Clair'], ['dark', 'Sombre']]} onChange={(theme) => update((s) => ({ ...s, theme }))} />
        </section>
        <section className="space-y-3">
          <h3 className="font-semibold">Sauvegarde</h3>
          <p className="text-muted">Tes données sont uniquement sur cet appareil. Exporte-les de temps en temps, par exemple dans Fichiers ou iCloud Drive.</p>
          {hasData && (
            <Button
              kind="soft"
              onClick={() =>
                exportBackup(state, today).catch((e: unknown) => {
                  if (!(e instanceof DOMException && e.name === 'AbortError')) setMessage("L'export n'a pas marché. Réessaie.")
                })
              }
            >
              <Download size={20} aria-hidden /> Exporter
            </Button>
          )}
          <Button kind="soft" onClick={() => input.current?.click()}>
            <Upload size={20} aria-hidden /> Importer
          </Button>
          <input
            ref={input}
            type="file"
            accept=".json,application/json"
            hidden
            aria-label="Fichier de sauvegarde"
            onChange={(e) => {
              void read(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          {message && <p role="alert" className="text-danger">{message}</p>}
          {pending && (
            <div role="alert" className="space-y-3 rounded-2xl bg-soft p-4">
              <p>Remplacer tes données actuelles par cette sauvegarde ? Elle contient {pending.accounts.length} compte{pending.accounts.length > 1 && 's'} et {pending.checkIns.length} point{pending.checkIns.length > 1 && 's'}.</p>
              <Button
                onClick={() => {
                  update(() => pending)
                  onClose()
                }}
              >
                Remplacer mes données
              </Button>
              <Button kind="soft" className="bg-transparent" onClick={() => setPending(null)}>Annuler</Button>
            </div>
          )}
        </section>
        {hasData && (
          <ConfirmButton
            confirm="Tout effacer définitivement ?"
            onConfirm={() => {
              update((s) => ({ ...emptyState, theme: s.theme }))
              onClose()
            }}
          >
            Effacer toutes mes données
          </ConfirmButton>
        )}
      </div>
    </Sheet>
  )
}
