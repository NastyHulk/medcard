import { DEFAULT_THERAPY_AREAS, type MedCard } from '../types/medcard.ts'

export interface FilteredCardResult {
  card: MedCard
  matchedCompetitor?: string
}

/**
 * Filter cards instantaneously by Therapy Area and search query across
 * brandName, molecule/salt, therapyArea, indication, and competitor brand names.
 */
export function filterCards(
  cards: MedCard[],
  query: string,
  therapyArea: string,
): FilteredCardResult[] {
  const normalizedArea = therapyArea.trim().toLowerCase()
  const q = query.trim().toLowerCase()

  return cards
    .filter((card) => {
      if (!normalizedArea || normalizedArea === 'all') return true
      return card.therapyArea.trim().toLowerCase() === normalizedArea
    })
    .reduce<FilteredCardResult[]>((acc, card) => {
      if (!q) {
        acc.push({ card })
        return acc
      }

      const brandHit = card.brandName.toLowerCase().includes(q)
      const moleculeHit = card.molecule.toLowerCase().includes(q)
      const strengthHit = card.strength.toLowerCase().includes(q)
      const therapyHit = card.therapyArea.toLowerCase().includes(q)
      const indicationHit = card.indication.toLowerCase().includes(q)
      const compMatch = card.competitors.find(
        (c) =>
          c.brandName.toLowerCase().includes(q) ||
          (c.manufacturer?.toLowerCase().includes(q) ?? false),
      )

      if (brandHit || moleculeHit || strengthHit || therapyHit || indicationHit || compMatch) {
        acc.push({
          card,
          matchedCompetitor: !brandHit && !moleculeHit && compMatch ? compMatch.brandName : undefined,
        })
      }

      return acc
    }, [])
}

/** Returns default therapy areas followed by any custom areas found in saved cards. */
export function getTherapyAreas(cards: MedCard[]): string[] {
  const seen = new Set<string>(DEFAULT_THERAPY_AREAS.map((a) => a.toLowerCase()))
  const custom: string[] = []

  for (const card of cards) {
    const trimmed = card.therapyArea.trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      custom.push(trimmed)
    }
  }

  custom.sort((a, b) => a.localeCompare(b))
  return [...DEFAULT_THERAPY_AREAS, ...custom]
}

export function countByTherapyArea(cards: MedCard[]): Record<string, number> {
  const counts: Record<string, number> = { all: cards.length }
  for (const card of cards) {
    const key = card.therapyArea.trim().toLowerCase()
    counts[key] = (counts[key] ?? 0) + 1
  }
  return counts
}
