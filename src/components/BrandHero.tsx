import { useEffect, useRef, type ReactNode } from 'react'
import { useI18n } from '@/i18n'

/**
 * Custom architectural tile-grid & herringbone layout blueprint illustration.
 * Used across Login/Sign-Up, Subscription, and Offline FOSS status cards.
 */
export function BrandHero({
  eyebrow,
  title,
  subtitle,
  badge,
}: {
  eyebrow: string
  title: string
  subtitle: string
  badge?: ReactNode
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-ink-800 bg-ink-900 p-5 shadow-xs">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-clay-600 via-clay-500 to-meadow-600/80"
        aria-hidden="true"
      />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-clay-400">
              {eyebrow}
            </span>
            {badge}
          </div>
          <h2 className="text-lg font-bold leading-snug text-ink-100 break-words">{title}</h2>
          <p className="text-xs leading-relaxed text-ink-300 break-words">{subtitle}</p>
        </div>

        {/* Architectural tile layout blueprint with cut-tile highlights & dimension ticks */}
        <div dir="ltr" className="shrink-0 self-start sm:self-center">
          <svg
            viewBox="0 0 184 96"
            className="h-20 w-40"
            role="img"
            aria-hidden="true"
          >
          {/* Blueprint perimeter frame */}
          <rect
            x="16"
            y="18"
            width="152"
            height="66"
            rx="4"
            fill="var(--color-ink-850)"
            stroke="var(--color-ink-700)"
            strokeWidth="1.5"
          />

          {/* Row 1: full & offset rectangular tiles */}
          <rect
            x="21"
            y="23"
            width="44"
            height="17"
            rx="2"
            fill="var(--color-ink-900)"
            stroke="var(--color-ink-700)"
            strokeWidth="1.2"
          />
          <rect
            x="69"
            y="23"
            width="44"
            height="17"
            rx="2"
            fill="var(--color-clay-500)"
            fillOpacity="0.18"
            stroke="var(--color-clay-500)"
            strokeWidth="1.3"
          />
          <rect
            x="117"
            y="23"
            width="46"
            height="17"
            rx="2"
            fill="var(--color-ink-900)"
            stroke="var(--color-ink-700)"
            strokeWidth="1.2"
          />

          {/* Row 2: half-offset running bond with edge cuts */}
          <rect
            x="21"
            y="44"
            width="22"
            height="17"
            rx="2"
            fill="var(--color-clay-500)"
            fillOpacity="0.26"
            stroke="var(--color-clay-400)"
            strokeDasharray="3 2"
            strokeWidth="1.2"
          />
          <rect
            x="47"
            y="44"
            width="44"
            height="17"
            rx="2"
            fill="var(--color-ink-900)"
            stroke="var(--color-ink-700)"
            strokeWidth="1.2"
          />
          <rect
            x="95"
            y="44"
            width="44"
            height="17"
            rx="2"
            fill="var(--color-ink-900)"
            stroke="var(--color-ink-700)"
            strokeWidth="1.2"
          />
          <rect
            x="143"
            y="44"
            width="20"
            height="17"
            rx="2"
            fill="var(--color-clay-500)"
            fillOpacity="0.26"
            stroke="var(--color-clay-400)"
            strokeDasharray="3 2"
            strokeWidth="1.2"
          />

          {/* Row 3 */}
          <rect
            x="21"
            y="65"
            width="44"
            height="14"
            rx="2"
            fill="var(--color-ink-900)"
            stroke="var(--color-ink-700)"
            strokeWidth="1.2"
          />
          <rect
            x="69"
            y="65"
            width="44"
            height="14"
            rx="2"
            fill="var(--color-ink-900)"
            stroke="var(--color-ink-700)"
            strokeWidth="1.2"
          />
          <rect
            x="117"
            y="65"
            width="46"
            height="14"
            rx="2"
            fill="var(--color-meadow-600)"
            fillOpacity="0.18"
            stroke="var(--color-meadow-400)"
            strokeWidth="1.2"
          />

          {/* Dimension callout line */}
          <line x1="21" y1="10" x2="113" y2="10" stroke="var(--color-clay-400)" strokeWidth="1.4" />
          <line x1="21" y1="6" x2="21" y2="14" stroke="var(--color-clay-400)" strokeWidth="1.4" />
          <line x1="113" y1="6" x2="113" y2="14" stroke="var(--color-clay-400)" strokeWidth="1.4" />
          <circle cx="153" cy="10" r="2.2" fill="var(--color-meadow-400)" />
          </svg>
        </div>
      </div>
    </div>
  )
}

export function UserAvatar({ name, email }: { name?: string; email?: string }) {
  const source = (name?.trim() || email?.trim() || 'TP').toUpperCase()
  const parts = source.split(/[\s@._-]+/).filter(Boolean)
  const initials =
    parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}` : source.slice(0, 2)

  return (
    <span
      className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-clay-500/40 bg-clay-500/15 font-mono text-sm font-bold text-clay-400"
      aria-hidden="true"
    >
      {initials}
    </span>
  )
}

export function ModalSheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const { t } = useI18n()
  const dialogRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    dialogRef.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <div key={open ? `modal-open-${title}` : 'modal-closed'} className={open ? undefined : 'hidden'}>
      {open && (
        <div
          ref={dialogRef}
          tabIndex={-1}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 pt-[env(safe-area-inset-top)] backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onClick={onClose}
        >
          <div
            className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-ink-700 bg-ink-900 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl sm:pb-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-3 border-b border-ink-800 pb-3">
              <h2 className="min-w-0 flex-1 text-base font-bold text-ink-100 break-words">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={t('closeModalAria', { title })}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-ink-700 text-ink-300 hover:border-ink-600 hover:text-ink-100"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M4 4l8 8M12 4l-8 8" />
                </svg>
              </button>
            </div>
            {children}
          </div>
        </div>
      )}
    </div>
  )
}
