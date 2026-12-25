import { emptyState, parseBackup, type State } from './budget'

const STORE = 'kv'
const KEY = 'state'

let opening: Promise<IDBDatabase> | undefined
const open = () =>
  (opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('compteo', 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => {
      // iOS peut fermer la base en arrière-plan : on la rouvrira au prochain accès.
      req.result.onclose = () => (opening = undefined)
      resolve(req.result)
    }
    req.onerror = () => {
      opening = undefined
      reject(req.error)
    }
  }))

export async function load(): Promise<State> {
  const db = await open()
  const raw = await new Promise<unknown>((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).get(KEY)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return raw === undefined ? emptyState : parseBackup(raw)
}

export async function save(state: State): Promise<void> {
  const write = async () => {
    const db = await open()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).put(state, KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
  }
  try {
    await write()
  } catch {
    opening = undefined
    await write()
  }
}
