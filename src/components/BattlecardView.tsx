import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  MessageSquareQuote,
  Pencil,
  Pill,
  Stethoscope,
  Trash2,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { comparePrice, formatINR, getUnitRateText } from '../lib/pricing.ts'
import type { MedCard } from '../types/medcard.ts'
import { PriceDiffBadge } from './PriceDiffBadge.tsx'

interface BattlecardViewProps {
  card: MedCard
  onBack: () => void
  onEdit: (card: MedCard) => void
  onDeleteRequest: (card: MedCard) => void
}

export function BattlecardView({
  card,
  onBack,
  onEdit,
  onDeleteRequest,
}: BattlecardViewProps) {
  const unitRate = getUnitRateText(card.mrp, card.packUnits, card.packSize)
  const accordionRef = useRef<HTMLDivElement>(null)
  const [allOpen, setAllOpen] = useState(false)

  const handleToggleAll = () => {
    const container = accordionRef.current
    if (!container) return
    const nextOpen = !allOpen
    const items = container.querySelectorAll<HTMLDetailsElement>('details.objection-item')
    items.forEach((d) => {
      d.open = nextOpen
    })
    setAllOpen(nextOpen)
  }

  const handleSyncAccordionState = () => {
    const container = accordionRef.current
    if (!container) return
    const items = Array.from(container.querySelectorAll<HTMLDetailsElement>('details.objection-item'))
    if (items.length === 0) return
    setAllOpen(items.every((d) => d.open))
  }

  return (
    <div className="view-enter min-h-dvh bg-[var(--bg-canvas)] pb-28">
      {/* Sticky Top Action Bar */}
      <header className="safe-top sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg-header)] backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-lg items-center justify-between gap-2 px-2">
          <button
            type="button"
            id="battlecard-back-btn"
            onClick={onBack}
            aria-label="Back to brand list"
            className="inline-flex min-h-11 items-center gap-1 rounded-xl px-2.5 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--bg-surface-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <ArrowLeft className="size-5 shrink-0" aria-hidden="true" />
            <span>Cards</span>
          </button>

          <span className="truncate text-sm font-bold text-[var(--ink-muted)]">
            {card.brandName}
          </span>

          <button
            type="button"
            id="battlecard-edit-top-btn"
            onClick={() => onEdit(card)}
            aria-label={`Edit ${card.brandName}`}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--accent-soft)] px-3 text-sm font-bold text-[var(--accent-soft-ink)] transition-colors hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <Pencil className="size-4 shrink-0" aria-hidden="true" />
            <span>Edit</span>
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pt-4">
        {/* 1. Header Card */}
        <section
          aria-labelledby="card-brand-title"
          className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-4"
          style={{ boxShadow: 'var(--shadow-card)' }}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-md bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--accent-soft-ink)]">
              {card.therapyArea}
            </span>
            <span className="text-[11px] font-medium text-[var(--ink-subtle)]">
              Pocket Battlecard
            </span>
          </div>

          <h1
            id="card-brand-title"
            className="text-2xl font-extrabold leading-tight tracking-tight text-[var(--ink)]"
          >
            {card.brandName}
          </h1>
          <p className="mt-1 text-[0.95rem] font-semibold text-[var(--ink-muted)]">
            {card.molecule}
          </p>

          <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--border)] pt-3.5">
            <div className="min-w-0">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-subtle)]">
                Strength
              </dt>
              <dd className="mt-0.5 text-sm font-bold text-[var(--ink)]">
                {card.strength || '—'}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-subtle)]">
                Pack Size
              </dt>
              <dd className="mt-0.5 text-sm font-bold text-[var(--ink)]">
                {card.packSize || '—'}
              </dd>
            </div>
            <div className="min-w-0 text-right">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-subtle)]">
                MRP (₹)
              </dt>
              <dd className="mt-0.5 text-xl font-extrabold leading-none text-[var(--accent)] tabular-nums">
                {formatINR(card.mrp)}
              </dd>
              {unitRate && (
                <dd className="mt-1 text-[11px] font-semibold text-[var(--ink-subtle)] tabular-nums">
                  {unitRate}
                </dd>
              )}
            </div>
          </dl>
        </section>

        {/* 2. Quick Facts */}
        {(card.dosage || card.indication) && (
          <section
            aria-labelledby="quick-facts-heading"
            className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-4"
            style={{ boxShadow: 'var(--shadow-card)' }}
          >
            <h2
              id="quick-facts-heading"
              className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[var(--ink-subtle)]"
            >
              Quick Facts
            </h2>
            <div className="flex flex-col gap-3">
              {card.dosage && (
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-soft-ink)]">
                    <Pill className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[var(--ink-subtle)]">
                      Dosage
                    </div>
                    <p className="text-sm font-semibold leading-snug text-[var(--ink)]">
                      {card.dosage}
                    </p>
                  </div>
                </div>
              )}
              {card.indication && (
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-soft-ink)]">
                    <Stethoscope className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[var(--ink-subtle)]">
                      Primary Indication
                    </div>
                    <p className="text-sm font-semibold leading-snug text-[var(--ink)]">
                      {card.indication}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 3. Key USPs (10-second glance) */}
        {card.usps.length > 0 && (
          <section
            aria-labelledby="usps-heading"
            className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-4"
            style={{ boxShadow: 'var(--shadow-card)' }}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2
                id="usps-heading"
                className="text-xs font-extrabold uppercase tracking-wider text-[var(--ink-subtle)]"
              >
                Key USPs
              </h2>
              <span className="text-[11px] font-semibold text-[var(--accent)]">
                10-sec glance
              </span>
            </div>
            <ul className="flex flex-col gap-2.5">
              {card.usps.map((usp, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 size-4.5 shrink-0 text-[var(--accent)]"
                    aria-hidden="true"
                  />
                  <span className="text-[0.95rem] font-bold leading-snug text-[var(--ink)]">
                    {usp}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* 4. Competitor Comparison Table */}
        <section
          aria-labelledby="competitor-heading"
          className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-4"
          style={{ boxShadow: 'var(--shadow-card)' }}
        >
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2
              id="competitor-heading"
              className="text-xs font-extrabold uppercase tracking-wider text-[var(--ink-subtle)]"
            >
              Competitor Comparison
            </h2>
            <span className="text-[11px] font-medium text-[var(--ink-subtle)]">
              Our MRP: <strong className="font-bold text-[var(--ink)] tabular-nums">{formatINR(card.mrp)}</strong>
            </span>
          </div>

          {card.competitors.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--border)] px-3 py-4 text-center text-sm text-[var(--ink-muted)]">
              No competitors added yet. Tap <strong>Edit</strong> to add 2–3 key brands.
            </p>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="competitor-table-caption"
              className="comp-table-wrapper rounded-xl"
            >
              <table className="comp-table">
                <caption id="competitor-table-caption" className="sr-only">
                  Competitor price and clinical edge comparison for {card.brandName}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Competitor</th>
                    <th scope="col">Pack / MRP</th>
                    <th scope="col">Price Diff</th>
                    <th scope="col">Our Edge</th>
                  </tr>
                </thead>
                <tbody>
                  {card.competitors.map((comp) => {
                    const comparison = comparePrice(
                      { mrp: card.mrp, packUnits: card.packUnits, packSize: card.packSize },
                      { mrp: comp.mrp, packUnits: comp.packUnits, packSize: comp.packSize },
                    )
                    const compUnit = getUnitRateText(comp.mrp, comp.packUnits, comp.packSize)
                    return (
                      <tr key={comp.id}>
                        <th scope="row" data-cell="brand" className="text-left font-normal">
                          <div className="text-[0.95rem] font-extrabold text-[var(--ink)]">
                            {comp.brandName}
                          </div>
                          {comp.manufacturer && (
                            <div className="text-xs font-medium text-[var(--ink-subtle)]">
                              {comp.manufacturer}
                            </div>
                          )}
                        </th>
                        <td data-cell="price">
                          <div className="text-[0.95rem] font-extrabold text-[var(--ink)] tabular-nums">
                            {formatINR(comp.mrp)}
                          </div>
                          <div className="text-xs font-medium text-[var(--ink-subtle)]">
                            {comp.packSize || 'Pack'}
                            {compUnit ? ` · ${compUnit}` : ''}
                          </div>
                        </td>
                        <td data-cell="diff">
                          <PriceDiffBadge comparison={comparison} />
                        </td>
                        <td data-cell="edge">
                          <div className="text-[11px] font-bold uppercase tracking-wide text-[var(--accent)]">
                            Our Edge
                          </div>
                          <p className="mt-0.5 text-sm font-medium leading-snug text-[var(--ink)]">
                            {comp.ourEdge}
                          </p>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* 5. Collapsible Objection Handler */}
        {card.objections.length > 0 && (
          <section
            aria-labelledby="objections-heading"
            className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-4"
            style={{ boxShadow: 'var(--shadow-card)' }}
          >
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <MessageSquareQuote
                  className="size-4 text-[var(--accent)]"
                  aria-hidden="true"
                />
                <h2
                  id="objections-heading"
                  className="text-xs font-extrabold uppercase tracking-wider text-[var(--ink-subtle)]"
                >
                  Objection Handler
                </h2>
              </div>
              {card.objections.length > 1 && (
                <button
                  type="button"
                  onClick={handleToggleAll}
                  aria-expanded={allOpen}
                  className="min-h-8 rounded-lg px-2 text-xs font-bold text-[var(--accent)] hover:bg-[var(--accent-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                >
                  {allOpen ? 'Collapse all' : 'Expand all'}
                </button>
              )}
            </div>

            <div ref={accordionRef} className="flex flex-col divide-y divide-[var(--border)]">
              {card.objections.map((obj) => (
                <details
                  key={obj.id}
                  className="objection-item group"
                  onToggle={handleSyncAccordionState}
                >
                  <summary className="flex min-h-12 items-center justify-between gap-3 py-2.5 text-left text-[0.92rem] font-bold text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-lg">
                    <span>&ldquo;{obj.question}&rdquo;</span>
                    <ChevronDown
                      className="objection-chevron size-4.5 shrink-0 text-[var(--ink-subtle)]"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="pb-3 pr-2 text-sm font-medium leading-relaxed text-[var(--ink-muted)]">
                    {obj.reply}
                  </div>
                </details>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Bottom Thumb Action Bar */}
      <footer className="safe-bottom fixed inset-x-0 bottom-0 z-20 border-t border-[var(--border)] bg-[var(--bg-header)] backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-lg items-center gap-2.5 px-4 pt-2.5">
          <button
            type="button"
            id="battlecard-delete-btn"
            onClick={() => onDeleteRequest(card)}
            aria-label={`Delete ${card.brandName}`}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-4 text-sm font-bold text-[var(--danger)] transition-colors hover:bg-[var(--danger-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--danger)]"
          >
            <Trash2 className="size-4.5" aria-hidden="true" />
            <span>Delete</span>
          </button>

          <button
            type="button"
            id="battlecard-edit-bottom-btn"
            onClick={() => onEdit(card)}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-bold whitespace-nowrap text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <Pencil className="size-4.5 shrink-0" aria-hidden="true" />
            <span>Edit Brand</span>
          </button>
        </div>
      </footer>
    </div>
  )
}
