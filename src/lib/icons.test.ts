import { expect, it } from 'vitest'
import { emptyState, parseBackup } from './budget'
import { brands, guessIcon, lastEmoji } from './icons'

it('reconnaît les marques sans se tromper', () => {
  const cases: [string, string][] = [
    ['Spotify', 'brand:spotify'], ['abonnement spotify famille', 'brand:spotify'], ['Apple Music', 'brand:applemusic'], ['Apple', 'brand:apple'],
    ['iCloud+', 'brand:icloud'], ['Google One', 'brand:google'], ['YouTube Premium', 'brand:youtube'], ['PS Plus', 'brand:playstation'],
    ['Uber Eats', 'brand:ubereats'], ['Forfait Orange', 'brand:orange'], ['Claude Pro', 'brand:claude'],
    ['Cadeau Claude', '🎁'], ['Salle de sport', '🏋️'], ['Basic-Fit', '🏋️'], ['Disney+', '🎬'], ['Pineapple', '☁️'], ['Vacances au ski', '⛷️'], ['Snowboard', '⛷️'], ['Whisky', '🧾'], ['Vacances', '✈️'], ['Hôtel', '🏨'], ["L'Orange Bleue", '🏋️'], ['hotel formation', '🏨'], ['Forfait tel', '📱'], ['Truc', '🧾'],
  ]
  expect(cases.map(([n]) => [n, guessIcon(n, false)])).toEqual(cases)
  expect(new Set(brands.map((b) => b.id)).size).toBe(brands.length)
})

it('extrait un emoji saisi au clavier', () => {
  expect(['⛷️', 'a🏂', '👨‍👩‍👧', '🇫🇷', '🎿🏂', '👍🏽', 'abc', '12', ''].map(lastEmoji)).toEqual(['⛷️', '🏂', '👨‍👩‍👧', '🇫🇷', '🏂', '👍🏽', null, null, null])
})

it('met à jour une seule fois les emojis automatiques, pas ceux choisis à la main', () => {
  const one = (name: string, icon: string) => ({ id: name + icon, name, icon, amount: -100, date: '2026-01-01' })
  const oneOffs = [one('Spotify', '🎧'), one('Spotify', '❤️'), one('Loyer', '🏠')]
  const { logos: _, ...old } = { ...emptyState, oneOffs }
  expect(parseBackup(old).oneOffs.map((o) => o.icon)).toEqual(['brand:spotify', '❤️', '🏠'])
  expect(parseBackup({ ...old, logos: true }).oneOffs.map((o) => o.icon)).toEqual(['🎧', '❤️', '🏠'])
})
