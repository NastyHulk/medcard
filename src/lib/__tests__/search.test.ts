import { describe, expect, it } from 'vitest'
import { createSeedCards } from '../../data/seedCards.ts'
import { countByTherapyArea, filterCards, getTherapyAreas } from '../search.ts'

describe('filterCards', () => {
  const cards = createSeedCards()

  it('loads all 76 Semaglutide India 2026 SKU cards when unfiltered', () => {
    expect(filterCards(cards, '', 'All')).toHaveLength(76)
  })

  it('filters by Therapy Area chip case-insensitively', () => {
    expect(filterCards(cards, '', 'diabetes pens')).toHaveLength(29)
    expect(filterCards(cards, '', 'obesity pens')).toHaveLength(21)
    expect(filterCards(cards, '', 'reusable pen')).toHaveLength(9)
    expect(filterCards(cards, '', 'vials')).toHaveLength(6)
    expect(filterCards(cards, '', 'oral')).toHaveLength(11)
  })

  it('matches by Brand Name or Molecule/Manufacturer', () => {
    expect(filterCards(cards, 'ozempic', 'All').length).toBeGreaterThanOrEqual(3)
    expect(filterCards(cards, 'extensior', 'All').length).toBeGreaterThanOrEqual(2)
    expect(filterCards(cards, 'semasize', 'All').length).toBeGreaterThanOrEqual(5)
    expect(filterCards(cards, 'sundae', 'All').length).toBeGreaterThanOrEqual(4)
    expect(filterCards(cards, 'zydus', 'All').length).toBeGreaterThanOrEqual(5)
    expect(filterCards(cards, 'semalix', 'All').length).toBeGreaterThanOrEqual(5)
    expect(filterCards(cards, 'rybelsus', 'All').length).toBeGreaterThanOrEqual(3)
  })

  it('matches by Competitor Brand Name and surfaces matchedCompetitor when appropriate', () => {
    const res = filterCards(cards, 'wyntide', 'All')
    expect(res.some((r) => r.card.brandName === 'Wyntide Multi-Dose Pen')).toBe(true)
    expect(res.some((r) => r.matchedCompetitor === 'Wyntide Pen')).toBe(true)
  })

  it('combines query and therapy area filters', () => {
    expect(filterCards(cards, 'poviztra', 'Vials')).toHaveLength(0)
    expect(filterCards(cards, 'poviztra', 'Obesity Pens').length).toBeGreaterThanOrEqual(5)
  })
})

describe('getTherapyAreas & countByTherapyArea', () => {
  it('keeps Semaglutide default areas and appends custom areas in sorted order', () => {
    const cards = createSeedCards()
    cards.push({ ...cards[0], id: 'c1', therapyArea: 'Tirzepatide' })
    cards.push({ ...cards[0], id: 'c2', therapyArea: 'Cardiology' })

    const areas = getTherapyAreas(cards)
    expect(areas.slice(0, 5)).toEqual([
      'Diabetes Pens',
      'Obesity Pens',
      'Reusable Pen',
      'Vials',
      'Oral',
    ])
    expect(areas.slice(5)).toEqual(['Cardiology', 'Tirzepatide'])

    const counts = countByTherapyArea(cards)
    expect(counts.all).toBe(78)
    expect(counts.cardiology).toBe(1)
    expect(counts.tirzepatide).toBe(1)
  })
})
