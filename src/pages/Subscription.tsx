import { useEffect, useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { usePreferences } from '@/state/PreferencesContext'
import { triggerHaptic } from '@/lib/haptics'
import { buyStudio, connectStore, restoreStudio, studioProduct } from '@/lib/billing/verify'
import type { Route } from '@/lib/router'
import { useI18n } from '@/i18n'
import { BrandHero } from '@/components/BrandHero'
import { Badge, Callout, Card } from '@/components/ui'

interface ComparisonRow {
  feature: string
  free: string
  pro: string
}

export function SubscriptionPage({
  onNavigate,
  onOpenLegal,
}: {
  onNavigate: (r: Route) => void
  onOpenLegal: (doc: 'privacy' | 'terms') => void
}) {
  const { flavor, user, entitlement, refreshEntitlement } = useAuth()
  const { hapticsEnabled } = usePreferences()
  const { t } = useI18n()
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly' | 'lifetime'>('yearly')
  const [storePrice, setStorePrice] = useState<string | null>(null)
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const isPro = entitlement.cloudAI && entitlement.studio

  const featureRows: ComparisonRow[] = [
    { feature: t('featRow1'), free: t('includedLabel'), pro: t('includedLabel') },
    { feature: t('featRow2'), free: t('includedLabel'), pro: t('includedLabel') },
    { feature: t('featRow3'), free: t('includedLabel'), pro: t('includedLabel') },
    { feature: t('featRow4'), free: t('includedLabel'), pro: t('includedLabel') },
    { feature: t('featRow5'), free: t('includedLabel'), pro: t('includedLabel') },
    { feature: t('featRow6'), free: t('includedLabel'), pro: t('includedLabel') },
    { feature: t('featRow7'), free: t('upTo3LocalLabel'), pro: t('upTo100CloudLabel') },
    { feature: t('featRow8'), free: t('lockedLabel'), pro: t('includedLabel') },
    { feature: t('featRow9'), free: t('lockedLabel'), pro: t('includedLabel') },
  ]

  const plans = [
    {
      id: 'monthly',
      name: t('planMonthlyName'),
      price: '$4.99',
      cadence: t('planMonthlyCadence'),
      note: t('planMonthlyNote'),
    },
    {
      id: 'yearly',
      name: t('planYearlyName'),
      price: '$34.99',
      cadence: t('planYearlyCadence'),
      badge: t('planYearlyBadge'),
      note: t('planYearlyNote'),
    },
    {
      id: 'lifetime',
      name: t('planLifetimeName'),
      price: '$69.99',
      cadence: t('planLifetimeCadence'),
      note: t('planLifetimeNote'),
    },
  ]

  useEffect(() => {
    if (flavor === 'foss') return
    let cancelled = false
    void (async () => {
      const ready = await connectStore()
      if (!ready || cancelled) return
      const found = await studioProduct()
      if (!cancelled && found?.price) setStorePrice(found.price)
    })()
    return () => {
      cancelled = true
    }
  }, [flavor])

  const handleUpgrade = async () => {
    triggerHaptic(hapticsEnabled)
    setError(null)
    setNotice(null)
    setBusy('buy')
    try {
      if (selectedPlan !== 'lifetime') {
        setNotice(
          t('plansLaunchSoonNotice', {
            plan: selectedPlan === 'monthly' ? t('planMonthlyName') : t('planYearlyName'),
          }),
        )
        return
      }
      const ready = await connectStore()
      if (!ready) {
        setNotice(t('playCheckoutNotActiveNotice'))
        return
      }
      await buyStudio()
      await refreshEntitlement()
      setNotice(t('studioProNowActiveNotice'))
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('unableStartCheckoutErr')
      if (msg.toLowerCase().includes('not available') || msg.toLowerCase().includes('not active')) {
        setNotice(t('playCheckoutNotActiveNotice'))
      } else {
        setError(msg)
      }
    } finally {
      setBusy(null)
    }
  }

  const handleRestore = async () => {
    triggerHaptic(hapticsEnabled)
    setError(null)
    setNotice(null)
    setBusy('restore')
    try {
      const found = await restoreStudio()
      if (found) {
        await refreshEntitlement()
        setNotice(t('previousPurchaseRestoredNotice'))
      } else {
        setNotice(t('purchasesUpToDateNotice'))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('couldNotCheckPurchasesErr'))
    } finally {
      setBusy(null)
    }
  }

  if (flavor === 'foss') {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <BrandHero
          eyebrow={t('fossSubEyebrow')}
          title={t('fossSubTitle')}
          subtitle={t('fossSubSub')}
          badge={<Badge tone="good">{t('fossUnlockedBadge')}</Badge>}
        />
        <Card title={t('includedInFossTitle')}>
          <ul className="space-y-2 text-sm text-ink-200">
            {featureRows.slice(0, 6).map((row) => (
              <li
                key={row.feature}
                className="flex items-center justify-between gap-3 border-b border-ink-800/70 pb-2 last:border-0 last:pb-0"
              >
                <span className="min-w-0 flex-1">{row.feature}</span>
                <Badge tone="good" className="shrink-0">
                  {row.free}
                </Badge>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="btn btn-primary mt-4 min-h-12 w-full"
            onClick={() => onNavigate('account')}
          >
            {t('backToSettingsBtn')}
          </button>
        </Card>
      </div>
    )
  }

  const selectedPlanLabel =
    selectedPlan === 'monthly'
      ? t('planMonthlyName')
      : selectedPlan === 'yearly'
        ? t('planYearlyName')
        : t('planLifetimeName')

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          id="sub-back-to-settings"
          className="btn btn-ghost min-h-11 px-3 text-xs"
          onClick={() => onNavigate('account')}
        >
          {t('backToSettingsArrowBtn')}
        </button>
        <Badge tone={isPro ? 'good' : 'neutral'}>
          {t('currentPlanBadge', { plan: isPro ? t('studioProName') : t('freePlanName') })}
        </Badge>
      </div>

      <BrandHero
        eyebrow={t('playSubEyebrow')}
        title={isPro ? t('studioProActiveTitle') : t('upgradeToStudioProTitle')}
        subtitle={t('playSubSubtitle')}
        badge={<Badge tone={isPro ? 'good' : 'neutral'}>{isPro ? t('proShortBadge') : t('freePlanName')}</Badge>}
      />

      <Card key={notice ?? error ?? 'sub-idle'} title={t('choosePlanTitle')}>
        <div className="space-y-3">
          {!user && (
            <Callout tone="info" title={t('signInRecommendedTitle')}>
              {t('signInRecommendedBody')}
            </Callout>
          )}

          <div className="grid gap-2.5 sm:grid-cols-3">
            {plans.map((plan) => {
              const active = selectedPlan === plan.id
              const shownPrice =
                plan.id === 'lifetime' && storePrice ? storePrice : plan.price
              return (
                <button
                  key={plan.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    triggerHaptic(hapticsEnabled)
                    setSelectedPlan(plan.id as 'monthly' | 'yearly' | 'lifetime')
                  }}
                  className={`flex flex-col justify-between rounded-xl border p-3.5 text-start transition-colors ${
                    active
                      ? 'border-clay-500 bg-clay-500/12'
                      : 'border-ink-700 bg-ink-850 hover:border-ink-600'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-sm font-bold text-ink-100">{plan.name}</span>
                      {plan.badge && <Badge tone="good">{plan.badge}</Badge>}
                    </div>
                    <p className="text-xl font-bold text-clay-400 tnum">
                      {shownPrice}
                      <span className="ms-1 text-xs font-normal text-ink-400">{plan.cadence}</span>
                    </p>
                  </div>
                  <p className="mt-2 text-xs leading-snug text-ink-300">{plan.note}</p>
                </button>
              )
            })}
          </div>

          <button
            type="button"
            className="btn btn-primary min-h-12 w-full"
            disabled={busy !== null}
            onClick={() => void handleUpgrade()}
          >
            {busy === 'buy'
              ? t('openingGooglePlayBtn')
              : isPro
                ? t('studioProActiveTitle')
                : t('continueWithPlanBtn', { plan: selectedPlanLabel })}
          </button>

          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              className="btn btn-ghost min-h-11 w-full"
              disabled={busy !== null}
              onClick={() => void handleRestore()}
            >
              {busy === 'restore' ? t('checkingPurchasesBtn') : t('restorePurchasesBtn')}
            </button>
            <a
              href="https://play.google.com/store/account/subscriptions"
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost min-h-11 w-full text-center"
            >
              {t('manageSubscriptionBtn')}
            </a>
          </div>

          {notice && <Callout tone="info">{notice}</Callout>}
          {error && <Callout tone="error">{error}</Callout>}
        </div>
      </Card>

      <Card title={t('comparisonTitle')}>
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-ink-800 text-ink-400">
                <th className="pb-2 pe-3 font-semibold">{t('featureColLabel')}</th>
                <th className="pb-2 pe-3 font-semibold">{t('freePlanName')}</th>
                <th className="pb-2 font-semibold text-clay-400">{t('studioProName')}</th>
              </tr>
            </thead>
            <tbody>
              {featureRows.map((row) => (
                <tr key={row.feature} className="border-b border-ink-800/60 last:border-0">
                  <td className="py-2.5 pe-3 text-ink-200">{row.feature}</td>
                  <td className="py-2.5 pe-3 text-ink-400">{row.free}</td>
                  <td className="py-2.5 font-semibold text-meadow-400">{row.pro}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-center gap-4 pb-2 text-xs text-ink-400">
        <button
          type="button"
          className="min-h-11 px-3 underline hover:text-ink-200"
          onClick={() => onOpenLegal('terms')}
        >
          {t('termsOfServiceBtn')}
        </button>
        <button
          type="button"
          className="min-h-11 px-3 underline hover:text-ink-200"
          onClick={() => onOpenLegal('privacy')}
        >
          {t('privacyPolicyBtn')}
        </button>
      </div>
    </div>
  )
}
