import { Moon, Search, Settings, Sun, WifiOff, X } from 'lucide-react'
import { useRef } from 'react'

interface TopBarProps {
  query: string
  onQueryChange: (value: string) => void
  therapyAreas: string[]
  selectedArea: string
  onSelectArea: (area: string) => void
  areaCounts: Record<string, number>
  online: boolean
  onToggleTheme: () => void
  onOpenSettings: () => void
}

export function TopBar({
  query,
  onQueryChange,
  therapyAreas,
  selectedArea,
  onSelectArea,
  areaCounts,
  online,
  onToggleTheme,
  onOpenSettings,
}: TopBarProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  const handleClear = () => {
    onQueryChange('')
    inputRef.current?.focus()
  }

  return (
    <header
      className="safe-top sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg-header)] backdrop-blur-md"
    >
      <div className="mx-auto w-full max-w-lg px-4 pt-3 pb-2.5">
        {/* Top Row: Wordmark + Quick Actions */}
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src={`${import.meta.env.BASE_URL}icons/favicon.svg`}
              alt=""
              width={32}
              height={32}
              className="size-8 shrink-0 rounded-lg"
            />
            <div className="min-w-0">
              <h1 className="text-[1.15rem] font-extrabold leading-none tracking-tight text-[var(--ink)]">
                MedCard
              </h1>
              <div className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-[var(--ink-subtle)]">
                {online ? (
                  <>
                    <span
                      className="size-1.5 rounded-full bg-emerald-500"
                      aria-hidden="true"
                    />
                    <span>Offline ready</span>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--premium-ink)]">
                    <WifiOff className="size-3" aria-hidden="true" />
                    Offline mode
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              id="theme-quick-toggle"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex size-11 items-center justify-center rounded-xl text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <span className="theme-icon-to-dark" aria-hidden="true">
                <Moon className="size-5" />
              </span>
              <span className="theme-icon-to-light" aria-hidden="true">
                <Sun className="size-5" />
              </span>
            </button>

            <button
              type="button"
              id="open-settings-btn"
              onClick={onOpenSettings}
              aria-label="Open Settings"
              className="inline-flex size-11 items-center justify-center rounded-xl text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <Settings className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Sticky Search Input */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-[var(--ink-subtle)]"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            id="brand-search-input"
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search brand, molecule, or competitor…"
            aria-label="Search by brand name, molecule, or competitor"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] pl-10 pr-11 text-[0.95rem] font-medium text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent)] focus:outline-2 focus:outline-offset-0 focus:outline-[var(--accent-soft)] [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear search"
              className="absolute right-0.5 top-1/2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--ink)]"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Horizontal Scrollable Therapy Chips */}
      <nav
        aria-label="Filter by therapy area"
        className="chip-scroller mx-auto w-full max-w-lg px-4 pb-2.5"
      >
        <div className="flex w-max items-center gap-2">
          {['All', ...therapyAreas].map((area) => {
            const key = area.toLowerCase()
            const isSelected = selectedArea.toLowerCase() === key
            const count = areaCounts[key] ?? 0
            return (
              <button
                key={area}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectArea(area)}
                className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                  isSelected
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'border-[var(--border)] bg-[var(--bg-surface)] text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                }`}
              >
                <span>{area}</span>
                {count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none tabular-nums ${
                      isSelected
                        ? 'bg-white/22 text-[var(--accent-ink)]'
                        : 'bg-[var(--bg-surface-elevated)] text-[var(--ink-subtle)]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </nav>
    </header>
  )
}
