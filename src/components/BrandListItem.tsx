import { ChevronRight, Pencil, ShieldCheck } from 'lucide-react'
import { formatINR, getUnitRateText } from '../lib/pricing.ts'
import type { MedCard } from '../types/medcard.ts'

interface BrandListItemProps {
  card: MedCard
  matchedCompetitor?: string
  onOpen: (card: MedCard) => void
  onEdit: (card: MedCard) => void
}

export function BrandListItem({
  card,
  matchedCompetitor,
  onOpen,
  onEdit,
}: BrandListItemProps) {
  const unitRate = getUnitRateText(card.mrp, card.packUnits, card.packSize)

  return (
    <article
      className="group relative rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] transition-colors hover:border-[var(--border-strong)]"
      style={{ boxShadow: 'var(--shadow-card)' }}
    >
      <div className="flex items-stretch">
        <button
          type="button"
          onClick={() => onOpen(card)}
          className="flex min-w-0 flex-1 flex-col gap-2 p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)] rounded-l-2xl"
        >
          {/* Meta row: Therapy chip + Match pill */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[var(--accent-soft-ink)]">
              {card.therapyArea}
            </span>
            {matchedCompetitor && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[var(--cheaper-border)] bg-[var(--cheaper-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--cheaper-ink)]">
                Matches: {matchedCompetitor}
              </span>
            )}
          </div>

          {/* Brand & Price Row */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[1.1rem] font-extrabold leading-snug tracking-tight text-[var(--ink)]">
                {card.brandName}
              </h2>
              <p className="mt-0.5 text-sm font-medium leading-snug text-[var(--ink-muted)]">
                {card.molecule}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-lg font-extrabold leading-none text-[var(--ink)] tabular-nums">
                {formatINR(card.mrp)}
              </div>
              {unitRate && (
                <div className="mt-1 text-[11px] font-semibold text-[var(--ink-subtle)] tabular-nums">
                  {unitRate}
                </div>
              )}
            </div>
          </div>

          {/* Footer info row */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-0.5 text-xs font-medium text-[var(--ink-subtle)]">
            {card.strength && <span>{card.strength}</span>}
            {card.strength && card.packSize && <span aria-hidden="true">·</span>}
            {card.packSize && <span>{card.packSize}</span>}
            {card.competitors.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[var(--ink-muted)]">
                  <ShieldCheck className="size-3.5 text-[var(--accent)]" aria-hidden="true" />
                  {card.competitors.length} competitor{card.competitors.length === 1 ? '' : 's'}
                </span>
              </>
            )}
          </div>
        </button>

        {/* Right vertical thumb zone: Edit button + open cue */}
        <div className="flex shrink-0 flex-col items-center justify-between border-l border-[var(--border)] p-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onEdit(card)
            }}
            aria-label={`Edit ${card.brandName}`}
            title={`Edit ${card.brandName}`}
            className="inline-flex size-11 items-center justify-center rounded-xl text-[var(--ink-muted)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-soft-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <Pencil className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onOpen(card)}
            aria-label={`Open ${card.brandName} battlecard`}
            className="inline-flex size-11 items-center justify-center rounded-xl text-[var(--ink-subtle)] transition-colors hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  )
}
