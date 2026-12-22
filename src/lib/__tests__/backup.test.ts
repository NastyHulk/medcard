import { describe, expect, it } from 'vitest'
import { createSeedCards } from '../../data/seedCards.ts'
import rawSemaglutideJson from '../../data/semaglutide-india-2026.json'
import { buildBackupPayload, parseAndValidateBackup } from '../backup.ts'

describe('backup validation', () => {
  it('validates the full 76-SKU semaglutide-india-2026.json file directly', () => {
    const parsed = parseAndValidateBackup(JSON.stringify(rawSemaglutideJson))
    expect(parsed.ok).toBe(true)
    if (parsed.ok) {
      expect(parsed.cards).toHaveLength(76)
      const ids = new Set(parsed.cards.map((c) => c.id))
      expect(ids.size).toBe(76)
    }
  })

  it('round-trips a valid MedCard backup JSON payload', () => {
    const seeds = createSeedCards()
    const payload = buildBackupPayload(seeds)
    const parsed = parseAndValidateBackup(JSON.stringify(payload))

    expect(parsed.ok).toBe(true)
    if (parsed.ok) {
      expect(parsed.cards).toHaveLength(76)
      expect(parsed.exportedAt).toBe(payload.exportedAt)
    }
  })

  it('rejects malformed JSON cleanly', () => {
    const res = parseAndValidateBackup('{not json')
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toContain('valid JSON')
  })

  it('rejects backup files missing cards array', () => {
    const res = parseAndValidateBackup(JSON.stringify({ app: 'MedCard' }))
    expect(res.ok).toBe(false)
  })

  it('rejects empty cards list', () => {
    const res = parseAndValidateBackup(JSON.stringify({ cards: [] }))
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toContain('zero brand cards')
  })

  it('rejects negative MRP or missing required brand/molecule', () => {
    expect(
      parseAndValidateBackup(JSON.stringify({ cards: [{ brandName: '', molecule: 'X', mrp: 100 }] })).ok,
    ).toBe(false)
    expect(
      parseAndValidateBackup(JSON.stringify({ cards: [{ brandName: 'A', molecule: '', mrp: 100 }] })).ok,
    ).toBe(false)
    expect(
      parseAndValidateBackup(JSON.stringify({ cards: [{ brandName: 'A', molecule: 'X', mrp: -5 }] })).ok,
    ).toBe(false)
  })
})
