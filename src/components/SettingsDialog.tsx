import {
  Database,
  Download,
  Monitor,
  Moon,
  RotateCcw,
  Share,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { exportBackupJson, parseAndValidateBackup } from '../lib/backup.ts'
import type { MedCard, StorageEngine, ThemePreference } from '../types/medcard.ts'

interface SettingsDialogProps {
  open: boolean
  cards: MedCard[]
  engine: StorageEngine
  online: boolean
  swReady: boolean
  themePref: ThemePreference
  systemScheme: 'light' | 'dark'
  canInstall: boolean
  onInstallApp: () => Promise<void>
  onThemeChange: (pref: ThemePreference) => void
  onImportCards: (incoming: MedCard[], mode: 'merge' | 'replace') => Promise<number>
  onMergeSeedPack: () => Promise<number>
  onResetSamplesRequest: () => void
  onClearAllRequest: () => void
  onNotify: (text: string, tone?: 'success' | 'info') => void
  onClose: () => void
}

export function SettingsDialog({
  open,
  cards,
  engine,
  online,
  swReady,
  themePref,
  systemScheme,
  canInstall,
  onInstallApp,
  onThemeChange,
  onImportCards,
  onMergeSeedPack,
  onResetSamplesRequest,
  onClearAllRequest,
  onNotify,
  onClose,
}: SettingsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const titleId = useId()

  const [importError, setImportError] = useState<string | null>(null)
  const [pendingImport, setPendingImport] = useState<{
    cards: MedCard[]
    exportedAt?: string
    filename: string
  } | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      setImportError(null)
      setPendingImport(null)
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  // Fallback light-dismiss for browsers without <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return

    const handleClick = (event: MouseEvent) => {
      if (event.target !== dialog) return
      const rect = dialog.getBoundingClientRect()
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width
      if (!inside) dialog.close()
    }
    dialog.addEventListener('click', handleClick)
    return () => dialog.removeEventListener('click', handleClick)
  }, [])

  const handleExport = () => {
    const filename = exportBackupJson(cards)
    onNotify(`Exported ${cards.length} brand${cards.length === 1 ? '' : 's'} (${filename})`)
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null)
    setPendingImport(null)
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    try {
      const text = await file.text()
      const result = parseAndValidateBackup(text)
      if (!result.ok) {
        setImportError(result.error)
        return
      }
      setPendingImport({
        cards: result.cards,
        exportedAt: result.exportedAt,
        filename: file.name,
      })
    } catch {
      setImportError('Unable to read the selected file.')
    }
  }

  const handleConfirmImport = async (mode: 'merge' | 'replace') => {
    if (!pendingImport) return
    const total = await onImportCards(pendingImport.cards, mode)
    const actionLabel = mode === 'replace' ? 'Replaced portfolio' : 'Merged backup'
    setPendingImport(null)
    onNotify(`${actionLabel} — ${total} brand${total === 1 ? '' : 's'} saved`)
  }

  const themeOptions: { value: ThemePreference; label: string; sub?: string; icon: typeof Sun }[] = [
    {
      value: 'system',
      label: 'System',
      sub: systemScheme === 'dark' ? 'Currently dark' : 'Currently light',
      icon: Monitor,
    },
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
  ]

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby={titleId}
      className="medcard-dialog max-h-[88dvh]"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = ''
        onClose()
      }}
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
        <h1 id={titleId} className="text-lg font-extrabold tracking-tight text-[var(--ink)]">
          Settings &amp; Backup
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close Settings"
          className="inline-flex size-10 items-center justify-center rounded-xl text-[var(--ink-muted)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--ink)]"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      {/* Content */}
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 py-4">
        {/* 1. Theme (3-state control per Modern Web Guidance) */}
        <section aria-labelledby="settings-theme-heading">
          <h2
            id="settings-theme-heading"
            className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[var(--ink-subtle)]"
          >
            Appearance
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {themeOptions.map((opt) => {
              const Icon = opt.icon
              const active = themePref === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onThemeChange(opt.value)}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-center transition-colors ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)]'
                      : 'border-[var(--border)] bg-[var(--bg-surface-elevated)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Icon className="size-4.5" aria-hidden="true" />
                  <span className="text-xs font-bold leading-none">{opt.label}</span>
                  {opt.sub && (
                    <span className="text-[10px] font-medium opacity-80">{opt.sub}</span>
                  )}
                </button>
              )
            })}
          </div>
        </section>

        {/* 2. Backup & Restore */}
        <section aria-labelledby="settings-backup-heading" className="border-t border-[var(--border)] pt-4">
          <h2
            id="settings-backup-heading"
            className="mb-1 text-xs font-extrabold uppercase tracking-wider text-[var(--ink-subtle)]"
          >
            Backup &amp; Restore
          </h2>
          <p className="mb-3 text-xs leading-relaxed text-[var(--ink-muted)]">
            Save your entire brand list as a JSON file before changing phones.
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              id="export-backup-btn"
              onClick={handleExport}
              disabled={cards.length === 0}
              className="inline-flex h-12 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 text-xs font-bold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              <Download className="size-4 shrink-0" aria-hidden="true" />
              <span>Export Backup</span>
            </button>

            <button
              type="button"
              id="import-backup-btn"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-12 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--ink)] hover:bg-[var(--bg-surface-elevated)]"
            >
              <Upload className="size-4 shrink-0" aria-hidden="true" />
              <span>Import Backup</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="sr-only"
              aria-label="Choose MedCard JSON backup file"
            />
          </div>

          {importError && (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-red-300 bg-[var(--danger-bg)] px-3 py-2 text-xs font-semibold text-[var(--danger)]"
            >
              {importError}
            </div>
          )}

          {pendingImport && (
            <div className="mt-3 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] p-3">
              <p className="text-xs font-bold text-[var(--accent-soft-ink)]">
                Ready to import {pendingImport.cards.length} brand
                {pendingImport.cards.length === 1 ? '' : 's'} from &ldquo;{pendingImport.filename}&rdquo;
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleConfirmImport('merge')}
                  className="h-9 flex-1 rounded-lg bg-[var(--accent)] px-3 text-xs font-bold text-[var(--accent-ink)]"
                >
                  Merge (Keep Existing)
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmImport('replace')}
                  className="h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--danger)]"
                >
                  Replace All
                </button>
                <button
                  type="button"
                  onClick={() => setPendingImport(null)}
                  className="h-9 rounded-lg px-2 text-xs font-semibold text-[var(--ink-muted)]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>

        {/* 3. Offline & Install */}
        <section aria-labelledby="settings-offline-heading" className="border-t border-[var(--border)] pt-4">
          <h2
            id="settings-offline-heading"
            className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[var(--ink-subtle)]"
          >
            Offline &amp; Storage
          </h2>

          <div className="flex flex-col gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-surface-elevated)] p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-muted)]">
                <Database className="size-3.5" aria-hidden="true" />
                Local Storage
              </span>
              <span className="font-bold text-[var(--ink)] tabular-nums">
                {cards.length} brand{cards.length === 1 ? '' : 's'} · {engine}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-muted)]">
                {online ? (
                  <Wifi className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <WifiOff className="size-3.5 text-[var(--premium-ink)]" aria-hidden="true" />
                )}
                Connection
              </span>
              <span className="font-bold text-[var(--ink)]">
                {online ? 'Online' : 'Offline'} · {swReady ? 'Cached for offline' : 'PWA ready on build'}
              </span>
            </div>
          </div>

          {canInstall ? (
            <button
              type="button"
              onClick={onInstallApp}
              className="mt-2.5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] px-3 text-sm font-bold text-[var(--accent-soft-ink)]"
            >
              <Smartphone className="size-4" aria-hidden="true" />
              <span>Add MedCard to Home Screen</span>
            </button>
          ) : (
            <p className="mt-2.5 flex items-start gap-2 rounded-xl bg-[var(--bg-surface-elevated)] px-3 py-2 text-[11px] leading-relaxed text-[var(--ink-muted)]">
              <Share className="mt-0.5 size-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
              <span>
                To install offline: on Android Chrome tap <strong>⋮ → Add to Home screen</strong>; on iPhone Safari tap <strong>Share → Add to Home Screen</strong>.
              </span>
            </p>
          )}
        </section>

        {/* 4. Reset / Clear */}
        <section aria-labelledby="settings-data-heading" className="border-t border-[var(--border)] pt-4">
          <h2
            id="settings-data-heading"
            className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[var(--ink-subtle)]"
          >
            Manage Portfolio
          </h2>
          <div className="flex flex-col gap-2">
            <a
              href={`${import.meta.env.BASE_URL}semaglutide-india-2026.json`}
              download="semaglutide-india-2026.json"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] px-3 text-xs font-bold text-[var(--accent-soft-ink)] hover:opacity-90"
            >
              <Download className="size-4 shrink-0" aria-hidden="true" />
              <span>Download Semaglutide JSON (76 SKUs)</span>
            </a>
            <button
              type="button"
              id="merge-semaglutide-pack-btn"
              onClick={async () => {
                const total = await onMergeSeedPack()
                dialogRef.current?.close()
                onNotify(`All Semaglutide SKUs loaded (${total} total brands)`)
              }}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--ink)] hover:bg-[var(--bg-surface-elevated)]"
            >
              <Upload className="size-4 shrink-0" aria-hidden="true" />
              <span>Merge All Semaglutide SKUs (Keep Mine)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                dialogRef.current?.close()
                onResetSamplesRequest()
              }}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--ink)] hover:bg-[var(--bg-surface-elevated)]"
            >
              <RotateCcw className="size-4 shrink-0" aria-hidden="true" />
              <span>Reset to Semaglutide Pack (76 SKUs)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                dialogRef.current?.close()
                onClearAllRequest()
              }}
              disabled={cards.length === 0}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--danger)] hover:bg-[var(--danger-bg)] disabled:opacity-45"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              <span>Delete All Brands</span>
            </button>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-[var(--ink-subtle)]">
            Note: Semaglutide SKUs &amp; ₹ MRPs reflect publicly reported Indian pharmacy/company listings as of Dec 2026. Verify current batch MRP, CDSCO indication, and supply before detailing.
          </p>
        </section>
      </div>
    </dialog>
  )
}
