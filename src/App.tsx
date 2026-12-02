import { useEffect, useState } from 'react'
import { useHashRoute, type Route } from '@/lib/router'
import { useProject } from '@/state/ProjectContext'
import { useAuth } from '@/auth/AuthContext'
import { usePreferences } from '@/state/PreferencesContext'
import { triggerHaptic } from '@/lib/haptics'
import { Badge } from '@/components/ui'
import { ModalSheet } from '@/components/BrandHero'
import { CalculatorPage } from '@/pages/Calculator'
import { LayoutPage } from '@/pages/Layout'
import { MaterialsPage } from '@/pages/Materials'
import { WhatIfPage } from '@/pages/WhatIf'
import { StudioPage } from '@/pages/Studio'
import { AdvisorPage } from '@/pages/Advisor'
import { CameraPage } from '@/pages/Camera'
import { ProjectsPage } from '@/pages/Projects'
import { AccountPage } from '@/pages/Account'
import { LoginPage } from '@/pages/Login'
import { SubscriptionPage } from '@/pages/Subscription'

const TABS: { route: Route; label: string; icon: string }[] = [
  {
    route: 'calculator',
    label: 'Calculate',
    icon: 'M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z',
  },
  {
    route: 'layout',
    label: 'Layout',
    icon: 'M3 5h18v14H3V5Zm2 2v10h14V7H5Zm3 2h8v2H8V9Zm0 4h5v2H8v-2Z',
  },
  {
    route: 'materials',
    label: 'Materials',
    icon: 'M12 3 3 8v13h18V8l-9-5Zm0 2.3L18.2 8.7 12 13.4 5.8 8.7 12 5.3ZM5 10.2l6 3.9V19H5v-8.8Zm7 3.9 6-3.9V19h-6v-4.9Z',
  },
  {
    route: 'whatif',
    label: 'What if',
    icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm1 4v5.6l4 2.3-1 1.7-5-2.9V7h2Z',
  },
  {
    route: 'camera',
    label: 'Camera',
    icon: 'M4 6h4l2-2h4l2 2h4v13H4V6Zm8 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  },
  {
    route: 'studio',
    label: 'Studio',
    icon: 'M12 2 9.8 8.8 3 11l6.8 2.2L12 20l2.2-6.8L21 11l-6.8-2.2L12 2Z',
  },
  {
    route: 'advisor',
    label: 'Advisor',
    icon: 'M12 3a9 9 0 0 0-9 9v4a3 3 0 0 0 3 3h2v4h4v-4h2a3 3 0 0 0 3-3v-4a9 9 0 0 0-9-9Zm-4 9H7v-2h1v2Zm0-4H7V6h1v2Zm5 4h-1v-2h1v2Zm0-4h-1V6h1v2Z',
  },
  {
    route: 'projects',
    label: 'Projects',
    icon: 'M3 5h18v4H3V5Zm0 6h18v8H3v-8Zm3 2v4h2v-4H6Z',
  },
  {
    route: 'account',
    label: 'Settings',
    icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4 0-8 2-8 5v1h16v-1c0-3-4-5-8-5Z',
  },
]

const MOBILE_TABS = ['calculator', 'layout', 'camera', 'studio', 'account'] as const

const PAGE_TITLES: Record<Route, string> = {
  calculator: 'Calculate',
  layout: 'Layout',
  materials: 'Materials',
  whatif: 'What if',
  camera: 'Camera',
  studio: 'The Studio',
  advisor: 'The advisor',
  projects: 'Projects',
  account: 'Settings',
  login: 'Sign in',
  subscription: 'Studio Pro Plan',
}

export default function App() {
  const [route, navigate] = useHashRoute()
  const { project, result, setUnits } = useProject()
  const { user, flavor, tierPreview } = useAuth()
  const { hapticsEnabled } = usePreferences()
  const [showResults, setShowResults] = useState(false)
  const [shownRoute, setShownRoute] = useState(route)
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null)

  if (route !== shownRoute) {
    setShownRoute(route)
    setShowResults(false)
  }

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [route])

  const tiles = result.totals.tiles
  const visibleTabs = flavor === 'foss' ? TABS.filter((t) => t.route !== 'studio' && t.route !== 'advisor') : TABS
  const visibleMobileTabs =
    flavor === 'foss'
      ? (['calculator', 'layout', 'camera', 'projects', 'account'] as const)
      : MOBILE_TABS

  return (
    <div className="min-h-dvh">
      {/* header */}
      <header className="no-print sticky top-0 z-30 border-b border-ink-800 bg-ink-900/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] py-3">
          <button
            type="button"
            onClick={() => navigate('calculator')}
            className="flex min-w-0 shrink-0 items-center gap-2 text-left"
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-clay-500 text-white shadow-xs">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M3 3h8v8H3V3Zm10 0h8v8h-8V3ZM3 13h8v8H3v-8Zm10 0h8v8h-8v-8Z" />
              </svg>
            </span>
            <span className="leading-tight">
              <span className="block whitespace-nowrap font-mono text-sm font-bold tracking-tight text-ink-100">
                Tile Planner
              </span>
              <span className="hidden whitespace-nowrap font-mono text-[10px] font-semibold uppercase tracking-widest text-clay-400 sm:block">
                Blueprint Pro
              </span>
            </span>
          </button>

          <div className="ml-auto flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-ink-700 bg-ink-850 p-0.5">
              {(['imperial', 'metric'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => {
                    triggerHaptic(hapticsEnabled)
                    setUnits(u)
                  }}
                  aria-pressed={project.units === u}
                  data-testid={u === 'imperial' ? 'unit-imperial' : 'unit-metric'}
                  className={`rounded-md px-3 py-2 text-sm font-semibold transition-colors ${
                    project.units === u
                      ? 'bg-ink-700 text-ink-100'
                      : 'text-ink-400 hover:text-ink-200'
                  }`}
                >
                  {u === 'imperial' ? 'ft/in' : 'm/mm'}
                </button>
              ))}
            </div>

            {flavor === 'play' && tierPreview === 'free' && (
              <Badge tone="neutral" className="hidden sm:inline-flex">
                Free preview
              </Badge>
            )}
            {user && (
              <button
                type="button"
                onClick={() => navigate('account')}
                className="hidden max-w-36 sm:inline-flex"
              >
                <Badge tone="good">
                  <span className="min-w-0 truncate">{user.email}</span>
                </Badge>
              </button>
            )}

            {/* desktop nav */}
            <nav className="hidden flex-wrap items-center gap-1 md:flex">
              {visibleTabs.map((t) => {
                const isActive =
                  route === t.route ||
                  (t.route === 'account' && (route === 'login' || route === 'subscription'))
                return (
                  <button
                    key={t.route}
                    type="button"
                    onClick={() => navigate(t.route)}
                    aria-current={isActive ? 'page' : undefined}
                    data-testid={`nav-${t.route}`}
                    className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-ink-800 text-ink-100'
                        : 'text-ink-400 hover:text-ink-200'
                    }`}
                  >
                    {t.label}
                  </button>
                )
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* content */}
      <main className="mx-auto max-w-6xl px-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pb-[calc(7rem+env(safe-area-inset-bottom))] pt-4 md:pb-12">
        {route === 'calculator' && (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
            <div className="space-y-3">
              <CalculatorPage onNavigate={(r: string) => navigate(r as Route)} />
            </div>
            <div className="space-y-3">
              <button
                type="button"
                className="btn btn-primary no-print w-full lg:hidden"
                data-testid="toggle-results"
                onClick={() => setShowResults((v) => !v)}
              >
                {showResults ? 'Hide results' : `Show results (${tiles} tiles)`}
              </button>
              <div className={showResults ? 'block' : 'hidden lg:block'}>
                <MaterialsPage onNavigate={(r: string) => navigate(r as Route)} />
              </div>
            </div>
          </div>
        )}

        {route === 'layout' && <LayoutPage onNavigate={(r: string) => navigate(r as Route)} />}
        {route === 'materials' && <MaterialsPage onNavigate={(r: string) => navigate(r as Route)} />}
        {route === 'whatif' && <WhatIfPage onNavigate={(r: string) => navigate(r as Route)} />}
        {route === 'camera' && <CameraPage onNavigate={(r: string) => navigate(r as Route)} />}
        {route === 'studio' && <StudioPage onNavigate={(r: string) => navigate(r as Route)} />}
        {route === 'advisor' && <AdvisorPage onNavigate={(r: string) => navigate(r as Route)} />}
        {route === 'projects' && <ProjectsPage onNavigate={(r: string) => navigate(r as Route)} />}
        {route === 'account' && <AccountPage onNavigate={navigate} />}
        {route === 'login' && <LoginPage onNavigate={navigate} />}
        {route === 'subscription' && (
          <SubscriptionPage onNavigate={navigate} onOpenLegal={(doc) => setLegalDoc(doc)} />
        )}
      </main>

      {/* mobile bottom nav */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-ink-800 bg-ink-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="grid grid-cols-5">
          {visibleMobileTabs.map((tabRoute) => {
            const t = TABS.find((item) => item.route === tabRoute)!
            const active =
              route === t.route ||
              (t.route === 'account' && (route === 'login' || route === 'subscription'))
            return (
              <button
                key={t.route}
                type="button"
                onClick={() => navigate(t.route)}
                aria-current={active ? 'page' : undefined}
                data-testid={`nav-mobile-${t.route}`}
                className={`flex flex-col items-center gap-0.5 px-1 py-2.5 text-[10px] font-semibold transition-colors ${
                  active ? 'text-clay-400' : 'text-ink-400'
                }`}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d={t.icon} />
                </svg>
                <span className="max-w-full truncate">{t.label}</span>
              </button>
            )
          })}
        </div>
      </nav>

      {/* Legal modal accessible from Subscription screen */}
      <ModalSheet
        open={legalDoc !== null}
        title={legalDoc === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
        onClose={() => setLegalDoc(null)}
      >
        {legalDoc === 'privacy' ? (
          <div className="space-y-3 text-xs leading-relaxed text-ink-200">
            <p>
              <strong>Local-first calculator:</strong> All tile counts, layout plans, cut lists,
              PDF sheets, and saved jobs work completely offline on your device.
            </p>
            <p>
              <strong>Optional Cloud Sync:</strong> When you sign in, only your email, display
              name, saved projects, and supplier price overrides are stored in an isolated Firebase
              database dedicated solely to Tile Planner Pro.
            </p>
            <p>
              <strong>Account deletion:</strong> Delete your account and cloud data anytime from{' '}
              <strong>Settings → Account &amp; Cloud Sync → Delete account</strong>.
            </p>
          </div>
        ) : (
          <div className="space-y-3 text-xs leading-relaxed text-ink-200">
            <p>
              <strong>Field estimating guide:</strong> Tile Planner Pro provides layout counts, cut
              lists, mortar/grout quantities, and dated price guides. Always verify box counts,
              dye lots, and supplier quotes before ordering.
            </p>
            <p>
              <strong>Subscriptions:</strong> Plans renew via Google Play unless cancelled in Google
              Play Subscriptions. Lifetime Studio is a single one-time purchase.
            </p>
          </div>
        )}
      </ModalSheet>

      <h1 className="sr-only">Tile Planner Pro</h1>
      <span className="sr-only">{PAGE_TITLES[route]}</span>
    </div>
  )
}
