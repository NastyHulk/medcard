import { describe, expect, it } from 'vitest'
import { comparePrice, formatINR, getUnitRateText } from '../pricing.ts'

describe('formatINR', () => {
  it('formats whole INR values without decimal zeros', () => {
    expect(formatINR(186)).toBe('₹186')
    expect(formatINR(1250)).toBe('₹1,250')
  })

  it('formats fractional INR values with 2 decimals', () => {
    expect(formatINR(9.4666)).toBe('₹9.47')
    expect(formatINR(12.5)).toBe('₹12.50')
  })

  it('handles non-finite input safely', () => {
    expect(formatINR(Number.NaN)).toBe('₹0')
  })
})

describe('comparePrice', () => {
  it('detects cheaper pack MRP when pack units match', () => {
    const res = comparePrice(
      { mrp: 186, packUnits: 15, packSize: 'Strip of 15 tabs' },
      { mrp: 295, packUnits: 15, packSize: '15 tabs' },
    )
    expect(res.status).toBe('cheaper')
    expect(res.basis).toBe('pack')
    expect(res.diffAmount).toBe(-109)
    expect(res.badgeLabel).toContain('Cheaper ₹109')
    expect(res.badgeLabel).toContain('-36.9%')
  })

  it('detects premium pack MRP when our brand costs more', () => {
    const res = comparePrice(
      { mrp: 168, packUnits: 15, packSize: 'Strip of 15 caps' },
      { mrp: 152, packUnits: 15, packSize: '15 caps' },
    )
    expect(res.status).toBe('premium')
    expect(res.diffAmount).toBe(16)
    expect(res.badgeLabel).toContain('Premium +₹16')
    expect(res.badgeLabel).toContain('+10.5%')
  })

  it('detects parity when prices are equal', () => {
    const res = comparePrice({ mrp: 200 }, { mrp: 200 })
    expect(res.status).toBe('parity')
    expect(res.badgeLabel).toBe('Parity')
  })

  it('normalizes to per-unit price when pack unit counts differ', () => {
    const res = comparePrice(
      { mrp: 142, packUnits: 15, packSize: 'Strip of 15 tabs' },
      { mrp: 118, packUnits: 10, packSize: '10 tabs' },
    )
    // ₹142/15 = ₹9.47 vs ₹118/10 = ₹11.80 -> cheaper by ₹2.33/tab
    expect(res.status).toBe('cheaper')
    expect(res.basis).toBe('unit')
    expect(res.unitLabel).toBe('tab')
    expect(res.diffAmount).toBeCloseTo(-2.33, 2)
    expect(res.badgeLabel).toContain('/tab')
    expect(res.note).toContain('₹9.47 vs ₹11.80 per tab')
  })

  it('handles missing or zero competitor MRP gracefully', () => {
    const res = comparePrice({ mrp: 100 }, { mrp: 0 })
    expect(res.status).toBe('unknown')
    expect(res.badgeLabel).toBe('Set MRP')
  })

  it('normalizes 4-dose pens against 1-dose single pens by weekly dose', () => {
    const res = comparePrice(
      { mrp: 5660, packUnits: 4, packSize: '1 pen · 4 doses' },
      { mrp: 1658, packUnits: 1, packSize: '1 single-dose pen' },
    )
    // ₹1,415/dose vs ₹1,658/dose -> cheaper by ₹243/dose
    expect(res.status).toBe('cheaper')
    expect(res.basis).toBe('unit')
    expect(res.unitLabel).toBe('dose')
    expect(res.diffAmount).toBe(-243)
    expect(res.badgeLabel).toContain('/dose')
  })
})

describe('getUnitRateText', () => {
  it('computes formatted unit rate for caps, tabs, and doses', () => {
    expect(getUnitRateText(142, 15, 'Strip of 15 tabs')).toBe('₹9.47/tab')
    expect(getUnitRateText(168, 15, 'Strip of 15 caps')).toBe('₹11.20/cap')
    expect(getUnitRateText(5660, 4, '1 pen · 4 doses + 4 needles')).toBe('₹1,415/dose')
    expect(getUnitRateText(168, undefined, 'Strip of 15 caps')).toBeNull()
  })
})
