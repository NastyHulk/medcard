import type { MedCard } from '../types/medcard.ts'
import semaglutideBackup from './semaglutide-india-2026.json'

export const LEGACY_V1_SEED_IDS = new Set([
  'seed-telmiva-am',
  'seed-glimex-m2',
  'seed-panzen-dsr',
])

export const LEGACY_V2_SUPERSEDED_IDS = new Set([
  'sema-rybelsus-oral',
  'sema-obeda-oral',
])

export function createSeedCards(): MedCard[] {
  return (semaglutideBackup.cards as MedCard[]).map((c) => ({
    ...c,
    usps: [...c.usps],
    competitors: c.competitors.map((comp) => ({ ...comp })),
    objections: c.objections.map((obj) => ({ ...obj })),
  }))
}
