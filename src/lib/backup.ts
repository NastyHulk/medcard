import type { Competitor, MedCard, MedCardBackup, Objection } from '../types/medcard.ts'
import { createId } from './id.ts'

export function buildBackupPayload(cards: MedCard[]): MedCardBackup {
  return {
    app: 'MedCard',
    version: 1,
    exportedAt: new Date().toISOString(),
    cards,
  }
}

export function exportBackupJson(cards: MedCard[]): string {
  const payload = buildBackupPayload(cards)
  const json = JSON.stringify(payload, null, 2)
  const dateStamp = new Date().toISOString().slice(0, 10)
  const filename = `medcard-backup-${dateStamp}.json`

  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
  return filename
}

export type BackupParseResult =
  | { ok: true; cards: MedCard[]; exportedAt?: string }
  | { ok: false; error: string }

function toOptionalPositiveNumber(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined
  const num = Number(value)
  if (!Number.isFinite(num) || num <= 0) return undefined
  return num
}

function normalizeCompetitor(raw: unknown, index: number): Competitor | null {
  if (!raw || typeof raw !== 'object') return null
  const c = raw as Record<string, unknown>
  const brandName = typeof c.brandName === 'string' ? c.brandName.trim() : ''
  const mrp = Number(c.mrp)
  if (!brandName || !Number.isFinite(mrp) || mrp < 0) return null

  return {
    id: typeof c.id === 'string' && c.id.trim() ? c.id.trim() : createId(),
    brandName,
    manufacturer: typeof c.manufacturer === 'string' && c.manufacturer.trim() ? c.manufacturer.trim() : undefined,
    packSize: typeof c.packSize === 'string' ? c.packSize.trim() : '',
    packUnits: toOptionalPositiveNumber(c.packUnits),
    mrp,
    ourEdge: typeof c.ourEdge === 'string' ? c.ourEdge.trim() : `Competitor #${index + 1}`,
  }
}

function normalizeObjection(raw: unknown): Objection | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const question = typeof o.question === 'string' ? o.question.trim() : ''
  const reply = typeof o.reply === 'string' ? o.reply.trim() : ''
  if (!question || !reply) return null

  return {
    id: typeof o.id === 'string' && o.id.trim() ? o.id.trim() : createId(),
    question,
    reply,
  }
}

export function parseAndValidateBackup(rawText: string): BackupParseResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return { ok: false, error: 'This file is not valid JSON. Please choose a MedCard backup file.' }
  }

  // Allow either wrapped { app: 'MedCard', cards: [...] } or a bare array of cards
  const rawCards = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).cards)
      ? ((parsed as Record<string, unknown>).cards as unknown[])
      : null

  if (!rawCards) {
    return { ok: false, error: 'Backup format not recognized. Expected a JSON file containing a "cards" list.' }
  }

  if (rawCards.length === 0) {
    return { ok: false, error: 'The selected backup file contains zero brand cards.' }
  }

  const now = new Date().toISOString()
  const cards: MedCard[] = []

  for (let i = 0; i < rawCards.length; i += 1) {
    const item = rawCards[i]
    if (!item || typeof item !== 'object') {
      return { ok: false, error: `Card entry #${i + 1} is invalid.` }
    }
    const r = item as Record<string, unknown>
    const brandName = typeof r.brandName === 'string' ? r.brandName.trim() : ''
    const molecule = typeof r.molecule === 'string' ? r.molecule.trim() : ''
    const mrp = Number(r.mrp)

    if (!brandName) {
      return { ok: false, error: `Card #${i + 1} is missing a Brand Name.` }
    }
    if (!molecule) {
      return { ok: false, error: `Card "${brandName}" is missing a Molecule / Composition.` }
    }
    if (!Number.isFinite(mrp) || mrp < 0) {
      return { ok: false, error: `Card "${brandName}" has an invalid MRP.` }
    }

    const usps = Array.isArray(r.usps)
      ? r.usps.filter((u): u is string => typeof u === 'string' && u.trim().length > 0).map((u) => u.trim())
      : []

    const competitors = Array.isArray(r.competitors)
      ? r.competitors.map((c, idx) => normalizeCompetitor(c, idx)).filter((c): c is Competitor => c !== null)
      : []

    const objections = Array.isArray(r.objections)
      ? r.objections.map((o) => normalizeObjection(o)).filter((o): o is Objection => o !== null)
      : []

    cards.push({
      id: typeof r.id === 'string' && r.id.trim() ? r.id.trim() : createId(),
      brandName,
      molecule,
      strength: typeof r.strength === 'string' ? r.strength.trim() : '',
      packSize: typeof r.packSize === 'string' ? r.packSize.trim() : '',
      packUnits: toOptionalPositiveNumber(r.packUnits),
      mrp,
      therapyArea: typeof r.therapyArea === 'string' && r.therapyArea.trim() ? r.therapyArea.trim() : 'General',
      dosage: typeof r.dosage === 'string' ? r.dosage.trim() : '',
      indication: typeof r.indication === 'string' ? r.indication.trim() : '',
      usps,
      competitors,
      objections,
      createdAt: typeof r.createdAt === 'string' && r.createdAt ? r.createdAt : now,
      updatedAt: typeof r.updatedAt === 'string' && r.updatedAt ? r.updatedAt : now,
    })
  }

  const exportedAt =
    parsed && typeof parsed === 'object' && !Array.isArray(parsed) && typeof (parsed as Record<string, unknown>).exportedAt === 'string'
      ? ((parsed as Record<string, unknown>).exportedAt as string)
      : undefined

  return { ok: true, cards, exportedAt }
}
