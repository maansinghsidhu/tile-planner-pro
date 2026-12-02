/**
 * Lightweight tactile feedback helper for web and Android WebView.
 */
export function triggerHaptic(enabled: boolean, durationMs = 12): void {
  if (!enabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return
  }
  try {
    navigator.vibrate(durationMs)
  } catch {
    /* vibration blocked or unsupported */
  }
}
