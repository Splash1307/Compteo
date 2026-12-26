import { ImagePlus } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { brands, isBrandId, isImage, lastEmoji } from '../lib/icons'
import { useStore } from '../store'
import { BrandLogo, Button, ImageLogo } from '../ui'

const names: Record<string, string> = {
  '🧾': 'Facture', '💰': 'Argent', '💼': 'Travail', '🎁': 'Cadeau', '🎧': 'Musique', '☁️': 'Cloud', '🎬': 'Vidéo', '🏋️': 'Sport',
  '🏠': 'Logement', '📱': 'Téléphone', '🛜': 'Internet', '💡': 'Énergie', '🚗': 'Voiture', '🚆': 'Transports', '✈️': 'Voyage', '🏨': 'Hôtel', '🏖️': 'Vacances', '⛷️': 'Ski', '🐷': 'Épargne',
  '🛡️': 'Assurance', '🎮': 'Jeux', '🍽️': 'Repas', '🛍️': 'Achats', '🏥': 'Santé', '🐾': 'Animaux', '📚': 'Études', '🏦': 'Banque', '❤️': 'Don',
  '🎿': 'Skis', '🏂': 'Snowboard', '🏔️': 'Montagne', '❄️': 'Neige', '🏕️': 'Camping', '🗺️': 'Road trip', '🎡': "Parc d'attractions",
  '🎉': 'Fête', '🎤': 'Concert', '⚽': 'Foot', '💻': 'Ordinateur', '🏍️': 'Moto', '🚲': 'Vélo', '👟': 'Baskets', '⌚': 'Montre', '🛋️': 'Meubles',
  '💍': 'Mariage', '👶': 'Bébé', '🎓': 'Permis ou diplôme', '🔧': 'Travaux', '🆘': 'Imprévus',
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

const SIZE = 132
const WORK = 600

/** Zone utile de l'image, une fois retirées les marges unies ; null si le fond n'est pas uni. */
function trim(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const { data } = ctx.getImageData(0, 0, w, h)
  const at = (x: number, y: number) => (y * w + x) * 4
  const same = (i: number, j: number) => [0, 1, 2].every((k) => Math.abs(data[i + k]! - data[j + k]!) <= 24)
  if (![at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)].every((c) => same(0, c))) return null
  let [x0, y0, x1, y1] = [w, h, -1, -1]
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (!same(0, at(x, y))) {
        x0 = Math.min(x0, x)
        x1 = Math.max(x1, x)
        y0 = Math.min(y0, y)
        y1 = y
      }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, color: `rgb(${data[0]} ${data[1]} ${data[2]})` }
}

function canvasOf(w: number, h: number, color: string) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = color
  ctx.fillRect(0, 0, w, h)
  ctx.imageSmoothingQuality = 'high'
  return { canvas, ctx }
}

/** Réduit l'image à un petit carré, centré et sans rien couper du logo. */
async function toIcon(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const scale = Math.min(1, WORK / Math.max(img.naturalWidth, img.naturalHeight))
    const w = Math.round(img.naturalWidth * scale)
    const h = Math.round(img.naturalHeight * scale)
    if (!w || !h) throw new Error('image vide')
    const work = canvasOf(w, h, '#ffffff')
    work.ctx.drawImage(img, 0, 0, w, h)
    const box = trim(work.ctx, w, h) ?? { x: 0, y: 0, w, h, color: '#ffffff' }
    // Une image carrée sans marge est déjà une icône : elle remplit la case.
    const fills = box.w === w && box.h === h && w / h > 0.9 && w / h < 1.1
    const k = (fills ? SIZE : SIZE * 0.8) / Math.max(box.w, box.h)
    const out = canvasOf(SIZE, SIZE, box.color)
    out.ctx.drawImage(work.canvas, box.x, box.y, box.w, box.h, (SIZE - box.w * k) / 2, (SIZE - box.h * k) / 2, box.w * k, box.h * k)
    return out.canvas.toDataURL('image/jpeg', 0.9)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function IconPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { state } = useStore()
  const input = useRef<HTMLInputElement>(null)
  const [failed, setFailed] = useState(false)
  const [notEmoji, setNotEmoji] = useState(false)
  const used = [...new Set([value, ...state.recurring.map((r) => r.icon), ...state.oneOffs.map((o) => o.icon), ...state.pots.map((p) => p.icon)])]
  // Les images déjà importées restent proposées pour les autres opérations.
  const mine = used
    .filter(isImage)
    .sort()
    .map((id, i) => ({ id, label: `Mon image ${i + 1}`, view: <ImageLogo src={id} /> }))

  const others = used
    .filter((i) => !isImage(i) && !isBrandId(i) && !(i in names))
    .sort()
    .map((id) => ({ id, label: `Emoji ${id}`, view: id as ReactNode }))

  return (
    <>
      <Strip title="Icône" items={[...others, ...emojis]} value={value} onChange={onChange} />
      <div>
        <label className="flex items-center justify-between gap-3">
          <span>
            <span className="block font-medium">Autre emoji</span>
            <span className="block text-sm text-muted">Choisis-le avec le clavier emoji.</span>
          </span>
          <input
            className="field w-20 shrink-0 text-center text-xl"
            value=""
            placeholder="🙂"
            autoComplete="off"
            onChange={(e) => {
              const emoji = lastEmoji(e.target.value)
              setNotEmoji(!emoji)
              if (emoji) {
                onChange(emoji)
                e.target.blur()
              }
            }}
          />
        </label>
        {notEmoji && <p role="alert" className="mt-1.5 text-sm text-danger">Ce n'est pas un emoji. Appuie sur la touche 🌐 ou 😀 de ton clavier.</p>}
      </div>
      <Strip title="Ou un logo" items={[...mine, ...logos]} value={value} onChange={onChange} />
      <div>
        <Button kind="soft" onClick={() => input.current?.click()}>
          <ImagePlus size={20} aria-hidden /> Importer un logo
        </Button>
        <p className="mt-1.5 text-sm text-muted">Une image de tes photos ou de tes fichiers. Elle reste sur ton téléphone.</p>
        {failed && <p role="alert" className="mt-1.5 text-sm text-danger">Cette image ne peut pas être lue. Essaie une capture d'écran du logo.</p>}
        <input
          ref={input}
          type="file"
          accept="image/*"
          hidden
          aria-label="Image du logo"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            toIcon(file).then(
              (icon) => {
                setFailed(false)
                onChange(icon)
              },
              () => setFailed(true),
            )
          }}
        />
      </div>
    </>
  )
}
