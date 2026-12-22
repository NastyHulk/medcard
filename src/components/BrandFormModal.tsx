import { Plus, Trash2, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createId } from '../lib/id.ts'
import { comparePrice } from '../lib/pricing.ts'
import { DEFAULT_THERAPY_AREAS, type Competitor, type MedCard, type Objection } from '../types/medcard.ts'
import { PriceDiffBadge } from './PriceDiffBadge.tsx'

interface BrandFormModalProps {
  open: boolean
  initialCard: MedCard | null
  existingAreas: string[]
  onSave: (card: MedCard) => Promise<void>
  onClose: () => void
}

interface CompetitorDraft {
  id: string
  brandName: string
  manufacturer: string
  packSize: string
  packUnits: string
  mrp: string
  ourEdge: string
}

interface ObjectionDraft {
  id: string
  question: string
  reply: string
}

function emptyCompetitor(): CompetitorDraft {
  return {
    id: createId(),
    brandName: '',
    manufacturer: '',
    packSize: '',
    packUnits: '',
    mrp: '',
    ourEdge: '',
  }
}

function emptyObjection(): ObjectionDraft {
  return {
    id: createId(),
    question: '',
    reply: '',
  }
}

function parseOptionalUnits(raw: string): number | undefined {
  const trimmed = raw.trim()
  if (!trimmed) return undefined
  const num = Number(trimmed)
  return Number.isFinite(num) && num > 0 ? num : undefined
}

const inputClass =
  'h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3 text-sm font-medium text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent)] focus:outline-2 focus:outline-offset-0 focus:outline-[var(--accent-soft)]'

const labelClass = 'mb-1 block text-xs font-bold uppercase tracking-wide text-[var(--ink-muted)]'

function buildInitialState(initialCard: MedCard | null) {
  if (initialCard) {
    return {
      brandName: initialCard.brandName,
      molecule: initialCard.molecule,
      strength: initialCard.strength,
      packSize: initialCard.packSize,
      packUnits: initialCard.packUnits ? String(initialCard.packUnits) : '',
      mrp: String(initialCard.mrp),
      therapyArea: initialCard.therapyArea,
      dosage: initialCard.dosage,
      indication: initialCard.indication,
      usps:
        initialCard.usps.length >= 3
          ? [...initialCard.usps]
          : [...initialCard.usps, ...Array(3 - initialCard.usps.length).fill('')],
      competitors:
        initialCard.competitors.length > 0
          ? initialCard.competitors.map((c) => ({
              id: c.id,
              brandName: c.brandName,
              manufacturer: c.manufacturer ?? '',
              packSize: c.packSize,
              packUnits: c.packUnits ? String(c.packUnits) : '',
              mrp: String(c.mrp),
              ourEdge: c.ourEdge,
            }))
          : [emptyCompetitor()],
      objections:
        initialCard.objections.length > 0
          ? initialCard.objections.map((o) => ({
              id: o.id,
              question: o.question,
              reply: o.reply,
            }))
          : [emptyObjection()],
    }
  }
  return {
    brandName: '',
    molecule: '',
    strength: '',
    packSize: '',
    packUnits: '',
    mrp: '',
    therapyArea: 'Diabetes Pens',
    dosage: '',
    indication: '',
    usps: ['', '', ''],
    competitors: [emptyCompetitor()],
    objections: [emptyObjection()],
  }
}

