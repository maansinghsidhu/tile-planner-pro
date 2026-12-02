import { execSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT = process.cwd()
const DIST_DIR = resolve(ROOT, 'dist')
const ANDROID_ASSETS_MAIN = resolve(ROOT, 'android/app/src/main/assets')
const ANDROID_ASSETS_MAIN_PUBLIC = resolve(ANDROID_ASSETS_MAIN, 'public')
const ANDROID_ASSETS_FOSS = resolve(ROOT, 'android/app/src/foss/assets')
const ANDROID_ASSETS_FOSS_PUBLIC = resolve(ANDROID_ASSETS_FOSS, 'public')
const ANDROID_ASSETS_PLAY = resolve(ROOT, 'android/app/src/play/assets')
const ANDROID_ASSETS_PLAY_PUBLIC = resolve(ANDROID_ASSETS_PLAY, 'public')
const CAP_BUILD_GRADLE = resolve(ROOT, 'android/app/capacitor.build.gradle')

const FOSS_PRIVACY_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Tile Planner Pro FOSS — Privacy Policy</title>
  </head>
  <body>
    <h1>Privacy Policy (FOSS Offline Edition)</h1>
    <p>Tile Planner Pro FOSS runs 100% offline on your device. No account, analytics, trackers, or cloud storage SDKs are included.</p>
    <p>Questions or issues: <a href="https://github.com/maansinghsidhu/tile-planner-pro/issues">github.com/maansinghsidhu/tile-planner-pro/issues</a></p>
  </body>
</html>
`

function run(cmd, env = {}) {
  execSync(cmd, {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, ...env },
  })
}

function copyDist(targetDir) {
  rmSync(targetDir, { recursive: true, force: true })
  mkdirSync(targetDir, { recursive: true })
  cpSync(DIST_DIR, targetDir, { recursive: true })
}

function collectFiles(dir) {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...collectFiles(full))
    else if (/\.(js|mjs|css|html|json)$/i.test(entry.name)) out.push(full)
  }
  return out
}

function verifyFossWebPurity(dir) {
  const forbidden = [
    'firebaseapp.com',
    'firebase/auth',
    'firebase/firestore',
    'tile-planner-r1hsz',
    'GoogleSignIn',
    'purchases-capacitor',
    'revenuecat',
  ]
  for (const file of collectFiles(dir)) {
    const content = readFileSync(file, 'utf8')
    for (const token of forbidden) {
      if (content.includes(token)) {
        throw new Error(`FOSS purity violation: found "${token}" in ${file}`)
      }
    }
  }
  console.log('Verified FOSS web assets contain zero Firebase/GoogleSignIn/RevenueCat references.')
}

function isolateCapacitorBillingPlugin() {
  if (existsSync(CAP_BUILD_GRADLE)) {
    const gradle = readFileSync(CAP_BUILD_GRADLE, 'utf8')
    const updated = gradle.replace(
      /(?:^|\n)\s*implementation\s+project\(':revenuecat-purchases-capacitor'\)/g,
      "\n    playImplementation project(':revenuecat-purchases-capacitor')",
    )
    writeFileSync(CAP_BUILD_GRADLE, updated, 'utf8')
    const verifyGradle = readFileSync(CAP_BUILD_GRADLE, 'utf8')
    if (/(?:^|\n)\s*implementation\s+project\(':revenuecat-purchases-capacitor'\)/.test(verifyGradle)) {
      throw new Error('FOSS isolation failed: :revenuecat-purchases-capacitor is still scoped to implementation.')
    }
    console.log('Scoped :revenuecat-purchases-capacitor to playImplementation in capacitor.build.gradle.')
  }

  const mainPlugins = resolve(ANDROID_ASSETS_MAIN, 'capacitor.plugins.json')
  mkdirSync(ANDROID_ASSETS_FOSS, { recursive: true })
  mkdirSync(ANDROID_ASSETS_PLAY, { recursive: true })

  if (existsSync(mainPlugins)) {
    const pluginsJson = readFileSync(mainPlugins, 'utf8')
    writeFileSync(resolve(ANDROID_ASSETS_PLAY, 'capacitor.plugins.json'), pluginsJson, 'utf8')
    rmSync(mainPlugins, { force: true })
  } else if (!existsSync(resolve(ANDROID_ASSETS_PLAY, 'capacitor.plugins.json'))) {
    writeFileSync(resolve(ANDROID_ASSETS_PLAY, 'capacitor.plugins.json'), '[]\n', 'utf8')
  }
  writeFileSync(resolve(ANDROID_ASSETS_FOSS, 'capacitor.plugins.json'), '[]\n', 'utf8')

  if (existsSync(mainPlugins)) {
    throw new Error('FOSS isolation failed: main/assets/capacitor.plugins.json still exists.')
  }
  const fossPlugins = readFileSync(resolve(ANDROID_ASSETS_FOSS, 'capacitor.plugins.json'), 'utf8').trim()
  if (fossPlugins !== '[]') {
    throw new Error('FOSS isolation failed: foss/assets/capacitor.plugins.json must be empty.')
  }
}

console.log('1/4 Building FOSS web assets (VITE_APP_FLAVOR=foss)...')
run('npm run build', { VITE_APP_FLAVOR: 'foss' })
copyDist(ANDROID_ASSETS_FOSS_PUBLIC)
writeFileSync(join(ANDROID_ASSETS_FOSS_PUBLIC, 'privacy.html'), FOSS_PRIVACY_HTML, 'utf8')
verifyFossWebPurity(ANDROID_ASSETS_FOSS_PUBLIC)

console.log('2/4 Building Play web assets (VITE_APP_FLAVOR=play)...')
run('npm run build', { VITE_APP_FLAVOR: 'play' })
copyDist(ANDROID_ASSETS_PLAY_PUBLIC)

console.log('3/4 Syncing Capacitor Android config & isolating flavor plugins...')
run('npx cap sync android')
isolateCapacitorBillingPlugin()

console.log('4/4 Cleaning main/assets/public so flavor assets stay isolated...')
if (existsSync(ANDROID_ASSETS_MAIN_PUBLIC)) {
  rmSync(ANDROID_ASSETS_MAIN_PUBLIC, { recursive: true, force: true })
}
console.log('Flavor web assets synced cleanly.')
