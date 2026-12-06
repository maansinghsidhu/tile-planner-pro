# Deep QA, Full Button & 13-Language Visual Audit Report — Tile Planner Pro

- **App / Package ID**: `app.tileplanner.pro` (FOSS & Play dual flavors)
- **Repository**: `https://github.com/maansinghsidhu/tile-planner-pro`
- **Branch / PR**: `feat/deep-qa-button-i18n-audit` ([PR #2](https://github.com/maansinghsidhu/tile-planner-pro/pull/2))
- **Final 100% Green CI Run**: [`47621267298`](https://github.com/maansinghsidhu/tile-planner-pro/actions/runs/47621267298)
  - **Stage 1 (`compile-check`)**: `success` — Vitest (`27/27` files, `295/295` tests), `tsc`, `eslint`, `lintFossDebug`, `testFossDebugUnitTest`, `testPlayDebugUnitTest`, FOSS flavor isolation check
  - **Stage 2 (`release-and-maestro`)**: `success` — Dual R8 release & debug APKs, FOSS DEX/asset binary purity check, KVM API 33 Android Emulator (`pixel_6`) + Maestro `00-foss-smoke` (`1/1` passed) + `.maestro/` (`3/3` passed: `01-calculator-and-materials`, `02-layout-camera-projects`, `03-studio-advisor-settings-tiers`), 13-locale visual screenshot sweep (`26/26` PNGs), Pillow contact sheets, zero fatal crashes in `logcat`

---

## 1. Defects & Gaps Discovered and Fixed

1. **Dark Mode Header & Bottom Navigation White-on-White Regression (`src/App.tsx`)**:
   - **Visual Finding**: Inspecting `36_settings_dark_theme.png` revealed that Tailwind v4's `bg-ink-900/95` compiled a light-mode hex fallback (`#fffffff2`) ahead of `color-mix(in oklab, var(--color-ink-900) 95%, transparent)`. Chromium 103 in the API 33 Android WebView does not support `color-mix()`, leaving the sticky `<header>` and fixed bottom `<nav>` bright white while text flipped to white `#f1f5f9`.
   - **Fix**: Switched `<header>` and `<nav>` in `src/App.tsx` to solid `bg-ink-900` (`var(--color-ink-900)`), visually confirmed crisp dark slate `#111a2b` in `36_settings_dark_theme.png` from run `47621267298`.
2. **Stubbed `applySuggestion` Handler in `src/pages/Advisor.tsx`**:
   - **Finding**: Clicking `"I will change that"` (`applySuggestion`) only set a success banner without mutating project state.
   - **Fix**: Wired `applySuggestion` to apply `recommendedTileId` (or match/create matching tile), `recommendedPatternId`, and `recommendedGroutWidthMm` to `project.areas[0]` via `updateArea` / `updateTile` / `addTile`, guarded `scrollIntoView?.(...)` for test/WebView safety, and added `InteractiveFlows.test.ts`.
3. **Layout 2D Surface Switch & Native Export on Android (`src/pages/Layout.tsx`, `src/pages/Materials.tsx`, `src/lib/download.ts`, `AppExportPlugin.java`)**:
   - **Finding**: Selecting `"Wall behind the bath"` in `Layout` updated only the badge and cut list while keeping `room.floor` on the canvas, and `blob:` downloads silently failed in Capacitor Android WebView.
   - **Fix**: Fixed surface lookup across `scenes` in `Layout.tsx`, localized canvas labels (`canvasWholeTileLabel`, `canvasCutTileLabel`, `areaDisplayName`), implemented native `AppExportPlugin` (`MediaStore.Downloads/TilePlannerPro` on API 29+), added a 1500ms synchronous `toDataURL` fallback in `downloadCanvas` for software-GL WebViews, and hoisted `exportNotice` banners above export buttons.
4. **Cold-Start App Shortcut Routing & Boot Locale Flash (`MainActivity.java`, `AppLocalePlugin.java`, `src/main.tsx`, `src/i18n/index.ts`, `src/App.tsx`)**:
   - **Finding**: Cold-starting from a shortcut intent raced `evaluateJavascript` before React mounted, and `createRoot().render()` rendered English briefly before native locale sync finished; `account` route was also excluded in `MainActivity`.
   - **Fix**: Added `pendingShortcutRoute` + `AppLocale.getLaunchRoute()` handshake, enabled `"account"`, and awaited bounded `syncNativeLocaleOnBoot()` in `src/main.tsx` prior to first render.
5. **13-Locale Coverage & RTL Safety (`src/i18n/`, `src/components/ui.tsx`, `src/pages/Subscription.tsx`, `src/pages/Account.tsx`, `src/pages/AreaCard.tsx`)**:
   - **Finding**: Default area names, canvas legend strings, `ColorField` hex `aria-label`, and `Subscription` plan CTA names had English leftovers; Arabic (`ar`) `"← Back to settings"` pointed the wrong way (`←`).
   - **Fix**: Added 9 missing i18n keys across all 13 locales, localized `areaDisplayName`, fixed Arabic RTL arrow (`→ العودة للإعدادات`), and wrapped `Account` Language row (`flex-wrap`) and `AreaCard` dimension grid (`items-end`).
6. **Android WebView Accessibility & Modal Focus (`src/components/BrandHero.tsx`, `src/components/ui.tsx`, `src/pages/*.tsx`, `AndroidManifest.xml`)**:
   - **Finding**: Dynamically inserted notice `Callout`s, expanded `Preview options` (`overflow-hidden`), and `ModalSheet` overlays omitted DOM children in Chromium 103's Android `AccessibilityCache`, and haptic vibration lacked `<uses-permission android:name="android.permission.VIBRATE" />`.
   - **Fix**: Added `role="status"`/`aria-live="polite"` in `Callout`, focus + keyed wrapper in `ModalSheet`, `key` refreshes on dynamic notice cards, explicit HTML `id` attributes alongside `data-testid`, removed `overflow-hidden` from `Preview options`, and added `VIBRATE` permission in `AndroidManifest.xml`.

---

## 2. Button & Screen E2E Verification (`maestro-artifacts/buttons/`)

All `45` screenshots were visually inspected via `buttons_contact_sheet.png` and individual PNG reads from run `47621267298`:

| Flow / Screen | Screenshot File(s) | Functional Assertion Verified on KVM API 33 Emulator |
|---|---|---|
| FOSS Smoke (`fossDebug`) | `00_foss_calculator.png`, `00_foss_settings.png`, `00_foss_features.png` | FOSS offline build hides `Studio` & `Preview options`, displays `FOSS Edition` & `Included in FOSS edition`, and navigates back to `Calculate` cleanly (`33.5s`). |
| Calculator & Units | `01_calc_initial.png`, `02_calc_imperial.png` | Launch loads `Tile Planner` cleanly (`m/mm`); `ft/in` toggles all room dimensions to `ft` (`7.874 ft`, `5.9055 ft`); `m/mm` restores metric. |
| Room Presets | `03_calc_preset_kitchen.png`, `04_calc_preset_hall.png`, `05_calc_preset_shower.png`, `06_calc_preset_bathroom.png` | Tapping `Kitchen`, `Hall`, `Shower`, and `Bathroom` updates surface names (`Kitchen floor`, `Hall floor`, `Shower floor`, `Floor`) & dimensions in real time. |
| Custom Tile & Area CRUD | `07_calc_custom_tile.png`, `08_calc_add_area.png` | `+ A tile of your own size` -> `Add this tile` adds and selects `305 x 305`; `+ Another area` appends `New area`; `Remove` deletes it cleanly. |
| Materials, Toggles & Exports | `09_calc_results_expanded.png`, `10_materials_waterproof_on.png`, `11_materials_trim_on.png`, `12_materials_export_pdf.png`, `13_materials_export_csv.png`, `14_materials_price_edit.png` | `toggle-results` expands `TILES (635)`/`BOXES (19)` & `"Where these numbers came from"`; `toggle-waterproof` & `toggle-trim` add membrane kits & edge trim lines; `The document` exports `floor.pdf`; `The shopping list` exports `floor.csv`; `Price guide -> Change` opens `LOW`/`HIGH` editor. |
| What If & Pattern Apply | `15_whatif_comparison.png`, `16_whatif_applied_layout.png` | `What if it was laid differently` renders comparison matrix; selecting `Half offset` + `Centred` -> `Apply & see it laid out` updates Layout badge & 2D drawing to `Half offset`. |
| Layout 2D / 3D & Exports | `17_layout_plan.png`, `17b_layout_wall_surface.png`, `18_layout_3d_room.png`, `19_layout_save_png.png`, `20_layout_save_pdf.png` | Surface dropdown switches `Floor` (`Herringbone`) <-> `Wall behind the bath` (`Stack`, `7 x 74 mm` cuts); `The room` renders 3D perspective; `Save the picture` saves `floor.png`; `The layout sheet` saves `floor.pdf`. |
| Projects & Camera | `21_projects_screen.png`, `22_projects_saved.png`, `23_projects_loaded.png`, `24_projects_deleted.png`, `25_camera_screen.png` | Saves `"Master Bath Audit"`, loads into Calculator, deletes cleanly back to `"Nothing saved yet."`; Camera tab renders offline counter & returns via `Back to the numbers`. |
| Studio, Advisor & Auth | `26_studio_pro_active.png`, `27_advisor_screen.png`, `28_settings_top.png`, `29_login_screen.png`, `30_login_signup_mode.png` | Studio Pro unlocked tools -> `Ask the advisor` opens `The estimate it is reading`; Settings navigates to Sign In -> toggles `Create account` -> `Continue offline without an account`. |
| Free ↔ Pro Preview & Plans | `31_settings_tier_free.png`, `32_studio_free_paywall.png`, `33_subscription_plans.png`, `34_subscription_monthly_cta.png`, `35_legal_privacy_modal.png` | `Preview options -> Free (3 max)` activates Free tier (`Free preview` header badge, `The Studio is for subscribers` paywall); Subscription selects `Monthly ($4.99)` & triggers plan launch notice; `Privacy Policy` modal opens & closes cleanly. |
| Theme, Backup, Reset & Licenses | `36_settings_dark_theme.png`, `37_settings_light_theme.png`, `38_settings_export_backup.png`, `39_settings_reset_prefs.png`, `40_settings_licenses_modal.png`, `41_studio_pro_restored.png` | Dark & Light themes toggle cleanly including header & bottom nav; `Export JSON backup` writes `tile-planner-backup-2026-12-06.json`; `Reset app preferences` resets preferences preserving jobs; `Open-source licenses` opens MIT notice modal; restoring `Studio Pro` unlocks `Three designs` in Studio. |

---

## 3. 13-Language Visual & RTL Audit (`maestro-artifacts/i18n/`)

Every locale was applied natively via `adb shell cmd locale set-app-locales app.tileplanner.pro --locales <locale>` on the API 33 KVM emulator, cold-started to Calculator (`*_01_home.png`) and Settings (`*_02_settings.png`), and visually inspected on both `i18n_contact_sheet.png` and full-resolution PNGs:

| Locale | Direction | Screenshots Inspected | Visual / Translation / Layout Verdict |
|---|---|---|---|
| `en` | LTR | `en_01_home.png`, `en_02_settings.png` | Crisp baseline (`Tile Planner`, `Start from`, `Account & Cloud Sync`). Zero overlap/clipping. |
| `es` | LTR | `es_01_home.png`, `es_02_settings.png` | 100% Spanish (`Planificador de Azulejos`, `Empezar desde`, `Cuenta y sincronización en la nube`). Multi-line cards wrap cleanly with zero truncation. |
| `pt-BR` | LTR | `pt-BR_01_home.png`, `pt-BR_02_settings.png` | 100% Brazilian Portuguese (`Planejador de Pisos`, `Começar por`, `Conta e Sincronização`). Long labels fit cleanly. |
| `fr` | LTR | `fr_01_home.png`, `fr_02_settings.png` | 100% French (`Planificateur Carrelage`, `Partir de`, `Compte et Synchronisation`). Zero header or nav overflow. |
| `de` | LTR | `de_01_home.png`, `de_02_settings.png` | 100% German (`Fliesenplaner`, `Vorlage wählen`, `Konto & Cloud-Sync`). Long compound nouns (`Rechner`, `Einstellungen`, `Speichern`) fit within grid/nav bounds. |
| `it` | LTR | `it_01_home.png`, `it_02_settings.png` | 100% Italian (`Pianificatore Piastrelle`, `Inizia da`, `Account e Sincronizzazione`). Clean card headers and badges. |
| `ja` | LTR | `ja_01_home.png`, `ja_02_settings.png` | 100% Japanese (`タイルプランナー`, `テンプレートから開始`, `アカウントとクラウド同期`). Crisp glyph rendering, zero fallback boxes. |
| `ko` | LTR | `ko_01_home.png`, `ko_02_settings.png` | 100% Korean (`타일 플래너`, `템플릿으로 시작`, `계정 및 클라우드 동기화`). Balanced line breaks & readable bottom nav. |
| `zh-CN` | LTR | `zh-CN_01_home.png`, `zh-CN_02_settings.png` | 100% Simplified Chinese (`瓷砖铺贴规划`, `快速预设`, `账号与云端同步`). Crisp CJK typography & clean spacing. |
| `hi` | LTR | `hi_01_home.png`, `hi_02_settings.png` | 100% Hindi (`टाइल प्लानर`, `यहाँ से शुरू करें`, `खाता और क्लाउड सिंक`). Clean Devanagari shaping, zero clipped vowel marks (`matras`). |
| `id` | LTR | `id_01_home.png`, `id_02_settings.png` | 100% Indonesian (`Perencana Keramik`, `Mulai dari`, `Akun & Sinkronisasi Cloud`). Clean badges and nav tabs. |
| `tr` | LTR | `tr_01_home.png`, `tr_02_settings.png` | 100% Turkish (`Fayans Planlayıcı`, `Şuradan başla`, `Hesap ve Bulut Eşitleme`). Turkish diacritics & long strings wrap cleanly. |
| `ar` | **RTL (`dir="rtl"`)** | `ar_01_home.png`, `ar_02_settings.png` | 100% Arabic (`مخطط البلاط`, `ابدأ من نموذج`, `الحساب والمزامنة السحابية`). Header brand/toggle, card headers, text alignment, and 5-tab bottom nav (`الحاسبة` on right -> `الإعدادات` on left) mirror cleanly in RTL with zero English leftovers or broken shaping. |
