export const DEFAULT_THERAPY_AREAS = [
  'Diabetes Pens',
  'Obesity Pens',
  'Reusable Pen',
  'Vials',
  'Oral',
] as const

export interface Competitor {
  id: string
  brandName: string
  manufacturer?: string
  packSize: string
  packUnits?: number
  mrp: number
  ourEdge: string
}

export interface Objection {
  id: string
  question: string
  reply: string
}

export interface MedCard {
  id: string
  brandName: string
  molecule: string
  strength: string
  packSize: string
  packUnits?: number
  mrp: number
  therapyArea: string
  dosage: string
  indication: string
  usps: string[]
  competitors: Competitor[]
  objections: Objection[]
  createdAt: string
  updatedAt: string
}

export interface MedCardBackup {
  app: 'MedCard'
  version: 1
  exportedAt: string
  cards: MedCard[]
}

export type ThemePreference = 'system' | 'light' | 'dark'
export type StorageEngine = 'IndexedDB' | 'localStorage'
