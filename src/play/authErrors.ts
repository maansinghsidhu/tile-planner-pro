/**
 * Maps Firebase Auth and native Credential Manager exceptions to clear,
 * user-friendly messages without exposing raw error codes or stack traces.
 */
export function friendlyAuthError(
  err: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : ''
  const rawMessage = err instanceof Error ? err.message : ''
  const combined = `${code} ${rawMessage}`.toLowerCase()

  if (combined.includes('cancelled') || combined.includes('popup-closed-by-user')) {
    return 'Sign-in was cancelled. You can continue offline or try again anytime.'
  }
  if (combined.includes('invalid-credential') || combined.includes('wrong-password')) {
    return 'That email and password do not match an existing account.'
  }
  if (combined.includes('user-not-found')) {
    return 'No account was found for that email address.'
  }
  if (combined.includes('invalid-email')) {
    return 'Please enter a valid email address.'
  }
  if (combined.includes('email-already-in-use')) {
    return 'An account with that email already exists. Try signing in instead.'
  }
  if (combined.includes('weak-password')) {
    return 'Choose a stronger password with at least 6 characters.'
  }
  if (combined.includes('too-many-requests')) {
    return 'Too many attempts right now. Wait a moment and try again.'
  }
  if (combined.includes('network-request-failed') || combined.includes('unavailable')) {
    return 'No internet connection. Your local tile calculator and saved projects still work offline.'
  }
  if (combined.includes('requires-recent-login')) {
    return 'For your security, please verify your sign-in before deleting your account.'
  }
  if (combined.includes('no_credential') || combined.includes('no google account')) {
    return 'No Google account is available on this device. You can sign in with email and password instead.'
  }
  if (combined.includes('user-mismatch') || combined.includes('credential-already-in-use')) {
    return 'Please re-authenticate using the same account you are signed in with.'
  }

  if (rawMessage && !rawMessage.includes('Firebase:') && !rawMessage.includes('auth/')) {
    return rawMessage
  }
  return fallback
}
