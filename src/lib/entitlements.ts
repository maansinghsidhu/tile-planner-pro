/**
 * What is unlocked.
 *
 * Everything is free today, so every flag is open. When the paid tier comes
 * back, this is the one file that changes: the pages ask here instead of
 * deciding for themselves.
 */
export interface Entitlements {
  /** The AI on the server: the advisor, the room measure, the tile tool, the studio and the render. */
  cloudAI: boolean
  /** The photorealistic render, which is the expensive one. */
  render: boolean
}

export const ENTITLEMENTS: Entitlements = {
  cloudAI: true,
  render: true,
}
