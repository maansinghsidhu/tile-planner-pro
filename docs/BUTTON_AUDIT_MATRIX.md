# Tile Planner Pro — Complete Button, Feature & Screen Audit Matrix

- **App ID**: `app.tileplanner.pro`
- **Stack**: React 19 + TypeScript + Vite + Capacitor 7 (`android/`)
- **Flavors**: `foss` (100% offline, zero Firebase/Play Services/Billing) & `play` (optional Firebase Auth/Sync + Studio Pro preview/billing)
- **Target Locales (13)**: `en, es, pt-BR, fr, de, it, ja, ko, zh-CN, hi, id, tr, ar`

---

## 1. Global Header & Navigation Shell (`src/App.tsx`)

| # | Control / Element | Identifier / Label | Expected Real Function | Initial Code Status | Fix / Hardening Applied |
|---|---|---|---|---|---|
| 1 | Brand Logo Button | `Tile Planner` | Navigates to `#/calculator` | Working | Verified |
| 2 | Imperial Unit Button | `data-testid="unit-imperial"` (`ft/in`) | Switches project units to `imperial` with haptic feedback and updates all fields/results | Working | Verified |
| 3 | Metric Unit Button | `data-testid="unit-metric"` (`m/mm`) | Switches project units to `metric` with haptic feedback and updates all fields/results | Working | Verified |
| 4 | Free Preview Badge | `Free preview` (`sm+`) | Visible in Play flavor when `tierPreview === 'free'` | Working | Verified |
| 5 | User Email Badge | `{user.email}` | Navigates to `#/account` when signed in | Working | Verified |
| 6 | Mobile Bottom Tabs (5) | `nav-mobile-{calculator,layout,camera,studio,account}` (Play) / `projects` instead of `studio` (FOSS) | Switches hash route cleanly without reload, scrolls to top | Working | Verified |
| 7 | Desktop Nav Tabs (9 Play / 7 FOSS) | `nav-{calculator,layout,materials,whatif,camera,studio,advisor,projects,account}` | Switches hash route cleanly | Working | Verified |
| 8 | Mobile Results Toggle | `data-testid="toggle-results"` (`Show results (N tiles)` / `Hide results`) | Expands/collapses inline `MaterialsPage` results on mobile Calculate screen | Working | Verified |
| 9 | Legal Modal (from Subscription) | `ModalSheet` (`Privacy Policy` / `Terms of Service`) + Close `×` | Displays localized legal details and closes cleanly | Working | Verified |

---

## 2. Calculator Screen (`#/calculator` — `src/pages/Calculator.tsx`, `AreaCard.tsx`, `TilePicker.tsx`)

