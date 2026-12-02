import { useEffect, useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { usePreferences } from '@/state/PreferencesContext'
import { triggerHaptic } from '@/lib/haptics'
import { buyStudio, connectStore, restoreStudio, studioProduct } from '@/lib/billing/verify'
import type { Route } from '@/lib/router'
import { BrandHero } from '@/components/BrandHero'
import { Badge, Callout, Card } from '@/components/ui'

interface ComparisonRow {
  feature: string
  free: string
  pro: string
}

const FEATURE_ROWS: ComparisonRow[] = [
  {
    feature: 'Tile-by-tile layout engine across 6 bond & herringbone patterns',
    free: 'Included',
    pro: 'Included',
  },
  {
    feature: 'Multi-surface rooms (floors, walls, showers, backsplashes)',
    free: 'Included',
    pro: 'Included',
  },
  {
    feature: '2D plan, wall elevation, 3D doorway preview & cut schedule',
    free: 'Included',
    pro: 'Included',
  },
  {
    feature: 'Thinset, trowel notch, grout, underlayment & trim quantities',
    free: 'Included',
    pro: 'Included',
  },
  {
    feature: 'PDF layout sheet, CSV shopping list & custom supplier prices',
    free: 'Included',
    pro: 'Included',
  },
  {
    feature: 'On-device camera grout-joint counter (100% offline)',
    free: 'Included',
    pro: 'Included',
  },
  {
    feature: 'Saved jobs & cross-device cloud project + price book sync',
    free: 'Up to 3 local',
    pro: 'Up to 100 + cloud',
  },
  {
    feature: 'AI Design Studio (3 custom proposals + room tile render)',
    free: 'Locked',
    pro: 'Included',
  },
  {
    feature: 'AI Tile Advisor & Cloud AI room / tile photo measurement',
    free: 'Locked',
    pro: 'Included',
  },
]

const PLANS = [
  {
    id: 'monthly',
    name: 'Monthly',
    price: '$4.99',
    cadence: 'per month',
    note: 'Flexible monthly access for active remodels.',
    highlight: false,
  },
  {
    id: 'yearly',
    name: 'Yearly',
    price: '$34.99',
    cadence: 'per year',
    badge: 'Save 42%',
    note: 'Best value for tile setters and contractors.',
    highlight: true,
  },
  {
    id: 'lifetime',
    name: 'Lifetime Studio',
    price: '$69.99',
    cadence: 'one-time',
    note: 'Pay once and keep Studio Pro tools permanently.',
    highlight: false,
  },
]

export function SubscriptionPage({
  onNavigate,
  onOpenLegal,
}: {
  onNavigate: (r: Route) => void
  onOpenLegal: (doc: 'privacy' | 'terms') => void
}) {
  const { flavor, user, entitlement, refreshEntitlement } = useAuth()
  const { hapticsEnabled } = usePreferences()
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly' | 'lifetime'>('yearly')
  const [storePrice, setStorePrice] = useState<string | null>(null)
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const isPro = entitlement.cloudAI && entitlement.studio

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
          `${selectedPlan === 'monthly' ? 'Monthly' : 'Yearly'} plans launch soon on Google Play. Lifetime Studio is available for one-time unlock, or tap Restore purchases if you already upgraded.`,
        )
        return
      }
      const ready = await connectStore()
      if (!ready) {
        setNotice(
          'Google Play checkout is not active on this device yet. If you already purchased Studio Pro, tap Restore purchases below.',
        )
        return
      }
      await buyStudio()
      await refreshEntitlement()
      setNotice('Studio Pro is now active on your account. Thank you!')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to start Google Play checkout.'
      if (msg.toLowerCase().includes('not available') || msg.toLowerCase().includes('not active')) {
        setNotice(
          'Google Play checkout is not active on this device yet. If you already purchased Studio Pro, tap Restore purchases below.',
        )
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
        setNotice('Previous purchase restored. Studio Pro features are active.')
      } else {
        setNotice('Checked Google Play purchases. Active plan permissions on this device are up to date.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not check previous purchases.')
    } finally {
      setBusy(null)
    }
  }

  if (flavor === 'foss') {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <BrandHero
          eyebrow="Open-Source Edition"
          title="Everything on-device is free"
          subtitle="Tile Planner Pro FOSS has no subscriptions, no in-app purchases, and zero cloud tracking."
          badge={<Badge tone="good">FOSS Unlocked</Badge>}
        />
        <Card title="Included in FOSS edition">
          <ul className="space-y-2 text-sm text-ink-200">
            {FEATURE_ROWS.slice(0, 6).map((row) => (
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
            Back to settings
          </button>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          className="btn btn-ghost min-h-11 px-3 text-xs"
          onClick={() => onNavigate('account')}
        >
          ← Back to settings
        </button>
        <Badge tone={isPro ? 'good' : 'neutral'}>
          Current plan: {isPro ? 'Studio Pro' : 'Free'}
        </Badge>
      </div>

      <BrandHero
        eyebrow="Tile Planner Studio Pro"
        title={isPro ? 'Studio Pro Active' : 'Upgrade to Studio Pro'}
        subtitle="Core tile-by-tile counts, 2D/3D room blueprints, cut lists, materials, and PDF sheets are always free. Upgrade for AI Design Studio, room photo rendering, and cross-device cloud sync."
        badge={<Badge tone={isPro ? 'good' : 'neutral'}>{isPro ? 'Pro' : 'Free'}</Badge>}
      />

      <Card title="Choose a plan">
        <div className="space-y-3">
          {!user && (
            <Callout tone="info" title="Sign in recommended for cross-device sync">
              Sign in from Settings so any upgrade follows your account across your phone and tablet.
            </Callout>
          )}

          <div className="grid gap-2.5 sm:grid-cols-3">
            {PLANS.map((plan) => {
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
                  className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-colors ${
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
                      <span className="ml-1 text-xs font-normal text-ink-400">{plan.cadence}</span>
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
              ? 'Opening Google Play...'
              : isPro
                ? 'Studio Pro Active'
                : `Continue with ${selectedPlan} plan`}
          </button>

          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              className="btn btn-ghost min-h-11 w-full"
              disabled={busy !== null}
              onClick={() => void handleRestore()}
            >
              {busy === 'restore' ? 'Checking purchases...' : 'Restore purchases'}
            </button>
            <a
              href="https://play.google.com/store/account/subscriptions"
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost min-h-11 w-full text-center"
            >
              Manage subscription
            </a>
          </div>

          {notice && <Callout tone="info">{notice}</Callout>}
          {error && <Callout tone="error">{error}</Callout>}
        </div>
      </Card>

      <Card title="Free vs Studio Pro comparison">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-ink-800 text-ink-400">
                <th className="pb-2 pr-3 font-semibold">Feature</th>
                <th className="pb-2 pr-3 font-semibold">Free</th>
                <th className="pb-2 font-semibold text-clay-400">Studio Pro</th>
              </tr>
            </thead>
            <tbody>
              {FEATURE_ROWS.map((row) => (
                <tr key={row.feature} className="border-b border-ink-800/60 last:border-0">
                  <td className="py-2.5 pr-3 text-ink-200">{row.feature}</td>
                  <td className="py-2.5 pr-3 text-ink-400">{row.free}</td>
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
          Terms of Service
        </button>
        <button
          type="button"
          className="min-h-11 px-3 underline hover:text-ink-200"
          onClick={() => onOpenLegal('privacy')}
        >
          Privacy Policy
        </button>
      </div>
    </div>
  )
}
