import { FilePlus2, Plus, SearchX } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'
import { BattlecardView } from './components/BattlecardView.tsx'
import { BrandFormModal } from './components/BrandFormModal.tsx'
import { BrandListItem } from './components/BrandListItem.tsx'
import { ConfirmDialog } from './components/ConfirmDialog.tsx'
import { SettingsDialog } from './components/SettingsDialog.tsx'
import { Toast, type ToastMessage } from './components/Toast.tsx'
import { TopBar } from './components/TopBar.tsx'
import { useMedCards } from './hooks/useMedCards.ts'
import { useOnlineStatus } from './hooks/useOnlineStatus.ts'
import { countByTherapyArea, filterCards, getTherapyAreas } from './lib/search.ts'
import {
  applyThemePreference,
  getSystemScheme,
  readStoredTheme,
  subscribeStorageTheme,
  subscribeSystemTheme,
  toggleQuickTheme,
} from './lib/theme.ts'
import type { MedCard, ThemePreference } from './types/medcard.ts'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function getCardIdFromHash(): string | null {
  const hash = window.location.hash
  const match = hash.match(/^#\/card\/(.+)$/)
  return match ? decodeURIComponent(match[1]) : null
}

type PendingConfirm =
  | { type: 'delete-card'; card: MedCard }
  | { type: 'reset-samples' }
  | { type: 'clear-all' }
  | null

export default function App() {
  const {
    cards,
    engine,
    loading,
    error,
    upsertCard,
    removeCard,
    importCards,
    mergeSeedPack,
    resetToSamples,
    clearAll,
  } = useMedCards()
  const online = useOnlineStatus()

  const [query, setQuery] = useState('')
  const [selectedArea, setSelectedArea] = useState('All')
  const [activeCardId, setActiveCardId] = useState<string | null>(() => getCardIdFromHash())

  const [formOpen, setFormOpen] = useState(false)
  const [formSession, setFormSession] = useState(0)
  const [editingCard, setEditingCard] = useState<MedCard | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm>(null)

  const [themePref, setThemePref] = useState<ThemePreference>(() => readStoredTheme())
  const [systemScheme, setSystemScheme] = useState<'light' | 'dark'>(() => getSystemScheme())

  const [toast, setToast] = useState<ToastMessage | null>(null)
  const toastTimerRef = useRef<number | null>(null)

  const [swReady, setSwReady] = useState(false)
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)

  const showToast = useCallback((text: string, tone: 'success' | 'info' = 'success') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current)
    }
    setToast({ id: Date.now(), text, tone })
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null)
      toastTimerRef.current = null
    }, 3200)
  }, [])

  // Register Workbox Service Worker for 100% offline usage
  useEffect(() => {
    if (import.meta.env.DEV) return
    const updateSW = registerSW({
      immediate: true,
      onOfflineReady() {
        setSwReady(true)
        showToast('Ready for offline use', 'info')
      },
      onNeedRefresh() {
        updateSW(true)
      },
    })
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then(() => setSwReady(true)).catch(() => {})
    }
  }, [showToast])

  // Capture standard beforeinstallprompt where supported
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e as BeforeInstallPromptEvent)
    }
    const installedHandler = () => setInstallPrompt(null)
    window.addEventListener('beforeinstallprompt', handler)
    window.addEventListener('appinstalled', installedHandler)
    return () => {
      window.removeEventListener('beforeinstallprompt', handler)
      window.removeEventListener('appinstalled', installedHandler)
    }
  }, [])

  // Sync theme with system preference and other tabs
  useEffect(() => {
    applyThemePreference(themePref)
    const unsubSystem = subscribeSystemTheme((scheme) => {
      setSystemScheme(scheme)
      if (readStoredTheme() === 'system') {
        applyThemePreference('system')
      }
    })
    const unsubStorage = subscribeStorageTheme((pref) => setThemePref(pref))
    return () => {
      unsubSystem()
      unsubStorage()
    }
  }, [themePref])

  // Sync hash navigation so mobile Back button returns from battlecard to list
  useEffect(() => {
    const onHashChange = () => {
      setActiveCardId(getCardIdFromHash())
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const openCard = (card: MedCard) => {
    const encoded = encodeURIComponent(card.id)
    window.location.hash = `#/card/${encoded}`
    setActiveCardId(card.id)
    window.scrollTo({ top: 0 })
  }

  const closeCard = () => {
    if (window.location.hash.startsWith('#/card/')) {
      if (window.history.length > 1) {
        window.history.back()
      } else {
        window.location.hash = ''
        setActiveCardId(null)
      }
    } else {
      setActiveCardId(null)
    }
  }

  const openAddForm = () => {
    setEditingCard(null)
    setFormSession((n) => n + 1)
    setFormOpen(true)
  }

  const openEditForm = (card: MedCard) => {
    setEditingCard(card)
    setFormSession((n) => n + 1)
    setFormOpen(true)
  }

  const handleSaveCard = async (card: MedCard) => {
    const isEdit = Boolean(editingCard)
    await upsertCard(card)
    showToast(isEdit ? `Updated ${card.brandName}` : `Added ${card.brandName}`)
  }

  const handleConfirmAction = async () => {
    if (!pendingConfirm) return
    const action = pendingConfirm
    setPendingConfirm(null)

    if (action.type === 'delete-card') {
      await removeCard(action.card.id)
      if (activeCardId === action.card.id) {
        window.location.hash = ''
        setActiveCardId(null)
      }
      showToast(`Deleted ${action.card.brandName}`, 'info')
    } else if (action.type === 'reset-samples') {
      await resetToSamples()
      setSelectedArea('All')
      setQuery('')
      window.location.hash = ''
      setActiveCardId(null)
      showToast('Restored all 76 Semaglutide SKUs')
    } else if (action.type === 'clear-all') {
      await clearAll()
      setSelectedArea('All')
      setQuery('')
      window.location.hash = ''
      setActiveCardId(null)
      showToast('All brand cards deleted', 'info')
    }
  }

  const handleQuickThemeToggle = () => {
    const next = toggleQuickTheme()
    setThemePref(next)
  }

  const handleThemeSelect = (pref: ThemePreference) => {
    applyThemePreference(pref)
    setThemePref(pref)
  }

  const handleInstallApp = async () => {
    if (!installPrompt) return
    await installPrompt.prompt()
    const result = await installPrompt.userChoice
    if (result.outcome === 'accepted') {
      setInstallPrompt(null)
      showToast('MedCard installed on home screen')
    }
  }

  const therapyAreas = useMemo(() => getTherapyAreas(cards), [cards])
  const areaCounts = useMemo(() => countByTherapyArea(cards), [cards])
  const effectiveArea =
    selectedArea !== 'All' &&
    !therapyAreas.some((a) => a.toLowerCase() === selectedArea.toLowerCase())
      ? 'All'
      : selectedArea

  const filteredResults = useMemo(
    () => filterCards(cards, query, effectiveArea),
    [cards, query, effectiveArea],
  )

  const activeCard = useMemo(
    () => (activeCardId ? cards.find((c) => c.id === activeCardId) ?? null : null),
    [cards, activeCardId],
  )

  const confirmDialogProps = useMemo(() => {
    if (!pendingConfirm) return null
    if (pendingConfirm.type === 'delete-card') {
      return {
        title: `Delete ${pendingConfirm.card.brandName}?`,
        message: 'This removes the brand card, competitor pricing, and objection replies from this device.',
        confirmLabel: 'Delete Brand',
        destructive: true,
      }
    }
    if (pendingConfirm.type === 'reset-samples') {
      return {
        title: 'Reset to Semaglutide 2026 pack?',
        message: 'Your current portfolio will be replaced with all 76 India Semaglutide SKU cards. Export a backup first if you want to keep your changes.',
        confirmLabel: 'Reset Pack',
        destructive: true,
      }
    }
    return {
      title: 'Delete all brand cards?',
      message: 'This permanently clears every card stored in MedCard on this phone. Export a JSON backup first if needed.',
      confirmLabel: 'Delete All',
      destructive: true,
    }
  }, [pendingConfirm])

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--ink)]">
      {activeCard ? (
        <BattlecardView
          card={activeCard}
          onBack={closeCard}
          onEdit={openEditForm}
          onDeleteRequest={(card) => setPendingConfirm({ type: 'delete-card', card })}
        />
      ) : (
        <div className="min-h-dvh pb-28">
          <TopBar
            query={query}
            onQueryChange={setQuery}
            therapyAreas={therapyAreas}
            selectedArea={effectiveArea}
            onSelectArea={setSelectedArea}
            areaCounts={areaCounts}
            online={online}
            onToggleTheme={handleQuickThemeToggle}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <main className="mx-auto w-full max-w-lg px-4 pt-3.5">
            {error && (
              <div
                role="alert"
                className="mb-3 rounded-xl border border-red-300 bg-[var(--danger-bg)] px-4 py-3 text-sm font-semibold text-[var(--danger)]"
              >
                {error}
              </div>
            )}

            {loading ? (
              <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading brands">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-28 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)]"
                  />
                ))}
              </div>
            ) : cards.length === 0 ? (
              <div className="mt-10 flex flex-col items-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-10 text-center">
                <FilePlus2 className="size-10 text-[var(--accent)]" aria-hidden="true" />
                <h2 className="mt-3 text-base font-extrabold text-[var(--ink)]">
                  Your pocket portfolio is empty
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">
                  Add your first brand card or import a JSON backup from Settings.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={openAddForm}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-sm font-bold text-[var(--accent-ink)]"
                  >
                    <Plus className="size-4" aria-hidden="true" />
                    Add Brand
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingConfirm({ type: 'reset-samples' })}
                    className="inline-flex h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-4 text-sm font-bold text-[var(--ink)]"
                  >
                    Load Sample Cards
                  </button>
                </div>
              </div>
            ) : filteredResults.length === 0 ? (
              <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-9 text-center">
                <SearchX className="size-9 text-[var(--ink-subtle)]" aria-hidden="true" />
                <h2 className="mt-3 text-base font-extrabold text-[var(--ink)]">
                  No matching brands
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">
                  Try searching another molecule, salt, or competitor name.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setSelectedArea('All')
                  }}
                  className="mt-4 inline-flex h-10 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-bold text-[var(--ink)]"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                <div className="mb-2.5 flex items-center justify-between px-0.5 text-xs font-semibold text-[var(--ink-subtle)]">
                  <span>
                    {filteredResults.length} brand{filteredResults.length === 1 ? '' : 's'}
                    {effectiveArea !== 'All' ? ` in ${effectiveArea}` : ''}
                  </span>
                  <span>Tap to open · Edit on right</span>
                </div>

                <div className="flex flex-col gap-3">
                  {filteredResults.map(({ card, matchedCompetitor }) => (
                    <BrandListItem
                      key={card.id}
                      card={card}
                      matchedCompetitor={matchedCompetitor}
                      onOpen={openCard}
                      onEdit={openEditForm}
                    />
                  ))}
                </div>
              </>
            )}
          </main>

          {/* Thumb-friendly Floating "+" Action Button */}
          <button
            type="button"
            id="add-brand-fab"
            onClick={openAddForm}
            aria-label="Add new brand card"
            style={{ boxShadow: 'var(--shadow-fab)' }}
            className="fab-safe fixed z-30 inline-flex h-14 min-w-14 items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-sm font-extrabold text-[var(--accent-ink)] transition-transform active:scale-95 hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <Plus className="size-6" aria-hidden="true" />
            <span className="pr-1">Add</span>
          </button>
        </div>
      )}

      {/* Modals & Notifications */}
      <BrandFormModal
        key={formSession}
        open={formOpen}
        initialCard={editingCard}
        existingAreas={therapyAreas}
        onSave={handleSaveCard}
        onClose={() => {
          setFormOpen(false)
          setEditingCard(null)
        }}
      />

      <SettingsDialog
        open={settingsOpen}
        cards={cards}
        engine={engine}
        online={online}
        swReady={swReady}
        themePref={themePref}
        systemScheme={systemScheme}
        canInstall={Boolean(installPrompt)}
        onInstallApp={handleInstallApp}
        onThemeChange={handleThemeSelect}
        onImportCards={importCards}
        onMergeSeedPack={mergeSeedPack}
        onResetSamplesRequest={() => setPendingConfirm({ type: 'reset-samples' })}
        onClearAllRequest={() => setPendingConfirm({ type: 'clear-all' })}
        onNotify={showToast}
        onClose={() => setSettingsOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(confirmDialogProps)}
        title={confirmDialogProps?.title ?? ''}
        message={confirmDialogProps?.message ?? ''}
        confirmLabel={confirmDialogProps?.confirmLabel ?? 'Confirm'}
        destructive={confirmDialogProps?.destructive}
        onConfirm={handleConfirmAction}
        onCancel={() => setPendingConfirm(null)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}
