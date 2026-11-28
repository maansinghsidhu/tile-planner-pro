import { formatInches } from '@/engine'
import { TILE_PRESETS } from '@/engine/tiles'
import type { UnitSystem } from '@/engine'

/**
 * The designs, in words.
 *
 * The model has to be told what a design looks like, because it cannot see
 * the app's canvas. This is the same list the renderer draws.
 */
export const DESIGN_NAMES: Record<string, string> = {
  plain: 'a plain colour',
  stone: 'warm limestone with fine grain',
  marble: 'white marble with grey veining',
  slate: 'dark riven slate',
  wood: 'wood grain',
  subway: 'glossy brick',
  brick: 'glazed brick',
  mosaic: 'small mosaic squares',
  penny: 'penny rounds',
  hex: 'hexagonal mosaic',
  terrazzo: 'terrazzo with scattered chips',
  concrete: 'polished concrete',
  checker: 'a chequer of two colours',
}

/**
 * The tiles the app can lay, as the model needs to see them.
 *
 * The design studio proposes tiles from this list, so a proposal is one the
 * app can put straight into the calculator.
 */
export function catalogueForModel(units: UnitSystem = 'metric'): {
  id: string
  name: string
  size: string
  design: string
}[] {
  return TILE_PRESETS.map((preset) => ({
    id: preset.id,
    name: preset.name,
    size: `${formatInches(preset.lengthMm, units, { withUnit: false })}" x ${formatInches(
      preset.widthMm,
      units,
      { withUnit: false },
    )}"`,
    design: DESIGN_NAMES[preset.designId] ?? 'a plain colour',
  }))
}
