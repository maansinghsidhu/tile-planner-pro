import type { BackendAdapter } from '@/backend/types'
import { FREE_ENTITLEMENTS } from '@/lib/entitlements'

/**
 * Pure offline backend for the `foss` flavor.
 *
 * Contains zero Firebase, Google Play Services, Credential Manager, RevenueCat,
 * or external network SDK references so F-Droid / FOSS builds remain 100% pure.
 */
export const backend: BackendAdapter = {
  flavor: 'foss',
  isFirebaseConfigured: false,
  tenantId: '',
  databaseId: '',
  feedbackUrl: 'https://github.com/maansinghsidhu/tile-planner-pro/issues',

  subscribeAuthState(cb) {
    cb(null)
    return () => {}
  },

  async signInWithEmail() {
    throw new Error('Cloud accounts are not included in the offline FOSS edition.')
  },

  async signUpWithEmail() {
    throw new Error('Cloud accounts are not included in the offline FOSS edition.')
  },

  async signInWithGoogle() {
    throw new Error('Cloud accounts are not included in the offline FOSS edition.')
  },

  async signOut() {
    // No-op in offline FOSS edition.
  },

  async sendPasswordReset() {
    throw new Error('Cloud accounts are not included in the offline FOSS edition.')
  },

  async reauthenticateWithPassword() {
    throw new Error('Cloud accounts are not included in the offline FOSS edition.')
  },

  async reauthenticateWithGoogle() {
    throw new Error('Cloud accounts are not included in the offline FOSS edition.')
  },

  async deleteCurrentAccount() {
    // No-op in offline FOSS edition.
  },

  async fetchEntitlement() {
    return {
      ...FREE_ENTITLEMENTS,
      cloudAI: false,
      render: false,
      studio: false,
      syncAllowed: false,
    }
  },

  async connectStore() {
    return false
  },

  async queryStudioProducts() {
    return []
  },

  async buyStudio() {
    throw new Error('In-app purchases are not included in the offline FOSS edition.')
  },

  async restoreStudio() {
    return false
  },

  async setStoreAccount() {
    // No-op in offline FOSS edition.
  },

  async listCloudProjects() {
    return []
  },

  async saveCloudProject() {
    // Offline FOSS edition stores projects locally on device.
  },

  async deleteCloudProject() {
    // Offline FOSS edition stores projects locally on device.
  },

  async loadCloudPriceBook() {
    return {}
  },

  async saveCloudPriceBook() {
    // Offline FOSS edition stores price book overrides locally on device.
  },

  async measureCloudRoom() {
    throw new Error('Cloud room measurement is unavailable in the offline FOSS edition.')
  },

  async identifyCloudTile() {
    throw new Error('Cloud tile identification is unavailable in the offline FOSS edition.')
  },

  async designCloudStudio() {
    throw new Error('Cloud AI Design Studio is unavailable in the offline FOSS edition.')
  },

  async renderCloudRoom() {
    throw new Error('Cloud room rendering is unavailable in the offline FOSS edition.')
  },

  async askCloudAdvisor() {
    throw new Error('Cloud AI advisor is unavailable in the offline FOSS edition.')
  },
}
