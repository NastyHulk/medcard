import type { MedCard, StorageEngine } from '../types/medcard.ts'

const DB_NAME = 'medcard-db'
const DB_VERSION = 1
const STORE_NAME = 'cards'
const LS_CARDS_KEY = 'medcard_cards_v1'
const LS_SEEDED_KEY = 'medcard_seeded_v5'

let cachedEngine: StorageEngine | null = null
let dbPromise: Promise<IDBDatabase | null> | null = null

function openIndexedDB(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    cachedEngine = 'localStorage'
    return Promise.resolve(null)
  }

  if (dbPromise) return dbPromise

  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION)

      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' })
        }
      }

      request.onsuccess = () => {
        cachedEngine = 'IndexedDB'
        resolve(request.result)
      }

      request.onerror = () => {
        cachedEngine = 'localStorage'
        resolve(null)
      }

      request.onblocked = () => {
        cachedEngine = 'localStorage'
        resolve(null)
      }
    } catch {
      cachedEngine = 'localStorage'
      resolve(null)
    }
  })

  return dbPromise
}

function readLocalStorageCards(): MedCard[] {
  try {
    const raw = localStorage.getItem(LS_CARDS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeLocalStorageCards(cards: MedCard[]): void {
  try {
    localStorage.setItem(LS_CARDS_KEY, JSON.stringify(cards))
  } catch {
    // Storage quota or private mode failure
  }
}

export function hasBeenSeeded(): boolean {
  try {
    return localStorage.getItem(LS_SEEDED_KEY) === '1'
  } catch {
    return false
  }
}

export function markSeeded(): void {
  try {
    localStorage.setItem(LS_SEEDED_KEY, '1')
  } catch {
    // ignore
  }
}

function sortCards(cards: MedCard[]): MedCard[] {
  return [...cards].sort((a, b) => a.brandName.localeCompare(b.brandName))
}

export async function loadAllCards(): Promise<{ cards: MedCard[]; engine: StorageEngine }> {
  const db = await openIndexedDB()
  if (!db) {
    return { cards: sortCards(readLocalStorageCards()), engine: 'localStorage' }
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const store = tx.objectStore(STORE_NAME)
      const req = store.getAll()

      req.onsuccess = () => {
        const result = Array.isArray(req.result) ? (req.result as MedCard[]) : []
        resolve({ cards: sortCards(result), engine: 'IndexedDB' })
      }
      req.onerror = () => {
        cachedEngine = 'localStorage'
        resolve({ cards: sortCards(readLocalStorageCards()), engine: 'localStorage' })
      }
    } catch {
      cachedEngine = 'localStorage'
      resolve({ cards: sortCards(readLocalStorageCards()), engine: 'localStorage' })
    }
  })
}

export async function saveCard(card: MedCard): Promise<void> {
  const db = await openIndexedDB()
  if (!db) {
    const existing = readLocalStorageCards()
    const idx = existing.findIndex((c) => c.id === card.id)
    if (idx >= 0) existing[idx] = card
    else existing.push(card)
    writeLocalStorageCards(existing)
    return
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).put(card)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save card'))
  })
}

export async function deleteCard(id: string): Promise<void> {
  const db = await openIndexedDB()
  if (!db) {
    const existing = readLocalStorageCards().filter((c) => c.id !== id)
    writeLocalStorageCards(existing)
    return
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete card'))
  })
}

export async function replaceAllCards(cards: MedCard[]): Promise<void> {
  const db = await openIndexedDB()
  if (!db) {
    writeLocalStorageCards(cards)
    return
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    store.clear()
    for (const card of cards) {
      store.put(card)
    }
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Failed to replace cards'))
  })
}

export async function mergeCards(incoming: MedCard[]): Promise<MedCard[]> {
  const { cards: current } = await loadAllCards()
  const byId = new Map<string, MedCard>(current.map((c) => [c.id, c]))
  for (const card of incoming) {
    byId.set(card.id, card)
  }
  const merged = sortCards(Array.from(byId.values()))
  await replaceAllCards(merged)
  return merged
}

export function getStorageEngine(): StorageEngine {
  return cachedEngine ?? (typeof indexedDB !== 'undefined' ? 'IndexedDB' : 'localStorage')
}
