import { useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { Badge, Callout, Card, SegmentedControl } from '@/components/ui'

/**
 * The account.
 *
 * It only syncs the projects and the price book between devices. Nothing
 * about the counting needs an account, so nothing asks for one.
 */
export function AccountPage() {
  const {
    user,
    loading,
    displayName,
    email,
    entitlement,
    tierPreview,
    setTierPreview,
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
    resetPassword,
    deleteAccount,
  } = useAuth()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [name, setName] = useState('')
  const [emailBox, setEmailBox] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const handleDeleteAccount = async () => {
    setDeleting(true)
    setError('')
    setNotice('')
    try {
      await deleteAccount()
      setConfirmDelete(false)
      setNotice('Your account and synced cloud data have been deleted.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the account.')
    } finally {
      setDeleting(false)
    }
  }

  const tierPreviewCard = (
    <Card
      title="Tier preview (local testing)"
      action={
        <Badge tone={entitlement.cloudAI ? 'good' : 'neutral'}>
          {tierPreview === 'live'
            ? 'Live server'
            : tierPreview === 'pro'
              ? 'Studio preview'
              : 'Free preview'}
        </Badge>
      }
    >
      <div className="space-y-3">
        <p className="text-xs leading-relaxed text-ink-300">
          Test Free (3 local projects, no Cloud AI/sync) vs Studio Pro locally without Play Console
          or RevenueCat. Core layout, cuts, materials, PDF sheet, and on-device tile counting stay
          free in every mode.
        </p>
        <SegmentedControl
          label="Active tier"
          value={tierPreview}
          onChange={setTierPreview}
          options={[
            { value: 'live', label: 'Live server' },
            { value: 'free', label: 'Free (3 max)' },
            { value: 'pro', label: 'Studio Pro' },
          ]}
        />
      </div>
    </Card>
  )

  if (loading) {
    return (
      <div className="space-y-3">
        <Card title="Account">
          <p className="text-sm text-ink-300">Loading...</p>
        </Card>
        {tierPreviewCard}
      </div>
    )
  }

  if (user) {
    return (
      <div className="space-y-3">
        <Card title="Your account">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-ink-400">Name</dt>
              <dd className="text-ink-100">{displayName || 'Not set'}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-400">Email</dt>
              <dd className="text-ink-100">{email}</dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-col gap-2">
            <button type="button" className="btn btn-ghost w-full" onClick={() => void signOut()}>
              Sign out
            </button>
            {!confirmDelete ? (
              <button
                type="button"
                className="btn btn-ghost w-full text-alert-400"
                data-testid="delete-account-start"
                onClick={() => {
                  setError('')
                  setConfirmDelete(true)
                }}
              >
                Delete account
              </button>
            ) : (
              <div className="space-y-2 rounded-xl border border-alert-600/40 bg-alert-600/10 p-3">
                <p className="text-xs leading-relaxed text-ink-200">
                  Delete your account and all synced cloud projects and price book overrides? Local
                  projects on this device stay untouched.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="btn btn-ghost flex-1 text-alert-400"
                    data-testid="delete-account-confirm"
                    disabled={deleting}
                    onClick={() => void handleDeleteAccount()}
                  >
                    {deleting ? 'Deleting...' : 'Yes, delete'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost flex-1"
                    disabled={deleting}
                    onClick={() => setConfirmDelete(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
          {error && (
            <div className="mt-3">
              <Callout tone="error">
                <span data-testid="account-error">{error}</span>
              </Callout>
            </div>
          )}
          {notice && (
            <div className="mt-3">
              <Callout tone="good">{notice}</Callout>
            </div>
          )}
        </Card>

        <Card title="What the account is for">
          <p className="text-sm leading-relaxed text-ink-300">
            Your projects and your prices follow the account, so they are on the other device
            when you are. The counting itself needs nothing from the internet, and works with
            no signal.
          </p>
          <button
            type="button"
            className="btn btn-ghost mt-3 w-full"
            onClick={() => {
              window.location.hash = '#/projects'
            }}
            data-testid="go-to-projects"
          >
            Your saved projects
          </button>
        </Card>

        {tierPreviewCard}
      </div>
    )
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (mode === 'signin') {
        await signIn(emailBox, password)
      } else {
        await signUp(name, emailBox, password)
      }
    } catch (e) {
      const code = (e as { code?: string }).code ?? ''
      setError(
        errorText(code) ||
          'That did not work. Check the email and the password and try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  const sendReset = async () => {
    if (!emailBox.trim()) {
      setError('Enter your email first, then tap reset.')
      return
    }
    setError('')
    try {
      await resetPassword(emailBox)
      setNotice('If there is an account with that email, a reset is on its way.')
    } catch {
      setError('That email could not be used for a reset.')
    }
  }

  return (
    <div className="space-y-3">
      <Card title="Sign in">
        <SegmentedControl
          value={mode}
          onChange={setMode}
          options={[
            { value: 'signin', label: 'Sign in' },
            { value: 'signup', label: 'Create account' },
          ]}
        />

        <form onSubmit={submit} className="mt-4 space-y-3">
          {mode === 'signup' && (
            <label className="block">
              <span className="label">Name</span>
              <input
                className="field"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          )}

          <label className="block">
            <span className="label">Email</span>
            <input
              className="field"
              type="email"
              autoComplete="email"
              required
              value={emailBox}
              onChange={(e) => setEmailBox(e.target.value)}
            />
          </label>

          <label className="block">
            <span className="label">Password</span>
            <input
              className="field"
              type="password"
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          <button
            type="submit"
            className="btn btn-primary w-full"
            disabled={busy}
            data-testid="sign-in-submit"
          >
            {busy ? 'Working...' : mode === 'signup' ? 'Create the account' : 'Sign in'}
          </button>
        </form>

        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 border-t border-ink-800" />
          <span className="text-xs text-ink-400">or</span>
          <div className="h-px flex-1 border-t border-ink-800" />
        </div>

        <button
          type="button"
          className="btn btn-ghost w-full"
          onClick={() => {
            setError('')
            void signInWithGoogle().catch((e) =>
              setError(e instanceof Error ? e.message : 'Google sign in did not finish.'),
            )
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.08-1.92 3.27-4.74 3.27-8.09Z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84Z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
            />
          </svg>
          Continue with Google
        </button>

        {error && (
          <div className="mt-3">
            <Callout tone="error">
              <span data-testid="account-error">{error}</span>
            </Callout>
          </div>
        )}
        {notice && (
          <div className="mt-3">
            <Callout tone="good">{notice}</Callout>
          </div>
        )}

        <button
          type="button"
          className="mt-4 w-full text-xs text-ink-400 underline hover:text-ink-300"
          onClick={() => void sendReset()}
        >
          Forgot your password?
        </button>

        <div className="mt-4">
          <Callout tone="info">
            An account syncs your projects and your price book. Nothing else needs one.
          </Callout>
        </div>

        <button
          type="button"
          className="btn btn-ghost mt-4 w-full"
          onClick={() => {
            window.location.hash = '#/projects'
          }}
          data-testid="go-to-projects"
        >
          Your saved projects
        </button>
      </Card>

      {tierPreviewCard}
    </div>
  )
}

/**
 * What Firebase says, in plain English.
 */
function errorText(code: string): string {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'That email and password do not match an account.'
    case 'auth/email-already-in-use':
      return 'There is already an account with that email.'
    case 'auth/weak-password':
      return 'Choose a password with at least 6 characters.'
    case 'auth/invalid-email':
      return 'That does not look like an email address.'
    case 'auth/too-many-requests':
      return 'Too many tries. Wait a little and try again.'
    default:
      return ''
  }
}