export function BrandFormModal({
  open,
  initialCard,
  existingAreas,
  onSave,
  onClose,
}: BrandFormModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const dirtyNoticeId = useId()

  const [initialState] = useState(() => buildInitialState(initialCard))
  const [brandName, setBrandName] = useState(initialState.brandName)
  const [molecule, setMolecule] = useState(initialState.molecule)
  const [strength, setStrength] = useState(initialState.strength)
  const [packSize, setPackSize] = useState(initialState.packSize)
  const [packUnits, setPackUnits] = useState(initialState.packUnits)
  const [mrp, setMrp] = useState(initialState.mrp)
  const [therapyArea, setTherapyArea] = useState<string>(initialState.therapyArea)
  const [dosage, setDosage] = useState(initialState.dosage)
  const [indication, setIndication] = useState(initialState.indication)
  const [usps, setUsps] = useState<string[]>(initialState.usps)
  const [competitors, setCompetitors] = useState<CompetitorDraft[]>(initialState.competitors)
  const [objections, setObjections] = useState<ObjectionDraft[]>(initialState.objections)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false)

  const initialSnapshotRef = useRef(JSON.stringify(initialState))

  const areaSuggestions = useMemo(() => {
    const seen = new Set<string>()
    const merged: string[] = []
    for (const a of [...DEFAULT_THERAPY_AREAS, ...existingAreas]) {
      const key = a.toLowerCase()
      if (!seen.has(key)) {
        seen.add(key)
        merged.push(a)
      }
    }
    return merged
  }, [existingAreas])

  const makeSnapshot = (state: ReturnType<typeof buildInitialState>) => JSON.stringify(state)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  const isDirty = () =>
    makeSnapshot({
      brandName,
      molecule,
      strength,
      packSize,
      packUnits,
      mrp,
      therapyArea,
      dosage,
      indication,
      usps,
      competitors,
      objections,
    }) !== initialSnapshotRef.current

  const requestClose = () => {
    if (isDirty()) {
      setShowDiscardConfirm(true)
      return
    }
    onClose()
  }

  const parsedOurMrp = Number(mrp)
  const parsedOurUnits = parseOptionalUnits(packUnits)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    const cleanBrand = brandName.trim()
    const cleanMolecule = molecule.trim()
    const cleanArea = therapyArea.trim() || 'General'

    if (!cleanBrand) {
      setFormError('Please enter a Brand Name.')
      return
    }
    if (!cleanMolecule) {
      setFormError('Please enter the Molecule / Salt composition.')
      return
    }
    if (!mrp.trim() || !Number.isFinite(parsedOurMrp) || parsedOurMrp < 0) {
      setFormError('Please enter a valid MRP in ₹ (0 or greater).')
      return
    }

    const cleanUsps = usps.map((u) => u.trim()).filter(Boolean)

    const cleanCompetitors: Competitor[] = []
    for (const c of competitors) {
      const hasAny =
        c.brandName.trim() || c.manufacturer.trim() || c.mrp.trim() || c.ourEdge.trim() || c.packSize.trim()
      if (!hasAny) continue
      const cMrp = Number(c.mrp)
      if (!c.brandName.trim()) {
        setFormError('Each competitor row needs a Brand Name (or remove the blank row).')
        return
      }
      if (!c.mrp.trim() || !Number.isFinite(cMrp) || cMrp <= 0) {
        setFormError(`Please enter a valid MRP (> 0) for competitor "${c.brandName.trim()}".`)
        return
      }
      cleanCompetitors.push({
        id: c.id,
        brandName: c.brandName.trim(),
        manufacturer: c.manufacturer.trim() || undefined,
        packSize: c.packSize.trim(),
        packUnits: parseOptionalUnits(c.packUnits),
        mrp: cMrp,
        ourEdge: c.ourEdge.trim() || 'Verify clinical edge',
      })
    }

    const cleanObjections: Objection[] = []
    for (const o of objections) {
      const q = o.question.trim()
      const r = o.reply.trim()
      if (!q && !r) continue
      if (!q || !r) {
        setFormError('Please complete both the objection and reply (or remove the row).')
        return
      }
      cleanObjections.push({ id: o.id, question: q, reply: r })
    }

    const now = new Date().toISOString()
    const card: MedCard = {
      id: initialCard?.id ?? createId(),
      brandName: cleanBrand,
      molecule: cleanMolecule,
      strength: strength.trim(),
      packSize: packSize.trim(),
      packUnits: parsedOurUnits,
      mrp: parsedOurMrp,
      therapyArea: cleanArea,
      dosage: dosage.trim(),
      indication: indication.trim(),
      usps: cleanUsps,
      competitors: cleanCompetitors,
      objections: cleanObjections,
      createdAt: initialCard?.createdAt ?? now,
      updatedAt: now,
    }

    setSaving(true)
    try {
      await onSave(card)
      onClose()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save card locally.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'none' } as Record<string, string>)}
      aria-labelledby={titleId}
      className="medcard-dialog sheet-full"
      onCancel={(e) => {
        e.preventDefault()
        requestClose()
      }}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = ''
      }}
    >
      <form onSubmit={handleSubmit} className="flex h-full min-h-0 flex-col">
        {/* Sticky modal header */}
        <div className="safe-top flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2.5">
          <button
            type="button"
            onClick={requestClose}
            aria-label="Cancel and close form"
            className="inline-flex size-11 items-center justify-center rounded-xl text-[var(--ink-muted)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--ink)]"
          >
            <X className="size-5" aria-hidden="true" />
          </button>

          <h1 id={titleId} className="text-base font-extrabold tracking-tight text-[var(--ink)]">
            {initialCard ? 'Edit Brand Card' : 'Add New Brand'}
          </h1>

          <button
            type="submit"
            id="brand-form-save-btn"
            disabled={saving}
            className="inline-flex h-10 items-center justify-center rounded-xl bg-[var(--accent)] px-4 text-sm font-bold text-[var(--accent-ink)] transition-opacity hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>

        {/* Unsaved changes bar (fixed reserved area when shown, doesn't shift inputs silently) */}
        {showDiscardConfirm && (
          <div
            role="alert"
            id={dirtyNoticeId}
            className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--premium-border)] bg-[var(--premium-bg)] px-4 py-2.5 text-sm"
          >
            <span className="font-semibold text-[var(--premium-ink)]">
              You have unsaved changes.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-describedby={dirtyNoticeId}
                onClick={() => onClose()}
                className="h-9 rounded-lg bg-red-700 px-3 text-xs font-bold text-white hover:bg-red-800"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={() => setShowDiscardConfirm(false)}
                className="h-9 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--ink)]"
              >
                Keep Editing
              </button>
            </div>
          </div>
        )}

        {/* Scrollable form fields */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          {formError && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-300 bg-[var(--danger-bg)] px-3.5 py-2.5 text-sm font-semibold text-[var(--danger)]"
            >
              {formError}
            </div>
          )}

          <div className="flex flex-col gap-5 pb-6">
            {/* Section 1: Core Info */}
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[var(--accent)]">
                Brand Details
              </legend>

              <div>
                <label htmlFor="mc-brandName" className={labelClass}>
                  Brand Name *
                </label>
                <input
                  id="mc-brandName"
                  type="text"
                  autoFocus={!initialCard}
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="e.g., Telmiva-AM"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="mc-molecule" className={labelClass}>
                  Molecule / Salt Composition *
                </label>
                <input
                  id="mc-molecule"
                  type="text"
                  required
                  value={molecule}
                  onChange={(e) => setMolecule(e.target.value)}
                  placeholder="e.g., Telmisartan + Amlodipine"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="mc-strength" className={labelClass}>
                    Strength
                  </label>
                  <input
                    id="mc-strength"
                    type="text"
                    value={strength}
                    onChange={(e) => setStrength(e.target.value)}
                    placeholder="e.g., 40/5 mg"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="mc-mrp" className={labelClass}>
                    MRP (₹ INR) *
                  </label>
                  <input
                    id="mc-mrp"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    required
                    value={mrp}
                    onChange={(e) => setMrp(e.target.value)}
                    placeholder="e.g., 186"
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label htmlFor="mc-packSize" className={labelClass}>
                    Pack Size
                  </label>
                  <input
                    id="mc-packSize"
                    type="text"
                    value={packSize}
                    onChange={(e) => setPackSize(e.target.value)}
                    placeholder="e.g., Strip of 15 tabs"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="mc-packUnits" className={labelClass}>
                    Units (opt)
                  </label>
                  <input
                    id="mc-packUnits"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    step="1"
                    value={packUnits}
                    onChange={(e) => setPackUnits(e.target.value)}
                    placeholder="15"
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="mc-therapy" className={labelClass}>
                  Therapy Area
                </label>
                <input
                  id="mc-therapy"
                  type="text"
                  value={therapyArea}
                  onChange={(e) => setTherapyArea(e.target.value)}
                  placeholder="Cardiology, Diabetes, GI…"
                  className={inputClass}
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {areaSuggestions.map((area) => {
                    const active = therapyArea.trim().toLowerCase() === area.toLowerCase()
                    return (
                      <button
                        key={area}
                        type="button"
                        onClick={() => setTherapyArea(area)}
                        className={`min-h-8 rounded-full border px-2.5 text-xs font-semibold ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)]'
                            : 'border-[var(--border)] bg-[var(--bg-surface-elevated)] text-[var(--ink-muted)]'
                        }`}
                      >
                        {area}
                      </button>
                    )
                  })}
                </div>
              </div>
            </fieldset>

            {/* Section 2: Quick Facts */}
            <fieldset className="flex flex-col gap-3 border-t border-[var(--border)] pt-4">
              <legend className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[var(--accent)]">
                Quick Facts
              </legend>

              <div>
                <label htmlFor="mc-dosage" className={labelClass}>
                  Dosage
                </label>
                <input
                  id="mc-dosage"
                  type="text"
                  value={dosage}
                  onChange={(e) => setDosage(e.target.value)}
                  placeholder="e.g., 1 tab OD morning"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="mc-indication" className={labelClass}>
                  Primary Indication
                </label>
                <input
                  id="mc-indication"
                  type="text"
                  value={indication}
                  onChange={(e) => setIndication(e.target.value)}
                  placeholder="e.g., Essential hypertension"
                  className={inputClass}
                />
              </div>
            </fieldset>

            {/* Section 3: Key USPs */}
            <fieldset className="flex flex-col gap-2.5 border-t border-[var(--border)] pt-4">
              <div className="flex items-center justify-between gap-2">
                <legend className="text-xs font-extrabold uppercase tracking-wider text-[var(--accent)]">
                  Key USPs (10-Sec Glance)
                </legend>
                {usps.length < 5 && (
                  <button
                    type="button"
                    onClick={() => setUsps((prev) => [...prev, ''])}
                    className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-bold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    Add USP
                  </button>
                )}
              </div>

              {usps.map((usp, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="text"
                    aria-label={`Key USP ${index + 1}`}
                    value={usp}
                    onChange={(e) =>
                      setUsps((prev) => prev.map((v, i) => (i === index ? e.target.value : v)))
                    }
                    placeholder={`Short bold selling point #${index + 1}`}
                    className={inputClass}
                  />
                  {usps.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setUsps((prev) => prev.filter((_, i) => i !== index))}
                      aria-label={`Remove USP ${index + 1}`}
                      className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-[var(--ink-subtle)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)]"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </fieldset>

            {/* Section 4: Competitors */}
            <fieldset className="flex flex-col gap-3 border-t border-[var(--border)] pt-4">
              <div className="flex items-center justify-between gap-2">
                <legend className="text-xs font-extrabold uppercase tracking-wider text-[var(--accent)]">
                  Competitors ({competitors.length})
                </legend>
                <button
                  type="button"
                  onClick={() => setCompetitors((prev) => [...prev, emptyCompetitor()])}
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-bold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  Add Competitor
                </button>
              </div>

              {competitors.map((comp, index) => {
                const cMrp = Number(comp.mrp)
                const preview =
                  mrp.trim() && Number.isFinite(parsedOurMrp) && comp.mrp.trim() && Number.isFinite(cMrp) && cMrp > 0
                    ? comparePrice(
                        { mrp: parsedOurMrp, packUnits: parsedOurUnits, packSize },
                        { mrp: cMrp, packUnits: parseOptionalUnits(comp.packUnits), packSize: comp.packSize },
                      )
                    : null

                return (
                  <div
                    key={comp.id}
                    className="flex flex-col gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--bg-surface-elevated)] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--ink-muted)]">
                        Competitor #{index + 1}
                      </span>
                      <div className="flex items-center gap-2">
                        {preview && <PriceDiffBadge comparison={preview} compact />}
                        <button
                          type="button"
                          onClick={() =>
                            setCompetitors((prev) =>
                              prev.length > 1 ? prev.filter((item) => item.id !== comp.id) : [emptyCompetitor()],
                            )
                          }
                          aria-label={`Remove competitor ${index + 1}`}
                          className="inline-flex size-9 items-center justify-center rounded-lg text-[var(--ink-subtle)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)]"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        aria-label={`Competitor ${index + 1} brand name`}
                        placeholder="Brand name *"
                        value={comp.brandName}
                        onChange={(e) =>
                          setCompetitors((prev) =>
                            prev.map((item) =>
                              item.id === comp.id ? { ...item, brandName: e.target.value } : item,
                            ),
                          )
                        }
                        className={inputClass}
                      />
                      <input
                        type="text"
                        aria-label={`Competitor ${index + 1} company`}
                        placeholder="Company (opt)"
                        value={comp.manufacturer}
                        onChange={(e) =>
                          setCompetitors((prev) =>
                            prev.map((item) =>
                              item.id === comp.id ? { ...item, manufacturer: e.target.value } : item,
                            ),
                          )
                        }
                        className={inputClass}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        aria-label={`Competitor ${index + 1} pack size`}
                        placeholder="Pack (15 tabs)"
                        value={comp.packSize}
                        onChange={(e) =>
                          setCompetitors((prev) =>
                            prev.map((item) =>
                              item.id === comp.id ? { ...item, packSize: e.target.value } : item,
                            ),
                          )
                        }
                        className={inputClass}
                      />
                      <input
                        type="number"
                        inputMode="numeric"
                        min="1"
                        step="1"
                        aria-label={`Competitor ${index + 1} pack units`}
                        placeholder="Units"
                        value={comp.packUnits}
                        onChange={(e) =>
                          setCompetitors((prev) =>
                            prev.map((item) =>
                              item.id === comp.id ? { ...item, packUnits: e.target.value } : item,
                            ),
                          )
                        }
                        className={`${inputClass} tabular-nums`}
                      />
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        aria-label={`Competitor ${index + 1} MRP in rupees`}
                        placeholder="MRP ₹ *"
                        value={comp.mrp}
                        onChange={(e) =>
                          setCompetitors((prev) =>
                            prev.map((item) =>
                              item.id === comp.id ? { ...item, mrp: e.target.value } : item,
                            ),
                          )
                        }
                        className={`${inputClass} tabular-nums`}
                      />
                    </div>

                    <input
                      type="text"
                      aria-label={`Our edge over competitor ${index + 1}`}
                      placeholder="Our Edge (1-line clinical or value advantage)"
                      value={comp.ourEdge}
                      onChange={(e) =>
                        setCompetitors((prev) =>
                          prev.map((item) =>
                            item.id === comp.id ? { ...item, ourEdge: e.target.value } : item,
                          ),
                        )
                      }
                      className={inputClass}
                    />
                  </div>
                )
              })}
            </fieldset>

            {/* Section 5: Objections */}
            <fieldset className="flex flex-col gap-3 border-t border-[var(--border)] pt-4">
              <div className="flex items-center justify-between gap-2">
                <legend className="text-xs font-extrabold uppercase tracking-wider text-[var(--accent)]">
                  Objection Handler ({objections.length})
                </legend>
                <button
                  type="button"
                  onClick={() => setObjections((prev) => [...prev, emptyObjection()])}
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-bold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  Add Objection
                </button>
              </div>

              {objections.map((obj, index) => (
                <div
                  key={obj.id}
                  className="flex flex-col gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-surface-elevated)] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--ink-muted)]">
                      Objection #{index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setObjections((prev) =>
                          prev.length > 1 ? prev.filter((item) => item.id !== obj.id) : [emptyObjection()],
                        )
                      }
                      aria-label={`Remove objection ${index + 1}`}
                      className="inline-flex size-9 items-center justify-center rounded-lg text-[var(--ink-subtle)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)]"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                  <input
                    type="text"
                    aria-label={`Doctor objection ${index + 1}`}
                    placeholder="Doctor objection (e.g., Why switch from my current brand?)"
                    value={obj.question}
                    onChange={(e) =>
                      setObjections((prev) =>
                        prev.map((item) =>
                          item.id === obj.id ? { ...item, question: e.target.value } : item,
                        ),
                      )
                    }
                    className={inputClass}
                  />
                  <textarea
                    rows={2}
                    aria-label={`Crisp reply ${index + 1}`}
                    placeholder="Crisp 1-sentence reply"
                    value={obj.reply}
                    onChange={(e) =>
                      setObjections((prev) =>
                        prev.map((item) =>
                          item.id === obj.id ? { ...item, reply: e.target.value } : item,
                        ),
                      )
                    }
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-medium text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent)] focus:outline-2 focus:outline-offset-0 focus:outline-[var(--accent-soft)]"
                  />
                </div>
              ))}
            </fieldset>
          </div>
        </div>
      </form>
    </dialog>
  )
}
