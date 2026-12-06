import { useRef, useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { RecentLoginRequiredError } from '@/backend/types'
import { useProject } from '@/state/ProjectContext'
import {
  usePreferences,
  type DefaultWastePct,
  type ThemeMode,
} from '@/state/PreferencesContext'
import { useProjects } from '@/lib/useProjects'
import { saveCloudProject } from '@/lib/projects'
import { downloadBackupJson, restoreBackupPayload } from '@/lib/backup'
import { triggerHaptic } from '@/lib/haptics'
import type { Route } from '@/lib/router'
import {
  displayNameForLocaleTag,
  SUPPORTED_LOCALES,
  SYSTEM_DEFAULT_TAG,
  useI18n,
} from '@/i18n'
import { BrandHero, ModalSheet, UserAvatar } from '@/components/BrandHero'
import { Badge, Callout, Card, SegmentedControl, Toggle } from '@/components/ui'

type LegalModal = 'privacy' | 'terms' | 'licenses' | null
type DeleteStep = 'closed' | 'step1' | 'step2' | 'reauth'

export function AccountPage({ onNavigate }: { onNavigate?: (r: Route) => void }) {
  const {
    user,
    loading,
    flavor,
    isFirebaseConfigured,
    feedbackUrl,
    entitlement,
    tierPreview,
    setTierPreview,
    signOut,
    reauthenticateWithPassword,
    reauthenticateWithGoogle,
    deleteAccount,
  } = useAuth()
  const {
    project,
    setUnits,
    updateArea,
    syncBookNow,
    reloadPriceBookFromStorage,
    overrideCount,
  } = useProject()
  const {
    theme,
    setTheme,
    hapticsEnabled,
    setHapticsEnabled,
    defaultWastePct,
    setDefaultWastePct,
    lastSyncedAt,
    recordSynced,
    resetPreferences,
  } = usePreferences()
  const { projects, syncState, load: syncProjectsNow } = useProjects()
  const { t, intlLocale, selectedTag, setLocaleTag } = useI18n()

  const importInputRef = useRef<HTMLInputElement>(null)

  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [syncingNow, setSyncingNow] = useState(false)

  const [showLogoutDialog, setShowLogoutDialog] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const [deleteStep, setDeleteStep] = useState<DeleteStep>('closed')
  const [deleting, setDeleting] = useState(false)
  const [reauthPassword, setReauthPassword] = useState('')
  const [reauthBusy, setReauthBusy] = useState(false)
  const [reauthError, setReauthError] = useState<string | null>(null)

  const [showClearCacheDialog, setShowClearCacheDialog] = useState(false)
  const [showLanguageDialog, setShowLanguageDialog] = useState(false)
  const [legalModal, setLegalModal] = useState<LegalModal>(null)
  const [devOpen, setDevOpen] = useState(false)

  const formatSyncTime = (ts: number | null): string => {
    if (!ts) return t('notSyncedYet')
    return new Date(ts).toLocaleTimeString(intlLocale, { hour: 'numeric', minute: '2-digit' })
  }

  const go = (route: Route) => {
    if (onNavigate) onNavigate(route)
    else window.location.hash = `#/${route}`
  }

  const isPro = entitlement.cloudAI && entitlement.studio

  const handleSyncNow = async () => {
    if (!user) return
    setSyncingNow(true)
    setError(null)
    setNotice(null)
    triggerHaptic(hapticsEnabled)
    try {
      await Promise.all([syncProjectsNow(), syncBookNow()])
      recordSynced()
      setNotice(t('syncedSuccessNotice'))
    } catch {
      setError(t('syncFailedErr'))
    } finally {
      setSyncingNow(false)
    }
  }

  const handleConfirmLogout = async () => {
    setLoggingOut(true)
    setError(null)
    setNotice(null)
    try {
      await signOut()
      setShowLogoutDialog(false)
      setNotice(t('signedOutNotice'))
    } catch (err) {
      setError(err instanceof Error ? err.message : t('couldNotSignOutErr'))
    } finally {
      setLoggingOut(false)
    }
  }

  const executeAccountDeletion = async (fromReauth = false) => {
    setDeleting(true)
    setError(null)
    if (!fromReauth) setReauthError(null)
    try {
      await deleteAccount()
      setDeleteStep('closed')
      setReauthPassword('')
      setNotice(t('accountDeletedNotice'))
    } catch (err) {
      if (err instanceof RecentLoginRequiredError) {
        setDeleteStep('reauth')
        setReauthError(fromReauth ? t('reauthRetryErr') : null)
      } else {
        setDeleteStep('closed')
        setError(err instanceof Error ? err.message : t('couldNotDeleteAccountErr'))
      }
    } finally {
      setDeleting(false)
    }
  }

  const handleReauthAndDelete = async (method: 'password' | 'google') => {
    setReauthBusy(true)
    setReauthError(null)
    try {
      if (method === 'password') {
        if (!reauthPassword) {
          setReauthError(t('enterPasswordVerifyErr'))
          setReauthBusy(false)
          return
        }
        await reauthenticateWithPassword(reauthPassword)
      } else {
        await reauthenticateWithGoogle()
      }
      await executeAccountDeletion(true)
    } catch (err) {
      setReauthError(err instanceof Error ? err.message : t('identityVerifyFailedErr'))
    } finally {
      setReauthBusy(false)
    }
  }

  const handleExportBackup = () => {
    triggerHaptic(hapticsEnabled)
    const file = downloadBackupJson(project)
    setNotice(t('exportedBackupNotice', { file }))
  }

  const handleImportBackup = async (file: File | undefined) => {
    if (!file) return
    setError(null)
    setNotice(null)
    try {
      const text = await file.text()
      const res = restoreBackupPayload(text)
      reloadPriceBookFromStorage()
      if (user && entitlement.syncAllowed && res.projects.length > 0) {
        await Promise.allSettled(res.projects.map((p) => saveCloudProject(user.uid, p)))
      }
      setNotice(
        t('restoredBackupNotice', {
          projects: res.importedProjects,
          prices: res.importedPrices,
        }),
      )
      await syncProjectsNow()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('couldNotImportBackupErr'))
    } finally {
      if (importInputRef.current) importInputRef.current.value = ''
    }
  }

  const handleShareApp = async () => {
    triggerHaptic(hapticsEnabled)
    const shareText = t('shareAppText')
    const shareUrl =
      flavor === 'foss'
        ? 'https://github.com/maansinghsidhu/tile-planner-pro'
        : 'https://play.google.com/store/apps/details?id=app.tileplanner.pro'
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: t('appNameFull'), text: shareText, url: shareUrl })
        return
      } catch {
        /* fall through to clipboard */
      }
    }
    try {
      await navigator.clipboard?.writeText(`${shareText} ${shareUrl}`)
      setNotice(t('appLinkCopiedNotice'))
    } catch {
      setNotice(t('shareFallbackNotice', { url: shareUrl }))
    }
  }

  const handleClearCache = () => {
    resetPreferences()
    setShowClearCacheDialog(false)
    setNotice(t('prefsResetNotice'))
  }

  const hasPasswordProvider =
    user?.providerIds.includes('password') || (user?.providerIds.length ?? 0) === 0
  const hasGoogleProvider = user?.providerIds.includes('google.com')
  const currentLanguageLabel = displayNameForLocaleTag(selectedTag, t('languageSystemDefault'))

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div key={notice ?? 'account-no-notice'} className={notice ? undefined : 'hidden'}>
        {notice && <Callout tone="good">{notice}</Callout>}
      </div>
      {error && (
        <Callout tone="error">
          <span data-testid="account-error">{error}</span>
        </Callout>
      )}

      {/* 1. Account & Cloud Sync */}
      {flavor === 'foss' ? (
        <BrandHero
          eyebrow={t('fossAccountEyebrow')}
          title={t('fossAccountTitle')}
          subtitle={t('fossAccountSub')}
          badge={<Badge tone="good">{t('fossEditionBadge')}</Badge>}
        />
      ) : loading ? (
        <Card title={t('accountCloudSyncTitle')}>
          <p className="text-sm text-ink-400">{t('checkingAccountStatus')}</p>
        </Card>
      ) : user ? (
        <Card
          title={t('accountCloudSyncTitle')}
          action={
            <Badge tone={syncState === 'error' ? 'warn' : 'good'}>
              {syncingNow || syncState === 'syncing'
                ? t('syncingBadge')
                : syncState === 'error'
                  ? t('offlineBadge')
                  : t('syncedBadge')}
            </Badge>
          }
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <UserAvatar name={user.displayName} email={user.email} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-ink-100">
                  {user.displayName || t('defaultAccountName')}
                </p>
                <p className="truncate text-xs text-ink-400">{user.email}</p>
                <p className="mt-0.5 text-[11px] text-ink-400">
                  {t('syncMetaLine', {
                    time: formatSyncTime(lastSyncedAt),
                    projects: projects.length,
                    prices: overrideCount,
                  })}
                </p>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                className="btn btn-primary min-h-11 w-full"
                disabled={syncingNow || !isFirebaseConfigured}
                onClick={() => void handleSyncNow()}
              >
                {syncingNow ? t('syncingBadge') : t('syncNowBtn')}
              </button>
              <button
                type="button"
                data-testid="logout-start"
                className="btn btn-ghost min-h-11 w-full"
                onClick={() => setShowLogoutDialog(true)}
              >
                {t('logOutBtn')}
              </button>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-ink-800 pt-3">
              <button
                type="button"
                data-testid="go-to-projects"
                className="btn btn-ghost min-h-11 flex-1"
                onClick={() => go('projects')}
              >
                {t('savedProjectsBtn')}
              </button>
              <button
                type="button"
                data-testid="delete-account-start"
                className="btn btn-ghost min-h-11 flex-1 border-alert-600/30 text-alert-400 hover:border-alert-600/60"
                onClick={() => {
                  setError(null)
                  setDeleteStep('step1')
                }}
              >
                {t('deleteAccountBtn')}
              </button>
            </div>
          </div>
        </Card>
      ) : (
        <Card
          title={t('accountCloudSyncTitle')}
          action={<Badge tone="neutral">{t('offlineModeBadge')}</Badge>}
        >
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-ink-300">{t('offlineAccountPrompt')}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                data-testid="open-login-screen"
                className="btn btn-primary min-h-12 w-full"
                onClick={() => go('login')}
              >
                {t('signInCreateBtn')}
              </button>
              <button
                type="button"
                data-testid="go-to-projects"
                className="btn btn-ghost min-h-12 w-full"
                onClick={() => go('projects')}
              >
                {t('savedProjectsBtn')}
              </button>
            </div>
          </div>
        </Card>
      )}

      {/* 2. Subscription & Plan Management */}
      <Card
        title={t('planAndProTitle')}
        action={
          <Badge tone={flavor === 'foss' || isPro ? 'good' : 'neutral'}>
            {flavor === 'foss' ? t('fossBadge') : isPro ? t('studioProName') : t('freePlanName')}
          </Badge>
        }
      >
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-ink-300">
            {flavor === 'foss'
              ? t('fossPlanDesc')
              : isPro
                ? t('proPlanDesc')
                : t('freePlanDesc')}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="open-subscription-screen"
              className="btn btn-ghost min-h-11 flex-1"
              onClick={() => go('subscription')}
            >
              {flavor === 'foss' ? t('viewIncludedFeaturesBtn') : t('managePlanBtn')}
            </button>
            {flavor === 'foss' && (
              <button
                type="button"
                data-testid="go-to-projects"
                className="btn btn-ghost min-h-11 flex-1"
                onClick={() => go('projects')}
              >
                {t('savedProjectsBtn')}
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* 3. App Preferences */}
      <Card title={t('appPreferencesTitle')}>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink-800 bg-ink-850 px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink-100">{t('languageLabel')}</p>
              <p className="mt-0.5 text-xs text-ink-400">{t('languageHint')}</p>
            </div>
            <button
              type="button"
              data-testid="open-language-picker"
              className="btn btn-ghost min-h-11 shrink-0"
              onClick={() => setShowLanguageDialog(true)}
            >
              {currentLanguageLabel}
            </button>
          </div>

          <SegmentedControl
            label={t('themeLabel')}
            value={theme}
            onChange={(v: ThemeMode) => {
              triggerHaptic(hapticsEnabled)
              setTheme(v)
            }}
            options={[
              { value: 'system', label: t('themeSystem') },
              { value: 'light', label: t('themeLight') },
              { value: 'dark', label: t('themeDark') },
            ]}
          />

          <SegmentedControl
            label={t('measurementUnitsLabel')}
            value={project.units}
            onChange={(u) => {
              triggerHaptic(hapticsEnabled)
              setUnits(u)
            }}
            options={[
              { value: 'metric', label: t('unitsMetricOption') },
              { value: 'imperial', label: t('unitsImperialOption') },
            ]}
          />

          <SegmentedControl
            label={t('defaultSpareLabel')}
            value={String(defaultWastePct) as '5' | '10' | '15'}
            onChange={(v) => {
              const pct = Number(v) as DefaultWastePct
              triggerHaptic(hapticsEnabled)
              setDefaultWastePct(pct)
              if (project.areas[0]) {
                updateArea(project.areas[0].id, { wastePct: pct })
              }
            }}
            options={[
              { value: '5', label: '5%' },
              { value: '10', label: '10%' },
              { value: '15', label: '15%' },
            ]}
          />

          <Toggle
            label={t('tactileHapticsLabel')}
            hint={t('tactileHapticsHint')}
            checked={hapticsEnabled}
            onChange={(v) => setHapticsEnabled(v)}
          />
        </div>
      </Card>

      {/* 4. Data & Privacy */}
      <Card title={t('dataAndPrivacyTitle')}>
        <div className="space-y-2.5">
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => void handleImportBackup(e.target.files?.[0])}
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              className="btn btn-ghost min-h-11 w-full"
              onClick={handleExportBackup}
            >
              {t('exportJsonBtn')}
            </button>
            <button
              type="button"
              className="btn btn-ghost min-h-11 w-full"
              onClick={() => importInputRef.current?.click()}
            >
              {t('importJsonBtn')}
            </button>
          </div>
          <button
            type="button"
            className="btn btn-ghost min-h-11 w-full"
            onClick={() => setShowClearCacheDialog(true)}
          >
            {t('resetPrefsBtn')}
          </button>
          <div className="grid gap-2 pt-1 sm:grid-cols-2">
            <button
              type="button"
              className="btn btn-ghost min-h-11 w-full text-xs"
              onClick={() => setLegalModal('privacy')}
            >
              {t('privacyPolicyBtn')}
            </button>
            <button
              type="button"
              className="btn btn-ghost min-h-11 w-full text-xs"
              onClick={() => setLegalModal('terms')}
            >
              {t('termsOfServiceBtn')}
            </button>
          </div>
        </div>
      </Card>

      {/* 5. About & Growth */}
      <Card title={t('aboutAndSupportTitle')}>
        <div className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <a
              href={
                flavor === 'foss'
                  ? 'https://github.com/maansinghsidhu/tile-planner-pro'
                  : 'https://play.google.com/store/apps/details?id=app.tileplanner.pro'
              }
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost min-h-11 w-full text-center"
            >
              {flavor === 'foss' ? t('starOnGithubBtn') : t('rateAppBtn')}
            </a>
            <button
              type="button"
              className="btn btn-ghost min-h-11 w-full"
              onClick={() => void handleShareApp()}
            >
              {t('shareAppBtn')}
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <a
              href={feedbackUrl}
              target={flavor === 'foss' ? '_blank' : undefined}
              rel={flavor === 'foss' ? 'noreferrer' : undefined}
              className="btn btn-ghost min-h-11 w-full text-center"
            >
              {t('sendFeedbackBtn')}
            </a>
            <button
              type="button"
              className="btn btn-ghost min-h-11 w-full"
              onClick={() => setLegalModal('licenses')}
            >
              {t('openSourceLicensesBtn')}
            </button>
          </div>
          <p className="text-center text-xs text-ink-400">
            {t('versionLine', {
              edition: flavor === 'foss' ? t('editionFoss') : t('editionPlay'),
            })}
          </p>
        </div>
      </Card>

      {/* 6. Discreet Developer / Preview collapsible section (Play edition only) */}
      {flavor === 'play' && (
        <Card key={devOpen ? 'dev-open' : 'dev-closed'}>
          <button
            type="button"
            id="developer-preview-toggle"
            data-testid="developer-preview-toggle"
            aria-expanded={devOpen}
            onClick={() => setDevOpen((v) => !v)}
            className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-3 text-start"
          >
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-400">
              {t('devPreviewTitle')}
            </span>
            <span className="text-xs text-ink-400">{devOpen ? t('hideBtn') : t('showBtn')}</span>
          </button>
          {devOpen && (
            <div className="space-y-3 border-t border-ink-800 p-4">
              <p className="text-xs leading-relaxed text-ink-300">{t('devPreviewDesc')}</p>
              <SegmentedControl
                label={t('activePreviewTierLabel')}
                value={tierPreview}
                onChange={(next) => {
                  triggerHaptic(hapticsEnabled)
                  setTierPreview(next)
                }}
                options={[
                  { value: 'live', label: t('tierDefault'), id: 'tier-preview-live' },
                  { value: 'free', label: t('tierFree3Max'), id: 'tier-preview-free' },
                  { value: 'pro', label: t('studioProName'), id: 'tier-preview-pro' },
                ]}
              />
            </div>
          )}
        </Card>
      )}

      {/* Language Picker Dialog */}
      <ModalSheet
        open={showLanguageDialog}
        title={t('languageLabel')}
        onClose={() => setShowLanguageDialog(false)}
      >
        <div className="space-y-2">
          <p className="text-xs text-ink-400">{t('languagePickerSubtitle')}</p>
          <div className="space-y-1.5">
            <button
              type="button"
              data-testid="language-option-system"
              onClick={() => {
                triggerHaptic(hapticsEnabled)
                setLocaleTag(SYSTEM_DEFAULT_TAG)
                setShowLanguageDialog(false)
              }}
              className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-start transition-colors ${
                selectedTag === SYSTEM_DEFAULT_TAG
                  ? 'border-clay-500 bg-clay-500/12 text-ink-100'
                  : 'border-ink-800 bg-ink-850 text-ink-200 hover:border-ink-700'
              }`}
            >
              <span className="text-sm font-semibold">{t('languageSystemDefault')}</span>
              {selectedTag === SYSTEM_DEFAULT_TAG && (
                <Badge tone="good">{t('languageAutoBadge')}</Badge>
              )}
            </button>

            {SUPPORTED_LOCALES.map((loc) => {
              const active = selectedTag === loc.tag
              return (
                <button
                  key={loc.tag}
                  type="button"
                  data-testid={`language-option-${loc.tag}`}
                  onClick={() => {
                    triggerHaptic(hapticsEnabled)
                    setLocaleTag(loc.tag)
                    setShowLanguageDialog(false)
                  }}
                  className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-start transition-colors ${
                    active
                      ? 'border-clay-500 bg-clay-500/12 text-ink-100'
                      : 'border-ink-800 bg-ink-850 text-ink-200 hover:border-ink-700'
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{loc.nativeName}</span>
                    <span className="block text-[11px] text-ink-400">{loc.englishName}</span>
                  </span>
                  <span className="text-xs font-mono text-ink-400">{loc.tag}</span>
                </button>
              )
            })}
          </div>
        </div>
      </ModalSheet>

      {/* Logout Confirmation Modal */}
      <ModalSheet
        open={showLogoutDialog}
        title={t('logoutDialogTitle')}
        onClose={() => !loggingOut && setShowLogoutDialog(false)}
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-ink-200">{t('logoutDialogBody')}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-ghost min-h-11 flex-1"
              disabled={loggingOut}
              onClick={() => setShowLogoutDialog(false)}
            >
              {t('cancelBtn')}
            </button>
            <button
              type="button"
              data-testid="logout-confirm"
              className="btn btn-primary min-h-11 flex-1"
              disabled={loggingOut}
              onClick={() => void handleConfirmLogout()}
            >
              {loggingOut ? t('signingOutBtn') : t('logOutBtn')}
            </button>
          </div>
        </div>
      </ModalSheet>

      {/* Delete Account Two-Step + Re-Auth Modal */}
      <ModalSheet
        open={deleteStep !== 'closed'}
        title={
          deleteStep === 'reauth'
            ? t('verifyIdentityTitle')
            : deleteStep === 'step2'
              ? t('finalConfirmationTitle')
              : t('deleteAccountTitle')
        }
        onClose={() => !deleting && !reauthBusy && setDeleteStep('closed')}
      >
        {deleteStep === 'step1' && (
          <div className="space-y-4">
            <Callout tone="warn" title={t('permanentCloudDeletionTitle')}>
              {t('deleteStep1Body')}
            </Callout>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-ghost min-h-11 flex-1"
                onClick={() => setDeleteStep('closed')}
              >
                {t('keepAccountBtn')}
              </button>
              <button
                type="button"
                data-testid="delete-account-continue"
                className="btn btn-ghost min-h-11 flex-1 border-alert-600/50 text-alert-400"
                onClick={() => setDeleteStep('step2')}
              >
                {t('continueBtn')}
              </button>
            </div>
          </div>
        )}

        {deleteStep === 'step2' && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-ink-200 break-words">
              {t('deleteStep2BodyPrefix')}
              <strong className="break-all">{user?.email}</strong>
              {t('deleteStep2BodySuffix')}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-ghost min-h-11 flex-1"
                disabled={deleting}
                onClick={() => setDeleteStep('closed')}
              >
                {t('cancelBtn')}
              </button>
              <button
                type="button"
                data-testid="delete-account-confirm"
                className="btn min-h-11 flex-1 bg-alert-600 text-white hover:bg-alert-600/90"
                disabled={deleting}
                onClick={() => void executeAccountDeletion()}
              >
                {deleting ? t('deletingBtn') : t('yesDeleteBtn')}
              </button>
            </div>
          </div>
        )}

        {deleteStep === 'reauth' && (
          <div className="space-y-4">
            <Callout tone="info" title={t('recentSignInTitle')}>
              {t('recentSignInBody')}
            </Callout>

            {hasGoogleProvider && (
              <button
                type="button"
                className="btn btn-ghost min-h-12 w-full border-ink-600 bg-ink-850 text-ink-100"
                disabled={reauthBusy || deleting}
                onClick={() => void handleReauthAndDelete('google')}
              >
                {reauthBusy ? t('verifyingBtn') : t('verifyWithGoogleBtn')}
              </button>
            )}

            {hasPasswordProvider && (
              <div className="space-y-2.5">
                <div>
                  <label className="label" htmlFor="reauth-password">
                    {t('confirmPasswordLabel')}
                  </label>
                  <input
                    id="reauth-password"
                    type="password"
                    className="field min-h-12"
                    autoComplete="current-password"
                    value={reauthPassword}
                    onChange={(e) => setReauthPassword(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  data-testid="reauth-password-confirm"
                  className="btn min-h-11 w-full bg-alert-600 text-white"
                  disabled={reauthBusy || deleting}
                  onClick={() => void handleReauthAndDelete('password')}
                >
                  {reauthBusy || deleting ? t('verifyingDeletingBtn') : t('verifyDeleteBtn')}
                </button>
              </div>
            )}

            {reauthError && <Callout tone="error">{reauthError}</Callout>}

            <button
              type="button"
              className="btn btn-ghost min-h-11 w-full"
              disabled={reauthBusy || deleting}
              onClick={() => setDeleteStep('closed')}
            >
              {t('cancelBtn')}
            </button>
          </div>
        )}
      </ModalSheet>

      {/* Reset Preferences Modal */}
      <ModalSheet
        open={showClearCacheDialog}
        title={t('resetPrefsDialogTitle')}
        onClose={() => setShowClearCacheDialog(false)}
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-ink-200">{t('resetPrefsDialogBody')}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-ghost min-h-11 flex-1"
              onClick={() => setShowClearCacheDialog(false)}
            >
              {t('cancelBtn')}
            </button>
            <button
              type="button"
              className="btn btn-primary min-h-11 flex-1"
              onClick={handleClearCache}
            >
              {t('resetPreferencesBtn')}
            </button>
          </div>
        </div>
      </ModalSheet>

      {/* Legal / Licenses Reader Modal */}
      <ModalSheet
        open={legalModal !== null}
        title={
          legalModal === 'privacy'
            ? t('privacyPolicyBtn')
            : legalModal === 'terms'
              ? t('termsOfServiceBtn')
              : t('legalLicensesTitle')
        }
        onClose={() => setLegalModal(null)}
      >
        {legalModal === 'privacy' && (
          <div className="space-y-3 text-xs leading-relaxed text-ink-200">
            <p>
              <strong>{t('privacyDetail1Label')}</strong> {t('privacyDetail1Body')}
            </p>
            <p>
              <strong>{t('privacyDetail2Label')}</strong> {t('privacyDetail2Body')}
            </p>
            <p>
              <strong>{t('privacyDetail3Label')}</strong> {t('privacyDetail3Body')}
            </p>
            <p>
              <strong>{t('privacyDetail4Label')}</strong> {t('privacyDetail4BodyPrefix')}
              <strong>{t('privacyDetail4BodyPath')}</strong>.
            </p>
          </div>
        )}
        {legalModal === 'terms' && (
          <div className="space-y-3 text-xs leading-relaxed text-ink-200">
            <p>
              <strong>{t('termsDetail1Label')}</strong> {t('termsDetail1Body')}
            </p>
            <p>
              <strong>{t('termsDetail2Label')}</strong> {t('termsDetail2Body')}
            </p>
          </div>
        )}
        {legalModal === 'licenses' && (
          <div className="space-y-2 text-xs leading-relaxed text-ink-200">
            <p>{t('licensesIntro')}</p>
            <ul className="list-disc space-y-1 ps-4 text-ink-300">
              <li>React &amp; React DOM (MIT)</li>
              <li>Capacitor Core &amp; Android (MIT)</li>
              <li>Tailwind CSS (MIT)</li>
              <li>jsPDF &amp; jsPDF-AutoTable (MIT)</li>
            </ul>
          </div>
        )}
      </ModalSheet>
    </div>
  )
}
