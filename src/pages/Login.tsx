import { useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { usePreferences } from '@/state/PreferencesContext'
import { triggerHaptic } from '@/lib/haptics'
import type { Route } from '@/lib/router'
import { BrandHero } from '@/components/BrandHero'
import { Badge, Callout, Card, SegmentedControl } from '@/components/ui'

type AuthMode = 'signin' | 'signup'

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

export function LoginPage({ onNavigate }: { onNavigate: (r: Route) => void }) {
  const {
    user,
    flavor,
    isFirebaseConfigured,
    signIn,
    signUp,
    signInWithGoogle,
    resetPassword,
  } = useAuth()
  const { hapticsEnabled } = usePreferences()

  const [mode, setMode] = useState<AuthMode>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [googleBusy, setGoogleBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  if (flavor === 'foss') {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <BrandHero
          eyebrow="100% Offline & Open Source"
          title="No account needed on this edition"
          subtitle="All tile counts, layout plans, cut lists, PDF sheets, and saved jobs stay privately on your device."
          badge={<Badge tone="good">FOSS Edition</Badge>}
        />
        <Card title="Offline-first privacy">
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-ink-300">
              This FOSS edition contains zero cloud sign-in, trackers, or network accounts. Export
              JSON backups anytime in Settings.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-primary min-h-12 flex-1"
                onClick={() => onNavigate('calculator')}
              >
                Back to calculator
              </button>
              <button
                type="button"
                className="btn btn-ghost min-h-12 flex-1"
                onClick={() => onNavigate('account')}
              >
                Open settings
              </button>
            </div>
          </div>
        </Card>
      </div>
    )
  }

  if (user) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <BrandHero
          eyebrow="Signed In"
          title={`Welcome back${user.displayName ? `, ${user.displayName}` : ''}`}
          subtitle={`Cloud backup is active for ${user.email}. Your saved projects and custom price book sync automatically.`}
          badge={<Badge tone="good">Connected</Badge>}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-primary min-h-12 flex-1"
            onClick={() => onNavigate('calculator')}
          >
            Open calculator
          </button>
          <button
            type="button"
            className="btn btn-ghost min-h-12 flex-1"
            onClick={() => onNavigate('account')}
          >
            Account & settings
          </button>
        </div>
      </div>
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setNotice(null)

    const trimmedEmail = email.trim()
    if (!isValidEmail(trimmedEmail)) {
      setError('Enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setBusy(true)
    triggerHaptic(hapticsEnabled)
    try {
      if (mode === 'signin') {
        await signIn(trimmedEmail, password)
      } else {
        await signUp(name, trimmedEmail, password)
      }
      onNavigate('account')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete sign-in.')
    } finally {
      setBusy(false)
    }
  }

  const handleGoogle = async () => {
    setError(null)
    setNotice(null)
    setGoogleBusy(true)
    triggerHaptic(hapticsEnabled)
    try {
      await signInWithGoogle()
      onNavigate('account')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in could not be completed.')
    } finally {
      setGoogleBusy(false)
    }
  }

  const handleReset = async () => {
    setError(null)
    setNotice(null)
    const trimmedEmail = email.trim()
    if (!isValidEmail(trimmedEmail)) {
      setError('Enter your email address above first, then tap Forgot password.')
      return
    }
    setBusy(true)
    try {
      await resetPassword(trimmedEmail)
      setNotice(`Password reset link sent to ${trimmedEmail}. Check your inbox.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send a password reset email.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <BrandHero
        eyebrow="Optional Cloud Sync"
        title={mode === 'signin' ? 'Sign in to Tile Planner Pro' : 'Create your Tile Planner account'}
        subtitle="Sync your room layouts, cut schedules, and custom supplier prices across your phone and tablet. Everything works offline too."
        badge={<Badge tone="neutral">Optional</Badge>}
      />

      {!isFirebaseConfigured && (
        <Callout tone="warn" title="Cloud sign-in unavailable">
          Cloud authentication is not configured in this build. Tap Continue offline below to use
          every layout and estimating feature locally.
        </Callout>
      )}

      <Card title={mode === 'signin' ? 'Sign in' : 'Create account'}>
        <div className="space-y-4">
          <SegmentedControl
            label="Account action"
            value={mode}
            onChange={(v) => {
              setMode(v)
              setError(null)
              setNotice(null)
            }}
            options={[
              { value: 'signin', label: 'Sign in' },
              { value: 'signup', label: 'Create account' },
            ]}
          />

          <button
            type="button"
            className="btn btn-ghost min-h-12 w-full border-ink-600 bg-ink-850 text-ink-100 hover:bg-ink-800"
            disabled={busy || googleBusy || !isFirebaseConfigured}
            onClick={() => void handleGoogle()}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52Z"
              />
            </svg>
            {googleBusy ? 'Connecting with Google...' : 'Continue with Google'}
          </button>

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-ink-800" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-ink-900 px-3 text-xs text-ink-400">or with email</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-3">
            {mode === 'signup' && (
              <div>
                <label className="label" htmlFor="auth-name">
                  Full name or crew name
                </label>
                <input
                  id="auth-name"
                  className="field min-h-12"
                  autoComplete="name"
                  placeholder="Alex Rivera"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}

            <div>
              <label className="label" htmlFor="auth-email">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                className="field min-h-12"
                autoComplete="email"
                placeholder="you@company.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="label" htmlFor="auth-password">
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  className="field min-h-12 pr-12"
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  placeholder="At least 6 characters"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-1 my-auto grid h-11 w-11 place-items-center rounded-lg text-ink-400 hover:text-ink-100"
                >
                  {showPassword ? (
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      aria-hidden="true"
                    >
                      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20C7 20 2.73 16.89 1 12c.73-2.06 2.02-3.87 3.68-5.22M9.9 4.24A10.94 10.94 0 0 1 12 4c5 0 9.27 3.11 11 8a10.97 10.97 0 0 1-4.12 5.18M1 1l22 22" />
                    </svg>
                  ) : (
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      aria-hidden="true"
                    >
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              data-testid="sign-in-submit"
              className="btn btn-primary min-h-12 w-full"
              disabled={busy || googleBusy || !isFirebaseConfigured}
            >
              {busy
                ? 'Please wait...'
                : mode === 'signin'
                  ? 'Sign in with email'
                  : 'Create account'}
            </button>
          </form>

          {mode === 'signin' && (
            <button
              type="button"
              className="min-h-11 w-full text-xs font-medium text-ink-300 underline hover:text-ink-100"
              disabled={busy || !isFirebaseConfigured}
              onClick={() => void handleReset()}
            >
              Forgot your password?
            </button>
          )}

          {error && (
            <Callout tone="error">
              <span data-testid="account-error">{error}</span>
            </Callout>
          )}
          {notice && <Callout tone="good">{notice}</Callout>}

          <div className="border-t border-ink-800 pt-3">
            <button
              type="button"
              data-testid="continue-offline"
              className="btn btn-ghost min-h-12 w-full"
              onClick={() => onNavigate('calculator')}
            >
              Continue offline without an account
            </button>
          </div>
        </div>
      </Card>
    </div>
  )
}
