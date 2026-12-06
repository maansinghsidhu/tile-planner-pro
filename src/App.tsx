import { useEffect, useState } from 'react'
import { useHashRoute, type Route } from '@/lib/router'
import { useProject } from '@/state/ProjectContext'
import { useAuth } from '@/auth/AuthContext'
import { usePreferences } from '@/state/PreferencesContext'
import { triggerHaptic } from '@/lib/haptics'
import { consumeNativeLaunchRoute, useI18n, type MessageKey } from '@/i18n'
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

const TABS: { route: Route; labelKey: MessageKey; icon: string }[] = [
  {
    route: 'calculator',
    labelKey: 'navCalculate',
    icon: 'M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z',
  },
  {
    route: 'layout',
    labelKey: 'navLayout',
    icon: 'M3 5h18v14H3V5Zm2 2v10h14V7H5Zm3 2h8v2H8V9Zm0 4h5v2H8v-2Z',
  },
  {
    route: 'materials',
    labelKey: 'navMaterials',
    icon: 'M12 3 3 8v13h18V8l-9-5Zm0 2.3L18.2 8.7 12 13.4 5.8 8.7 12 5.3ZM5 10.2l6 3.9V19H5v-8.8Zm7 3.9 6-3.9V19h-6v-4.9Z',
  },
  {
    route: 'whatif',
    labelKey: 'navWhatIf',
    icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm1 4v5.6l4 2.3-1 1.7-5-2.9V7h2Z',
  },
  {
    route: 'camera',
    labelKey: 'navCamera',
    icon: 'M4 6h4l2-2h4l2 2h4v13H4V6Zm8 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  },
  {
    route: 'studio',
    labelKey: 'navStudio',
    icon: 'M12 2 9.8 8.8 3 11l6.8 2.2L12 20l2.2-6.8L21 11l-6.8-2.2L12 2Z',
  },
  {
    route: 'advisor',
    labelKey: 'navAdvisor',
    icon: 'M12 3a9 9 0 0 0-9 9v4a3 3 0 0 0 3 3h2v4h4v-4h2a3 3 0 0 0 3-3v-4a9 9 0 0 0-9-9Zm-4 9H7v-2h1v2Zm0-4H7V6h1v2Zm5 4h-1v-2h1v2Zm0-4h-1V6h1v2Z',
  },
  {
    route: 'projects',
    labelKey: 'navProjects',
    icon: 'M3 5h18v4H3V5Zm0 6h18v8H3v-8Zm3 2v4h2v-4H6Z',
  },
  {
    route: 'account',
    labelKey: 'navSettings',
    icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4 0-8 2-8 5v1h16v-1c0-3-4-5-8-5Z',
  },
]

const MOBILE_TABS = ['calculator', 'layout', 'camera', 'studio', 'account'] as const

const PAGE_TITLE_KEYS: Record<Route, MessageKey> = {
  calculator: 'navCalculate',
  layout: 'navLayout',
  materials: 'navMaterials',
  whatif: 'navWhatIf',
  camera: 'navCamera',
  studio: 'studioTitle',
  advisor: 'advisorTitle',
  projects: 'navProjects',
  account: 'navSettings',
  login: 'signInCardTitle',
  subscription: 'studioProName',
}

export default function App() {
  const [route, navigate] = useHashRoute()
  const { project, result, setUnits } = useProject()
  const { user, flavor, tierPreview } = useAuth()
  const { hapticsEnabled } = usePreferences()
  const { t } = useI18n()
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

  useEffect(() => {
    void consumeNativeLaunchRoute().then((launchRoute) => {
      if (
        launchRoute === 'calculator' ||
        launchRoute === 'layout' ||
        launchRoute === 'camera' ||
        launchRoute === 'account'
      ) {
        navigate(launchRoute)
      }
    })
    // Run once on mount to apply cold-start Android App Shortcut routes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const tiles = result.totals.tiles
  const visibleTabs = flavor === 'foss' ? TABS.filter((tab) => tab.route !== 'studio' && tab.route !== 'advisor') : TABS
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
            className="flex min-w-0 shrink-0 items-center gap-2 text-start"
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-clay-500 text-white shadow-xs">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M3 3h8v8H3V3Zm10 0h8v8h-8V3ZM3 13h8v8H3v-8Zm10 0h8v8h-8v-8Z" />
              </svg>
            </span>
            <span className="leading-tight">
              <span className="block whitespace-nowrap font-mono text-sm font-bold tracking-tight text-ink-100">
                {t('appName')}
              </span>
              <span className="hidden whitespace-nowrap font-mono text-[10px] font-semibold uppercase tracking-widest text-clay-400 sm:block">
                {t('brandSubtitle')}
              </span>
            </span>
          </button>

          <div className="ms-auto flex items-center gap-2">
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
                  {u === 'imperial' ? t('unitImperialShort') : t('unitMetricShort')}
                </button>
              ))}
            </div>

            {flavor === 'play' && tierPreview === 'free' && (
              <Badge tone="neutral" className="hidden sm:inline-flex">
                {t('freePreviewBadge')}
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
              {visibleTabs.map((tab) => {
                const isActive =
                  route === tab.route ||
                  (tab.route === 'account' && (route === 'login' || route === 'subscription'))
                return (
                  <button
                    key={tab.route}
                    type="button"
                    onClick={() => navigate(tab.route)}
                    aria-current={isActive ? 'page' : undefined}
                    data-testid={`nav-${tab.route}`}
                    className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-ink-800 text-ink-100'
                        : 'text-ink-400 hover:text-ink-200'
                    }`}
                  >
                    {t(tab.labelKey)}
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
                id="toggle-results"
                className="btn btn-primary no-print w-full lg:hidden"
                data-testid="toggle-results"
                onClick={() => setShowResults((v) => !v)}
              >
                {showResults ? t('hideResultsBtn') : t('showResultsBtn', { tiles })}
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
            const tab = TABS.find((item) => item.route === tabRoute)!
            const active =
              route === tab.route ||
              (tab.route === 'account' && (route === 'login' || route === 'subscription'))
            return (
              <button
                key={tab.route}
                type="button"
                onClick={() => navigate(tab.route)}
                aria-current={active ? 'page' : undefined}
                data-testid={`nav-mobile-${tab.route}`}
                className={`flex flex-col items-center gap-0.5 px-1 py-2.5 text-[10px] font-semibold transition-colors ${
                  active ? 'text-clay-400' : 'text-ink-400'
                }`}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d={tab.icon} />
                </svg>
                <span className="max-w-full truncate">{t(tab.labelKey)}</span>
              </button>
            )
          })}
        </div>
      </nav>

      {/* Legal modal accessible from Subscription screen */}
      <ModalSheet
        open={legalDoc !== null}
        title={legalDoc === 'privacy' ? t('privacyPolicyBtn') : t('termsOfServiceBtn')}
        onClose={() => setLegalDoc(null)}
      >
        {legalDoc === 'privacy' ? (
          <div className="space-y-3 text-xs leading-relaxed text-ink-200">
            <p>
              <strong>{t('privacyDetail1Label')}</strong> {t('privacyDetail1Body')}
            </p>
            <p>
              <strong>{t('privacyDetail2Label')}</strong> {t('privacyDetail2Body')}
            </p>
            <p>
              <strong>{t('privacyDetail4Label')}</strong> {t('privacyDetail4BodyPrefix')}
              <strong>{t('privacyDetail4BodyPath')}</strong>.
            </p>
          </div>
        ) : (
          <div className="space-y-3 text-xs leading-relaxed text-ink-200">
            <p>
              <strong>{t('termsDetail1Label')}</strong> {t('termsDetail1Body')}
            </p>
            <p>
              <strong>{t('termsSubsLabel')}</strong> {t('termsSubsBody')}
            </p>
          </div>
        )}
      </ModalSheet>

      <h1 className="sr-only">{t('appNameFull')}</h1>
      <span className="sr-only">{t(PAGE_TITLE_KEYS[route])}</span>
    </div>
  )
}
