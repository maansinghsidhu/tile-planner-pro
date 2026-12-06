import { useState } from 'react'
import {
  formatArea,
  formatLength,
  formatMass,
  type AreaResult,
  type TrowelSize,
  type Underlayment,
} from '@/engine'
import { useProject } from '@/state/ProjectContext'
import { priceFor, priceIdForMaterial } from '@/data/prices'
import { downloadBlob, downloadText, fileNameFor } from '@/lib/download'
import { useI18n } from '@/i18n'
import { areaDisplayName, priceUnitLabel, warningMessage } from '@/i18n/engineDisplay'
import { PriceBookCard } from '@/components/PriceBookCard'
import { Card, Callout, SelectField, StatTile, Toggle } from '@/components/ui'

/**
 * The numbers, and the materials.
 *
 * The headline is the tile count, because that is what the job turns on. The
 * panel under it says where that number came from, which is the difference
 * between this app and every other one.
 */
export function MaterialsPage({ onNavigate }: { onNavigate: (r: string) => void }) {
  const { project, result, setMaterials } = useProject()
  const { t, intlLocale } = useI18n()
  const [exportNotice, setExportNotice] = useState<string | null>(null)
  const totals = result.totals
  const units = project.units

  const trowelOptions: { value: TrowelSize; label: string }[] = [
    { value: '1/4x1/4', label: t('trowelQuarterQuarter') },
    { value: '1/4x3/8', label: t('trowelQuarterThreeEighth') },
    { value: '1/2x1/2', label: t('trowelHalfHalf') },
    { value: '3/4x9/16', label: t('trowelThreeQuarter') },
  ]

  const underlaymentOptions: { value: Underlayment; label: string }[] = [
    { value: 'none', label: t('underlayNone') },
    { value: 'cement-board', label: t('underlayCementBoard') },
    { value: 'levelling', label: t('underlayLevelling') },
    { value: 'membrane', label: t('underlayMembrane') },
    { value: 'plywood', label: t('underlayPlywood') },
  ]

  const tiles = result.areas.reduce((s, a) => s + a.tilesToBuy, 0)
  const boxes = result.areas.reduce((s, a) => s + a.boxes, 0)
  const naive = result.areas.reduce((s, a) => s + a.naiveTiles, 0)
  const cutTiles = result.areas.reduce((s, a) => s + a.cutTiles, 0)
  const layoutWaste = result.areas.reduce((s, a) => s + a.layoutWastePct, 0)
  const allowance = project.areas[0]?.wastePct ?? 0

  const firstTile = project.tiles.find((item) => item.id === result.areas[0]?.tileId)
  const tilePriceId = priceIdForMaterial(
    firstTile?.material ?? 'porcelain',
    firstTile?.lengthMm ?? 304.8,
  )

  const saveDocument = async () => {
    const { buildJobDocument } = await import('@/lib/pdf')
    const doc = buildJobDocument(result, {
      projectName: project.areas[0]?.name ? areaDisplayName(project.areas[0].name, t) : 'Tile job',
      units: project.units,
    })
    const saved = await downloadBlob(
      doc.output('blob'),
      fileNameFor(project.areas[0]?.name ?? 'tile job', 'pdf'),
    )
    setExportNotice(t('exportedFileNotice', { file: saved }))
  }

  const saveList = async () => {
    const { shoppingListCsv } = await import('@/lib/csv')
    const saved = await downloadText(
      shoppingListCsv(result),
      fileNameFor(project.areas[0]?.name ?? 'shopping list', 'csv'),
      'text/csv',
    )
    setExportNotice(t('exportedFileNotice', { file: saved }))
  }

  const cost =
    totals.tileCostLow !== null
      ? t('priceRangeText', {
          low: Math.round(totals.tileCostLow).toLocaleString(intlLocale),
          high: Math.round(totals.tileCostHigh ?? 0).toLocaleString(intlLocale),
        })
      : t('notPricedLabel')

  return (
    <div className="space-y-3">
      <Card>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatTile
            label={t('statTilesLabel')}
            value={String(tiles)}
            sub={t('statTilesSub', { cutTiles })}
            accent
            testId="stat-tiles"
          />
          <StatTile
            label={t('statBoxesLabel')}
            value={String(boxes)}
            sub={t('statBoxesSub')}
            testId="stat-boxes"
          />
          <StatTile
            label={t('statAreaLabel')}
            value={formatArea(totals.areaSqm, units)}
            sub={
              result.areas.length === 1
                ? t('statAreaSubOne')
                : t('statAreaSubMany', { count: result.areas.length })
            }
            testId="stat-area"
          />
          <StatTile label={t('statTileLabel')} value={cost} sub={t('statTileSub')} />
        </div>
      </Card>

      {/* The panel the whole app rests on. */}
      {result.areas.length > 0 && (
        <Card title={t('whereNumbersTitle')}>
          <div className="space-y-3 text-sm">
            <div className="flex items-baseline justify-between gap-3 border-b border-ink-800 pb-2">
              <span className="text-ink-400">{t('naiveDivisionLabel')}</span>
              <span className="font-semibold text-ink-100 tnum">
                {t('nTilesCount', { n: naive })}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-b border-ink-800 pb-2">
              <span className="text-ink-400">{t('layingOutSaysLabel')}</span>
              <span className="font-semibold text-clay-400 tnum">
                {t('nTilesCount', { n: tiles })}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-b border-ink-800 pb-2">
              <span className="text-ink-400">{t('wallsCutLabel')}</span>
              <span className="font-semibold text-ink-100 tnum">
                {t('nTilesCount', { n: cutTiles })}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-b border-ink-800 pb-2">
              <span className="text-ink-400">{t('layoutThrowsAwayLabel')}</span>
              <span className="font-semibold text-ink-100 tnum">
                {layoutWaste.toFixed(1)}%
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-ink-400">{t('allowanceAskedLabel')}</span>
              <span className="font-semibold text-ink-100 tnum">{allowance}%</span>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-ink-400">{t('whereNumbersNote')}</p>
        </Card>
      )}

      {result.areas.map((area) => (
        <AreaBreakdown key={area.areaId} area={area} units={units} />
      ))}

      <Card title={t('howItIsLaidTitle')}>
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField
              id="materials-trowel"
              label={t('notchedTrowelLabel')}
              value={project.materials.trowel}
              onChange={(trowel) => setMaterials({ trowel })}
              options={trowelOptions}
              hint={t('notchedTrowelHint')}
            />
            <SelectField
              id="materials-underlayment"
              label={t('underlaymentLabel')}
              value={project.materials.underlayment}
              onChange={(underlayment) => setMaterials({ underlayment })}
              options={underlaymentOptions}
              hint={t('underlaymentHint')}
            />
          </div>
          <Toggle
            id="toggle-waterproof"
            label={t('waterproofingLabel')}
            checked={project.materials.waterproof}
            onChange={(waterproof) => setMaterials({ waterproof })}
            hint={t('waterproofingHint')}
          />
          <Toggle
            id="toggle-trim"
            label={t('edgeTrimLabel')}
            checked={project.materials.edgeTrim}
            onChange={(edgeTrim) => setMaterials({ edgeTrim })}
            hint={t('edgeTrimHint')}
          />
        </div>
      </Card>

      <Card key={exportNotice ?? 'materials-idle'} title={t('wholeJobNeedsTitle')}>
        <div className="space-y-2 text-sm">
          <MaterialLine
            label={t('matLabelTile')}
            priceId={tilePriceId}
            qtyText={t('qtyTilesInBoxes', { tiles, boxes })}
            priceText={
              totals.tileCostLow !== null
                ? t('priceRangeGuideText', {
                    low: Math.round(totals.tileCostLow),
                    high: Math.round(totals.tileCostHigh ?? 0),
                  })
                : undefined
            }
          />
          <MaterialLine
            label={t('matLabelThinset')}
            priceId="thinset.standard"
            qtyText={t('qtyMortarBags', { count: totals.mortarBags })}
          />
          <MaterialLine
            label={t('matLabelGrout')}
            priceId="grout.cement"
            qtyText={t('qtyGroutBags', {
              count: totals.groutBags,
              mass: formatMass(totals.groutKg, units),
            })}
          />
          {totals.underlaymentSheets > 0 && (
            <MaterialLine
              label={t('matLabelUnderlayment')}
              priceId={
                project.materials.underlayment === 'cement-board'
                  ? 'underlayment.cementboard'
                  : undefined
              }
              qtyText={t('qtyUnderlaySheets', {
                count: totals.underlaymentSheets,
                area: formatArea(totals.underlaymentSqm, units),
              })}
            />
          )}
          {project.materials.underlayment === 'membrane' && totals.underlaymentSqm > 0 && (
            <MaterialLine
              label={t('matLabelUnderlayment')}
              qtyText={t('qtyUncouplingMembrane', {
                area: formatArea(totals.underlaymentSqm, units),
              })}
            />
          )}
          {totals.levellingBags > 0 && (
            <MaterialLine
              label={t('matLabelLevelling')}
              priceId="underlayment.levelling"
              qtyText={t('qtyLevellingBags', { count: totals.levellingBags })}
            />
          )}
          {totals.waterproofSqm > 0 && (
            <MaterialLine
              label={t('matLabelWaterproofing')}
              priceId="waterproofing.membrane"
              qtyText={
                totals.waterproofKits === 1
                  ? t('qtyWaterproofOne', { area: formatArea(totals.waterproofSqm, units) })
                  : t('qtyWaterproofMany', {
                      count: totals.waterproofKits,
                      area: formatArea(totals.waterproofSqm, units),
                    })
              }
            />
          )}
          {project.materials.edgeTrim && totals.trimPieces > 0 && (
            <MaterialLine
              label={t('matLabelTrim')}
              priceId="trim.bullnose"
              qtyText={t('qtyTrimPieces', {
                count: totals.trimPieces,
                metres: totals.perimeterM.toFixed(1),
              })}
            />
          )}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-ink-400">{t('budgetGuideNote')}</p>
        {exportNotice && (
          <div id="materials-export-notice" className="mt-3" data-testid="materials-export-notice">
            <Callout tone="good">{exportNotice}</Callout>
          </div>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            id="save-document"
            className="btn btn-primary"
            onClick={() => void saveDocument()}
            data-testid="save-document"
          >
            {t('theDocumentBtn')}
          </button>
          <button
            type="button"
            id="save-list"
            className="btn btn-ghost"
            onClick={() => void saveList()}
            data-testid="save-list"
          >
            {t('theShoppingListBtn')}
          </button>
        </div>
        <button
          type="button"
          id="open-whatif"
          className="btn btn-ghost mt-2 w-full"
          onClick={() => onNavigate('whatif')}
          data-testid="open-whatif"
        >
          {t('whatIfPatternBtn')}
        </button>
      </Card>

      {result.warnings.length > 0 && (
        <Card title={t('checkThisTitle')}>
          <div className="space-y-2">
            {result.warnings.map((w, i) => (
              <Callout key={i} tone={w.level === 'error' ? 'error' : w.level === 'warn' ? 'warn' : 'info'}>
                {warningMessage(w, t)}
              </Callout>
            ))}
          </div>
        </Card>
      )}

      <PriceBookCard />
    </div>
  )
}

/** What one area needs, on its own. */
function AreaBreakdown({ area, units }: { area: AreaResult; units: 'imperial' | 'metric' }) {
  const { t } = useI18n()
  const offcutsNote =
    area.offcutsReused > 0 ? t('areaOffcutsSaved', { count: area.offcutsReused }) : ''
  return (
    <Card title={areaDisplayName(area.areaName, t)}>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatTile
          label={t('statTilesLabel')}
          value={String(area.tilesToBuy)}
          sub={t('areaFullTilesSub', { count: area.fullTiles })}
          testId={`area-tiles-${area.areaId}`}
        />
        <StatTile
          label={t('statBoxesLabel')}
          value={String(area.boxes)}
          sub={t('areaTilesPerBoxSub', { count: area.tilesPerBox })}
        />
        <StatTile
          label={t('statAreaLabel')}
          value={formatArea(area.netAreaSqm, units)}
          sub={formatLength(area.lengthMm, units)}
        />
        <StatTile
          label={t('areaWasteLabel')}
          value={`${area.totalWastePct.toFixed(1)}%`}
          sub={t('areaWasteSub')}
        />
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-400">
        {t('areaLayoutSummary', {
          tiles: area.tilesFromLayout,
          sqm: area.discardedAreaSqm.toFixed(3),
          offcutsNote,
          grout: formatMass(area.groutKg, units),
        })}
      </p>
    </Card>
  )
}

/** One material line, with its price and where the price came from. */
function MaterialLine({
  label,
  priceId,
  qtyText,
  priceText,
}: {
  label: string
  priceId?: string
  qtyText: string
  /** The price to show instead of the price book's entry for this line. */
  priceText?: string
}) {
  const { t } = useI18n()
  const price = priceId ? priceFor(priceId) : undefined
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-ink-800/70 pb-2">
      <span className="text-ink-100">{label}</span>
      <span className="text-end">
        <span className="block font-semibold text-ink-100 tnum">{qtyText}</span>
        {priceText ? (
          <span className="block text-xs text-ink-400 tnum">{priceText}</span>
        ) : (
          price && (
            <span className="block text-xs text-ink-400 tnum">
              {t('priceRangeText', {
                low: price.low.toFixed(2),
                high: price.high.toFixed(2),
              })}{' '}
              {priceUnitLabel(price.unit, t)}
              {price.estimated ? t('noPublishedSourceSuffix') : ''}
            </span>
          )
        )}
      </span>
    </div>
  )
}
