const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Format an INR value cleanly (no trailing .00 for whole numbers). */
export function formatINR(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0'
  const rounded = Math.round(amount * 100) / 100
  if (Math.abs(rounded - Math.round(rounded)) < 0.005) {
    return inrWholeFormatter.format(Math.round(rounded))
  }
  return inrDecimalFormatter.format(rounded)
}

export interface PriceInput {
  mrp: number
  packUnits?: number
  packSize?: string
}

export type PriceStatus = 'cheaper' | 'premium' | 'parity' | 'unknown'

export interface PriceComparison {
  status: PriceStatus
  basis: 'pack' | 'unit'
  unitLabel: string
  ourValue: number
  compValue: number
  /** Positive means our price is higher (premium); negative means lower (cheaper). */
  diffAmount: number
  diffPercent: number
  /** Concise label suitable for high-contrast badges. */
  badgeLabel: string
  /** Optional short secondary note (e.g., "per tab" when normalized). */
  note?: string
}

function inferUnitLabel(packSize?: string): string {
  if (!packSize) return 'unit'
  const lower = packSize.toLowerCase()
  if (lower.includes('dose') || lower.includes('wk') || lower.includes('week') || lower.includes('shot')) return 'dose'
  if (lower.includes('cartridge')) return 'cartridge'
  if (lower.includes('pen')) return 'pen'
  if (lower.includes('cap')) return 'cap'
  if (lower.includes('tab')) return 'tab'
  if (lower.includes('vial')) return 'vial'
  if (lower.includes('sachet')) return 'sachet'
  if (lower.includes('inj') || lower.includes('amp')) return 'amp'
  if (lower.includes('ml')) return 'ml'
  return 'unit'
}

/**
 * Compare our brand's price against a competitor's price.
 * Uses per-unit normalization when both items have valid packUnits and they differ.
 */
export function comparePrice(ours: PriceInput, competitor: PriceInput): PriceComparison {
  if (!Number.isFinite(ours.mrp) || ours.mrp < 0 || !Number.isFinite(competitor.mrp) || competitor.mrp <= 0) {
    return {
      status: 'unknown',
      basis: 'pack',
      unitLabel: 'pack',
      ourValue: ours.mrp,
      compValue: competitor.mrp,
      diffAmount: 0,
      diffPercent: 0,
      badgeLabel: 'Set MRP',
    }
  }

  const hasBothUnits =
    typeof ours.packUnits === 'number' &&
    ours.packUnits > 0 &&
    typeof competitor.packUnits === 'number' &&
    competitor.packUnits > 0

  const normalizeByUnit = hasBothUnits && ours.packUnits !== competitor.packUnits

  const ourValue = normalizeByUnit ? ours.mrp / ours.packUnits! : ours.mrp
  const compValue = normalizeByUnit ? competitor.mrp / competitor.packUnits! : competitor.mrp
  const diffAmount = Math.round((ourValue - compValue) * 100) / 100
  const diffPercent = Math.round(((ourValue - compValue) / compValue) * 1000) / 10
  const absPercent = Math.abs(diffPercent)
  const percentText = absPercent % 1 === 0 ? `${absPercent.toFixed(0)}%` : `${absPercent.toFixed(1)}%`
  const unitLabel = normalizeByUnit ? inferUnitLabel(ours.packSize || competitor.packSize) : 'pack'
  const suffix = normalizeByUnit ? `/${unitLabel}` : ''

  if (Math.abs(diffAmount) < 0.01) {
    return {
      status: 'parity',
      basis: normalizeByUnit ? 'unit' : 'pack',
      unitLabel,
      ourValue,
      compValue,
      diffAmount: 0,
      diffPercent: 0,
      badgeLabel: 'Parity',
      note: normalizeByUnit ? `Same rate (${formatINR(ourValue)}/${unitLabel})` : 'Same MRP',
    }
  }

  if (diffAmount < 0) {
    return {
      status: 'cheaper',
      basis: normalizeByUnit ? 'unit' : 'pack',
      unitLabel,
      ourValue,
      compValue,
      diffAmount,
      diffPercent,
      badgeLabel: `Cheaper ${formatINR(Math.abs(diffAmount))}${suffix} (-${percentText})`,
      note: normalizeByUnit
        ? `${formatINR(ourValue)} vs ${formatINR(compValue)} per ${unitLabel}`
        : undefined,
    }
  }

  return {
    status: 'premium',
    basis: normalizeByUnit ? 'unit' : 'pack',
    unitLabel,
    ourValue,
    compValue,
    diffAmount,
    diffPercent,
    badgeLabel: `Premium +${formatINR(diffAmount)}${suffix} (+${percentText})`,
    note: normalizeByUnit
      ? `${formatINR(ourValue)} vs ${formatINR(compValue)} per ${unitLabel}`
      : undefined,
  }
}

export function getUnitRateText(mrp: number, packUnits?: number, packSize?: string): string | null {
  if (!Number.isFinite(mrp) || mrp <= 0 || typeof packUnits !== 'number' || packUnits <= 0) {
    return null
  }
  const unitLabel = inferUnitLabel(packSize)
  return `${formatINR(mrp / packUnits)}/${unitLabel}`
}
