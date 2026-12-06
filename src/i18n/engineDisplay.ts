import type { PatternId, Warning } from '@/engine'
import type { MessageKey } from './index'

type Translator = (key: MessageKey, vars?: Record<string, string | number>) => string

export function presetLabel(id: string, fallback: string, t: Translator): string {
  switch (id) {
    case 'bathroom':
      return t('presetBathroomLabel')
    case 'kitchen':
      return t('presetKitchenLabel')
    case 'hall':
      return t('presetHallLabel')
    case 'shower':
      return t('presetShowerLabel')
    default:
      return fallback
  }
}

export function presetBlurb(id: string, fallback: string, t: Translator): string {
  switch (id) {
    case 'bathroom':
      return t('presetBathroomBlurb')
    case 'kitchen':
      return t('presetKitchenBlurb')
    case 'hall':
      return t('presetHallBlurb')
    case 'shower':
      return t('presetShowerBlurb')
    default:
      return fallback
  }
}

export function patternName(id: PatternId | string, fallback: string, t: Translator): string {
  switch (id) {
    case 'stack':
      return t('patternStackName')
    case 'offset-50':
      return t('patternOffset50Name')
    case 'offset-33':
      return t('patternOffset33Name')
    case 'offset-25':
      return t('patternOffset25Name')
    case 'herringbone':
      return t('patternHerringboneName')
    case 'diagonal':
      return t('patternDiagonalName')
    default:
      return fallback
  }
}

export function patternBlurb(id: PatternId, fallback: string, t: Translator): string {
  switch (id) {
    case 'stack':
      return t('patternStackBlurb')
    case 'offset-50':
      return t('patternOffset50Blurb')
    case 'offset-33':
      return t('patternOffset33Blurb')
    case 'offset-25':
      return t('patternOffset25Blurb')
    case 'herringbone':
      return t('patternHerringboneBlurb')
    case 'diagonal':
      return t('patternDiagonalBlurb')
    default:
      return fallback
  }
}

export function knownLengthLabel(id: string, fallback: string, t: Translator): string {
  switch (id) {
    case 'door-uk':
      return t('knownDoorUk')
    case 'door-us':
      return t('knownDoorUs')
    case 'bath':
      return t('knownBath')
    case 'worktop':
      return t('knownWorktop')
    case 'card':
      return t('knownCard')
    case 'tile':
      return t('knownTile')
    default:
      return fallback
  }
}

const PRICE_GROUP_KEYS: Record<string, MessageKey> = {
  Tile: 'priceGroupTile',
  Thinset: 'priceGroupThinset',
  Grout: 'priceGroupGrout',
  Underlayment: 'priceGroupUnderlayment',
  Waterproofing: 'priceGroupWaterproofing',
  Trim: 'priceGroupTrim',
}

export function priceGroupLabel(group: string, t: Translator): string {
  const key = PRICE_GROUP_KEYS[group]
  return key ? t(key) : group
}

const PRICE_UNIT_KEYS: Record<string, MessageKey> = {
  'sq ft': 'priceUnitSqFt',
  bag: 'priceUnitBag',
  foot: 'priceUnitFoot',
  tube: 'priceUnitTube',
}

export function priceUnitLabel(unit: string, t: Translator): string {
  const key = PRICE_UNIT_KEYS[unit]
  return key ? t(key) : unit
}

const PRICE_LABEL_KEYS: Record<string, MessageKey> = {
  'tile.ceramic': 'priceLabelTileCeramic',
  'tile.porcelain': 'priceLabelTilePorcelain',
  'tile.largeformat': 'priceLabelTileLargeFormat',
  'tile.stone': 'priceLabelTileStone',
  'tile.glass': 'priceLabelTileGlass',
  'tile.vinyl': 'priceLabelTileVinyl',
  'thinset.standard': 'priceLabelThinsetStandard',
  'thinset.largeformat': 'priceLabelThinsetLargeFormat',
  'grout.cement': 'priceLabelGroutCement',
  'grout.epoxy': 'priceLabelGroutEpoxy',
  'underlayment.cementboard': 'priceLabelUnderlayCementBoard',
  'underlayment.levelling': 'priceLabelUnderlayLevelling',
  'underlayment.fasteners': 'priceLabelUnderlayFasteners',
  'waterproofing.membrane': 'priceLabelWaterproofMembrane',
  'trim.bullnose': 'priceLabelTrimBullnose',
  'trim.sealant': 'priceLabelTrimSealant',
}

export function priceEntryLabel(id: string, fallback: string, t: Translator): string {
  const key = PRICE_LABEL_KEYS[id]
  return key ? t(key) : fallback
}

const WARNING_CODE_KEYS: Record<string, MessageKey> = {
  no_areas: 'warnNoAreas',
  herringbone_needs_ratio: 'warnHerringboneRatio',
  no_waterproofing: 'warnNoWaterproofing',
  no_backer_board: 'warnNoBackerBoard',
  slippery_finish: 'warnSlipperyFinish',
  tall_wall: 'warnTallWall',
  mismatched_joints: 'warnMismatchedJoints',
  mismatched_grout: 'warnMismatchedGrout',
  no_underlayment: 'warnNoUnderlayment',
}

export function warningMessage(warning: Warning, t: Translator): string {
  const key = WARNING_CODE_KEYS[warning.code]
  return key ? t(key) : warning.message
}

const DEFAULT_AREA_NAME_KEYS: Record<string, MessageKey> = {
  Floor: 'defaultAreaFloor',
  'Wall behind the bath': 'defaultAreaWallBath',
  'Kitchen floor': 'defaultAreaKitchenFloor',
  'Hall floor': 'defaultAreaHallFloor',
  'Shower floor': 'defaultAreaShowerFloor',
}

export function areaDisplayName(name: string, t: Translator): string {
  const key = DEFAULT_AREA_NAME_KEYS[name]
  return key ? t(key) : name
}
