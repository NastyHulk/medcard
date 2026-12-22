import { CheckCircle2, Info, X } from 'lucide-react'

export interface ToastMessage {
  id: number
  text: string
  tone?: 'success' | 'info'
}

interface ToastProps {
  toast: ToastMessage | null
  onDismiss: () => void
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null

  const Icon = toast.tone === 'info' ? Info : CheckCircle2

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 bottom-24 z-50 mx-auto flex max-w-sm items-center gap-2.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-sm font-semibold text-[var(--ink)] shadow-xl"
    >
      <Icon
        className={`size-4.5 shrink-0 ${
          toast.tone === 'info' ? 'text-[var(--ink-muted)]' : 'text-emerald-600 dark:text-emerald-400'
        }`}
        aria-hidden="true"
      />
      <span className="min-w-0 flex-1">{toast.text}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-subtle)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--ink)]"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}
