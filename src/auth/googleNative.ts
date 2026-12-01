import { Capacitor, registerPlugin } from '@capacitor/core'

export interface NativeGoogleSignInResult {
  idToken: string
  rawNonce?: string
  email?: string
  displayName?: string
}

interface GoogleSignInPlugin {
  signIn: (options: { serverClientId: string }) => Promise<NativeGoogleSignInResult>
}

const GoogleSignIn = registerPlugin<GoogleSignInPlugin>('GoogleSignIn')

/**
 * Default Web OAuth 2.0 Client ID configured on the `tile-planner-r1hsz`
 * Identity Platform tenant in Firebase. Override with VITE_GOOGLE_WEB_CLIENT_ID
 * if another OAuth client is provisioned.
 */
export const GOOGLE_WEB_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID ||
  '333602958668-qn73jkv0fqr87j3l7bpv17miv183a99c.apps.googleusercontent.com'

export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform()
}

export async function signInWithGoogleNative(): Promise<NativeGoogleSignInResult> {
  if (!GOOGLE_WEB_CLIENT_ID) {
    throw new Error('Google sign-in is not configured for this build.')
  }
  return GoogleSignIn.signIn({ serverClientId: GOOGLE_WEB_CLIENT_ID })
}
