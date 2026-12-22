import { useCallback, useEffect, useState } from 'react'
import { createSeedCards, LEGACY_V1_SEED_IDS, LEGACY_V2_SUPERSEDED_IDS } from '../data/seedCards.ts'
import {
  deleteCard,
  hasBeenSeeded,
  loadAllCards,
  markSeeded,
  mergeCards,
  replaceAllCards,
  saveCard,
} from '../lib/db.ts'
import type { MedCard, StorageEngine } from '../types/medcard.ts'

export function useMedCards() {
  const [cards, setCards] = useState<MedCard[]>([])
  const [engine, setEngine] = useState<StorageEngine>('IndexedDB')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function init() {
      try {
        const result = await loadAllCards()
        if (!active) return

        setEngine(result.engine)

        const onlyLegacySeeds =
          result.cards.length > 0 &&
          result.cards.every((c) => LEGACY_V1_SEED_IDS.has(c.id))

        if (!hasBeenSeeded()) {
          const seeds = createSeedCards()
          if (result.cards.length === 0 || onlyLegacySeeds) {
            await replaceAllCards(seeds)
            markSeeded()
            if (!active) return
            setCards(seeds.sort((a, b) => a.brandName.localeCompare(b.brandName)))
          } else {
            // Remove superseded v2 combined oral cards while keeping all custom user cards
            const cleaned = result.cards.filter((c) => !LEGACY_V2_SUPERSEDED_IDS.has(c.id))
            const byId = new Map<string, MedCard>(cleaned.map((c) => [c.id, c]))
            for (const seed of seeds) {
              byId.set(seed.id, seed)
            }
            const merged = Array.from(byId.values()).sort((a, b) =>
              a.brandName.localeCompare(b.brandName),
            )
            await replaceAllCards(merged)
            markSeeded()
            if (!active) return
            setCards(merged)
          }
        } else {
          setCards(result.cards)
        }
      } catch (err) {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Unable to load saved cards.')
      } finally {
        if (active) setLoading(false)
      }
    }

    init()
    return () => {
      active = false
    }
  }, [])

  const upsertCard = useCallback(async (card: MedCard) => {
    await saveCard(card)
    markSeeded()
    setCards((prev) => {
      const next = prev.some((c) => c.id === card.id)
        ? prev.map((c) => (c.id === card.id ? card : c))
        : [...prev, card]
      return next.sort((a, b) => a.brandName.localeCompare(b.brandName))
    })
  }, [])

  const removeCard = useCallback(async (id: string) => {
    await deleteCard(id)
    setCards((prev) => prev.filter((c) => c.id !== id))
  }, [])

  const importCards = useCallback(async (incoming: MedCard[], mode: 'merge' | 'replace') => {
    if (mode === 'replace') {
      const sorted = [...incoming].sort((a, b) => a.brandName.localeCompare(b.brandName))
      await replaceAllCards(sorted)
      markSeeded()
      setCards(sorted)
      return sorted.length
    }
    const merged = await mergeCards(incoming)
    markSeeded()
    setCards(merged)
    return merged.length
  }, [])

  const mergeSeedPack = useCallback(async () => {
    const seeds = createSeedCards()
    const merged = await mergeCards(seeds)
    markSeeded()
    setCards(merged)
    return merged.length
  }, [])

  const resetToSamples = useCallback(async () => {
    const seeds = createSeedCards().sort((a, b) => a.brandName.localeCompare(b.brandName))
    await replaceAllCards(seeds)
    markSeeded()
    setCards(seeds)
  }, [])

  const clearAll = useCallback(async () => {
    await replaceAllCards([])
    markSeeded()
    setCards([])
  }, [])

  return {
    cards,
    engine,
    loading,
    error,
    upsertCard,
    removeCard,
    importCards,
    mergeSeedPack,
    resetToSamples,
    clearAll,
  }
}
