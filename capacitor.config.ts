import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'app.tileplanner.pro',
  appName: 'Tile Planner',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
    // Android 15 draws apps edge to edge, so the WebView has to keep clear
    // of the status and navigation bars.
    adjustMarginsForEdgeToEdge: 'force',
  },
}

export default config
