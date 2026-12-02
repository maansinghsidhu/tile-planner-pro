# Tile Planner Pro — Design Identity & Architectural System

Tile Planner Pro is engineered as a professional-grade architectural drafting and estimation studio for flooring contractors, interior designers, and meticulous DIY renovators.

## 1. Brand Mood & Core Philosophy
- **Mood**: Precision Architectural Blueprint & Tile Drafting Studio. Calm, rigorous, trustworthy, and instantly legible under bright jobsite lighting or in client consultation meetings.
- **Tone**: Professional, empirical, and uncompromising on accuracy. No amateur guesswork or confusing jargon.

## 2. Dual Themes & Color Palette Tokens
Tile Planner Pro features a seamless dual-theme system tailored for daylight drafting on jobsites and comfortable evening design sessions.

### Daylight Drafting Paper (Light Theme)
- **Grid Canvas**: `#edf2f7` (Soft blueprint grid coordinate background)
- **Cards & Surfaces**: `#ffffff` (Pure white high-contrast drafting cards)
- **Primary Blueprint Accent**: `#2563eb` (Vibrant drafting ink blue)
- **Ink & Typography**: `#0f172a` (Deep slate ink for maximum legibility)
- **Success / Cut State**: `#059669` (Precise emerald for completed cuts)
- **Warning / Waste State**: `#d97706` (Amber for offcut reuse)

### Midnight Architectural Slate (Dark Theme)
- **Grid Canvas**: `#0b111c` (Deep midnight drafting desk)
- **Cards & Surfaces**: `#111a2b` (Elevated slate blueprint panels)
- **Primary Blueprint Accent**: `#60a5fa` (Luminous sky blue accent)
- **Ink & Typography**: `#f1f5f9` (Crisp off-white ink)
- **Success / Cut State**: `#34d399` (Vivid emerald)
- **Warning / Waste State**: `#fbbf24` (Warm amber)

## 3. Typography & Tabular Precision
- **Primary Sans-Serif**: `Inter` for all UI labels, navigation, and material headers.
- **Measurement Monospace**: JetBrains Mono or platform system monospace with enforced tabular figures (`tnum`) for all dimension callouts, square footage calculations, and cut schedules so vertical measurement columns align perfectly without shifting.

## 4. Bespoke BrandHero SVG & Iconography
The app icon and hero banner feature an isometric 2D/3D herringbone and subway tile drafting grid intersected by crisp dimension callout ticks (`- 12" x 24" -`) and an orthogonal drafting protractor arc, symbolizing absolute layout mastery.

## 5. Native Android Superpowers
- **Edge-to-Edge Safe Area Insets**: Immersive canvas view extending beneath system bars with dynamic padding for floating calculation toolbars.
- **App Shortcuts (`shortcuts.xml`)**:
  1. `Calculator` — Quick Materials & Mortar Estimator
  2. `Layout Plan` — Open active room grid
  3. `Room Camera` — Launch offline grout-joint counter
- **Tactile Haptics**: Subtle click haptics on grid snapping, tile rotation, and cut-list checklist verification.
- **Strict FOSS vs Play Flavor Separation**: Clean decoupling of zero-tracker offline FOSS build from Play Services / Firebase Auth cloud sync modules.
