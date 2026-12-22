import { ArrowDownRight, ArrowUpRight, Equal } from 'lucide-react'
import type { PriceComparison } from '../lib/pricing.ts'

interface PriceDiffBadgeProps {
  comparison: PriceComparison
  compact?: boolean
}

export function PriceDiffBadge({ comparison, compact = false }: PriceDiffBadgeProps) {
  const styles: Record<PriceComparison['status'], string> = {
    cheaper:
      'bg-[var(--cheaper-bg)] text-[var(--cheaper-ink)] border-[var(--cheaper-border)]',
    premium:
      'bg-[var(--premium-bg)] text-[var(--premium-ink)] border-[var(--premium-border)]',
    parity:
      'bg-[var(--parity-bg)] text-[var(--parity-ink)] border-[var(--parity-border)]',
    unknown:
      'bg-[var(--parity-bg)] text-[var(--ink-muted)] border-[var(--border)]',
  }

  const Icon =
    comparison.status === 'cheaper'
      ? ArrowDownRight
      : comparison.status === 'premium'
        ? ArrowUpRight
        : Equal

  return (
    <div className="inline-flex flex-col items-start gap-0.5">
      <span
        className={`inline-flex items-center gap-1 rounded-full border font-semibold tabular-nums leading-tight ${
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
        } ${styles[comparison.status]}`}
      >
        {comparison.status !== 'unknown' && (
          <Icon className={compact ? 'size-3 shrink-0' : 'size-3.5 shrink-0'} aria-hidden="true" />
        )}
        <span>{comparison.badgeLabel}</span>
      </span>
      {comparison.note && !compact && (
        <span className="pl-1 text-[11px] font-medium text-[var(--ink-subtle)] tabular-nums">
          {comparison.note}
        </span>
      )}
    </div>
  )
}