| # | Control / Element | Identifier / Label | Expected Real Function | Initial Code Status | Fix / Hardening Applied |
|---|---|---|---|---|---|
| 10 | Preset: Bathroom | `data-testid="preset-bathroom"` | Loads Bathroom preset (Floor + Wall behind the bath) & recalculates | Working (English seed area names) | Localized default area names across all 13 locales via `areaDisplayName` |
| 11 | Preset: Kitchen | `data-testid="preset-kitchen"` | Loads Kitchen preset (`Kitchen floor`, 12" stone grid) | Working (English seed area name) | Localized `Kitchen floor` across all 13 locales |
| 12 | Preset: Hall | `data-testid="preset-hall"` | Loads Hall preset (`Hall floor`, narrow corridor wood-look plank) | Working (English seed area name) | Localized `Hall floor` across all 13 locales |
| 13 | Preset: Shower | `data-testid="preset-shower"` | Loads Shower preset (`Shower floor`, waterproofing + membrane + mosaic) | Working (English seed area name) | Localized `Shower floor` across all 13 locales |
| 14 | Measure From Photo | `data-testid="measure-from-photo"` | Navigates to `#/camera` | Working | Verified |
| 15 | See It (per area) | `data-testid="layout-{area.id}"` | Navigates to `#/layout` | Working | Verified |
| 16 | Area Name Field | `#area-name-{id}` | Edits area name and updates Breakdown/Layout/Materials titles | Working (unlocalized default name) | Displays localized default name when untouched, preserves custom edits |
| 17 | Remove Area Button | `data-testid="remove-area-{id}"` | Removes area when `areas.length > 1` | Working | Verified |
| 18 | Surface Kind Select | `#area-kind-{id}` | Switches between Floor, Wall, Backsplash, Shower floor, Counter (sets `heightMm` for walls) | Working | Verified |
| 19 | Room Length / Width / Wall Height | `#area-length-{id}`, `#area-width-{id}`, `#area-height-{id}` | Updates dimensions in mm (displayed in m or ft) and recalculates tile counts | Working | Verified |
| 20 | Tile Preset Grid | `data-testid="tile-{tile.id}"` | Selects tile for area and updates layout & box counts | Working | Verified |
| 21 | Add Custom Tile Toggle | `data-testid="add-custom-tile"` | Expands/collapses custom tile length/width inputs | Working | Verified |
| 22 | Confirm Add Tile | `data-testid="add-tile-confirm"` | Creates custom tile in project and selects it for area | Working | Verified |
| 23 | Tile Design Swatches (13) | `data-testid="design-{designId}"` | Applies procedural texture (`plain`, `stone`, `marble`, `slate`, `wood`, `subway`, `brick`, `mosaic`, `penny`, `hex`, `terrazzo`, `concrete`, `checker`) | Working | Verified |
| 24 | Use Own Tile Photo | `data-testid="tile-photo-input"` + button | Opens file picker and renders user photo onto every tile | Working | Verified |
| 25 | Grout Width & Colour | `#grout-width-{id}`, color input + hex input | Updates grout joint width & colour; localized `aria-label` | Hardcoded English hex `aria-label` | Localized via `t('hexColourAria', { label })` |
| 26 | Pattern Select | `#area-pattern-{id}` | Switches between 6 patterns (`stack`, `offset-50`, `offset-33`, `offset-25`, `herringbone`, `diagonal`) | Working | Verified |
| 27 | Where It Starts | `SegmentedControl` (`At the corner` / `Centred` / `At the edge`) | Changes layout origin and updates tile & cut counts | Working | Verified |
| 28 | Spare Allowance (%) | `#area-waste-{id}` | Updates spare waste % on top of layout waste | Working | Verified |
| 29 | + Another Area | `data-testid="add-area"` | Adds a new area card (`New area`) to the project | Working | Verified |

---

## 3. Layout Screen (`#/layout` — `src/pages/Layout.tsx`, `src/render/canvas.ts`, `src/render/pdf.ts`)

| # | Control / Element | Identifier / Label | Expected Real Function | Initial Code Status | Fix / Hardening Applied |
|---|---|---|---|---|---|
| 30 | Surface Selector | `data-testid="layout-surface-select"` | Switches selected surface (e.g. Floor vs Wall behind the bath), updating 2D canvas, pattern badge & cut list | **BROKEN**: Only updated `area` cuts/badge; 2D canvas stayed hardcoded on `room.floor` | Fixed surface lookup across `scenes` so selecting a wall renders that wall on the 2D canvas & exports it |
| 31 | View Mode Switch | `SegmentedControl` (`From above` / `The room`) | Toggles between 2D plan and 3D doorway perspective | Working | Verified |
| 32 | Save Picture (PNG) | `data-testid="save-picture"` | Exports 2D/3D canvas as PNG | **BROKEN on Android WebView** (`blob:` link ignored + crashed if floor null) | Added native `AppExportPlugin` (`MediaStore.Downloads`), null guard, localized canvas legend/title, and confirmation Callout |
| 33 | Layout Sheet (PDF) | `data-testid="save-sheet"` | Generates vector PDF layout sheet and saves it | **BROKEN on Android WebView** (`blob:` link ignored) | Wired `AppExportPlugin` + `layout-export-notice` confirmation Callout |
| 34 | Back to Numbers | `Back to the numbers` | Navigates to `#/calculator` | Working | Verified |
| 35 | Save This Job | `Save this job` | Navigates to `#/projects` | Working | Verified |
| 36 | Empty State CTA | `Go to the calculator` | Navigates to `#/calculator` when no surfaces exist | Working | Verified |

---

## 4. Materials & Price Guide (`#/materials` & Calculator inline — `src/pages/Materials.tsx`, `PriceBookCard.tsx`)

| # | Control / Element | Identifier / Label | Expected Real Function | Initial Code Status | Fix / Hardening Applied |
|---|---|---|---|---|---|
| 37 | Notched Trowel Select | `#materials-trowel` | Changes mortar coverage & recalculates 50 lb bags | Working | Verified |
| 38 | Underlayment Select | `#materials-underlayment` | Changes underlayment type & recalculates sheets/membrane/levelling bags | Working | Verified |
| 39 | Waterproofing Toggle | `role="switch"` (`Waterproofing membrane`) | Toggles waterproofing membrane kits & advisor warnings | Working | Verified |
| 40 | Edge Trim Toggle | `role="switch"` (`Edge trim or bullnose`) | Toggles perimeter bullnose/trim pieces | Working | Verified |
| 41 | The Document (PDF) | `data-testid="save-document"` | Builds job material take-off PDF and saves it | **BROKEN on Android WebView** (`blob:` download silent fail) | Wired `AppExportPlugin` + `materials-export-notice` Callout |
| 42 | The Shopping List (CSV) | `data-testid="save-list"` | Builds CSV shopping list and saves it | **BROKEN on Android WebView** (`blob:` download silent fail) | Wired `AppExportPlugin` + `materials-export-notice` Callout |
| 43 | What If Pattern Button | `data-testid="open-whatif"` | Navigates to `#/whatif` | Working | Verified |
| 44 | Price Book Change/Close | `Change` / `Close` per price entry | Opens/closes Low & High custom price inputs | Working | Verified |
| 45 | Price Low/High Inputs | `Low` / `High` `NumberField`s | Overrides guide price and recalculates total tile cost | Working | Verified |
| 46 | Put Entry Price Back | `Put the guide's price back` | Clears override for single entry | Working | Verified |
| 47 | Put Guide Back | `Put the guide back` | Clears all custom price overrides | Working | Verified |

---

## 5. What If Screen (`#/whatif` — `src/pages/WhatIf.tsx`)

| # | Control / Element | Identifier / Label | Expected Real Function | Initial Code Status | Fix / Hardening Applied |
|---|---|---|---|---|---|
| 48 | Pattern Picker | `SegmentedControl` (6 patterns) | Selects candidate pattern to preview in comparison table | Working | Verified |
| 49 | Origin Picker | `SegmentedControl` (`At the corner` / `Centred` / `At the edge`) | Selects candidate origin in comparison table | Working | Verified |
| 50 | Apply & See It Laid Out | `Apply & see it laid out` | Updates `areas[0]` pattern & origin and navigates to `#/layout` | Working | Verified |
| 51 | Empty State CTA | `Go to the calculator` | Navigates to `#/calculator` | Working | Verified |

---

## 6. Camera Screen (`#/camera` — `src/pages/Camera.tsx`)

| # | Control / Element | Identifier / Label | Expected Real Function | Initial Code Status | Fix / Hardening Applied |
|---|---|---|---|---|---|
| 52 | Take a Photo | `data-testid="camera-photo-input"` + button | Opens camera/photo picker, detects grout lines on-device | Working | Verified |
| 53 | Known Size Select | `What do you know the size of?` | Sets reference length in mm (`door-uk`, `door-us`, `bath`, `worktop`, `card`, `tile`) | Working | Verified |
| 54 | Work It Out | `Work it out` | Computes single tile size from reference span & tile count | Working | Verified |
| 55 | Use This | `data-testid="use-phone-measurement"` | Applies measured tile size & room length to active project | Working | Verified |
| 56 | Measure With AI (Play) | `data-testid="measure-with-ai"` | Calls Cloud AI room measurement (disabled when Free or no photo) | Working | Verified |
| 57 | Identify Tile (Play) | `data-testid="identify-with-ai"` | Calls Cloud AI tile identification (disabled when Free or no photo) | Working | Verified |
| 58 | View Studio Pro Plans | `View Studio Pro plans` | Shown when Free in Play; navigates to `#/subscription` | Working | Verified |
| 59 | Back to the Numbers | `Back to the numbers` | Navigates to `#/calculator` | Working | Verified |

---

## 7. Studio Screen (`#/studio` — `src/pages/Studio.tsx`, Play flavor)

| # | Control / Element | Identifier / Label | Expected Real Function | Initial Code Status | Fix / Hardening Applied |
|---|---|---|---|---|---|
| 60 | View Studio Pro Plans (Paywall) | `data-testid="view-studio-plans"` | Navigates to `#/subscription` when Free | Working | Verified |
| 61 | Sign In to Link Purchases (Paywall) | `Sign in to link purchases across devices` | Navigates to `#/login` when signed out & Free | Working | Verified |
| 62 | Buy / Restore Studio (Paywall) | `Buy the Studio` / `Restore purchases` | Triggers Play billing purchase / restore when signed in & Free | Working | Verified |
| 63 | Back to Calculator (FOSS / Paywall) | `Back to the calculator` | Navigates to `#/calculator` | Working | Verified |
| 64 | Take Photo of Room | `data-testid="room-photo-input"` + button | Selects/captures room photo | Working | Verified |
| 65 | Known Size Select | `What is the known size in the picture?` | Sets scale reference | Working | Verified |
| 66 | Measure It | `data-testid="measure-room"` | Measures room via Cloud AI | Working | Verified |
| 67 | Take Photo of Tile + Identify It | `data-testid="tile-photo-input"`, `data-testid="identify-tile"` | Captures tile photo and identifies size/material/finish | Working | Verified |
| 68 | Design Brief + Propose Three | `data-testid="design-brief"`, `data-testid="make-designs"` | Generates 3 Cloud AI proposals + `Use this` applies proposal to calculator | Working | Verified |
| 69 | Draw It | `data-testid="render-room"` | Generates photorealistic room render | Working | Verified |
| 70 | Go to Materials / Ask Advisor | `Go to the materials`, `data-testid="go-to-advisor"` | Navigates to `#/materials` or `#/advisor` | Working | Verified |

---

## 8. Advisor Screen (`#/advisor` — `src/pages/Advisor.tsx`, Play flavor)

| # | Control / Element | Identifier / Label | Expected Real Function | Initial Code Status | Fix / Hardening Applied |
|---|---|---|---|---|---|
| 71 | View Studio Pro Plans (Paywall) | `data-testid="view-advisor-plans"` | Navigates to `#/subscription` when Free | Working | Verified |
| 72 | Starter Prompt Chips (3) | `Is my tile too big...`, `What should I check...`, `What should I ask...` | Sends starter prompt to `cloudAdvisor.ask` | Working | Verified |
| 73 | Advisor Input & Ask Submit | `data-testid="advisor-input"`, `data-testid="advisor-send"` | Sends custom question (>=10 chars) to `cloudAdvisor.ask` | Working (`scrollIntoView` threw in jsdom) | Guarded `scrollIntoView?.(...)` |
| 74 | Apply Suggestion Button | `I will change that` | Applies recommended tile, pattern & grout width to project | **STUBBED**: Only called `setApplied(...)` without updating project state | Implemented real project update (`updateArea`, `updateTile`, `addTile`) + localized confirmation notice |

---

## 9. Projects Screen (`#/projects` — `src/pages/Projects.tsx`)

| # | Control / Element | Identifier / Label | Expected Real Function | Initial Code Status | Fix / Hardening Applied |
|---|---|---|---|---|---|
| 75 | Job Name Input | `TextField` (`Name`) | Sets project title (or falls back to localized area name) | Partial (English fallback area name) | Localized fallback area name via `areaDisplayName` |
| 76 | Save It Button | `data-testid="save-project"` | Saves project locally (and cloud if Pro + signed in), enforces 3-project Free limit (`At the limit`) | Working | Verified |
| 77 | Load Project Button | `data-testid="load-{p.id}"` | Restores saved project into calculator and navigates to `#/calculator` | Working | Verified |
| 78 | Delete Project Button | `data-testid="delete-{p.id}"` | Deletes saved project locally (and from cloud if enabled) | Working | Verified |

---

## 10. Account / Settings Screen (`#/account` — `src/pages/Account.tsx`)

| # | Control / Element | Identifier / Label | Expected Real Function | Initial Code Status | Fix / Hardening Applied |
|---|---|---|---|---|---|
| 79 | Sign In / Create Account | `data-testid="open-login-screen"` | Navigates to `#/login` (Play signed out) | Working | Verified |
| 80 | Saved Projects Shortcut | `data-testid="go-to-projects"` | Navigates to `#/projects` | Working | Verified |
| 81 | Sync Now / Log Out / Delete Account | `Sync now`, `logout-start`, `delete-account-start` | Cloud sync, logout modal (`logout-confirm`), 2-step + re-auth account deletion | Working | Verified |
| 82 | Manage Plan & Studio Pro / View Included Features | `data-testid="open-subscription-screen"` | Navigates to `#/subscription` | Working | Verified |
| 83 | Language Picker Button & Modal | `data-testid="open-language-picker"`, `language-option-system`, `language-option-{tag}` (13 locales) | Opens language sheet, persists locale, updates `dir="rtl"` for `ar` & syncs native `AppLocalePlugin` | Minor overflow risk on narrow phones | Added `flex-wrap` on row + fixed `syncNativeLocaleOnBoot` when native tag is `""` |
| 84 | Theme Switcher | `SegmentedControl` (`System` / `Light` / `Dark`) | Toggles `.dark`/`.light` class & `theme-color` meta, persists in localStorage | **BROKEN in Dark Mode on API 33 WebView**: `bg-ink-900/95` used `color-mix(in oklab, ...)` unsupported in Chromium 103, leaving sticky `<header>` & `<nav>` white with unreadable white text | Replaced `bg-ink-900/95` with solid `bg-ink-900` (`var(--color-ink-900)`) in `src/App.tsx`; verified in `36_settings_dark_theme.png` |
| 85 | Measurement Units Switcher | `SegmentedControl` (`Metric (m/mm)` / `Imperial (ft/in)`) | Switches project units | Working | Verified |
| 86 | Default Spare Allowance | `SegmentedControl` (`5%` / `10%` / `15%`) | Updates preference & `areas[0].wastePct` | Working | Verified |
| 87 | Tactile Haptics Toggle | `Toggle` (`Tactile haptics`) | Persists haptics preference | Working | Verified |
| 88 | Export JSON Backup | `Export JSON backup` | Exports local projects, overrides & active state as `.json` | **BROKEN on Android WebView** (`blob:` download silent fail) | Wired through `downloadText` -> `AppExportPlugin` (`MediaStore.Downloads`) |
| 89 | Import JSON Backup | `Import JSON backup` | Imports & merges `.json` backup into local projects & price book | Working | Verified |
| 90 | Reset App Preferences + Confirm | `Reset app preferences` -> Modal `Reset preferences` | Resets theme, haptics & default waste without deleting projects | Working | Verified |
| 91 | Privacy Policy / Terms / Licenses Modals | `Privacy Policy`, `Terms of Service`, `Open-source licenses` | Opens localized reader modals and closes cleanly | Missing focus management & Chromium 103 AX subtree sync | Added dialog focus + fresh wrapper key in `ModalSheet` (`src/components/BrandHero.tsx`); verified in `35_legal_privacy_modal.png` & `40_settings_licenses_modal.png` |
| 92 | Star on GitHub / Rate / Share / Feedback | External links + `Share app` | Opens GitHub/Play/mailto or native share/clipboard fallback | Working | Verified |
| 93 | Preview Options (Free ↔ Pro Switcher, Play) | `id="developer-preview-toggle"`, `tier-preview-{live,free,pro}` (`Default` / `Free (3 max)` / `Studio Pro`) | Expands collapsible section and switches `tierPreview` live across all screens | Card `overflow-hidden` clipped Chromium AX child tree on expand | Removed `overflow-hidden`, added `key` refresh + explicit `id`s on `Account.tsx` & `SegmentedControl`; verified in `31_settings_tier_free.png` & `41_studio_pro_restored.png` |

---

## 11. Login & Subscription Screens (`#/login`, `#/subscription`)

| # | Control / Element | Identifier / Label | Expected Real Function | Initial Code Status | Fix / Hardening Applied |
|---|---|---|---|---|---|
| 94 | Sign In / Create Account Toggle | `SegmentedControl` | Switches form mode between sign-in and account creation | Working | Verified |
| 95 | Continue With Google | `Continue with Google` | Triggers native Credential Manager / Google Sign-In in Play flavor | Working | Verified |
| 96 | Email / Password / Show-Hide Toggle | `#auth-email`, `#auth-password`, eye toggle | Validates input and toggles password visibility | Working | Verified |
| 97 | Submit & Forgot Password | `data-testid="sign-in-submit"`, `Forgot your password?` | Authenticates or sends reset email | Working | Verified |
| 98 | Continue Offline | `data-testid="continue-offline"` | Navigates to `#/calculator` | Working | Verified |
| 99 | Subscription Back Button | `← Back to settings` | Navigates to `#/account` | Wrong arrow direction in `ar` RTL (`←`) | Fixed `ar.ts` arrow to `→ العودة للإعدادات` |
| 100 | Plan Cards (Monthly / Yearly / Lifetime) | `Monthly`, `Yearly`, `Lifetime Studio` | Selects active plan | Working | Verified |
| 101 | Continue With Plan CTA | `Continue with {plan} plan` | Starts checkout / shows launch notice | **BROKEN i18n**: interpolated raw English `'yearly'`/`'monthly'`/`'lifetime'` | Localized plan name passed to `{plan}` |
| 102 | Restore Purchases / Manage Sub / Legal | `Restore purchases`, `Manage subscription`, `Terms of Service`, `Privacy Policy` | Restores purchases, opens Play subscriptions, opens legal modal | Working | Verified |

---

## 12. Native Android Superpowers & Plugins (`android/app/src/main/`)

| # | Feature | File | Expected Real Function | Initial Code Status | Fix / Hardening Applied |
|---|---|---|---|---|---|
| 103 | App Shortcuts (3) | `res/xml/shortcuts.xml` + `MainActivity.java` | Long-press app icon opens `#/calculator`, `#/layout`, or `#/camera` | Cold-start `evaluateJavascript` race before WebView loaded | Fixed cold-start routing via `pendingShortcutRoute` + `AppLocale.getLaunchRoute` |
| 104 | Per-App Locale (API 33 + Legacy) | `AppLocaleManager.java` + `AppLocalePlugin.java` + `locales_config.xml` | Syncs 13-locale Android per-app language with WebView UI & RTL layout | Potential stale localStorage when switching back to system default | Fixed `syncNativeLocaleOnBoot` on native platform |
| 105 | Native File Export (Downloads) | `AppExportPlugin.java` + `MainActivity.java` | Saves PNG, PDF, CSV, JSON exports to `Downloads/TilePlannerPro` via `MediaStore` | Missing (WebView `blob:` links dropped) | Implemented `AppExportPlugin` & wired in `download.ts` |
